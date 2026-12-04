// =============================================================================
// Google Ads Autopilot: the daily/weekly review described in automation/guardrails.yaml.
//
// Runs in the MANAGER account (Tools > Bulk actions > Scripts), scheduled Daily.
// Each morning, for every account in guardrails.yaml, it decides whether to work:
//   - days 1-14 after the account starts spending: every day; after that: Mondays.
//   - every day, whatever the day: hold each campaign's daily budget at the cap
//     (Google spends at most 2x the daily budget in a day, so this is what keeps
//     every day under the hard spend limit), pause ads that mention an ended offer,
//     and try to fix disapproved ads.
// It only makes the changes guardrails.yaml lists under "auto", within their limits.
// Everything under "needs_approval" goes into the emailed report as a proposal.
//
// Settings (mode, report email, pause switch) live in a Google Sheet the script
// creates on its first run: "Google Ads Autopilot log (260-160-7462)" in your Google Drive.
// Mode starts as report-only: it emails what it WOULD do and changes nothing,
// except the budget cap, which is enforced in every mode.
//
// GENERATED 2026-12-04 by tools/build_ads_script.py from automation/guardrails.yaml and each account's campaign.yaml. Don't edit this file: edit those, rebuild, and paste again.
// =============================================================================

const CONFIG = {
  "generatedAt": "2026-12-04",
  "managerAccount": "260-160-7462",
  "logSheetName": "Google Ads Autopilot log (260-160-7462)",
  "startMode": "report-only",
  "schedule": {
    "dailyForFirstDays": 14,
    "weeklyDay": 1,
    "weeklyDayName": "Monday"
  },
  "negatives": {
    "lookbackDays": 30,
    "maxPerWeek": 25,
    "reviewMinClicks": 3,
    "reviewMinCostUsd": 15,
    "categories": {
      "jobs_and_schooling": [
        "employment",
        "apprenticeship",
        "part time",
        "full time",
        "resume",
        "indeed",
        "glassdoor",
        "receptionist",
        "optometric assistant",
        "ophthalmic assistant",
        "ophthalmic technician",
        "training",
        "certification",
        "certificate",
        "classes",
        "optometry schools",
        "optician schools",
        "optometry program",
        "optician program",
        "board exam",
        "salaries"
      ],
      "products_not_sold": [
        "hearing aid",
        "hearing aids",
        "hearing test",
        "dentist",
        "dental",
        "eyelash",
        "eyelashes",
        "lash",
        "lashes",
        "eyebrow",
        "brows",
        "botox",
        "eye cream",
        "eye mask",
        "sleep mask",
        "magnifier",
        "magnifying",
        "binoculars",
        "telescope",
        "microscope",
        "camera lens",
        "goggles",
        "vr headset",
        "smart glasses",
        "contact solution",
        "lens solution",
        "no prescription",
        "without prescription",
        "without a prescription",
        "eye patch"
      ],
      "online_only_sellers": [
        "coastal",
        "liingo",
        "felix gray",
        "pair eyewear",
        "yesglasses",
        "goggles4u",
        "firmoo",
        "payne glasses",
        "amazon",
        "ebay",
        "lens.com",
        "lenses.com",
        "discount contacts",
        "contacts direct",
        "webeyecare",
        "aclens",
        "waldo",
        "simple contacts",
        "visibly",
        "eyeconic",
        "shipping",
        "contacts online",
        "glasses online",
        "lenses online",
        "frames online",
        "eye exam online",
        "vision test online"
      ],
      "competitor_names": [
        "eyemart",
        "eye mart",
        "my eyelab",
        "stanton optical",
        "nvision",
        "sams club",
        "sam's club",
        "bj's",
        "cvs",
        "walgreens",
        "duane reade",
        "rite aid",
        "moscot",
        "sears optical",
        "jcpenney optical"
      ]
    }
  },
  "keywordReview": {
    "lookbackDays": 30,
    "topN": 5,
    "minCostUsd": 40,
    "ctrUnderPct": 2.0
  },
  "headlines": {
    "minImpressions": 2000,
    "maxPerAdPerMonth": 3
  },
  "maxCpc": {
    "stepUsd": 1,
    "minUsd": 4.0,
    "maxUsd": 10.0,
    "raiseIf": {
      "spendUnderPctOfBudget": 85,
      "rankLostOverPct": 30
    },
    "lowerIf": {
      "budgetLostOverPct": 20,
      "avgCpcOverPctOfLimit": 75
    }
  },
  "accounts": [
    {
      "id": "241-134-1842",
      "name": "Cohen's Fashion Optical - 2933 Broadway",
      "campaignName": "CFO 2933 Bway | Search | Eye Exams",
      "dailyBudgetCapUsd": 40,
      "negativeList": "CFO228 negatives",
      "otherPlaces": [
        "brooklyn",
        "queens",
        "bronx",
        "staten island",
        "new jersey",
        "nj",
        "jersey city",
        "hoboken",
        "newark",
        "long island",
        "westchester",
        "yonkers",
        "white plains",
        "connecticut",
        "midtown",
        "downtown",
        "times square",
        "soho",
        "tribeca",
        "chelsea",
        "flatiron",
        "gramercy",
        "murray hill",
        "union square",
        "east village",
        "west village",
        "greenwich village",
        "lower east side",
        "financial district",
        "fidi",
        "battery park",
        "upper east side",
        "ues",
        "east harlem",
        "spanish harlem",
        "washington heights",
        "inwood",
        "astoria",
        "flushing",
        "long island city",
        "williamsburg",
        "park slope",
        "hell's kitchen",
        "hells kitchen",
        "lincoln center",
        "columbus circle"
      ],
      "radiusKm": 1.5,
      "plannedDailyBudgetUsd": 40,
      "maxSpendPerDayUsd": 80,
      "offers": [
        {
          "name": "BOGO 50% off eyeglasses",
          "match": "BOGO|buy one|second pair|2nd pair",
          "useInAds": false,
          "ends": "2026-10-31"
        },
        {
          "name": "50% off frames with lens purchase",
          "match": "50% off frames|frames with lens",
          "useInAds": true,
          "ends": null
        },
        {
          "name": "$99 complete pair of glasses",
          "match": "\\$99|complete pairs?",
          "useInAds": true,
          "ends": null
        },
        {
          "name": "Save up to $250 on ACUVUE contact lenses",
          "match": "acuvue",
          "useInAds": false,
          "ends": "2026-12-31"
        }
      ],
      "headlinePools": {
        "Eye Exams - General": [
          "Eye Exams at Broadway & 114th",
          "Book Your Eye Exam Online",
          "On-Site Optometrists",
          "Comprehensive Eye Exams",
          "35+ Insurance Plans Accepted",
          "EyeMed & Davis Vision Accepted",
          "1199, DC37, 32BJ & UFT Plans",
          "Same-Day Glasses Available",
          "In-House Lens Lab",
          "Cohen's Fashion Optical",
          "Morningside Heights Eye Exams",
          "Walk-Ins Welcome",
          "See Today's Openings",
          "Open Monday Through Saturday",
          "Glasses & Contacts Exams"
        ],
        "Eye Exams - General|Offer: Frames 50% + $99 pair": [
          "50% Off Frames With Lenses",
          "$99 Complete Pair of Glasses",
          "Eye Exams at Broadway & 114th",
          "Book Your Eye Exam Online",
          "On-Site Optometrists",
          "Comprehensive Eye Exams",
          "Need New Glasses?",
          "Same-Day Glasses Available",
          "In-House Lens Lab",
          "Cohen's Fashion Optical",
          "Morningside Heights Eye Exams",
          "Walk-Ins Welcome",
          "See Today's Openings",
          "Open Monday Through Saturday",
          "Glasses & Contacts Exams"
        ],
        "Contact Lens Exams": [
          "Contact Lens Exams & Fittings",
          "Book a Contact Lens Exam",
          "Daily, Weekly & Monthly Lenses",
          "Bifocal & Multifocal Contacts",
          "Clear & Color Contact Lenses",
          "On-Site Optometrists",
          "35+ Insurance Plans Accepted",
          "EyeMed & Davis Vision Accepted",
          "Eye Exams at Broadway & 114th",
          "Cohen's Fashion Optical",
          "Book Your Exam Online",
          "See Today's Openings",
          "Walk-Ins Welcome",
          "New Contact Lens Prescription",
          "Morningside Heights Optometry"
        ],
        "Vision Insurance": [
          "Use Your Vision Insurance",
          "EyeMed & Davis Vision Accepted",
          "1199, DC37, 32BJ & UFT Plans",
          "Emblem, GHI & HIP Accepted",
          "Fidelis & Metro Plus Accepted",
          "Health First & WellCare Plans",
          "Spectera & Superior Vision",
          "Aetna & Oxford Plans Accepted",
          "35+ Insurance Plans Accepted",
          "Call To Check Your Coverage",
          "Eye Exams at Broadway & 114th",
          "Book Your Eye Exam Online",
          "On-Site Optometrists",
          "Same-Day Glasses Available",
          "Cohen's Fashion Optical"
        ],
        "DMV Vision Test": [
          "Need a DMV Vision Test?",
          "DMV Eye Test Report (MV-619)",
          "Vision Test for Your License",
          "Eye Exam for Driver's License",
          "Licensed On-Site Optometrists",
          "Need Glasses? Same-Day Service",
          "Book Online or Walk In",
          "Eye Exams at Broadway & 114th",
          "Open Monday Through Saturday",
          "Cohen's Fashion Optical",
          "Book Your Eye Exam Online",
          "35+ Insurance Plans Accepted",
          "Walk-Ins Welcome",
          "Morningside Heights Optometry",
          "See Today's Openings"
        ],
        "Brand - Cohen's 114th St": [
          "Cohen's Fashion Optical",
          "Cohen's at Broadway & 114th",
          "Book Your Eye Exam Online",
          "See Today's Openings",
          "On-Site Optometrists",
          "35+ Insurance Plans Accepted",
          "Same-Day Glasses Available",
          "In-House Lens Lab",
          "Walk-Ins Welcome",
          "Open Monday Through Saturday",
          "Morningside Heights Location"
        ],
        "Medical Eye Care": [
          "Dry Eye Evaluation & Care",
          "Red or Irritated Eyes?",
          "Pink Eye & Eye Infections",
          "Eye Allergy Care",
          "Diabetic Eye Exams",
          "Glaucoma & Eye Pressure Checks",
          "Medical Eye Care Visits",
          "On-Site Optometrists",
          "Book Your Eye Exam Online",
          "Eye Exams at Broadway & 114th",
          "35+ Insurance Plans Accepted",
          "Walk-Ins Welcome",
          "See Today's Openings",
          "Cohen's Fashion Optical",
          "Open Monday Through Saturday"
        ],
        "Kids Eye Exams & Myopia Control": [
          "Kids' Eye Exams",
          "Eye Exams for Children",
          "Myopia Control for Kids",
          "Myopia Management",
          "Family Eye Exams",
          "On-Site Optometrists",
          "Book Your Eye Exam Online",
          "Eye Exams at Broadway & 114th",
          "35+ Insurance Plans Accepted",
          "Walk-Ins Welcome",
          "See Today's Openings",
          "Cohen's Fashion Optical",
          "Open Monday Through Saturday",
          "Same-Day Glasses Available",
          "Morningside Heights Optometry"
        ]
      },
      "genericHeadlines": [
        "35+ Insurance Plans Accepted",
        "Cohen's Fashion Optical",
        "Eye Exams at Broadway & 114th",
        "Book Your Eye Exam Online",
        "On-Site Optometrists",
        "Walk-Ins Welcome",
        "See Today's Openings",
        "Open Monday Through Saturday",
        "Same-Day Glasses Available",
        "EyeMed & Davis Vision Accepted",
        "Morningside Heights Optometry",
        "1199, DC37, 32BJ & UFT Plans",
        "In-House Lens Lab"
      ],
      "pausedTestAdGroups": [
        {
          "name": "Competitor Test (PAUSED - week 3+)",
          "blockedBy": [
            "\"lenscrafters\"",
            "\"warby parker\"",
            "\"warby\""
          ]
        }
      ]
    }
  ]
};

