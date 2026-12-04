// Offline test of automation/build/google_ads_script.js against a simulated Google Ads account,
// Google Sheet, Drive and Gmail. It checks the guardrails logic, not Google's real API:
// the first real run should still be a Preview in Google Ads.
//
//   python3 tools/build_ads_script.py && node automation/tests/test_google_ads_script.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'build', 'google_ads_script.js'), 'utf8');
const TZ = 'America/New_York';
const ACCOUNT = '241-134-1842';
const CAMPAIGN = 'CFO 2933 Bway | Search | Eye Exams';
const GENERAL_KEY = CAMPAIGN + ' > Eye Exams - General';

// ---------------------------------------------------------------- date helpers
function fmt(date, tz, pattern) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
    .formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
  const iso = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  switch (pattern) {
    case 'yyyy-MM-dd': return p.year + '-' + p.month + '-' + p.day;
    case 'u': return String(iso);
    case 'd': return String(Number(p.day));
    case 'EEE MMM d, yyyy': return p.weekday + ' ' + months[Number(p.month) - 1] + ' ' + Number(p.day) + ', ' + p.year;
    default: throw new Error('unmocked date pattern ' + pattern);
  }
}

// Google returns int64 as strings and leaves out zero/unset fields; the mock does the same.
function metrics(o) {
  const m = {};
  if (o.cost) m.costMicros = String(Math.round(o.cost * 1e6));
  if (o.clicks) m.clicks = String(o.clicks);
  if (o.impressions) m.impressions = String(o.impressions);
  if (o.conv) m.conversions = o.conv;
  if (o.avgCpc) m.averageCpc = o.avgCpc * 1e6;
  if (o.budgetLost) m.searchBudgetLostImpressionShare = o.budgetLost;
  if (o.rankLost) m.searchRankLostImpressionShare = o.rankLost;
  return m;
}

function iter(items) {
  let i = 0;
  return { hasNext: function () { return i < items.length; }, next: function () { return items[i++]; } };
}

// ---------------------------------------------------------------- sheets
function makeSheet(name) {
  const s = {
    name: name, data: [],
    setName: function (n) { s.name = n; },
    getLastRow: function () { return s.data.length; },
    getRange: function (r, c, nr, nc) {
      return {
        setValues: function (vals) {
          assert.strictEqual(vals.length, nr || 1, 'setValues rows');
          vals.forEach(function (row, i) {
            assert.strictEqual(row.length, nc || 1, 'setValues cols');
            while (s.data.length < r + i) s.data.push([]);
            row.forEach(function (v, j) { s.data[r - 1 + i][c - 1 + j] = v; });
          });
        },
        setDataValidation: function () {},
      };
    },
    getDataRange: function () {
      return { getValues: function () { return s.data.map(function (r) { return r.slice(); }); } };
    },
    clearContents: function () { s.data = []; },
  };
  return s;
}

function makeBook(name) {
  const b = {
    name: name, sheets: [makeSheet('Sheet1')], id: 'sheet-id-1',
    getSheets: function () { return b.sheets; },
    getSheetByName: function (n) { return b.sheets.filter(function (s) { return s.name === n; })[0] || null; },
    insertSheet: function (n) { const s = makeSheet(n); b.sheets.push(s); return s; },
    getUrl: function () { return 'https://docs.google.com/spreadsheets/d/' + b.id; },
    getId: function () { return b.id; },
  };
  return b;
}

