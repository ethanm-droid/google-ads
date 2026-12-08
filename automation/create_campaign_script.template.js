/**
 * Cohen's Fashion Optical: ONE-TIME campaign builder (website path)
 * __GENERATED_NOTE__
 *
 * Use this only if the campaign was created in the Google Ads website instead of Google Ads Editor
 * (LAUNCH.md, "Step 4 (website instead of Editor)"). It adds the ad groups, keywords, ad-group negative
 * keywords and ads that the Editor import would add, to the campaign you created and PAUSED.
 *
 *  - It only works on a PAUSED campaign with the exact name below, and never switches anything on.
 *  - It never changes campaign settings (budget, bidding, location, networks).
 *  - Anything already there is left alone, so running it twice is safe.
 *  - It pauses the ad group and ad the website wizard creates, since they aren't part of the plan.
 *  - Paste it into the manager account (260-160-7462) or into the 2933 Broadway account itself, click
 *    Preview first, then Run. Afterwards you can delete it: it has nothing more to do.
 */

const DATA = __DATA__;

function main() {
  const R = {
    preview: AdsApp.getExecutionInfo().isPreview(),
    created: { adGroups: [], keywords: 0, negatives: 0, ads: 0, labels: [], labelled: 0 },
    existing: { adGroups: 0, keywords: 0, negatives: 0, ads: 0, labels: 0 },
    paused: [],
    check: [],
    errors: [],
    stopped: null,
    planned: [],
  };
  try {
    selectAccount_();
    build_(R, findCampaign_());
  } catch (e) {
    if (e && e.stop) R.stopped = e.message;
    else R.errors.push('Stopped with an error: ' + errText_(e));
  }
  Logger.log(render_(R));
}

// ---------------------------------------------------------------------------
// Account and campaign
// ---------------------------------------------------------------------------

function selectAccount_() {
  if (typeof AdsManagerApp !== 'undefined') {
    const it = AdsManagerApp.accounts().withIds([DATA.accountId]).get();
    if (!it.hasNext()) {
      throw stop_('Account ' + DATA.accountId + ' was not found under this manager account. Check that it is ' +
        'linked (manager account → Accounts), or paste this script into the 2933 Broadway account itself.');
    }
    AdsManagerApp.select(it.next());
    return;
  }
  const here = AdsApp.currentAccount().getCustomerId();
  if (digits_(here) !== digits_(DATA.accountId)) {
    throw stop_('This script is for account ' + DATA.accountId + ', but it is running in ' + here +
      '. Run it in that account or in the manager account.');
  }
}

function findCampaign_() {
  const matches = [];
  const it = AdsApp.campaigns().get();
  while (it.hasNext()) {
    const c = it.next();
    if (c.isRemoved && c.isRemoved()) continue;
    if (c.getName() === DATA.campaignName) matches.push(c);
  }
  if (!matches.length) {
    throw stop_('There is no campaign named "' + DATA.campaignName + '" in account ' + DATA.accountId +
      '. Create it in the website first, with exactly this name, publish it, pause it, then run this script again.');
  }
  if (matches.length > 1) {
    throw stop_('More than one campaign is named "' + DATA.campaignName + '". Remove or rename the extra one first.');
  }
  const c = matches[0];
  if (c.isEnabled()) {
    throw stop_('The campaign "' + DATA.campaignName + '" is switched on. Pause the campaign first ' +
      '(Campaigns → click the green dot → Paused), then run this script again. Setup has to finish ' +
      '(location, negatives, checks) before anything spends.');
  }
  return c;
}

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

function build_(R, campaign) {
  const existing = {};
  const it = campaign.adGroups().get();
  while (it.hasNext()) {
    const g = it.next();
    existing[g.getName()] = g;
  }
  const ours = {};
  DATA.adGroups.forEach(function (spec) { ours[spec.name] = true; });

  // The website wizard always creates an ad group (with an AI-written ad). It isn't part of the plan.
  Object.keys(existing).forEach(function (name) {
    if (ours[name] || !existing[name].isEnabled()) return;
    item_(R, 'Pausing ad group "' + name + '"', function () {
      existing[name].pause();
      R.paused.push('ad group "' + name + '" (not part of the plan; the website wizard creates one)');
    });
  });

  ensureLabels_(R);

  DATA.adGroups.forEach(function (spec) {
    item_(R, 'Ad group "' + spec.name + '"', function () {
      let g = existing[spec.name];
      if (g) {
        R.existing.adGroups++;
      } else {
        const op = campaign.newAdGroupBuilder().withName(spec.name).withStatus(spec.status).build();
        if (!op.isSuccessful()) throw new Error('not created: ' + list_(op.getErrors()));
        R.created.adGroups.push(spec.name + (spec.status === 'PAUSED' ? ' (paused)' : ''));
        g = op.getResult();
        if (!g) {
          // Preview doesn't always hand back the new ad group, so count what would go into it.
          R.created.keywords += spec.keywords.length;
          R.created.negatives += spec.negatives.length;
          R.created.ads += spec.ads.length;
          R.planned.push(spec.name);
          return;
        }
      }
      addKeywords_(R, g, spec);
      addNegatives_(R, g, spec);
      addAds_(R, g, spec);
    });
  });
}