const LIVE = 'live';
const REPORT_ONLY = 'report-only';
const LOG_HEADER = ['Time', 'Account', 'Action', 'Target', 'Detail', 'Result'];
const PIN_RE = /^(HEADLINE|DESCRIPTION)_\d$/;

function main() {
  const exec = AdsApp.getExecutionInfo();
  const preview = exec.isPreview();
  const book = openBook_();
  const settings = readSettings_(book);
  if (settings.paused) {
    Logger.log('"Pause everything" is set to yes in the Settings tab of ' + book.getUrl() + '. Nothing was done.');
    return;
  }
  const ctx = {
    preview: preview,
    mode: settings.mode,
    book: book,
    history: readLog_(book),
    newRows: [],
    now: new Date(),
  };
  const reports = [];
  forEachAccount_(function (acfg, problem) {
    if (problem) { reports.push(problemReport_(acfg, problem)); return; }
    if (exec.getRemainingTime() < 240) {
      reports.push(problemReport_(acfg, "Skipped: the run was close to Google's 30-minute limit."));
      return;
    }
    try {
      reports.push(runAccount_(acfg, ctx));
    } catch (e) {
      reports.push(problemReport_(acfg, 'Stopped with an error: ' + errText_(e)));
    }
  });
  finish_(ctx, settings, reports);
}

// ---------------------------------------------------------------------------
// One account
// ---------------------------------------------------------------------------