// ---------------------------------------------------------------- the simulated world
function baseWorld() {
  return {
    now: '2026-12-09T13:00:00Z',   // Wednesday 8 AM in New York
    launchDaysAgo: 9,               // first impressions Nov 30 -> day 10
    preview: false,
    manager: true,
    book: null,                      // null = first run, the script creates the sheet
    settings: { mode: 'live', email: 'owner@example.com', paused: 'no' },
    history: [],
    totals: {
      LAST_7_DAYS: { cost: 200, clicks: 50, impressions: 900, conv: 5 },
      LAST_14_DAYS: { cost: 600, clicks: 140, impressions: 2400, conv: 11 },
      LAST_30_DAYS: { cost: 1100, clicks: 260, impressions: 5000, conv: 22 },
      LAST_MONTH: { cost: 1000, clicks: 240, impressions: 4700, conv: 20 },
      YESTERDAY: { cost: 38, clicks: 9, impressions: 140, conv: 1 },
    },
    campaigns: [{ id: '111', name: CAMPAIGN, channel: 'SEARCH', strategy: 'TARGET_SPEND', ceiling: 7, budget: 40,
      d7: { cost: 200, clicks: 50, conv: 5, avgCpc: 4, budgetLost: 0.02, rankLost: 0.4 } }],
    keywords: [
      { id: '1', text: 'eye exam', match: 'PHRASE', status: 'ENABLED', agId: '10', agName: 'Eye Exams - General', agStatus: 'ENABLED' },
      { id: '2', text: 'eye doctor', match: 'PHRASE', status: 'ENABLED', agId: '10', agName: 'Eye Exams - General', agStatus: 'ENABLED' },
      { id: '3', text: 'optometrist', match: 'PHRASE', status: 'ENABLED', agId: '10', agName: 'Eye Exams - General', agStatus: 'ENABLED' },
      { id: '6', text: 'walgreens eye exam', match: 'PHRASE', status: 'PAUSED', agId: '10', agName: 'Eye Exams - General', agStatus: 'ENABLED' },
      { id: '4', text: 'dmv eye test', match: 'PHRASE', status: 'ENABLED', agId: '20', agName: 'DMV Vision Test', agStatus: 'ENABLED' },
      { id: '5', text: 'warby parker eye exam', match: 'EXACT', status: 'ENABLED', agId: '30', agName: 'Competitor Test (PAUSED - week 3+)', agStatus: 'PAUSED' },
    ],
    keywordMetrics: [
      { id: '1', agId: '10', agName: 'Eye Exams - General', text: 'eye exam', match: 'PHRASE', cost: 52.1, clicks: 18, impressions: 1200, conv: 0 },
      { id: '2', agId: '10', agName: 'Eye Exams - General', text: 'eye doctor', match: 'PHRASE', cost: 41, clicks: 15, impressions: 300, conv: 1 },
      { id: '3', agId: '10', agName: 'Eye Exams - General', text: 'optometrist', match: 'PHRASE', cost: 39.99, clicks: 30, impressions: 2500, conv: 0 },
      { id: '4', agId: '20', agName: 'DMV Vision Test', text: 'dmv eye test', match: 'PHRASE', cost: 60, clicks: 20, impressions: 1100, conv: 0 },
    ],
    searchTerms: [
      { term: 'eye doctor brooklyn', status: 'NONE', ag: 'Eye Exams - General', impressions: 40, clicks: 3, cost: 12.4 },
      { term: 'optometrist jobs part time', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 9 },
      { term: 'eye doctor bronx', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 8 },
      { term: 'eye doctor hoboken', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 7 },
      { term: 'optometrist soho', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 6 },
      { term: 'eye exam tribeca', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 5 },
      { term: 'eye exam chelsea', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 4 },
      { term: 'eye doctor queens', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 2, cost: 20 },
      { term: 'walgreens eye exam', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 2, cost: 15 },
      { term: 'eye exam training center', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 2, cost: 11, conv: 1 },
      { term: 'optician training', status: 'NONE', ag: 'Eye Exams - General', impressions: 10, clicks: 1, cost: 10 },
      { term: 'eye doctor upper west side', status: 'ADDED', ag: 'Eye Exams - General', impressions: 90, clicks: 9, cost: 40, conv: 2 },
      { term: 'eye exam cost', status: 'NONE', ag: 'Eye Exams - General', impressions: 30, clicks: 4, cost: 22 },
      { term: 'eye exam cost', status: 'NONE', ag: 'Vision Insurance', impressions: 5, clicks: 1, cost: 3 },
      { term: 'eye doctor harlem nj', status: 'EXCLUDED', ag: 'Eye Exams - General', impressions: 10, clicks: 5, cost: 30 },
    ],
    sharedNegatives: ['queens', 'jobs'],
    negativeLists: [{ name: 'CFO228 negatives', attached: true }],
    labels: { 'customers/1/labels/9': 'Offer: Frames 50% + $99 pair' },
    ads: [
      { adId: '1000', agId: '10', agName: 'Eye Exams - General', approval: 'APPROVED',
        headlines: ['Eye Exams at Broadway & 114th', 'Book Your Eye Exam Online', 'On-Site Optometrists',
          'Comprehensive Eye Exams', '35+ Insurance Plans Accepted', 'EyeMed & Davis Vision Accepted',
          '1199, DC37, 32BJ & UFT Plans', 'Same-Day Glasses Available', 'In-House Lens Lab', "Cohen's Fashion Optical",
          'Morningside Heights Eye Exams', 'Walk-Ins Welcome', "See Today's Openings", 'Open Monday Through Saturday',
          'Glasses & Contacts Exams'].map(function (t) { return { text: t }; }),
        descriptions: [{ text: 'Comprehensive eye exams by our on-site optometrists at 2933 Broadway. Book online today.' },
          { text: 'Open Mon-Sat. Walk-ins welcome. English, Spanish & Russian spoken. Book your visit.' }],
        path1: 'Eye-Exams', path2: 'Broadway-114th', labels: [] },
      { adId: '1001', agId: '10', agName: 'Eye Exams - General', approval: 'APPROVED',
        headlines: [{ text: '50% Off Frames With Lenses', pinnedField: 'HEADLINE_1' },
          { text: '$99 Complete Pair of Glasses', pinnedField: 'HEADLINE_1' }, { text: 'Walk-Ins Welcome' },
          { text: 'In-House Lens Lab' }],
        descriptions: [{ text: 'Excludes vision plans & some brands. $99 pair: select frames, single vision.', pinnedField: 'DESCRIPTION_1' },
          { text: 'Get your eye exam, then save on frames with lens purchase. See store for details.' }],
        path1: 'Eye-Exams', path2: 'Broadway-114th', labels: ['customers/1/labels/9'] },
      { adId: '2000', agId: '40', agName: 'Contact Lens Exams', approval: 'DISAPPROVED',
        topics: [{ topic: 'Unapproved claim', evidences: [] }],
        headlines: ['Contact Lens Exams & Fittings', 'Book a Contact Lens Exam', 'Daily, Weekly & Monthly Lenses',
          'Bifocal & Multifocal Contacts', 'On-Site Optometrists', '35+ Insurance Plans Accepted',
          'EyeMed & Davis Vision Accepted', 'Eye Exams at Broadway & 114th', "Cohen's Fashion Optical"]
          .map(function (t) { return { text: t }; })
          .concat([{ text: 'Clear & Color Contact Lenses', policySummaryInfo: { approvalStatus: 'DISAPPROVED' } }]),
        descriptions: [{ text: 'Contact lens exams and fittings by on-site optometrists. Daily, biweekly & monthly lenses.' },
          { text: 'At 2933 Broadway at W 114th St. Open Mon-Sat. Book online, call, or walk in.' }],
        path1: 'Contact-Lenses', path2: 'Eye-Exam', labels: [] },
      { adId: '3000', agId: '50', agName: 'Medical Eye Care', approval: 'APPROVED',
        headlines: ['Dry Eye Evaluation & Care', 'Eye Allergy Care', 'On-Site Optometrists'].map(function (t) { return { text: t }; }),
        descriptions: [{ text: 'Save up to $250 on ACUVUE contact lenses this month.' }, { text: 'Book online or walk in Mon-Sat.' }],
        path1: 'Eye-Care', path2: '', labels: [] },
    ],
    assetLabels: [
      { adId: '1000', text: 'Walk-Ins Welcome', label: 'LOW', impressions: 2500 },
      { adId: '1000', text: 'Glasses & Contacts Exams', label: 'LOW', impressions: 2100 },
      { adId: '1000', text: 'On-Site Optometrists', label: 'LOW', impressions: 1500 },
      { adId: '1000', text: 'In-House Lens Lab', label: 'GOOD', impressions: 4000 },
      { adId: '1001', text: '50% Off Frames With Lenses', label: 'LOW', impressions: 3000 },
    ],
    mutateAcceptsMask: 'targetSpend.cpcBidCeilingMicros',
  };
}

