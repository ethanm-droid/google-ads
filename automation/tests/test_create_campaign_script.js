// Offline test of automation/build/create_campaign_script.js (the one-time builder for the website path)
// against a simulated Google Ads account. It checks the script's logic, not Google's real API:
// the first real run should still be a Preview in Google Ads.
//
//   python3 tools/build_setup_script.py && node automation/tests/test_create_campaign_script.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT = fs.readFileSync(path.join(ROOT, 'automation', 'build', 'create_campaign_script.js'), 'utf8');
const CSV = fs.readFileSync(path.join(ROOT, 'campaigns', 'cfo-2933-broadway', 'build', 'editor_import.csv'), 'utf8')
  .replace(/^﻿/, '');
const ACCOUNT = '241-134-1842';
const CAMPAIGN = 'CFO 2933 Bway | Search | Eye Exams';
const OFFER_LABEL = 'Offer: Frames 50% + $99 pair';

// ---------------------------------------------------------------- the CSV, read independently of the generator
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') q = false; else field += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.map(function (r) { const o = {}; head.forEach(function (h, i) { o[h] = r[i] || ''; }); return o; });
}
const CSV_ROWS = parseCsv(CSV);
const CSV_ADS = CSV_ROWS.filter(function (r) { return r['Ad type']; });

// ---------------------------------------------------------------- simulated account
function iter(items) {
  let i = 0;
  return { hasNext: function () { return i < items.length; }, next: function () { return items[i++]; } };
}

function kwFromText(t) {
  if (/^".*"$/.test(t)) return { text: t.slice(1, -1), match: 'PHRASE' };
  if (/^\[.*\]$/.test(t)) return { text: t.slice(1, -1), match: 'EXACT' };
  return { text: t, match: 'BROAD' };
}
function kwText(k) { return k.match === 'PHRASE' ? '"' + k.text + '"' : k.match === 'EXACT' ? '[' + k.text + ']' : k.text; }

let nextId = 1000;

function world(opts) {
  opts = opts || {};
  return {
    manager: opts.manager !== false,
    managerHasAccount: opts.managerHasAccount !== false,
    currentAccount: opts.currentAccount || ACCOUNT,
    preview: !!opts.preview,
    previewNoResult: !!opts.previewNoResult,
    failAdsIn: opts.failAdsIn || null,
    labels: opts.labels || [],
    campaigns: opts.campaigns || [{ name: CAMPAIGN, status: 'PAUSED', adGroups: [wizardGroup('Ad group 1')] }],
  };
}

function wizardGroup(name) {
  return {
    name: name, status: 'ENABLED', keywords: [], negatives: [],
    ads: [{ id: nextId++, type: 'RESPONSIVE_SEARCH_AD', status: 'ENABLED', labels: [],
            headlines: [{ text: 'Eye Exams Near 825 Broadway' }, { text: 'AI Written Headline' }, { text: 'Visit Us Today' }],
            descriptions: [{ text: 'Written by the wizard.' }, { text: 'Also by the wizard.' }] }],
  };
}