function addKeywords_(R, g, spec) {
  const have = {};
  const it = g.keywords().get();
  while (it.hasNext()) {
    const k = it.next();
    have[kwKey_(k.getMatchType(), k.getText())] = k;
  }
  const want = {};
  spec.keywords.forEach(function (k) {
    const key = kwKey_(k.match, k.text);
    want[key] = true;
    if (have[key]) { R.existing.keywords++; return; }
    const text = k.match === 'EXACT' ? '[' + k.text + ']' : '"' + k.text + '"';
    item_(R, 'Keyword ' + text + ' in "' + spec.name + '"', function () {
      const op = g.newKeywordBuilder().withText(text).build();
      if (!op.isSuccessful()) throw new Error(list_(op.getErrors()));
      R.created.keywords++;
    });
  });
  // Keywords someone added by hand: broad match is never used, so pause it; anything else is only reported.
  Object.keys(have).forEach(function (key) {
    if (want[key]) return;
    const k = have[key];
    if (k.getMatchType() === 'BROAD' && k.isEnabled()) {
      item_(R, 'Pausing broad match keyword ' + k.getText(), function () {
        k.pause();
        R.paused.push('broad match keyword ' + k.getText() + ' in "' + spec.name + '"');
      });
    } else {
      R.check.push('Keyword ' + k.getText() + ' in "' + spec.name + '" is not in the plan. Left as it is.');
    }
  });
}

function addNegatives_(R, g, spec) {
  const have = {};
  const it = g.negativeKeywords().get();
  while (it.hasNext()) {
    const n = it.next();
    have[kwKey_(n.getMatchType(), n.getText())] = true;
  }
  spec.negatives.forEach(function (n) {
    if (have[kwKey_('PHRASE', n)]) { R.existing.negatives++; return; }
    item_(R, 'Negative keyword "' + n + '" in "' + spec.name + '"', function () {
      g.createNegativeKeyword('"' + n + '"');
      R.created.negatives++;
    });
  });
}

function addAds_(R, g, spec) {
  const ours = {};
  spec.ads.forEach(function (a) { ours[headKey_(a.headlines)] = true; });
  const have = {};
  const others = [];
  const it = g.ads().get();
  while (it.hasNext()) {
    const ad = it.next();
    let key = null;
    try {
      key = ad.getType() === 'RESPONSIVE_SEARCH_AD' ? headKey_(ad.asType().responsiveSearchAd().getHeadlines()) : '';
    } catch (e) {
      R.check.push('Couldn\'t read an ad in "' + spec.name + '" (' + errText_(e) + '). Check that ad group by hand.');
    }
    if (key) have[key] = true;
    if (key !== null && !ours[key]) others.push(ad);
  }

  spec.ads.forEach(function (a) {
    if (have[headKey_(a.headlines)]) { R.existing.ads++; return; }
    item_(R, 'Ad "' + a.headlines[0].text + '" in "' + spec.name + '"', function () {
      let b = g.newAd().responsiveSearchAdBuilder()
        .withHeadlines(a.headlines.map(asset_))
        .withDescriptions(a.descriptions.map(asset_))
        .withFinalUrl(a.finalUrl);
      if (a.path1) b = b.withPath1(a.path1);
      if (a.path2) b = b.withPath2(a.path2);
      const op = b.build();
      if (!op.isSuccessful()) throw new Error(list_(op.getErrors()));
      R.created.ads++;
      const ad = op.getResult();
      if (!ad) return;   // Preview: nothing to label
      if (a.status === 'PAUSED') ad.pause();
      a.labels.forEach(function (l) {
        try {
          ad.applyLabel(l);
          R.created.labelled++;
        } catch (e) {
          R.errors.push('The ad "' + a.headlines[0].text + '" in "' + spec.name + '" was created, but the label "' + l +
            '" couldn\'t be applied (' + errText_(e) + '). Add it by hand: Ads → tick the ad → Label.');
        }
      });
    });
  });

  // The wizard's AI-written ad (or any other ad that isn't in the plan) is paused, never deleted.
  others.forEach(function (ad) {
    if (!ad.isEnabled()) return;
    item_(R, 'Pausing an ad in "' + spec.name + '"', function () {
      ad.pause();
      R.paused.push('ad ' + adName_(ad) + ' in "' + spec.name + '" (not part of the plan)');
    });
  });
}