function makeEnv(world) {
  const calls = { queries: [], negAdds: [], campaignNegAdds: [], kwPaused: [], adsPaused: [], adsCreated: [], mutates: [], budgets: [],
                  emails: [], logs: [], selected: [] };
  const now = new Date(world.now);
  const FakeDate = function (a) { return arguments.length ? new Date(a) : new Date(now.getTime()); };
  FakeDate.now = function () { return now.getTime(); };
  FakeDate.parse = Date.parse;
  FakeDate.UTC = Date.UTC;
  FakeDate.prototype = Date.prototype;

  let book = world.book;
  const drive = [];
  if (book) drive.push(book);

  const adRows = function () {
    return world.ads.map(function (a) {
      return {
        adGroupAd: {
          ad: { id: a.adId, finalUrls: ['https://www.cohensfashionoptical.com/locations/2933-broadway/'],
                responsiveSearchAd: { headlines: a.headlines, descriptions: a.descriptions, path1: a.path1, path2: a.path2 || undefined } },
          labels: a.labels,
          policySummary: { approvalStatus: a.approval, policyTopicEntries: a.topics || [] },
        },
        adGroup: { id: a.agId, name: a.agName },
        campaign: { name: CAMPAIGN },
      };
    });
  };

  const search = function (q) {
    calls.queries.push(q);
    let rows;
    if (/segments\.date, metrics\.impressions FROM customer/.test(q)) {
      rows = world.launchDaysAgo === null ? [] : [{ segments: { date: fmt(new Date(now.getTime() - world.launchDaysAgo * 864e5), TZ, 'yyyy-MM-dd') },
                                                    metrics: { impressions: '50' } }];
    } else if (/FROM customer/.test(q)) {
      rows = [{ metrics: metrics(world.totals[/DURING (\w+)/.exec(q)[1]]) }];
    } else if (/FROM campaign_criterion/.test(q)) {
      rows = [];
    } else if (/FROM campaign_shared_set/.test(q)) {
      rows = world.negativeLists.filter(function (l) { return l.attached; })
        .map(function (l) { return { sharedSet: { name: l.name }, campaign: { id: '111' } }; });
    } else if (/FROM campaign WHERE/.test(q) && /target_spend/.test(q)) {
      rows = world.campaigns.map(function (c) {
        return { campaign: { id: c.id, name: c.name, resourceName: 'customers/2411341842/campaigns/' + c.id,
                             advertisingChannelType: c.channel, biddingStrategyType: c.strategy,
                             targetSpend: c.ceiling ? { cpcBidCeilingMicros: String(c.ceiling * 1e6) } : undefined },
                 campaignBudget: { amountMicros: String(c.budget * 1e6) } };
      });
    } else if (/FROM campaign WHERE/.test(q) && /maximize_conversions/.test(q)) {
      rows = world.campaigns.map(function (c) { return { campaign: { id: c.id } }; });
    } else if (/FROM campaign WHERE/.test(q)) {
      rows = world.campaigns.map(function (c) { return { campaign: { id: c.id }, metrics: metrics(c.d7) }; });
    } else if (/FROM ad_group_criterion/.test(q)) {
      rows = world.keywords.map(function (k) {
        return { adGroupCriterion: { criterionId: k.id, keyword: { text: k.text, matchType: k.match }, status: k.status },
                 adGroup: { id: k.agId, name: k.agName, status: k.agStatus }, campaign: { name: CAMPAIGN } };
      });
    } else if (/FROM label/.test(q)) {
      rows = Object.keys(world.labels).map(function (rn) { return { label: { resourceName: rn, name: world.labels[rn] } }; });
    } else if (/FROM ad_group_ad_asset_view/.test(q)) {
      rows = world.assetLabels.map(function (x) {
        return { adGroupAd: { ad: { id: x.adId } }, asset: { textAsset: { text: x.text } },
                 adGroupAdAssetView: { performanceLabel: x.label }, metrics: metrics({ impressions: x.impressions }) };
      });
    } else if (/FROM ad_group_ad WHERE/.test(q)) {
      rows = adRows();
    } else if (/FROM search_term_view/.test(q)) {
      rows = world.searchTerms.map(function (t) {
        return { searchTermView: { searchTerm: t.term, status: t.status }, adGroup: { name: t.ag }, metrics: metrics(t) };
      });
    } else if (/FROM shared_criterion/.test(q)) {
      rows = world.sharedNegatives.map(function (t) { return { sharedCriterion: { keyword: { text: t } } }; });
    } else if (/FROM keyword_view/.test(q)) {
      rows = world.keywordMetrics.map(function (k) {
        return { adGroupCriterion: { criterionId: k.id, keyword: { text: k.text, matchType: k.match } },
                 adGroup: { id: k.agId, name: k.agName }, campaign: { name: CAMPAIGN }, metrics: metrics(k) };
      });
    } else {
      throw new Error('unmocked query: ' + q);
    }
    return iter(rows);
  };

  const builder = function (agId) {
    const spec = { agId: agId, labels: [] };
    const b = {
      withHeadlines: function (h) { spec.headlines = h; return b; },
      withDescriptions: function (d) { spec.descriptions = d; return b; },
      withFinalUrl: function (u) { spec.finalUrl = u; return b; },
      withPath1: function (p) { spec.path1 = p; return b; },
      withPath2: function (p) { spec.path2 = p; return b; },
      build: function () {
        calls.adsCreated.push(spec);
        return { isSuccessful: function () { return true; }, getErrors: function () { return []; },
                 getResult: function () { return { applyLabel: function (l) { spec.labels.push(l); } }; } };
      },
    };
    return b;
  };

  const AdsApp = {
    search: search,
    getExecutionInfo: function () {
      return { isPreview: function () { return world.preview; }, getRemainingTime: function () { return 1700; } };
    },
    currentAccount: function () {
      return { getTimeZone: function () { return TZ; }, getCustomerId: function () { return ACCOUNT; } };
    },
    negativeKeywordLists: function () {
      return { get: function () {
        return iter(world.negativeLists.map(function (l) {
          return { getName: function () { return l.name; },
                   addNegativeKeyword: function (t) { calls.negAdds.push({ list: l.name, text: t }); } };
        }));
      } };
    },
    campaigns: function () {
      return { withIds: function (ids) { return { get: function () {
        return iter(ids.map(function (id) {
          return { createNegativeKeyword: function (t) { calls.campaignNegAdds.push({ id: id, text: t }); },
                   getBudget: function () { return { setAmount: function (a) { calls.budgets.push({ id: String(id), amount: a }); } }; } };
        }));
      } }; } };
    },
    keywords: function () {
      return { withIds: function (ids) { return { get: function () {
        return iter(ids.map(function (pair) { return { pause: function () { calls.kwPaused.push(String(pair[1])); } }; }));
      } }; } };
    },
    ads: function () {
      return { withIds: function (ids) { return { get: function () {
        return iter(ids.map(function (pair) { return { pause: function () { calls.adsPaused.push(String(pair[1])); } }; }));
      } }; } };
    },
    adGroups: function () {
      return { withIds: function (ids) { return { get: function () {
        return iter(ids.map(function (id) {
          return { newAd: function () { return { responsiveSearchAdBuilder: function () { return builder(String(id)); } }; } };
        }));
      } }; } };
    },
    mutate: function (op) {
      calls.mutates.push(op);
      const ok = op.campaignOperation.updateMask === world.mutateAcceptsMask;
      return { isSuccessful: function () { return ok; }, getErrorMessages: function () { return ok ? [] : ['FIELD_MASK_ERROR']; } };
    },
  };

  const AdsManagerApp = {
    accounts: function () { return { withIds: function (ids) { return { get: function () {
      calls.managerIds = ids;
      return iter([{ getCustomerId: function () { return ACCOUNT; } }]);
    } }; } }; },
    select: function (acc) { calls.selected.push(acc.getCustomerId()); },
  };

  const SpreadsheetApp = {
    create: function (name) { book = makeBook(name); drive.push(book); calls.createdBook = book; return book; },
    openById: function (id) { return drive.filter(function (b) { return b.id === id; })[0]; },
    newDataValidation: function () {
      const v = { requireValueInList: function () { return v; }, build: function () { return {}; } };
      return v;
    },
  };
  const DriveApp = {
    getFilesByName: function (name) {
      return iter(drive.filter(function (b) { return b.name === name; })
        .map(function (b) { return { getId: function () { return b.id; }, isTrashed: function () { return false; } }; }));
    },
  };

  const context = vm.createContext({
    Date: FakeDate, Math: Math, JSON: JSON, Number: Number, String: String, RegExp: RegExp, Object: Object,
    Array: Array, Error: Error, isFinite: isFinite,
    AdsApp: AdsApp,
    AdsManagerApp: world.manager ? AdsManagerApp : undefined,
    SpreadsheetApp: SpreadsheetApp,
    DriveApp: DriveApp,
    MailApp: { sendEmail: function (to, subject, body) { calls.emails.push({ to: to, subject: subject, body: body }); } },
    Utilities: { formatDate: fmt },
    Logger: { log: function (s) { calls.logs.push(String(s)); } },
  });
  if (!world.manager) delete context.AdsManagerApp;
  vm.runInContext(SCRIPT, context, { filename: 'google_ads_script.js' });
  return {
    calls: calls,
    run: function () { context.main(); return calls; },
    book: function () { return book; },
  };
}