function makeEnv(w) {
  const logs = [];
  const calls = { selected: [], labelsCreated: [], builtAdGroups: 0, builtKeywords: 0, negatives: 0, builtAds: 0 };

  function keywordObj(k) {
    return {
      getText: function () { return kwText(k); },
      getMatchType: function () { return k.match; },
      isEnabled: function () { return k.status !== 'PAUSED'; },
      pause: function () { k.status = 'PAUSED'; },
    };
  }
  function adObj(a) {
    return {
      getId: function () { return a.id; },
      getType: function () { return a.type; },
      isEnabled: function () { return a.status === 'ENABLED'; },
      pause: function () { a.status = 'PAUSED'; },
      asType: function () {
        return { responsiveSearchAd: function () {
          if (a.type !== 'RESPONSIVE_SEARCH_AD') throw new Error('not an RSA');
          return { getHeadlines: function () { return a.headlines.map(function (h) { return { text: h.text, pinning: h.pinning || null }; }); } };
        } };
      },
      applyLabel: function (l) {
        if (w.labels.indexOf(l) < 0) throw new Error('label does not exist: ' + l);
        a.labels.push(l);
      },
    };
  }
  function op(ok, result, errors) {
    return {
      isSuccessful: function () { return ok; },
      getErrors: function () { return errors || []; },
      getResult: function () { return ok ? result : null; },
    };
  }
  function groupObj(g) {
    return {
      getName: function () { return g.name; },
      isEnabled: function () { return g.status === 'ENABLED'; },
      pause: function () { g.status = 'PAUSED'; },
      keywords: function () { return { get: function () { return iter(g.keywords.map(keywordObj)); } }; },
      negativeKeywords: function () {
        return { get: function () {
          return iter(g.negatives.map(function (n) {
            return { getText: function () { return kwText(n); }, getMatchType: function () { return n.match; } };
          }));
        } };
      },
      ads: function () { return { get: function () { return iter(g.ads.map(adObj)); } }; },
      newKeywordBuilder: function () {
        let text = null;
        const b = {
          withText: function (t) { text = t; return b; },
          build: function () {
            const k = kwFromText(text);
            k.status = 'ENABLED';
            g.keywords.push(k);
            calls.builtKeywords++;
            return op(true, keywordObj(k));
          },
        };
        return b;
      },
      createNegativeKeyword: function (t) {
        const n = kwFromText(t);
        assert.notStrictEqual(n.match, 'BROAD', 'negatives must carry a match type');
        g.negatives.push(n);
        calls.negatives++;
      },
      newAd: function () {
        return { responsiveSearchAdBuilder: function () {
          const spec = {};
          const b = {
            withHeadlines: function (h) { spec.headlines = h; return b; },
            withDescriptions: function (d) { spec.descriptions = d; return b; },
            withFinalUrl: function (u) { spec.finalUrl = u; return b; },
            withPath1: function (p) { spec.path1 = p; return b; },
            withPath2: function (p) { spec.path2 = p; return b; },
            build: function () {
              if (w.failAdsIn === g.name) return op(false, null, ['POLICY_FINDING']);
              spec.headlines.concat(spec.descriptions).forEach(function (x) {
                assert.strictEqual(typeof x, 'object', 'assets are objects');
                assert.ok(x.text, 'asset has text');
                if ('pinning' in x) assert.ok(/^(HEADLINE|DESCRIPTION)_[123]$/.test(x.pinning), 'valid pin ' + x.pinning);
              });
              const a = { id: nextId++, type: 'RESPONSIVE_SEARCH_AD', status: 'ENABLED', labels: [],
                          headlines: spec.headlines, descriptions: spec.descriptions,
                          finalUrl: spec.finalUrl, path1: spec.path1, path2: spec.path2 };
              g.ads.push(a);
              calls.builtAds++;
              return op(true, w.previewNoResult ? null : adObj(a));
            },
          };
          return b;
        } };
      },
    };
  }
  function campaignObj(c) {
    return {
      getName: function () { return c.name; },
      isEnabled: function () { return c.status === 'ENABLED'; },
      isRemoved: function () { return c.status === 'REMOVED'; },
      adGroups: function () { return { get: function () { return iter(c.adGroups.map(groupObj)); } }; },
      newAdGroupBuilder: function () {
        const spec = { status: 'ENABLED' };
        const b = {
          withName: function (n) { spec.name = n; return b; },
          withStatus: function (s) { assert.ok(s === 'ENABLED' || s === 'PAUSED'); spec.status = s; return b; },
          build: function () {
            const g = { name: spec.name, status: spec.status, keywords: [], negatives: [], ads: [] };
            c.adGroups.push(g);
            calls.builtAdGroups++;
            return op(true, w.previewNoResult ? null : groupObj(g));
          },
        };
        return b;
      },
    };
  }

  const AdsApp = {
    getExecutionInfo: function () { return { isPreview: function () { return w.preview; } }; },
    currentAccount: function () { return { getCustomerId: function () { return w.currentAccount; } }; },
    campaigns: function () { return { get: function () { return iter(w.campaigns.map(campaignObj)); } }; },
    labels: function () {
      return { get: function () { return iter(w.labels.map(function (l) { return { getName: function () { return l; } }; })); } };
    },
    createLabel: function (name) { w.labels.push(name); calls.labelsCreated.push(name); },
  };
  const AdsManagerApp = {
    accounts: function () { return { withIds: function (ids) { return { get: function () {
      calls.managerIds = ids;
      return iter(w.managerHasAccount ? [{ getCustomerId: function () { return ACCOUNT; } }] : []);
    } }; } }; },
    select: function (acc) { calls.selected.push(acc.getCustomerId()); },
  };
  const context = vm.createContext({
    JSON: JSON, Object: Object, Array: Array, String: String, Number: Number, Error: Error, Math: Math,
    AdsApp: AdsApp,
    Logger: { log: function (s) { logs.push(String(s)); } },
  });
  if (w.manager) context.AdsManagerApp = AdsManagerApp;
  vm.runInContext(SCRIPT, context, { filename: 'create_campaign_script.js' });
  return {
    run: function () { context.main(); return { calls: calls, log: logs.join('\n') }; },
  };
}