function runAccount_(acfg, ctx) {
  const D = dates_(ctx.now, AdsApp.currentAccount().getTimeZone());
  const R = newReport_(acfg, D);
  R.launch = detectLaunch_(D);
  R.stats = loadStats_(D);
  const ads = loadAds_();
  const touched = {};   // ad ids already replaced or paused in this run

  // Every day
  section_(R, 'budget cap', function () { enforceBudget_(acfg, ctx, R); });
  section_(R, 'offer ads', function () { pauseEndedOfferAds_(acfg, ctx, R, D, ads, touched); });
  section_(R, 'disapproved ads', function () { fixDisapprovedAds_(acfg, ctx, R, ads, touched); });

  if (!R.launch) {
    R.workDay = ctx.preview || D.dow === CONFIG.schedule.weeklyDay;
    R.notes.push('No impressions in the last 60 days, so the campaign is not live yet. The review starts once it spends.');
    return R;
  }
  const daily = R.launch.daysLive <= CONFIG.schedule.dailyForFirstDays;
  R.workDay = ctx.preview || daily || D.dow === CONFIG.schedule.weeklyDay;
  if (!R.workDay) return R;

  const kw = loadKeywords_();
  section_(R, 'negative keywords', function () { addNegatives_(acfg, ctx, R, D, kw); });
  section_(R, 'keyword review', function () { keywordReview_(R, D, kw); });
  section_(R, 'weak headlines', function () { replaceWeakHeadlines_(acfg, ctx, R, D, ads, touched); });
  section_(R, 'max CPC limit', function () { adjustMaxCpc_(ctx, R); });
  section_(R, 'proposals', function () { proposals_(acfg, R, kw); });
  if (D.dow === CONFIG.schedule.weeklyDay && D.dom <= 7) {
    section_(R, 'monthly summary', function () { monthly_(acfg, R); });
  }
  return R;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

function detectLaunch_(D) {
  const start = D.ago(60);
  let first = null;
  q_("SELECT segments.date, metrics.impressions FROM customer WHERE segments.date BETWEEN '" + start +
     "' AND '" + D.today + "' AND metrics.impressions > 0").forEach(function (r) {
    if (!first || r.segments.date < first) first = r.segments.date;
  });
  if (!first) return null;
  return { first: first, daysLive: daysBetween_(first, D.today) + 1, before60: first === start };
}

function totals_(during) {
  const t = { cost: 0, clicks: 0, impressions: 0, conv: 0 };
  q_('SELECT metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions FROM customer ' +
     'WHERE segments.date ' + during).forEach(function (r) {
    t.cost += usd_(r.metrics.costMicros);
    t.clicks += n_(r.metrics.clicks);
    t.impressions += n_(r.metrics.impressions);
    t.conv += n_(r.metrics.conversions);
  });
  return t;
}

function loadStats_(D) {
  const s = {
    d7: totals_('DURING LAST_7_DAYS'),
    d14: totals_('DURING LAST_14_DAYS'),
    d30: totals_('DURING LAST_30_DAYS'),
    yesterday: totals_('DURING YESTERDAY'),
    campaigns: [],
    dailyBudget: 0,
  };
  const byId = {};
  q_('SELECT campaign.id, campaign.name, campaign.resource_name, campaign.advertising_channel_type, ' +
     'campaign.bidding_strategy_type, campaign.target_spend.cpc_bid_ceiling_micros, campaign_budget.amount_micros ' +
     "FROM campaign WHERE campaign.status = 'ENABLED'").forEach(function (r) {
    const c = {
      id: String(r.campaign.id),
      name: r.campaign.name,
      resourceName: r.campaign.resourceName,
      channel: r.campaign.advertisingChannelType,
      strategy: r.campaign.biddingStrategyType,
      ceiling: usd_(get_(r, 'campaign.targetSpend.cpcBidCeilingMicros')),
      budget: usd_(get_(r, 'campaignBudget.amountMicros')),
      d7: { cost: 0, clicks: 0, conv: 0, avgCpc: 0, budgetLost: 0, rankLost: 0 },
    };
    byId[c.id] = c;
    s.campaigns.push(c);
    s.dailyBudget += c.budget;
  });
  q_('SELECT campaign.id, metrics.cost_micros, metrics.clicks, metrics.conversions, metrics.average_cpc, ' +
     'metrics.search_budget_lost_impression_share, metrics.search_rank_lost_impression_share ' +
     "FROM campaign WHERE campaign.status = 'ENABLED' AND segments.date DURING LAST_7_DAYS").forEach(function (r) {
    const c = byId[String(r.campaign.id)];
    if (!c) return;
    c.d7 = {
      cost: usd_(r.metrics.costMicros),
      clicks: n_(r.metrics.clicks),
      conv: n_(r.metrics.conversions),
      avgCpc: usd_(r.metrics.averageCpc),
      budgetLost: n_(r.metrics.searchBudgetLostImpressionShare),
      rankLost: n_(r.metrics.searchRankLostImpressionShare),
    };
  });
  return s;
}

function loadKeywords_() {
  const list = q_('SELECT ad_group_criterion.criterion_id, ad_group_criterion.keyword.text, ' +
    'ad_group_criterion.keyword.match_type, ad_group_criterion.status, ad_group.id, ad_group.name, ad_group.status, ' +
    "campaign.name FROM ad_group_criterion WHERE ad_group_criterion.type = 'KEYWORD' " +
    "AND ad_group_criterion.negative = FALSE AND ad_group_criterion.status != 'REMOVED' " +
    "AND ad_group.status != 'REMOVED' AND campaign.status != 'REMOVED'").map(function (r) {
    return {
      id: String(r.adGroupCriterion.criterionId),
      text: String(get_(r, 'adGroupCriterion.keyword.text') || '').toLowerCase(),
      match: get_(r, 'adGroupCriterion.keyword.matchType'),
      status: r.adGroupCriterion.status,
      agId: String(r.adGroup.id),
      agName: r.adGroup.name,
      agStatus: r.adGroup.status,
      campName: r.campaign.name,
    };
  });
  const enabledInGroup = {};
  const agStatus = {};
  list.forEach(function (k) {
    agStatus[k.agName] = k.agStatus;
    if (k.status === 'ENABLED') enabledInGroup[k.agId] = (enabledInGroup[k.agId] || 0) + 1;
  });
  return { list: list, enabledInGroup: enabledInGroup, agStatus: agStatus };
}

function loadAds_() {
  const labelNames = {};
  q_('SELECT label.resource_name, label.name FROM label').forEach(function (r) {
    labelNames[r.label.resourceName] = r.label.name;
  });
  return q_('SELECT ad_group_ad.ad.id, ad_group.id, ad_group.name, campaign.name, ad_group_ad.ad.final_urls, ' +
    'ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions, ' +
    'ad_group_ad.ad.responsive_search_ad.path1, ad_group_ad.ad.responsive_search_ad.path2, ad_group_ad.labels, ' +
    'ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.policy_topic_entries ' +
    "FROM ad_group_ad WHERE ad_group_ad.status = 'ENABLED' AND ad_group.status != 'REMOVED' " +
    "AND campaign.status != 'REMOVED' AND ad_group_ad.ad.type = 'RESPONSIVE_SEARCH_AD'").map(function (r) {
    const a = r.adGroupAd;
    const rsa = get_(a, 'ad.responsiveSearchAd') || {};
    const asset = function (x) {
      return { text: x.text, pin: PIN_RE.test(x.pinnedField || '') ? x.pinnedField : null,
               approval: get_(x, 'policySummaryInfo.approvalStatus') || '' };
    };
    const topics = (get_(a, 'policySummary.policyTopicEntries') || []).map(function (t) {
      let evidence = [];
      (t.evidences || []).forEach(function (e) { evidence = evidence.concat(get_(e, 'textList.texts') || []); });
      return { topic: t.topic || '', type: t.type || '', evidence: evidence };
    });
    return {
      adId: String(a.ad.id),
      agId: String(r.adGroup.id),
      agName: r.adGroup.name,
      campName: r.campaign.name,
      headlines: (rsa.headlines || []).map(asset),
      descriptions: (rsa.descriptions || []).map(asset),
      path1: rsa.path1 || '',
      path2: rsa.path2 || '',
      finalUrl: (get_(a, 'ad.finalUrls') || [])[0] || '',
      labels: (a.labels || []).map(function (rn) { return labelNames[rn]; }).filter(Boolean),
      approval: get_(a, 'policySummary.approvalStatus') || '',
      topics: topics,
    };
  });
}

// ---------------------------------------------------------------------------
// Auto: pause ads that mention an ended offer (every day)
// ---------------------------------------------------------------------------

function pauseEndedOfferAds_(acfg, ctx, R, D, ads, touched) {
  const ended = acfg.offers.filter(function (o) { return !o.useInAds || (o.ends && o.ends < D.today); });
  ads.forEach(function (ad) {
    if (touched[ad.adId]) return;
    const text = ad.headlines.concat(ad.descriptions).map(function (x) { return x.text; }).join(' | ');
    const hit = ended.filter(function (o) { return new RegExp(o.match, 'i').test(text); })[0];
    if (!hit) return;
    touched[ad.adId] = true;
    const why = hit.useInAds ? 'ended ' + hit.ends : 'not approved for ads';
    act_(ctx, R, 'pause_offer_ad', adKey_(ad), 'Pause the ad in ' + where_(ad) + ': it mentions "' + hit.name +
      '", which campaign.yaml marks ' + why + '.', function () { pauseAd_(ad); });
  });
}

// ---------------------------------------------------------------------------
// Auto: fix disapproved ads by swapping the flagged headline (every day)
// ---------------------------------------------------------------------------

function fixDisapprovedAds_(acfg, ctx, R, ads, touched) {
  ads.forEach(function (ad) {
    if (touched[ad.adId]) return;
    const topics = ad.topics.map(function (t) { return t.topic; }).filter(Boolean).join(', ') || 'no reason given';
    if (ad.approval === 'APPROVED_LIMITED') {
      const note = 'Limited by policy but still running: ' + where_(ad) + ' (' + topics + ').';
      if (R.notes.indexOf(note) < 0) R.notes.push(note);
      return;
    }
    if (ad.approval !== 'DISAPPROVED') return;
    const lower = function (s) { return String(s || '').toLowerCase(); };
    const evidence = [];
    ad.topics.forEach(function (t) { t.evidence.forEach(function (e) { if (e) evidence.push(lower(e)); }); });
    const flagged = function (x) {
      return x.approval === 'DISAPPROVED' ||
        evidence.some(function (e) { return lower(x.text).indexOf(e) >= 0 || e.indexOf(lower(x.text)) >= 0; });
    };
    const badHeads = ad.headlines.filter(flagged);
    const badDescs = ad.descriptions.filter(flagged);
    const key = adKey_(ad);
    const manual = 'Disapproved ad in ' + where_(ad) + ' (' + topics + '): ';
    if (!badHeads.length || badDescs.length) {
      R.alerts.push(manual + "can't tell which headline to swap" + (badDescs.length ? ' (a description is flagged)' : '') +
        '. Needs a manual fix in Google Ads (Ads > hover the status for details).');
      return;
    }
    if (badHeads.some(function (h) { return h.pin; })) {
      R.alerts.push(manual + 'the flagged text is a pinned offer/fine-print line: "' + badHeads[0].text + '". Needs your decision.');
      return;
    }
    if (used_(ctx, R, 'fix_disapproved', 7, key) > 0) {
      R.alerts.push(manual + 'a replacement was already tried this week and is still disapproved. Needs a manual fix.');
      return;
    }
    const swaps = pickSwaps_(acfg, ctx, R, ad, badHeads.map(function (h) { return h.text; }));
    if (swaps.length < badHeads.length) {
      R.alerts.push(manual + 'no unused approved headline left in campaign.yaml to swap in for "' +
        badHeads.map(function (h) { return h.text; }).join('", "') + '". Add a new approved headline to campaign.yaml and rebuild the script.');
      return;
    }
    touched[ad.adId] = true;
    act_(ctx, R, 'fix_disapproved', key, 'Replace the disapproved ad in ' + where_(ad) + ' (' + topics +
      ') with a copy that swaps ' + swapText_(swaps) + '. The old ad is paused.', function () { replaceAd_(ad, swaps); });
  });
}

// ---------------------------------------------------------------------------
// Alert: daily budgets over the cap (every day). The script never changes budgets.
// ---------------------------------------------------------------------------

function enforceBudget_(acfg, ctx, R) {
  const cap = acfg.dailyBudgetCapUsd;
  const hard = acfg.maxSpendPerDayUsd;
  if (!cap) return;
  R.stats.campaigns.forEach(function (c) {
    if (c.budget > cap + 0.005) {
      act_(ctx, R, 'budget_cap', c.name, 'Set the daily budget of "' + c.name + '" back from ' + money_(c.budget) + ' to ' +
        money_(cap) + ' (the cap in guardrails.yaml). Google can spend up to 2x the daily budget in a day, so ' +
        money_(cap) + ' keeps every day at or under ' + money_(2 * cap) + '. Someone raised it: check the change history.',
        function () { setBudget_(c.id, cap); }, true);
      c.budget = cap;
    } else if (acfg.plannedDailyBudgetUsd && c.budget < acfg.plannedDailyBudgetUsd - 0.005) {
      R.notes.push('"' + c.name + '" has a daily budget of ' + money_(c.budget) + ', below the ' +
        money_(acfg.plannedDailyBudgetUsd) + ' in campaign.yaml. Left alone (lower is within the cap).');
    }
  });
  const total = R.stats.campaigns.reduce(function (a, c) { return a + c.budget; }, 0);
  R.stats.dailyBudget = total;
  if (total > cap + 0.005) {
    R.alerts.push('Enabled campaigns have daily budgets adding up to ' + money_(total) + ', above the ' + money_(cap) +
      '/day cap. Each is under the cap on its own, so nothing was changed: pause or lower one of them.');
  }
  if (hard && R.stats.yesterday.cost > hard + 0.005) {
    R.alerts.push("Yesterday's spend was " + money_(R.stats.yesterday.cost) + ', over the ' + money_(hard) +
      ' daily limit. With a ' + money_(cap) + ' budget Google should never allow this: check the change history for a budget ' +
      'change, and if there was none, ask Google Ads support for a credit.');
  }
}

function setBudget_(campaignId, amount) {
  const it = AdsApp.campaigns().withIds([Number(campaignId)]).get();
  if (!it.hasNext()) throw new Error('campaign not found');
  it.next().getBudget().setAmount(amount);
}

// ---------------------------------------------------------------------------
// Auto: negative keywords from clearly irrelevant search terms
// ---------------------------------------------------------------------------

function addNegatives_(acfg, ctx, R, D, kw) {
  const cfg = CONFIG.negatives;
  const rules = [];
  Object.keys(cfg.categories).forEach(function (cat) {
    cfg.categories[cat].forEach(function (p) { rules.push({ phrase: p, cat: cat.replace(/_/g, ' ') }); });
  });
  (acfg.otherPlaces || []).forEach(function (p) { rules.push({ phrase: p, cat: 'other places' }); });

  // Search terms, summed across ad groups
  const terms = {};
  q_('SELECT search_term_view.search_term, search_term_view.status, ad_group.name, metrics.impressions, metrics.clicks, ' +
     "metrics.cost_micros, metrics.conversions FROM search_term_view WHERE segments.date BETWEEN '" +
     D.ago(cfg.lookbackDays) + "' AND '" + D.ago(1) + "' AND campaign.advertising_channel_type = 'SEARCH'")
    .forEach(function (r) {
      const text = norm_(r.searchTermView.searchTerm);
      const t = terms[text] || (terms[text] = { text: text, impressions: 0, clicks: 0, cost: 0, conv: 0, excluded: false, groups: {} });
      t.impressions += n_(r.metrics.impressions);
      t.clicks += n_(r.metrics.clicks);
      t.cost += usd_(r.metrics.costMicros);
      t.conv += n_(r.metrics.conversions);
      if (/EXCLUDED/.test(r.searchTermView.status || '')) t.excluded = true;
      t.groups[r.adGroup.name] = true;
    });
  const all = Object.keys(terms).map(function (k) { return terms[k]; });
  const converted = all.filter(function (t) { return t.conv > 0; });

  const cands = {};
  const review = [];
  all.forEach(function (t) {
    if (t.excluded) return;
    const hits = rules.filter(function (r) { return hasPhrase_(t.text, r.phrase); });
    hits.forEach(function (h) {
      const c = cands[h.phrase] || (cands[h.phrase] = { phrase: h.phrase, cat: h.cat, terms: [], cost: 0, clicks: 0, impressions: 0 });
      c.terms.push(t);
      c.cost += t.cost;
      c.clicks += t.clicks;
      c.impressions += t.impressions;
    });
    if (!hits.length && t.conv <= 0 &&
        (t.clicks >= cfg.reviewMinClicks || t.cost >= cfg.reviewMinCostUsd)) review.push(t);
  });
  review.sort(function (a, b) { return b.cost - a.cost; });
  review.slice(0, 20).forEach(function (t) {
    R.review.push('"' + t.text + '": ' + plural_(t.clicks, 'click') + ', ' + money_(t.cost) + ' (' + Object.keys(t.groups).join(', ') + ')');
  });
  if (review.length > 20) R.review.push('... and ' + (review.length - 20) + ' more in the search terms report.');

  const existing = existingNegatives_();
  const list = findNegativeList_(acfg.negativeList);
  const destination = list ? 'the shared list "' + acfg.negativeList + '"' : 'each enabled Search campaign';
  if (!list) {
    R.notes.push('Shared negative list "' + acfg.negativeList + '" not found, so negatives go on each enabled Search campaign.');
  } else if (!negativeListAttached_(acfg.negativeList)) {
    R.alerts.push('The shared negative list "' + acfg.negativeList + '" is not applied to any enabled campaign, so its ' +
      'negatives do nothing. Apply it: Tools > Shared library > Negative keyword lists.');
  }

  const order = Object.keys(cands).map(function (k) { return cands[k]; })
    .sort(function (a, b) { return (b.cost - a.cost) || (b.clicks - a.clicks) || (b.impressions - a.impressions); });
  const max = cfg.maxPerWeek;
  const waiting = [];
  order.forEach(function (c) {
    if (existing[c.phrase]) return;
    const blocks = kw.list.filter(function (k) { return hasPhrase_(k.text, c.phrase); });
    if (blocks.length) {
      R.notes.push('Not adding "' + c.phrase + '" (' + c.cat + '): it would block your keyword "' + blocks[0].text +
        '" in ' + blocks[0].agName + '.');
      return;
    }
    const conv = converted.filter(function (t) { return hasPhrase_(t.text, c.phrase); });
    if (conv.length) {
      R.notes.push('Not adding "' + c.phrase + '" (' + c.cat + '): the search "' + conv[0].text + '" containing it converted.');
      return;
    }
    if (used_(ctx, R, 'add_negative', 7) >= max) { waiting.push(c.phrase); return; }
    const sample = c.terms.slice(0, 3).map(function (t) { return '"' + t.text + '"'; }).join(', ');
    act_(ctx, R, 'add_negative', c.phrase, 'Add phrase negative "' + c.phrase + '" (' + c.cat + ') to ' + destination +
      '. Matched ' + c.terms.length + (c.terms.length === 1 ? ' search, ' : ' searches, ') + plural_(c.clicks, 'click') + ', ' +
      money_(c.cost) + ': ' + sample + '.', function () { addNegative_(list, c.phrase, R.stats); });
  });
  if (waiting.length) {
    R.notes.push(waiting.length + ' more irrelevant phrase(s) wait for next week (limit ' + max + '/week): ' +
      waiting.slice(0, 10).join(', ') + (waiting.length > 10 ? ', ...' : '') + '.');
  }
}

function existingNegatives_() {
  const have = {};
  q_("SELECT shared_criterion.keyword.text FROM shared_criterion WHERE shared_set.type = 'NEGATIVE_KEYWORDS' " +
     "AND shared_set.status = 'ENABLED'").forEach(function (r) {
    have[norm_(get_(r, 'sharedCriterion.keyword.text'))] = true;
  });
  q_("SELECT campaign_criterion.keyword.text FROM campaign_criterion WHERE campaign_criterion.negative = TRUE " +
     "AND campaign_criterion.type = 'KEYWORD' AND campaign.status = 'ENABLED'").forEach(function (r) {
    have[norm_(get_(r, 'campaignCriterion.keyword.text'))] = true;
  });
  return have;
}

function findNegativeList_(name) {
  if (!name) return null;
  const it = AdsApp.negativeKeywordLists().get();
  while (it.hasNext()) {
    const l = it.next();
    if (l.getName() === name) return l;
  }
  return null;
}

function negativeListAttached_(name) {
  return q_("SELECT shared_set.name, campaign.id FROM campaign_shared_set WHERE campaign_shared_set.status = 'ENABLED' " +
    "AND campaign.status = 'ENABLED' AND shared_set.type = 'NEGATIVE_KEYWORDS'").some(function (r) {
    return r.sharedSet.name === name;
  });
}

function addNegative_(list, phrase, stats) {
  const text = '"' + phrase + '"';
  if (list) { list.addNegativeKeyword(text); return; }
  const ids = stats.campaigns.filter(function (c) { return c.channel === 'SEARCH'; })
    .map(function (c) { return Number(c.id); });
  if (!ids.length) throw new Error('no enabled Search campaign');
  const it = AdsApp.campaigns().withIds(ids).get();
  while (it.hasNext()) it.next().createNegativeKeyword(text);
}

// ---------------------------------------------------------------------------
// Auto: pause keywords that spend without converting
// ---------------------------------------------------------------------------

// Conversions can't be tracked reliably, so keywords are never paused automatically.
// The report shows where the money went and proposes pausing keywords whose ads rarely get clicked.
function keywordReview_(R, D, kw) {
  const c = CONFIG.keywordReview;
  const rows = q_('SELECT ad_group_criterion.criterion_id, ad_group_criterion.keyword.text, ' +
    'ad_group_criterion.keyword.match_type, ad_group.id, ad_group.name, metrics.cost_micros, metrics.clicks, ' +
    "metrics.impressions, metrics.conversions FROM keyword_view WHERE ad_group_criterion.status = 'ENABLED' " +
    "AND ad_group.status = 'ENABLED' AND campaign.status = 'ENABLED' AND segments.date BETWEEN '" +
    D.ago(c.lookbackDays) + "' AND '" + D.ago(1) + "'").map(function (r) {
    const k = {
      text: get_(r, 'adGroupCriterion.keyword.text'),
      match: String(get_(r, 'adGroupCriterion.keyword.matchType') || '').toLowerCase(),
      agId: String(r.adGroup.id),
      agName: r.adGroup.name,
      cost: usd_(r.metrics.costMicros),
      clicks: n_(r.metrics.clicks),
      impressions: n_(r.metrics.impressions),
      conv: n_(r.metrics.conversions),
    };
    k.ctr = k.impressions ? 100 * k.clicks / k.impressions : 0;
    return k;
  }).sort(function (a, b) { return b.cost - a.cost; });

  const total = rows.reduce(function (a, k) { return a + k.cost; }, 0);
  const line = function (k) {
    return '"' + k.text + '" [' + k.match + '] in ' + k.agName + ': ' + money_(k.cost) + ', ' + plural_(k.clicks, 'click') +
      ', CTR ' + k.ctr.toFixed(1) + '%' + (k.clicks ? ', avg CPC ' + money_(k.cost / k.clicks) : '') +
      (k.conv > 0 ? ', ' + conv_(k.conv) : '');
  };
  rows.filter(function (k) { return k.cost > 0; }).slice(0, c.topN).forEach(function (k) {
    R.topKeywords.push(line(k) + (total ? ' (' + Math.round(100 * k.cost / total) + '% of spend)' : ''));
  });
  rows.filter(function (k) { return k.cost >= c.minCostUsd && k.ctr < c.ctrUnderPct; }).forEach(function (k) {
    const last = (kw.enabledInGroup[k.agId] || 0) <= 1;
    R.approvals.push('Pause the keyword ' + line(k) + '? Its ads rarely get clicked (CTR under ' + c.ctrUnderPct +
      '%), a sign it matches the wrong searches.' + (last ? ' It is the last enabled keyword in its ad group, so this ' +
      'would stop the ad group.' : ''));
  });
}

// ---------------------------------------------------------------------------
// Auto: replace headlines Google rates "Low"
// ---------------------------------------------------------------------------

function replaceWeakHeadlines_(acfg, ctx, R, D, ads, touched) {
  const c = CONFIG.headlines;
  const from = R.launch.first > D.ago(90) ? R.launch.first : D.ago(90);
  const low = {};
  q_('SELECT ad_group_ad.ad.id, asset.text_asset.text, ad_group_ad_asset_view.performance_label, metrics.impressions ' +
     "FROM ad_group_ad_asset_view WHERE ad_group_ad_asset_view.field_type = 'HEADLINE' " +
     "AND ad_group_ad.status = 'ENABLED' AND segments.date BETWEEN '" + from + "' AND '" + D.today + "'")
    .forEach(function (r) {
      if (get_(r, 'adGroupAdAssetView.performanceLabel') !== 'LOW') return;
      const impressions = n_(r.metrics.impressions);
      if (impressions < c.minImpressions) return;
      const id = String(r.adGroupAd.ad.id);
      (low[id] = low[id] || []).push({ text: get_(r, 'asset.textAsset.text'), impressions: impressions });
    });
  Object.keys(low).forEach(function (adId) {
    const ad = ads.filter(function (a) { return a.adId === adId; })[0];
    if (!ad || touched[adId]) return;
    const pinned = {};
    ad.headlines.forEach(function (h) { if (h.pin) pinned[h.text] = true; });
    const weak = low[adId].filter(function (h) {
      if (pinned[h.text]) {
        R.notes.push('Kept the Low-rated headline "' + h.text + '" in ' + where_(ad) + ': it is pinned (offer or fine print).');
        return false;
      }
      return true;
    }).sort(function (a, b) { return b.impressions - a.impressions; });
    if (!weak.length) return;
    const key = adKey_(ad);
    const room = c.maxPerAdPerMonth - used_(ctx, R, 'replace_headline', 30, key);
    if (room <= 0) {
      R.notes.push('Low-rated headline(s) in ' + where_(ad) + ' wait: this ad already had ' + c.maxPerAdPerMonth +
        ' headline swaps in the last 30 days.');
      return;
    }
    const want = weak.slice(0, room).map(function (h) { return h.text; });
    const swaps = pickSwaps_(acfg, ctx, R, ad, want);
    const stuck = want.filter(function (t) { return !swaps.some(function (s) { return s.from === t; }); });
    if (stuck.length) {
      R.approvals.push('Headline(s) rated Low in ' + where_(ad) + ': "' + stuck.join('", "') + '". No unused approved ' +
        'headline is left in campaign.yaml for this ad group. Add new approved wording there and rebuild the script.');
    }
    if (!swaps.length) return;
    touched[adId] = true;
    act_(ctx, R, 'replace_headline', key, 'Replace the ad in ' + where_(ad) + ' with a copy that swaps Low-rated ' +
      swapText_(swaps) + '. The old ad is paused.', function () { replaceAd_(ad, swaps); });
  });
}

function pickSwaps_(acfg, ctx, R, ad, oldTexts) {
  const lower = function (s) { return String(s).toLowerCase(); };
  const pools = acfg.headlinePools || {};
  const pool = (pools[poolKey_(acfg, ad)] || []).concat(acfg.genericHeadlines || []);
  const taken = {};
  ad.headlines.forEach(function (h) { taken[lower(h.text)] = true; });
  retiredHeadlines_(ctx, R, adKey_(ad)).forEach(function (t) { taken[lower(t)] = true; });
  const swaps = [];
  oldTexts.forEach(function (old) {
    const pick = pool.filter(function (p) { return !taken[lower(p)]; })[0];
    if (!pick) return;
    taken[lower(pick)] = true;
    swaps.push({ from: old, to: pick });
  });
  return swaps;
}

function poolKey_(acfg, ad) {
  const pools = acfg.headlinePools || {};
  for (let i = 0; i < ad.labels.length; i++) {
    const k = ad.agName + '|' + ad.labels[i];
    if (pools[k]) return k;
  }
  return ad.agName;
}

// Headlines swapped out of this ad before never come back.
function retiredHeadlines_(ctx, R, key) {
  const out = [];
  ctx.history.concat(ctx.newRows).forEach(function (row) {
    if (!sameId_(row[1], R.acfg.id) || String(row[3]) !== key) return;
    if (row[2] !== 'replace_headline' && row[2] !== 'fix_disapproved') return;
    swapPairs_(row[4]).forEach(function (p) { out.push(p.from); });
  });
  return out;
}

function replaceAd_(ad, swaps) {
  const map = {};
  swaps.forEach(function (s) { map[s.from] = s.to; });
  const pinObj = function (text, pin) { return pin ? { text: text, pinning: pin } : text; };
  const heads = ad.headlines.map(function (h) { return pinObj(map[h.text] || h.text, h.pin); });
  const descs = ad.descriptions.map(function (d) { return pinObj(d.text, d.pin); });
  const groups = AdsApp.adGroups().withIds([Number(ad.agId)]).get();
  if (!groups.hasNext()) throw new Error('ad group not found');
  let b = groups.next().newAd().responsiveSearchAdBuilder()
    .withHeadlines(heads).withDescriptions(descs).withFinalUrl(ad.finalUrl);
  if (ad.path1) b = b.withPath1(ad.path1);
  if (ad.path2) b = b.withPath2(ad.path2);
  const op = b.build();
  if (!op.isSuccessful()) throw new Error('Google rejected the new ad: ' + list_(op.getErrors()));
  // The new ad exists now: pause the old one first, so a label problem can't leave both running.
  pauseAd_(ad);
  const created = op.getResult();
  ad.labels.forEach(function (l) {
    try { created.applyLabel(l); } catch (e) {
      Logger.log('New ad in ' + where_(ad) + ' was created, but the label "' + l + '" could not be applied: ' + errText_(e));
    }
  });
}

function pauseAd_(ad) {
  const it = AdsApp.ads().withIds([[Number(ad.agId), Number(ad.adId)]]).get();
  if (!it.hasNext()) throw new Error('ad not found');
  it.next().pause();
}

// ---------------------------------------------------------------------------
// Auto: max CPC limit (Maximize clicks only), at most one step a week
// ---------------------------------------------------------------------------

function adjustMaxCpc_(ctx, R) {
  const c = CONFIG.maxCpc;
  if (R.launch.daysLive < 8) return;   // needs a full week of data
  R.stats.campaigns.forEach(function (cmp) {
    if (cmp.channel !== 'SEARCH' || cmp.strategy !== 'TARGET_SPEND') return;
    if (!cmp.ceiling) {
      R.notes.push('"' + cmp.name + '" uses Maximize clicks without a max CPC limit; guardrails expect $' + c.minUsd +
        '-$' + c.maxUsd + '. Not set automatically.');
      return;
    }
    if (cmp.ceiling < c.minUsd - 0.005 || cmp.ceiling > c.maxUsd + 0.005) {
      R.alerts.push('"' + cmp.name + '" has a max CPC limit of ' + money_(cmp.ceiling) + ', outside the ' + money_(c.minUsd) +
        '-' + money_(c.maxUsd) + ' range in guardrails.yaml. Left alone.');
      return;
    }
    if (used_(ctx, R, 'max_cpc', 7, cmp.name) > 0) return;
    const m = cmp.d7;
    const spendPct = cmp.budget ? 100 * m.cost / (cmp.budget * 7) : 100;
    let next = cmp.ceiling;
    let why = '';
    if (spendPct < c.raiseIf.spendUnderPctOfBudget && 100 * m.rankLost > c.raiseIf.rankLostOverPct) {
      next = Math.min(cmp.ceiling + c.stepUsd, c.maxUsd);
      why = 'spent ' + Math.round(spendPct) + '% of budget and lost ' + Math.round(100 * m.rankLost) +
        '% of impressions to ad rank in the last 7 days';
    } else if (100 * m.budgetLost > c.lowerIf.budgetLostOverPct && m.avgCpc >= cmp.ceiling * c.lowerIf.avgCpcOverPctOfLimit / 100) {
      next = Math.max(cmp.ceiling - c.stepUsd, c.minUsd);
      why = 'lost ' + Math.round(100 * m.budgetLost) + '% of impressions to budget with an average CPC of ' +
        money_(m.avgCpc) + ' in the last 7 days, so cheaper clicks stretch the budget';
    }
    if (Math.abs(next - cmp.ceiling) < 0.005) return;
    act_(ctx, R, 'max_cpc', cmp.name, 'Change the max CPC limit of "' + cmp.name + '" from ' + money_(cmp.ceiling) +
      ' to ' + money_(next) + ': ' + why + '.', function () { setCpcCeiling_(cmp.resourceName, next); });
  });
}

function setCpcCeiling_(resourceName, value) {
  const micros = String(Math.round(value * 1e6));
  let last = '';
  const masks = ['target_spend.cpc_bid_ceiling_micros', 'targetSpend.cpcBidCeilingMicros'];
  for (let i = 0; i < masks.length; i++) {
    const res = AdsApp.mutate({
      campaignOperation: {
        update: { resourceName: resourceName, targetSpend: { cpcBidCeilingMicros: micros } },
        updateMask: masks[i],
      },
    });
    if (res.isSuccessful()) return;
    last = list_(res.getErrorMessages());
  }
  throw new Error(last || 'Google rejected the change; set it by hand in the campaign settings');
}

// ---------------------------------------------------------------------------
// Proposals (needs_approval) and alerts
// ---------------------------------------------------------------------------

function proposals_(acfg, R, kw) {
  const s = R.stats;
  s.campaigns.filter(function (c) { return c.channel === 'SEARCH'; }).forEach(function (c) {
    if (100 * c.d7.budgetLost > 20) {
      R.notes.push('"' + c.name + '" lost ' + Math.round(100 * c.d7.budgetLost) + '% of impressions to its ' +
        money_(c.budget) + '/day budget in the last 7 days. The budget stays at the cap by design; the max CPC ' +
        'step lowers cost per click to stretch it.');
    }
  });
  const days = R.launch.daysLive;
  if (days >= 15 && s.dailyBudget > 0) {
    const pct14 = 100 * s.d14.cost / (s.dailyBudget * 14);
    if (pct14 < 80) {
      R.approvals.push('Reach: spent ' + Math.round(pct14) + '% of budget over the last 14 days (under 80%). Widen the ' +
        'location radius' + (acfg.radiusKm ? ' from ' + acfg.radiusKm + ' km' : '') + ' (the plan says 2 km)?');
    }
    const pct7 = 100 * s.d7.cost / (s.dailyBudget * 7);
    (acfg.pausedTestAdGroups || []).forEach(function (g) {
      if (kw.agStatus[g.name] !== 'PAUSED' || pct7 >= 90) return;
      R.approvals.push('Week 3+: budget is left over (' + Math.round(pct7) + '% spent in 7 days). Enable the paused ad group "' +
        g.name + '"?' + (g.blockedBy && g.blockedBy.length ? ' First remove these campaign negatives, which block its ' +
        'keywords: ' + g.blockedBy.join(', ') + '.' : ''));
    });
  }
}

function monthly_(acfg, R) {
  const t = totals_('DURING LAST_MONTH');
  let line = 'Last month: ' + money_(t.cost) + ', ' + plural_(t.clicks, 'click');
  if (t.impressions) line += ', CTR ' + (100 * t.clicks / t.impressions).toFixed(1) + '%';
  if (t.clicks) line += ', avg CPC ' + money_(t.cost / t.clicks);
  if (t.conv > 0) line += ', ' + conv_(t.conv) + ' (calls; website bookings are not tracked)';
  R.monthly = line + '. For real results, ask the store how many new patients mentioned Google, or ask corporate ' +
    'for the month\'s scheduler bookings tagged utm_source=google.';
}

// ---------------------------------------------------------------------------
// Changes, limits and the log
// ---------------------------------------------------------------------------

// Makes a change in live mode, or records what it would do in report-only mode.
// everyMode: also made in report-only mode (only the budget cap uses this).
function act_(ctx, R, action, target, detail, fn, everyMode) {
  const units = swapPairs_(detail).length || 1;
  if (ctx.mode !== LIVE && !everyMode) {
    R.changes.push(detail);
    R.would.push({ action: action, target: target, units: units });
    return 'would';
  }
  let result = 'done';
  let msg = '';
  try { fn(); } catch (e) { result = 'failed'; msg = errText_(e); }
  const shown = (result === 'failed' ? 'FAILED: ' : '') + detail + (msg ? ' (' + msg + ')' : '');
  if (ctx.mode !== LIVE) R.alerts.push('Done (the budget cap applies in every mode): ' + shown);
  else R.changes.push(shown);
  ctx.newRows.push([ctx.now, R.acfg.id, action, target, detail, result + (msg ? ': ' + msg : '')]);
  return result;
}

// How much of a weekly/monthly allowance is used: done changes in the log + this run's.
function used_(ctx, R, action, days, target) {
  const since = ctx.now.getTime() - days * 864e5;
  let count = 0;
  ctx.history.concat(ctx.newRows).forEach(function (row) {
    if (!sameId_(row[1], R.acfg.id) || row[2] !== action) return;
    if (target !== undefined && String(row[3]) !== target) return;
    if (!/^done/.test(String(row[5]))) return;
    if (toTime_(row[0]) < since) return;
    count += swapPairs_(row[4]).length || 1;
  });
  R.would.forEach(function (w) {
    if (w.action === action && (target === undefined || w.target === target)) count += w.units;
  });
  return count;
}

function swapText_(swaps) {
  return swaps.map(function (s) { return '"' + s.from + '" -> "' + s.to + '"'; }).join('; ');
}

function swapPairs_(detail) {
  const out = [];
  const re = /"([^"]+)" -> "([^"]+)"/g;
  let m;
  while ((m = re.exec(String(detail || ''))) !== null) out.push({ from: m[1], to: m[2] });
  return out;
}

// ---------------------------------------------------------------------------
// Google Sheet: settings, log, latest report
// ---------------------------------------------------------------------------

function openBook_() {
  const files = DriveApp.getFilesByName(CONFIG.logSheetName);
  while (files.hasNext()) {
    const f = files.next();
    if (!f.isTrashed()) {
      const book = SpreadsheetApp.openById(f.getId());
      ensureSheets_(book);
      return book;
    }
  }
  const book = SpreadsheetApp.create(CONFIG.logSheetName);
  book.getSheets()[0].setName('Settings');
  ensureSheets_(book);
  return book;
}

function ensureSheets_(book) {
  let s = book.getSheetByName('Settings');
  if (!s) s = book.insertSheet('Settings');
  if (s.getLastRow() === 0) {
    s.getRange(1, 1, 5, 3).setValues([
      ['Setting', 'Value', 'What it does'],
      ['Mode', CONFIG.startMode, 'report-only: email what it would do, change nothing (except holding budgets at the cap). live: make the changes guardrails.yaml allows.'],
      ['Email report to', '', 'Email address(es) for the report, separated by commas.'],
      ['Pause everything', 'no', 'yes: the script does nothing at all (no changes, no emails) until set back to no.'],
      ['', '', 'Log tab: every change made. Latest report tab: the last report. Script built ' + CONFIG.generatedAt + '.'],
    ]);
    try {
      s.getRange(2, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([REPORT_ONLY, LIVE], true).build());
      s.getRange(4, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['no', 'yes'], true).build());
    } catch (e) { /* dropdowns are a nicety */ }
  }
  let log = book.getSheetByName('Log');
  if (!log) log = book.insertSheet('Log');
  if (log.getLastRow() === 0) log.getRange(1, 1, 1, LOG_HEADER.length).setValues([LOG_HEADER]);
  if (!book.getSheetByName('Latest report')) book.insertSheet('Latest report');
}