// A sheet as it looks after a first run, with the user's settings and an earlier log.
function existingBook(world) {
  const b = makeBook('Google Ads Autopilot log (260-160-7462)');
  b.sheets[0].setName('Settings');
  b.sheets[0].data = [['Setting', 'Value', 'What it does'], ['Mode', world.settings.mode, ''],
    ['Email report to', world.settings.email, ''], ['Pause everything', world.settings.paused, '']];
  const log = b.insertSheet('Log');
  log.data = [['Time', 'Account', 'Action', 'Target', 'Detail', 'Result']].concat(world.history);
  b.insertSheet('Latest report');
  return b;
}

function recent(daysAgo, now) { return new Date(new Date(now).getTime() - daysAgo * 864e5); }

// ---------------------------------------------------------------- tests
const tests = [];
function test(name, fn) { tests.push({ name: name, fn: fn }); }

function liveWorld() {
  const w = baseWorld();
  // 20 negatives already added this week, and 1 headline swap on the General ad this month.
  for (let i = 0; i < 20; i++) w.history.push([recent(2, w.now), ACCOUNT, 'add_negative', 'x' + i, 'Add phrase negative', 'done']);
  w.history.push([recent(40, w.now), ACCOUNT, 'add_negative', 'old', 'Add phrase negative', 'done']);   // outside the week
  w.history.push([recent(10, w.now), ACCOUNT, 'replace_headline', GENERAL_KEY,
    'Replace ... swaps Low-rated "Book Your Exam Online" -> "Glasses & Contacts Exams". The old ad is paused.', 'done']);
  w.book = existingBook(w);
  return w;
}