function campaignOf(w) { return w.campaigns.filter(function (c) { return c.name === CAMPAIGN; })[0]; }
function ours(w) { return campaignOf(w).adGroups.filter(function (g) { return g.name !== 'Ad group 1'; }); }
function sum(gs, f) { return gs.reduce(function (s, g) { return s + f(g); }, 0); }

// ---------------------------------------------------------------- tests
const tests = [];
function test(name, fn) { tests.push({ name: name, fn: fn }); }

test('fresh run builds the whole plan and pauses the wizard ad group', function () {
  const w = world();
  const r = makeEnv(w).run();
  const gs = ours(w);
  assert.deepStrictEqual(r.calls.selected, [ACCOUNT]);
  assert.strictEqual(gs.length, 8);
  assert.strictEqual(sum(gs, function (g) { return g.keywords.length; }), 134);
  assert.strictEqual(sum(gs, function (g) { return g.keywords.filter(function (k) { return k.match === 'PHRASE'; }).length; }), 123);
  assert.strictEqual(sum(gs, function (g) { return g.keywords.filter(function (k) { return k.match === 'EXACT'; }).length; }), 11);
  assert.strictEqual(sum(gs, function (g) { return g.negatives.length; }), 71);
  assert.ok(gs.every(function (g) { return g.negatives.every(function (n) { return n.match === 'PHRASE'; }); }));
  assert.strictEqual(sum(gs, function (g) { return g.ads.length; }), 9);
  const paused = gs.filter(function (g) { return g.status === 'PAUSED'; }).map(function (g) { return g.name; });
  assert.deepStrictEqual(paused, ['Competitor Test (PAUSED - week 3+)']);
  assert.strictEqual(campaignOf(w).adGroups.filter(function (g) { return g.name === 'Ad group 1'; })[0].status, 'PAUSED');
  assert.strictEqual(campaignOf(w).status, 'PAUSED', 'campaign untouched');
  assert.deepStrictEqual(r.calls.labelsCreated, [OFFER_LABEL]);
  const labelled = [].concat.apply([], gs.map(function (g) { return g.ads; })).filter(function (a) { return a.labels.length; });
  assert.strictEqual(labelled.length, 1);
  assert.strictEqual(labelled[0].headlines[0].text, '50% Off Frames With Lenses');
  assert.ok(/Ad groups: 8 /.test(r.log) && /Keywords: 134/.test(r.log) && /negative keywords: 71/.test(r.log) && /Ads: 9/.test(r.log));
  assert.ok(/PAUSE\n  - ad group "Ad group 1"/.test(r.log));
  assert.ok(!/ERRORS/.test(r.log), r.log);
  assert.ok(/NEXT: LAUNCH.md Step 5/.test(r.log));
});