function readSettings_(book) {
  const s = book.getSheetByName('Settings');
  const rows = s ? s.getDataRange().getValues() : [];
  const val = function (label) {
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]).trim().toLowerCase() === label) return String(rows[i][1] || '').trim();
    }
    return '';
  };
  return {
    mode: val('mode').toLowerCase() === LIVE ? LIVE : REPORT_ONLY,
    emails: val('email report to').split(/[\s,;]+/).filter(function (e) { return /.+@.+\..+/.test(e); }),
    paused: /^(yes|y|true)$/i.test(val('pause everything')),
  };
}

function readLog_(book) {
  const s = book.getSheetByName('Log');
  if (!s || s.getLastRow() < 2) return [];
  return s.getDataRange().getValues().slice(1);
}

function finish_(ctx, settings, reports) {
  const text = render_(ctx, settings, reports);
  Logger.log(text);
  if (ctx.preview) {
    Logger.log('PREVIEW: nothing was written to the log sheet and no email was sent.');
    return;
  }
  if (ctx.newRows.length) {
    const log = ctx.book.getSheetByName('Log');
    log.getRange(log.getLastRow() + 1, 1, ctx.newRows.length, LOG_HEADER.length).setValues(ctx.newRows);
  }
  const latest = ctx.book.getSheetByName('Latest report');
  latest.clearContents();
  const lines = text.split('\n').map(function (l) { return [l]; });
  latest.getRange(1, 1, lines.length, 1).setValues(lines);

  const worth = reports.some(function (r) {
    return r.workDay || r.changes.length || r.alerts.length || r.errors.length;
  });
  if (!worth) return;
  if (!settings.emails.length) {
    Logger.log('No email sent: add your address under "Email report to" in ' + ctx.book.getUrl());
    return;
  }
  const changes = reports.reduce(function (a, r) { return a + r.changes.length; }, 0);
  const asks = reports.reduce(function (a, r) { return a + r.approvals.length + r.alerts.length; }, 0);
  const subject = 'Google Ads ' + (ctx.mode === LIVE ? '' : '(report-only) ') + reports[0].D.pretty + ': ' +
    changes + (ctx.mode === LIVE ? ' change' : ' proposed change') + (changes === 1 ? '' : 's') + ', ' +
    asks + ' for you';
  MailApp.sendEmail(settings.emails.join(','), subject, text);
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function newReport_(acfg, D) {
  return { acfg: acfg, D: D, changes: [], would: [], approvals: [], alerts: [], review: [], notes: [], errors: [], topKeywords: [],
           stats: null, launch: null, workDay: false, monthly: '' };
}

function problemReport_(acfg, problem) {
  const R = newReport_(acfg, dates_(new Date(), AdsApp.currentAccount().getTimeZone()));
  R.errors.push(problem);
  return R;
}

function render_(ctx, settings, reports) {
  const out = [];
  const D = reports.length ? reports[0].D : dates_(ctx.now, AdsApp.currentAccount().getTimeZone());
  out.push('Google Ads autopilot: ' + D.pretty + ' (manager ' + CONFIG.managerAccount + ')');
  out.push(ctx.mode === LIVE
    ? 'Mode: LIVE. The changes below were made; each is in the Log tab and in Google Ads change history.'
    : 'Mode: REPORT-ONLY. Nothing was changed. To let it make the changes listed, set Mode to "live" in the Settings tab.');
  if (ctx.preview) out.push('(Preview run: Google Ads simulated the changes; nothing was saved.)');
  out.push('Settings and log: ' + ctx.book.getUrl());
  reports.forEach(function (R) {
    out.push('');
    out.push('=== ' + R.acfg.name + ' (' + R.acfg.id + ') ===');
    if (R.launch) {
      const daily = R.launch.daysLive <= CONFIG.schedule.dailyForFirstDays;
      out.push(R.launch.before60 ? 'Live for 60+ days. Full review on ' + CONFIG.schedule.weeklyDayName + 's.'
        : 'Live since ' + R.launch.first + ' (day ' + R.launch.daysLive + '). ' + (daily
          ? 'Full review every day until day ' + CONFIG.schedule.dailyForFirstDays + ', then ' + CONFIG.schedule.weeklyDayName + 's.'
          : 'Full review on ' + CONFIG.schedule.weeklyDayName + 's.'));
    }
    if (R.stats) {
      out.push(statLine_('Last 7 days', R.stats.d7, R.stats.dailyBudget, 7));
      out.push(statLine_('Last 30 days', R.stats.d30, R.stats.dailyBudget, 30));
      out.push('Yesterday: ' + money_(R.stats.yesterday.cost) + (R.acfg.maxSpendPerDayUsd ? ' (hard limit ' +
        money_(R.acfg.maxSpendPerDayUsd) + '/day)' : ''));
    }
    if (R.monthly) out.push(R.monthly);
    if (R.workDay === false && R.launch) out.push('(Not a review day: only the daily checks ran.)');
    block_(out, ctx.mode === LIVE ? 'CHANGES MADE' : 'CHANGES IT WOULD MAKE', R.changes);
    block_(out, 'NEEDS YOUR APPROVAL (the script never does these; make the change in Google Ads if you agree)', R.approvals);
    block_(out, 'ALERTS', R.alerts);
    block_(out, 'WHERE THE MONEY WENT (top keywords, last ' + CONFIG.keywordReview.lookbackDays + ' days)', R.topKeywords);
    block_(out, 'SEARCH TERMS FOR YOU TO JUDGE (spend, no rule matched)', R.review);
    block_(out, 'NOTES', R.notes);
    block_(out, 'ERRORS (the rest of the review still ran)', R.errors);
    if (!R.changes.length && !R.approvals.length && !R.alerts.length && !R.errors.length) out.push('Nothing to change today.');
  });
  return out.join('\n');
}

function block_(out, title, items) {
  if (!items.length) return;
  out.push('');
  out.push(title);
  items.forEach(function (i) { out.push('  - ' + i); });
}

function statLine_(label, t, dailyBudget, days) {
  let s = label + ': ' + money_(t.cost);
  if (dailyBudget) s += ' of ' + money_(dailyBudget * days) + ' budget (' + Math.round(100 * t.cost / (dailyBudget * days)) + '%)';
  s += ', ' + plural_(t.clicks, 'click');
  if (t.impressions) s += ', CTR ' + (100 * t.clicks / t.impressions).toFixed(1) + '%';
  if (t.clicks) s += ', avg CPC ' + money_(t.cost / t.clicks);
  if (t.conv > 0) s += ', ' + conv_(t.conv);
  return s;
}

// ---------------------------------------------------------------------------
// Accounts and helpers
// ---------------------------------------------------------------------------

function forEachAccount_(fn) {
  const want = CONFIG.accounts;
  if (typeof AdsManagerApp === 'undefined') {
    const here = AdsApp.currentAccount().getCustomerId();
    const a = want.filter(function (x) { return digits_(x.id) === digits_(here); })[0];
    if (!a) throw new Error('This account (' + here + ') is not in guardrails.yaml. Run the script from the manager account.');
    fn(a);
    return;
  }
  const found = {};
  const it = AdsManagerApp.accounts().withIds(want.map(function (a) { return a.id; })).get();
  while (it.hasNext()) {
    const acc = it.next();
    found[digits_(acc.getCustomerId())] = acc;
  }
  want.forEach(function (a) {
    const acc = found[digits_(a.id)];
    if (!acc) { fn(a, 'Not found under this manager account. Check the ID in guardrails.yaml and the account link.'); return; }
    AdsManagerApp.select(acc);
    fn(a);
  });
}

function section_(R, name, fn) {
  try { fn(); } catch (e) { R.errors.push(name + ': ' + errText_(e)); }
}

function q_(query) {
  const out = [];
  const it = AdsApp.search(query);
  while (it.hasNext()) out.push(it.next());
  return out;
}

function dates_(now, tz) {
  const f = function (d, p) { return Utilities.formatDate(d, tz, p); };
  return {
    today: f(now, 'yyyy-MM-dd'),
    dow: Number(f(now, 'u')),   // 1 = Monday ... 7 = Sunday
    dom: Number(f(now, 'd')),
    pretty: f(now, 'EEE MMM d, yyyy'),
    ago: function (days) { return f(new Date(now.getTime() - days * 864e5), 'yyyy-MM-dd'); },
  };
}

function daysBetween_(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
}

function hasPhrase_(text, phrase) { return (' ' + text + ' ').indexOf(' ' + phrase + ' ') >= 0; }
function norm_(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function n_(v) { const x = Number(v); return isFinite(x) ? x : 0; }
function usd_(micros) { return n_(micros) / 1e6; }
function money_(x) { return '$' + n_(x).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function plural_(count, word) { return count + ' ' + word + (count === 1 ? '' : 's'); }
function conv_(x) { return fmtN_(x) + ' tracked conversion' + (fmtN_(x) === '1' ? '' : 's'); }
function fmtN_(x) { return Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1); }
function digits_(id) { return String(id).replace(/\D/g, ''); }
function sameId_(a, b) { return digits_(a) === digits_(b); }
function toTime_(v) { return v instanceof Date ? v.getTime() : new Date(v).getTime(); }
function errText_(e) { return e && e.message ? e.message : String(e); }
function list_(x) { try { return Array.prototype.slice.call(x).join('; ') || String(x); } catch (e) { return String(x); } }
function adKey_(ad) {
  const offer = ad.labels.filter(function (l) { return /^offer/i.test(l); })[0];
  return ad.campName + ' > ' + ad.agName + (offer ? ' [' + offer + ']' : '');
}
function where_(ad) { return adKey_(ad); }
function get_(obj, path) {
  return String(path).split('.').reduce(function (o, k) { return o === undefined || o === null ? undefined : o[k]; }, obj);
}