test('live run makes exactly the allowed changes', function () {
  const w = liveWorld();
  const env = makeEnv(w);
  const c = env.run();
  const report = c.emails[0].body;

  // negatives: weekly cap 25 with 20 used -> 5, most expensive first; conflicts/conversions/existing skipped
  assert.deepStrictEqual(c.negAdds.map(function (a) { return a.text; }),
    ['"brooklyn"', '"part time"', '"bronx"', '"hoboken"', '"soho"']);
  assert.ok(c.negAdds.every(function (a) { return a.list === 'CFO228 negatives'; }));
  assert.ok(/Not adding "walgreens".*would block your keyword "walgreens eye exam"/.test(report), 'walgreens conflict noted');
  assert.ok(/Not adding "training".*"eye exam training center" containing it converted/.test(report), 'converted term protected');
  assert.ok(/2 more irrelevant phrase\(s\) wait for next week \(limit 25\/week\): tribeca, chelsea/.test(report));
  assert.ok(!/"queens"/.test(c.negAdds.map(function (a) { return a.text; }).join()), 'existing negative not re-added');
  assert.ok(/"eye exam cost": 5 clicks, \$25.00/.test(report), 'unmatched term summed across ad groups for review');
  assert.ok(!/harlem nj/.test(report), 'excluded search term ignored');

  // keywords are never paused automatically (no reliable conversions); weak ones are proposed
  assert.deepStrictEqual(c.kwPaused, []);
  assert.ok(/NEEDS YOUR APPROVAL[\s\S]*Pause the keyword "eye exam" \[phrase\] in Eye Exams - General: \$52.10, 18 clicks, CTR 1.5%/.test(report));
  assert.ok(/Pause the keyword "dmv eye test".*CTR 1.8%.*last enabled keyword in its ad group/.test(report));
  assert.ok(!/Pause the keyword "optometrist"/.test(report), 'under $40 is not proposed');
  assert.ok(!/Pause the keyword "eye doctor"/.test(report), 'healthy CTR is not proposed');
  assert.ok(/WHERE THE MONEY WENT[\s\S]*"dmv eye test" \[phrase\] in DMV Vision Test: \$60.00, 20 clicks, CTR 1.8%, avg CPC \$3.00 \(31% of spend\)/.test(report));
  assert.deepStrictEqual(c.budgets, [], 'budget at the cap is left alone');

  // ended/unapproved offer (ACUVUE) -> ad paused; disapproved headline swapped; weak headline swapped
  assert.ok(c.adsPaused.indexOf('3000') >= 0, 'ACUVUE ad paused');
  assert.strictEqual(c.adsCreated.length, 2);
  const contact = c.adsCreated.filter(function (a) { return a.agId === '40'; })[0];
  // the ad group's own unused approved headlines come first, then store-level ones
  assert.ok(contact.headlines.indexOf('Book Your Exam Online') >= 0, "ad group's own approved headline swapped in");
  assert.ok(contact.headlines.indexOf('Clear & Color Contact Lenses') < 0);
  const general = c.adsCreated.filter(function (a) { return a.agId === '10'; })[0];
  assert.ok(general.headlines.indexOf('Morningside Heights Optometry') >= 0);
  assert.ok(general.headlines.indexOf('Walk-Ins Welcome') < 0, 'highest-impression Low headline replaced');
  assert.strictEqual(general.finalUrl, 'https://www.cohensfashionoptical.com/locations/2933-broadway/');
  assert.strictEqual(general.path1, 'Eye-Exams');
  assert.ok(/Glasses & Contacts Exams".*No unused approved headline/.test(report), 'leftover Low headline goes to approval');
  assert.ok(/Kept the Low-rated headline "50% Off Frames With Lenses".*pinned/.test(report), 'pinned offer headline kept');
  assert.ok(c.adsPaused.indexOf('1000') >= 0 && c.adsPaused.indexOf('2000') >= 0, 'old ads paused');
  assert.ok(c.adsPaused.indexOf('1001') < 0, 'running offer ad left alone');

  // max CPC: 57% of budget spent, 40% lost to rank -> +$1, with the field-mask fallback
  assert.strictEqual(c.mutates.length, 2);
  assert.strictEqual(c.mutates[1].campaignOperation.update.targetSpend.cpcBidCeilingMicros, '8000000');
  assert.ok(/max CPC limit of "CFO 2933 Bway \| Search \| Eye Exams" from \$7.00 to \$8.00/.test(report));

  // nothing conversion-based is proposed
  assert.ok(!/Maximize conversions|target cost per conversion|0 conversions recorded/.test(report));

  // log + email
  const log = env.book().getSheetByName('Log').data;
  assert.strictEqual(log.length, 1 + 22 + 9, 'header + old rows + 9 new changes');
  assert.ok(log.slice(23).every(function (r) { return r[5] === 'done'; }));
  assert.strictEqual(c.emails.length, 1);
  assert.strictEqual(c.emails[0].to, 'owner@example.com');
  assert.ok(/^Google Ads Wed Dec 9, 2026: 9 changes, \d+ for you$/.test(c.emails[0].subject), c.emails[0].subject);
  assert.ok(/day 10\)/.test(report) && /Last 7 days: \$200.00 of \$280.00 budget \(71%\), 50 clicks, CTR 5.6%/.test(report));
  assert.ok(/Yesterday: \$38.00 \(hard limit \$80.00\/day\)/.test(report));
  assert.ok(env.book().getSheetByName('Latest report').data.length > 10);
  assert.deepStrictEqual(c.selected, [ACCOUNT]);
});