function ensureLabels_(R) {
  const need = {};
  DATA.adGroups.forEach(function (g) {
    g.ads.forEach(function (a) { a.labels.forEach(function (l) { need[l] = true; }); });
  });
  if (!Object.keys(need).length) return;
  const have = {};
  const it = AdsApp.labels().get();
  while (it.hasNext()) have[it.next().getName()] = true;
  Object.keys(need).forEach(function (l) {
    if (have[l]) { R.existing.labels++; return; }
    item_(R, 'Label "' + l + '"', function () {
      AdsApp.createLabel(l, 'Ads that mention a time-limited offer. Pause them when the offer ends.');
      R.created.labels.push(l);
    });
  });
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function render_(R) {
  const out = [];
  const verb = R.preview ? 'WOULD ' : '';
  out.push('ONE-TIME CAMPAIGN BUILDER: "' + DATA.campaignName + '" (' + DATA.accountId + ')');
  if (R.preview) out.push('PREVIEW: nothing was changed. This is what clicking Run would do.');
  out.push('');
  if (R.stopped) {
    out.push('STOPPED: ' + R.stopped);
    out.push('Nothing was changed.');
    return out.join('\n');
  }
  const c = R.created;
  out.push(verb + 'CREATE');
  out.push('  Ad groups: ' + c.adGroups.length + (c.adGroups.length ? ' (' + c.adGroups.join(', ') + ')' : ''));
  out.push('  Keywords: ' + c.keywords);
  out.push('  Ad-group negative keywords: ' + c.negatives);
  out.push('  Ads: ' + c.ads);
  out.push('  Labels: ' + c.labels.length + (c.labels.length ? ' (' + c.labels.join(', ') + ')' : ''));
  if (R.planned.length) {
    out.push('  (Preview counts what goes into the new ad groups without simulating each item.)');
  }
  const e = R.existing;
  if (e.adGroups + e.keywords + e.negatives + e.ads + e.labels) {
    out.push('');
    out.push('ALREADY THERE (left as it was)');
    out.push('  Ad groups: ' + e.adGroups + ', keywords: ' + e.keywords + ', negatives: ' + e.negatives +
      ', ads: ' + e.ads + ', labels: ' + e.labels);
  }
  if (R.paused.length) {
    out.push('');
    out.push(verb + 'PAUSE');
    R.paused.forEach(function (p) { out.push('  - ' + p); });
  }
  if (R.check.length) {
    out.push('');
    out.push('CHECK BY HAND');
    R.check.forEach(function (p) { out.push('  - ' + p); });
  }
  if (R.errors.length) {
    out.push('');
    out.push('ERRORS (everything else went ahead; send me these lines)');
    R.errors.forEach(function (p) { out.push('  - ' + p); });
  }
  out.push('');
  const total = DATA.counts;
  out.push('The plan: ' + total.adGroups + ' ad groups, ' + total.keywords + ' keywords, ' + total.negatives +
    ' ad-group negatives, ' + total.ads + ' ads.');
  if (R.preview) {
    out.push('NEXT: if this looks right, click Run. The campaign stays paused either way.');
  } else {
    out.push('NEXT: LAUNCH.md Step 5 (location, the CFO228 negatives list, assets), then Step 6 checks. ' +
      'The campaign is still paused. This script has done its job: you can delete it ' +
      '(Tools → Bulk actions → Scripts). Running it again is safe: it only adds what is missing.');
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function item_(R, what, fn) {
  try { fn(); } catch (e) { R.errors.push(what + ': ' + errText_(e)); }
}
function stop_(message) { const e = new Error(message); e.stop = true; return e; }
function asset_(x) { return x.pin ? { text: x.text, pinning: x.pin } : { text: x.text }; }
function textOf_(h) {
  if (typeof h === 'string') return h;
  if (h && h.text != null) return String(h.text);
  if (h && typeof h.getText === 'function') return String(h.getText());
  return '';
}
function headKey_(heads) {
  return Array.prototype.slice.call(heads || []).map(function (h) { return textOf_(h).trim().toLowerCase(); })
    .filter(function (t) { return t; }).sort().join('|');
}
function kwKey_(match, text) {
  return String(match || '').toUpperCase() + '|' + String(text || '').replace(/["\[\]+]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
}
function adName_(ad) {
  try {
    const h = ad.asType().responsiveSearchAd().getHeadlines();
    if (h && h.length) return '"' + textOf_(h[0]) + '"';
  } catch (e) { /* not a responsive search ad */ }
  try { return '#' + ad.getId(); } catch (e) { return '(unnamed)'; }
}
function digits_(id) { return String(id).replace(/\D/g, ''); }
function errText_(e) { return e && e.message ? e.message : String(e); }
function list_(x) { try { return Array.prototype.slice.call(x).join('; ') || String(x); } catch (e) { return String(x); } }