test('a second run creates nothing', function () {
  const w = world();
  makeEnv(w).run();
  const r = makeEnv(w).run();
  assert.strictEqual(r.calls.builtAdGroups + r.calls.builtKeywords + r.calls.negatives + r.calls.builtAds, 0);
  assert.strictEqual(r.calls.labelsCreated.length, 0);
  assert.ok(/Ad groups: 0\n  Keywords: 0\n  Ad-group negative keywords: 0\n  Ads: 0\n  Labels: 0/.test(r.log), r.log);
  assert.ok(/ALREADY THERE[\s\S]*Ad groups: 8, keywords: 134, negatives: 71, ads: 9, labels: 1/.test(r.log), r.log);
  assert.ok(!/PAUSE\n/.test(r.log) && !/ERRORS/.test(r.log), r.log);
});

test('an enabled campaign stops the script before any change', function () {
  const w = world({ campaigns: [{ name: CAMPAIGN, status: 'ENABLED', adGroups: [wizardGroup('Ad group 1')] }] });
  const r = makeEnv(w).run();
  assert.ok(/STOPPED: .*switched on\. Pause the campaign first/.test(r.log), r.log);
  assert.strictEqual(r.calls.builtAdGroups, 0);
  assert.strictEqual(campaignOf(w).adGroups[0].status, 'ENABLED');
  assert.ok(/Nothing was changed/.test(r.log));
});

test('a missing campaign stops the script', function () {
  const w = world({ campaigns: [{ name: 'Some other campaign', status: 'PAUSED', adGroups: [] }] });
  const r = makeEnv(w).run();
  assert.ok(/STOPPED: There is no campaign named "CFO 2933 Bway \| Search \| Eye Exams"/.test(r.log), r.log);
  assert.strictEqual(r.calls.builtAdGroups, 0);
});

test('two campaigns with the name stop the script', function () {
  const w = world({ campaigns: [{ name: CAMPAIGN, status: 'PAUSED', adGroups: [] }, { name: CAMPAIGN, status: 'PAUSED', adGroups: [] }] });
  const r = makeEnv(w).run();
  assert.ok(/STOPPED: More than one campaign/.test(r.log), r.log);
});

test("wizard ad group named like ours: keeps it, pauses the wizard's ad and broad keyword", function () {
  const g = wizardGroup('Eye Exams - General');
  g.keywords.push({ text: 'eye exam', match: 'BROAD', status: 'ENABLED' });
  g.keywords.push({ text: 'optometrist 10025', match: 'PHRASE', status: 'ENABLED' });
  g.keywords.push({ text: 'eye exam near me', match: 'EXACT', status: 'ENABLED' });   // already in the plan
  const w = world({ campaigns: [{ name: CAMPAIGN, status: 'PAUSED', adGroups: [g] }] });
  const r = makeEnv(w).run();
  assert.strictEqual(g.status, 'ENABLED');
  assert.strictEqual(g.ads.length, 3);
  assert.strictEqual(g.ads[0].status, 'PAUSED', "wizard's ad paused");
  assert.ok(g.ads.slice(1).every(function (a) { return a.status === 'ENABLED'; }));
  assert.strictEqual(g.keywords.filter(function (k) { return k.match === 'BROAD'; })[0].status, 'PAUSED');
  // the plan has it as both Exact and Phrase: the existing Exact one is kept, only the Phrase one is added
  assert.strictEqual(g.keywords.filter(function (k) { return k.text === 'eye exam near me' && k.match === 'EXACT'; }).length, 1, 'no duplicate');
  assert.strictEqual(g.keywords.filter(function (k) { return k.text === 'eye exam near me' && k.match === 'PHRASE'; }).length, 1);
  assert.ok(/ad "Eye Exams Near 825 Broadway" in "Eye Exams - General" \(not part of the plan\)/.test(r.log), r.log);
  assert.ok(/broad match keyword eye exam in "Eye Exams - General"/.test(r.log));
  assert.ok(/CHECK BY HAND\n  - Keyword "optometrist 10025"/.test(r.log), r.log);
  assert.ok(/ALREADY THERE[\s\S]*Ad groups: 1, keywords: 1,/.test(r.log), r.log);
});