test('report-only changes nothing and says what it would do', function () {
  const w = liveWorld();
  w.settings.mode = 'report-only';
  w.book = existingBook(w);
  const env = makeEnv(w);
  const c = env.run();
  assert.strictEqual(c.negAdds.length + c.kwPaused.length + c.adsPaused.length + c.adsCreated.length + c.mutates.length, 0);
  assert.strictEqual(env.book().getSheetByName('Log').data.length, 23, 'nothing logged');
  const e = c.emails[0];
  if (process.env.SHOW_REPORT) console.log('\nSubject: ' + e.subject + '\n\n' + e.body + '\n');
  assert.ok(/^Google Ads \(report-only\) .*: 9 proposed changes/.test(e.subject), e.subject);
  assert.ok(/CHANGES IT WOULD MAKE/.test(e.body) && /Mode: REPORT-ONLY/.test(e.body));
  assert.strictEqual((e.body.match(/Add phrase negative/g) || []).length, 5, 'weekly cap applies in report-only too');
});

test('preview simulates but writes no log and sends no email', function () {
  const w = liveWorld();
  w.preview = true;
  const env = makeEnv(w);
  const c = env.run();
  assert.strictEqual(c.emails.length, 0);
  assert.strictEqual(env.book().getSheetByName('Log').data.length, 23);
  assert.ok(c.logs.some(function (l) { return /PREVIEW: nothing was written/.test(l); }));
  assert.ok(c.logs.some(function (l) { return /CHANGES MADE/.test(l); }));
});

