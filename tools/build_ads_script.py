#!/usr/bin/env python3
"""Build the Google Ads Script from automation/guardrails.yaml and each account's campaign.yaml.

Usage:  python3 tools/build_ads_script.py

Writes automation/build/google_ads_script.js, the file you paste into Google Ads
(steps in automation/SETUP.md). Exits 1 if a negative-keyword rule would block one
of an account's own keywords, or if the configuration is incomplete.
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_campaign import parse_kw  # noqa: E402  same keyword syntax as the campaign build

ROOT = Path(__file__).resolve().parent.parent
GUARDRAILS = ROOT / "automation" / "guardrails.yaml"
TEMPLATE = ROOT / "automation" / "google_ads_script.template.js"
OUT = ROOT / "automation" / "build" / "google_ads_script.js"
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

errors, warnings, notes = [], [], []


def has_phrase(text, phrase):
    return f" {phrase} " in f" {text} "


def check_phrase(where, phrase, keywords, campaign_negatives):
    if phrase != phrase.strip().lower() or re.search(r'["\[\]+]', phrase):
        errors.append(f"{where}: write rule phrases in lower case without quotes or brackets: {phrase!r}")
    if len(phrase) > 80 or len(phrase.split()) > 10:
        errors.append(f"{where}: too long for a keyword: {phrase!r}")
    for group, kw in keywords:
        if has_phrase(kw, phrase):
            errors.append(f"{where}: \"{phrase}\" would block the keyword \"{kw}\" in [{group}]")
    if phrase in campaign_negatives:
        warnings.append(f"{where}: \"{phrase}\" is already a campaign negative (harmless, but redundant)")


def account_config(acc_id, acc, rules):
    spec_path = ROOT / acc["spec"]
    spec = yaml.safe_load(spec_path.read_text())
    biz, camp = spec["business"], spec["campaign"]
    tag = f"[{acc_id}]"
    if spec.get("account", {}).get("customer_id") != acc_id:
        errors.append(f"{tag} {acc['spec']} has customer_id {spec.get('account', {}).get('customer_id')!r}")

    keywords = [(ag["name"], parse_kw(k)[0].lower()) for ag in spec["ad_groups"] for k in ag["keywords"]]
    campaign_negatives = [parse_kw(n)[0].lower() for items in spec["negative_keywords"].values() for n in items]

    seen = {}
    for cat, items in rules.items():
        for p in items:
            if p in seen:
                warnings.append(f"rule phrase \"{p}\" is listed under both {seen[p]} and {cat}")
            seen[p] = cat
            check_phrase(f"{tag} irrelevant_phrases.{cat}", p, keywords, campaign_negatives)
    for p in acc.get("other_places", []):
        if p in seen:
            warnings.append(f"{tag} other place \"{p}\" is also listed under {seen[p]}")
        check_phrase(f"{tag} other_places", p, keywords, campaign_negatives)

    # Offers: the script pauses any enabled ad that mentions one not approved or past its end date.
    offers = []
    for o in biz.get("offers", []):
        pattern = o.get("match") or re.escape(o["name"])
        try:
            re.compile(pattern)
        except re.error as e:
            errors.append(f"{tag} offer {o['name']!r}: bad match pattern ({e})")
        offers.append({"name": o["name"], "match": pattern, "useInAds": bool(o.get("use_in_ads")),
                       "ends": str(o["ends"]) if o.get("ends") else None})
    offer_res = [re.compile(o["match"], re.I) for o in offers]

    # Approved headlines the script may swap in: the ad's own list, plus store-level ones used in 2+ ad groups.
    pools, counts, first_seen = {}, {}, []
    for ag in spec["ad_groups"]:
        if ag.get("ad"):
            pools[ag["name"]] = list(ag["ad"]["headlines"])
            for h in dict.fromkeys(ag["ad"]["headlines"]):
                counts[h] = counts.get(h, 0) + 1
                if h not in first_seen:
                    first_seen.append(h)
        for oa in ag.get("offer_ads", []):
            if oa.get("label"):
                pools[f"{ag['name']}|{oa['label']}"] = list(oa["headlines"])
    generic = [h for h in first_seen if counts[h] >= 2 and not any(r.search(h) for r in offer_res)]
    generic.sort(key=lambda h: -counts[h])
    for h in generic:
        if len(h) > 30:
            errors.append(f"{tag} approved headline over 30 characters: {h!r}")

    # Budget: Google can spend up to 2x the daily budget in a day, so the cap must keep 2x under the hard limit.
    cap, hard, planned = acc.get("daily_budget_cap_usd"), acc.get("max_spend_per_day_usd"), camp.get("daily_budget_usd")
    if not cap:
        errors.append(f"{tag} daily_budget_cap_usd is missing in guardrails.yaml")
    elif hard and 2 * cap > hard:
        errors.append(f"{tag} a ${cap}/day cap lets Google spend up to ${2 * cap} in a day, over the ${hard} limit; "
                      f"the cap must be at most ${hard / 2:g}")
    if cap and planned and planned > cap:
        errors.append(f"{tag} campaign.yaml daily_budget_usd ${planned} is above the ${cap} cap in guardrails.yaml")
    if hard and camp.get("max_spend_per_day_usd") not in (None, hard):
        errors.append(f"{tag} max_spend_per_day_usd differs between campaign.yaml and guardrails.yaml")
    if cap and hard:
        notes.append(f"{tag} budget ${planned}/day, cap ${cap}/day: no day can spend more than ${2 * cap:g} (limit ${hard})")

    paused = []
    for ag in spec["ad_groups"]:
        if ag.get("status") == "Paused":
            blocked = sorted({f'"{n}"' for n in campaign_negatives for k in ag["keywords"]
                              if has_phrase(parse_kw(k)[0].lower(), n)})
            paused.append({"name": ag["name"], "blockedBy": blocked})

    notes.append(f"{tag} {len(keywords)} keywords checked against "
                 f"{sum(len(v) for v in rules.values()) + len(acc.get('other_places', []))} rule phrases; "
                 f"{len(generic)} store-level approved headlines; {len(offers)} offers tracked")
    return {
        "id": acc_id,
        "name": acc["name"],
        "campaignName": camp["name"],
        "dailyBudgetCapUsd": acc.get("daily_budget_cap_usd"),
        "negativeList": acc.get("negative_list"),
        "otherPlaces": acc.get("other_places", []),
        "radiusKm": camp.get("location", {}).get("radius_km"),
        "plannedDailyBudgetUsd": planned,
        "maxSpendPerDayUsd": hard,
        "offers": offers,
        "headlinePools": pools,
        "genericHeadlines": generic,
        "pausedTestAdGroups": paused,
    }


def main():
    g = yaml.safe_load(GUARDRAILS.read_text())
    auto = g["auto"]
    neg, hl, mc = auto["add_negative_keywords"], auto["replace_weak_headlines"], auto["max_cpc_limit"]
    kr = g["keyword_review"]
    sched = g["schedule"]

    if neg.get("match_type") != "phrase":
        errors.append("add_negative_keywords.match_type: only phrase is supported")
    if g.get("start_mode") not in ("report-only", "live"):
        errors.append("start_mode must be report-only or live")
    if sched.get("weekly_day") not in DAYS:
        errors.append(f"schedule.weekly_day must be one of {', '.join(DAYS)}")
    lo, hi = mc["range_usd"]
    if not lo < hi:
        errors.append("max_cpc_limit.range_usd must be [low, high]")

    rules = neg["irrelevant_phrases"]
    accounts = [account_config(acc_id, acc, rules) for acc_id, acc in g["accounts"].items()]

    config = {
        "generatedAt": dt.date.today().isoformat(),
        "managerAccount": g["manager_account"],
        "logSheetName": g["log_sheet_name"],
        "startMode": g["start_mode"],
        "schedule": {
            "dailyForFirstDays": sched["daily_for_first_days"],
            "weeklyDay": DAYS.index(sched["weekly_day"]) + 1 if sched.get("weekly_day") in DAYS else 1,
            "weeklyDayName": sched.get("weekly_day", "Monday"),
        },
        "negatives": {
            "lookbackDays": neg["lookback_days"],
            "maxPerWeek": neg["max_per_account_per_week"],
            "reviewMinClicks": neg["report_unmatched_terms_with"]["min_clicks"],
            "reviewMinCostUsd": neg["report_unmatched_terms_with"]["min_cost_usd"],
            "categories": rules,
        },
        "keywordReview": {
            "lookbackDays": kr["lookback_days"],
            "topN": kr["top_keywords_listed"],
            "minCostUsd": kr["propose_pause_when"]["min_cost_usd"],
            "ctrUnderPct": kr["propose_pause_when"]["ctr_under_pct"],
        },
        "headlines": {
            "minImpressions": hl["min_impressions"],
            "maxPerAdPerMonth": hl["max_per_ad_per_month"],
        },
        "maxCpc": {
            "stepUsd": mc["step_usd"],
            "minUsd": lo,
            "maxUsd": hi,
            "raiseIf": {
                "spendUnderPctOfBudget": mc["raise_if"]["spend_under_pct_of_budget"],
                "rankLostOverPct": mc["raise_if"]["rank_lost_impression_share_over_pct"],
            },
            "lowerIf": {
                "budgetLostOverPct": mc["lower_if"]["budget_lost_impression_share_over_pct"],
                "avgCpcOverPctOfLimit": mc["lower_if"]["avg_cpc_over_pct_of_limit"],
            },
        },
        "accounts": accounts,
    }

    template = TEMPLATE.read_text()
    for marker in ("__CONFIG__", "__LOG_SHEET_NAME__", "__GENERATED_NOTE__"):
        if template.count(marker) != 1:
            errors.append(f"template must contain {marker} exactly once")

    report = [f"ERROR   {e}" for e in errors] + [f"WARNING {w}" for w in warnings] + [f"OK      {n}" for n in notes]
    if errors:
        print("\n".join(report))
        print("\nNot written: fix the errors above.")
        return 1

    script = (template
              .replace("__CONFIG__", json.dumps(config, indent=2, ensure_ascii=False))
              .replace("__LOG_SHEET_NAME__", g["log_sheet_name"])
              .replace("__GENERATED_NOTE__",
                       f"GENERATED {config['generatedAt']} by tools/build_ads_script.py from automation/guardrails.yaml "
                       "and each account's campaign.yaml. Don't edit this file: edit those, rebuild, and paste again."))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(script)
    report.append(f"OK      wrote {OUT.relative_to(ROOT)} ({len(script.splitlines())} lines)")
    print("\n".join(report))
    return 0


if __name__ == "__main__":
    sys.exit(main())