test('pin positions match the CSV for every ad', function () {
  const w = world();
  makeEnv(w).run();
  const built = [].concat.apply([], ours(w).map(function (g) { return g.ads.map(function (a) { return { g: g.name, a: a }; }); }));
  assert.strictEqual(built.length, CSV_ADS.length);
  CSV_ADS.forEach(function (row, i) {
    const a = built[i].a;
    assert.strictEqual(built[i].g, row['Ad group']);
    for (let n = 1; n <= 15; n++) {
      const text = row['Headline ' + n];
      if (!text) { assert.ok(!a.headlines[n - 1]); continue; }
      const pos = row['Headline ' + n + ' position'];
      assert.strictEqual(a.headlines[n - 1].text, text);
      assert.strictEqual(a.headlines[n - 1].pinning, pos ? 'HEADLINE_' + pos : undefined, row['Ad group'] + ' headline ' + n);
    }
    for (let n = 1; n <= 4; n++) {
      const text = row['Description ' + n];
      if (!text) continue;
      const pos = row['Description ' + n + ' position'];
      assert.strictEqual(a.descriptions[n - 1].text, text);
      assert.strictEqual(a.descriptions[n - 1].pinning, pos ? 'DESCRIPTION_' + pos : undefined);
    }
    assert.strictEqual(a.finalUrl, row['Final URL']);
    assert.ok(/2933-broadway/.test(a.finalUrl));
    assert.strictEqual(a.path1, row['Path 1']);
    assert.strictEqual(a.path2, row['Path 2']);
  });
  const offer = built.filter(function (b) { return b.a.labels.length; })[0].a;
  assert.strictEqual(offer.headlines.slice(0, 2).map(function (h) { return h.pinning; }).join(), 'HEADLINE_1,HEADLINE_1');
  assert.strictEqual(offer.descriptions[0].pinning, 'DESCRIPTION_1');
});

test('runs inside the client account too, and refuses a different account', function () {
  const w = world({ manager: false });
  const r = makeEnv(w).run();
  assert.strictEqual(ours(w).length, 8);
  assert.ok(!/STOPPED/.test(r.log));
  const w2 = world({ manager: false, currentAccount: '111-222-3333' });
  const r2 = makeEnv(w2).run();
  assert.ok(/STOPPED: This script is for account 241-134-1842, but it is running in 111-222-3333/.test(r2.log), r2.log);
  assert.strictEqual(campaignOf(w2).adGroups.length, 1);
});

test('manager account without the client link stops cleanly', function () {
  const r = makeEnv(world({ managerHasAccount: false })).run();
  assert.ok(/STOPPED: Account 241-134-1842 was not found under this manager account/.test(r.log), r.log);
});

test('preview with no simulated results still reports the full plan', function () {
  const w = world({ preview: true, previewNoResult: true });
  const r = makeEnv(w).run();
  assert.ok(/PREVIEW: nothing was changed/.test(r.log));
  assert.ok(/WOULD CREATE\n  Ad groups: 8 [\s\S]*Keywords: 134\n  Ad-group negative keywords: 71\n  Ads: 9\n  Labels: 1/.test(r.log), r.log);
  assert.ok(/WOULD PAUSE/.test(r.log));
  assert.ok(/NEXT: if this looks right, click Run/.test(r.log));
  assert.ok(!/ERRORS/.test(r.log), r.log);
});

test('a rejected ad is reported and everything else still goes ahead', function () {
  const w = world({ failAdsIn: 'DMV Vision Test' });
  const r = makeEnv(w).run();
  assert.strictEqual(sum(ours(w), function (g) { return g.ads.length; }), 8);
  assert.strictEqual(sum(ours(w), function (g) { return g.keywords.length; }), 134);
  assert.ok(/ERRORS[\s\S]*in "DMV Vision Test": POLICY_FINDING/.test(r.log), r.log);
});

let failed = 0;
tests.forEach(function (t) {
  try { t.fn(); console.log('ok   ' + t.name); } catch (e) { failed++; console.log('FAIL ' + t.name + '\n     ' + (e && e.stack || e)); }
});
if (process.env.SHOW_LOG) console.log('\n' + makeEnv(world()).run().log);
console.log(failed ? failed + ' failed' : 'all ' + tests.length + ' passed');
process.exit(failed ? 1 : 0);