test('first run creates the sheet in report-only mode and asks for an email', function () {
  const w = baseWorld();
  w.book = null;
  const env = makeEnv(w);
  const c = env.run();
  const b = c.createdBook;
  assert.ok(b, 'sheet created');
  assert.deepStrictEqual(b.sheets.map(function (s) { return s.name; }), ['Settings', 'Log', 'Latest report']);
  assert.strictEqual(b.getSheetByName('Settings').data[1][1], 'report-only');
  assert.strictEqual(c.negAdds.length + c.kwPaused.length + c.mutates.length, 0);
  assert.strictEqual(c.emails.length, 0);
  assert.ok(c.logs.some(function (l) { return /add your address under "Email report to"/.test(l); }));
});

test('pause switch stops everything', function () {
  const w = liveWorld();
  w.settings.paused = 'yes';
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  assert.strictEqual(c.queries.length, 0);
  assert.strictEqual(c.emails.length, 0);
});

test('works with no conversions at all: nothing relies on them', function () {
  const w = liveWorld();
  w.totals.LAST_30_DAYS.conv = 0;
  w.totals.LAST_7_DAYS.conv = 0;
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  const body = c.emails[0].body;
  assert.deepStrictEqual(c.kwPaused, []);
  assert.ok(!/conversion tracking may not be working|0 conversions recorded/.test(body));
  assert.ok(!/tracked conversions/.test(body.split('WHERE THE MONEY WENT')[0]), 'no conversion figures when there are none');
  assert.strictEqual(c.negAdds.length, 5, 'negatives still run');
});

test('budget above the cap is set back to $40, even in report-only mode', function () {
  const w = liveWorld();
  w.settings.mode = 'report-only';
  w.campaigns[0].budget = 75;
  w.totals.YESTERDAY.cost = 95;
  w.book = existingBook(w);
  const env = makeEnv(w);
  const c = env.run();
  assert.deepStrictEqual(c.budgets, [{ id: '111', amount: 40 }]);
  const body = c.emails[0].body;
  assert.ok(/ALERTS[\s\S]*Done \(the budget cap applies in every mode\): Set the daily budget of "CFO 2933 Bway \| Search \| Eye Exams" back from \$75.00 to \$40.00/.test(body));
  assert.ok(/Yesterday's spend was \$95.00, over the \$80.00 daily limit/.test(body));
  const log = env.book().getSheetByName('Log').data;
  assert.deepStrictEqual(log[log.length - 1].slice(2, 4).concat(log[log.length - 1][5]), ['budget_cap', CAMPAIGN, 'done']);
  assert.strictEqual(c.negAdds.length + c.mutates.length + c.adsCreated.length, 0, 'everything else stays report-only');
  assert.ok(/Last 7 days: \$200.00 of \$280.00 budget/.test(body), 'budget figures use the corrected $40');
});

test('after day 14, a non-Monday runs only the daily checks', function () {
  const w = liveWorld();
  w.launchDaysAgo = 25;   // Wednesday, day 26
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  assert.ok(!c.queries.some(function (q) { return /search_term_view|keyword_view|asset_view/.test(q); }));
  assert.strictEqual(c.negAdds.length + c.kwPaused.length + c.mutates.length, 0);
  assert.ok(c.adsPaused.indexOf('3000') >= 0, 'offer check still runs daily');
  assert.ok(/Not a review day/.test(c.emails[0].body));
});

test('Monday after day 14: reach and competitor-test proposals, monthly summary', function () {
  const w = liveWorld();
  w.now = '2026-12-07T13:00:00Z';   // Monday Dec 7 (first Monday of the month)
  w.launchDaysAgo = 25;
  w.history = [];
  w.book = existingBook(w);
  const body = makeEnv(w).run().emails[0].body;
  assert.ok(/Reach: spent 86% of budget/.test(body) === false, 'no reach proposal at 86%');
  assert.ok(/Enable the paused ad group "Competitor Test \(PAUSED - week 3\+\)"\?.*"lenscrafters", "warby parker", "warby"/.test(body));
  assert.ok(/Last month: \$1,000.00, 240 clicks, CTR 5.1%, avg CPC \$4.17, 20 tracked conversions \(calls; website bookings are not tracked\)/.test(body));
});

test('underspend proposes widening the radius', function () {
  const w = liveWorld();
  w.now = '2026-12-07T13:00:00Z';
  w.launchDaysAgo = 25;
  w.totals.LAST_14_DAYS.cost = 300;
  w.book = existingBook(w);
  const body = makeEnv(w).run().emails[0].body;
  assert.ok(/Reach: spent 54% of budget over the last 14 days.*Widen the location radius from 1.5 km/.test(body));
});

test('not live yet: daily checks only, no review', function () {
  const w = liveWorld();
  w.launchDaysAgo = null;
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  assert.ok(!c.queries.some(function (q) { return /search_term_view/.test(q); }));
  assert.ok(/campaign is not live yet/.test(c.emails[0].body));
});

test('budget cap in live mode is a normal change', function () {
  const w = liveWorld();
  w.campaigns[0].budget = 50;
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  assert.deepStrictEqual(c.budgets, [{ id: '111', amount: 40 }]);
  assert.ok(/CHANGES MADE[\s\S]*Set the daily budget .* back from \$50.00 to \$40.00/.test(c.emails[0].body));
});

test('runs inside the client account too', function () {
  const w = liveWorld();
  w.manager = false;
  w.book = existingBook(w);
  const c = makeEnv(w).run();
  assert.strictEqual(c.negAdds.length, 5);
});

test('offer match patterns behave the same in JavaScript', function () {
  const cfg = JSON.parse(/const CONFIG = (\{[\s\S]*?\n\});/.exec(SCRIPT)[1]);
  const offers = cfg.accounts[0].offers;
  const re = function (name) { return new RegExp(offers.filter(function (o) { return o.name === name; })[0].match, 'i'); };
  assert.ok(re('$99 complete pair of glasses').test('$99 Complete Pair of Glasses'));
  assert.ok(re('50% off frames with lens purchase').test('50% Off Frames With Lenses'));
  assert.ok(re('Save up to $250 on ACUVUE contact lenses').test('ACUVUE'));
  assert.ok(!re('BOGO 50% off eyeglasses').test('Same-Day Glasses Available'));
});

let failed = 0;
tests.forEach(function (t) {
  try { t.fn(); console.log('ok   ' + t.name); }
  catch (e) { failed++; console.log('FAIL ' + t.name + '\n     ' + (e.stack || e).toString().split('\n').slice(0, 3).join('\n     ')); }
});
console.log(failed ? failed + ' failed' : 'all ' + tests.length + ' passed');
process.exit(failed ? 1 : 0);
