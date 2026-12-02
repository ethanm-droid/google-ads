#!/usr/bin/env python3
"""Validate a campaign.yaml and generate Google Ads Editor import files.

Usage:  python3 tools/build_campaign.py campaigns/cfo-2933-broadway

Writes into <campaign dir>/build/:
  editor_import.csv        ad groups, keywords, ad-group negatives, responsive search ads
  campaign_negatives.txt   paste into a shared negative keyword list
  assets.md                sitelinks / callouts / snippets / call asset, ready to copy
  validation_report.txt    every check that ran; the script exits 1 on any ERROR
"""
import csv
import datetime as dt
import re
import sys
from pathlib import Path

import yaml

LIMITS = {
    "headline": 30, "description": 90, "path": 15, "keyword": 80,
    "sitelink_text": 25, "sitelink_desc": 35, "callout": 25, "snippet_value": 25,
}
PHONE_RE = re.compile(r"\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}")
SUPERLATIVES = re.compile(r"\b(best|#1|number one|top[- ]rated|cheapest|lowest price|guaranteed)\b", re.I)

errors, warnings, notes = [], [], []


def check_len(kind, text, where):
    n = len(text)
    if n > LIMITS[kind]:
        errors.append(f"{where}: {kind} too long ({n}/{LIMITS[kind]}): {text!r}")
    return n


def check_copy(text, where, is_headline=False):
    if PHONE_RE.search(text):
        errors.append(f"{where}: phone numbers are not allowed in ad text (use the call asset): {text!r}")
    if is_headline and "!" in text:
        errors.append(f"{where}: '!' is not allowed in headlines: {text!r}")
    if re.search(r"([!?.])\1", text):
        errors.append(f"{where}: repeated punctuation: {text!r}")
    if SUPERLATIVES.search(text):
        warnings.append(f"{where}: unverified superlative needs third-party proof: {text!r}")
    if re.search(r"\b[A-Z]{5,}\b", text) and not re.search(r"\b(TEMPOE|DC37|32BJ)\b", text):
        warnings.append(f"{where}: ALL-CAPS word may be flagged for excessive capitalization: {text!r}")


def parse_kw(raw):
    raw = raw.strip()
    if raw.startswith("[") and raw.endswith("]"):
        return raw[1:-1], "Exact"
    if raw.startswith('"') and raw.endswith('"'):
        return raw[1:-1], "Phrase"
    return raw, "Broad"


def emit_ad(rows, r, camp_name, name, ag, ad, url, H, HP, D, DP):
    """Validate one responsive search ad and append its CSV row."""
    label = ad.get("label", "")
    tag = name + (f" / {label}" if label else "")
    hl, ds = ad["headlines"], ad["descriptions"]
    if not 3 <= len(hl) <= 15:
        errors.append(f"[{tag}] needs 3-15 headlines, has {len(hl)}")
    if len(hl) < 11:
        warnings.append(f"[{tag}] only {len(hl)} headlines; 11-15 gives better Ad Strength")
    if not 2 <= len(ds) <= 4:
        errors.append(f"[{tag}] needs 2-4 descriptions, has {len(ds)}")
    if len({h.lower() for h in hl}) != len(hl):
        errors.append(f"[{tag}] duplicate headlines")
    for i, h in enumerate(hl, 1):
        check_len("headline", h, f"[{tag}] H{i}"); check_copy(h, f"[{tag}] H{i}", True)
    for i, d in enumerate(ds, 1):
        check_len("description", d, f"[{tag}] D{i}"); check_copy(d, f"[{tag}] D{i}")
    for i, p in enumerate(ag["path"], 1):
        check_len("path", p, f"[{tag}] Path {i}")
        if " " in p:
            errors.append(f"[{tag}] Path {i} contains spaces: {p!r}")
    pins = ad.get("pinned_position_1", [])
    for pn in pins:
        if pn not in hl:
            errors.append(f"[{tag}] pinned headline not in headlines: {pn!r}")
    r.update({"Campaign": camp_name, "Ad group": name, "Ad type": "Responsive search ad",
              "Path 1": ag["path"][0], "Path 2": ag["path"][1], "Final URL": url, "Status": "Enabled",
              "Labels": label})
    for k, kp, v in zip(H, HP, hl):
        r[k] = v
        if v in pins:
            r[kp] = "1"
    dpin = ad.get("pinned_description_1")
    if dpin and dpin not in ds:
        errors.append(f"[{tag}] pinned description not in descriptions: {dpin!r}")
    for k, kp, v in zip(D, DP, ds):
        r[k] = v
        if v == dpin:
            r[kp] = "1"
    rows.append(r)


def main(camp_dir: Path):
    spec = yaml.safe_load((camp_dir / "campaign.yaml").read_text())
    biz, camp = spec["business"], spec["campaign"]
    url = biz["landing_page"]
    out = camp_dir / "build"
    out.mkdir(exist_ok=True)

    # ---- claim checks against business facts ----
    n_plans = len(biz["insurance_accepted"])
    notes.append(f"Insurance plans listed on the page: {n_plans}")
    offers = {o["name"]: o for o in biz.get("offers", [])}
    evergreen_copy, offer_copy = [], []
    for ag in spec["ad_groups"]:
        if ag.get("ad"):
            evergreen_copy += ag["ad"]["headlines"] + ag["ad"]["descriptions"]
        for oa in ag.get("offer_ads", []):
            offer_copy += oa["headlines"] + oa["descriptions"]
            for o in oa.get("offers") or [oa.get("offer")]:
                if o not in offers:
                    errors.append(f"[{ag['name']}] offer ad references unknown offer {o!r}")
    all_copy = evergreen_copy + offer_copy
    for m in re.finditer(r"(\d+)\+ (?:vision & health |insurance |more )?plans", " ".join(all_copy), re.I):
        if int(m.group(1)) > n_plans:
            errors.append(f"Claim '{m.group(0)}' exceeds the {n_plans} plans listed")
    for text in all_copy:
        if re.search(r"\bVSP\b", text):
            errors.append(f"VSP is not an accepted plan but appears in copy: {text!r}")
    today = dt.date.today()
    for offer in offers.values():
        nm = offer["name"]
        pat = offer.get("match") or re.escape(nm)
        in_any = [t for t in all_copy if re.search(pat, t, re.I)]
        if any(re.search(pat, t, re.I) for t in evergreen_copy):
            errors.append(f"Offer '{nm}' is in an evergreen ad; offers belong in labeled offer_ads")
        if not offer.get("use_in_ads"):
            notes.append(f"Offer '{nm}' is not approved for ads")
            if in_any:
                errors.append(f"Offer '{nm}' is not approved for ads but appears in copy: {in_any[0]!r}")
            continue
        ends = dt.date.fromisoformat(str(offer["ends"])) if offer.get("ends") else None
        review = dt.date.fromisoformat(str(offer["review_by"])) if offer.get("review_by") else None
        if ends and ends < today:
            errors.append(f"Offer '{nm}' ended {ends} but is still marked use_in_ads")
        elif ends:
            notes.append(f"Offer '{nm}' runs until {ends} ({(ends - today).days} days left)")
        elif review and review < today:
            errors.append(f"Offer '{nm}' has no end date and its review_by date {review} has passed; re-confirm with the store")
        elif review:
            notes.append(f"Offer '{nm}' has no end date; owner confirmed {offer.get('owner_confirmed')}, re-confirm by {review}")
        elif offer.get("ongoing"):
            notes.append(f"Offer '{nm}' is ongoing (owner confirmed {offer.get('owner_confirmed')}); runs until the owner ends it")
        else:
            warnings.append(f"Offer '{nm}' has no end date; set ends, review_by, or ongoing: true")
        if offer.get("website_says_ends"):
            warnings.append(f"Offer '{nm}': website still says it ended {offer['website_says_ends']}; ask corporate to update /offers/")

    # ---- editor import CSV ----
    H = [f"Headline {i}" for i in range(1, 16)]
    HP = [f"Headline {i} position" for i in range(1, 16)]
    D = [f"Description {i}" for i in range(1, 5)]
    DP = [f"Description {i} position" for i in range(1, 5)]
    header = ["Campaign", "Ad group", "Ad Group Status", "Keyword", "Criterion Type",
              "Ad type", *H, *HP, *D, *DP, "Path 1", "Path 2", "Final URL", "Status", "Labels"]
    rows = []
    blank = lambda: {k: "" for k in header}
    ads_by_group = {ag["name"]: ag.get("ad") for ag in spec["ad_groups"]}
    kw_count = ad_count = 0
    for ag in spec["ad_groups"]:
        name = ag["name"]
        r = blank(); r.update({"Campaign": camp["name"], "Ad group": name, "Ad Group Status": ag["status"]}); rows.append(r)
        seen = set()
        for raw in ag["keywords"]:
            text, mt = parse_kw(raw)
            where = f"[{name}] keyword"
            check_len("keyword", text, where)
            if len(text.split()) > 10:
                errors.append(f"{where}: more than 10 words: {text!r}")
            if (text.lower(), mt) in seen:
                errors.append(f"{where}: duplicate {mt} keyword {text!r}")
            seen.add((text.lower(), mt))
            r = blank(); r.update({"Campaign": camp["name"], "Ad group": name, "Keyword": text, "Criterion Type": mt}); rows.append(r)
            kw_count += 1
        for raw in ag.get("negatives", []):
            text, mt = parse_kw(raw)
            for kraw in ag["keywords"]:
                if f" {text.lower()} " in f" {parse_kw(kraw)[0].lower()} ":
                    errors.append(f"[{name}] ad-group negative {raw} blocks its own keyword {kraw}")
            r = blank(); r.update({"Campaign": camp["name"], "Ad group": name, "Keyword": text, "Criterion Type": f"Negative {mt}"}); rows.append(r)
        ad = ag.get("ad") or (ads_by_group.get(ag.get("ad_copy_from")) if ag.get("ad_copy_from") else None)
        if not ad:
            warnings.append(f"[{name}] has no ad yet (ad group is {ag['status']})")
            continue
        for one in [ad] + ag.get("offer_ads", []):
            emit_ad(rows, blank(), camp["name"], name, ag, one, url, H, HP, D, DP)
            ad_count += 1

    with open(out / "editor_import.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=header); w.writeheader(); w.writerows(rows)
    notes.append(f"editor_import.csv: {len(spec['ad_groups'])} ad groups, {kw_count} keywords, {ad_count} ads")

    # ---- campaign negatives ----
    neg_lines, seen = [], set()
    for group, items in spec["negative_keywords"].items():
        for raw in items:
            if raw.lower() in seen:
                warnings.append(f"duplicate campaign negative {raw}")
            seen.add(raw.lower()); neg_lines.append(raw)
    # a negative must not block one of our own keywords
    for ag in spec["ad_groups"]:
        if ag["status"] != "Enabled":
            continue
        for raw in ag["keywords"]:
            kw = " " + parse_kw(raw)[0].lower() + " "
            for neg in neg_lines:
                n = " " + parse_kw(neg)[0].lower() + " "
                if n in kw:
                    errors.append(f"campaign negative {neg} blocks keyword {raw} in [{ag['name']}]")
    (out / "campaign_negatives.txt").write_text("\n".join(neg_lines) + "\n")
    notes.append(f"campaign_negatives.txt: {len(neg_lines)} negatives")

    # ---- assets ----
    a = spec["assets"]
    md = ["# Assets: copy/paste into Google Ads (Campaign > Assets > +)\n", "## Sitelinks\n",
          "| Link text | Description 1 | Description 2 | Final URL |", "|---|---|---|---|"]
    for s in a["sitelinks"]:
        check_len("sitelink_text", s["text"], "sitelink"); check_len("sitelink_desc", s["d1"], "sitelink d1")
        check_len("sitelink_desc", s["d2"], "sitelink d2")
        md.append(f"| {s['text']} | {s['d1']} | {s['d2']} | {s['url']} |")
    md += ["\n## Callouts\n"] + [f"- {c}" for c in a["callouts"]]
    for c in a["callouts"]:
        check_len("callout", c, "callout")
    for sn in a["structured_snippets"]:
        md += [f"\n## Structured snippet: header \"{sn['header']}\"\n"] + [f"- {v}" for v in sn["values"]]
        if not 3 <= len(sn["values"]) <= 10:
            errors.append(f"snippet {sn['header']} needs 3-10 values")
        for v in sn["values"]:
            check_len("snippet_value", v, f"snippet {sn['header']}")
    c = a["call"]
    md += ["\n## Call asset\n", f"- Phone: {c['phone']} (United States)", f"- Conversion action: {c['conversion']}",
           "- Schedule: " + "; ".join(f"{k} {v[0]}-{v[1]}" for k, v in c["schedule"].items())]
    if a.get("promotions"):
        md += ["\n## Promotions (Assets > + > Promotion; occasion: none)\n",
               "| Promotion type | Discount | Item (max 20) | Final URL |", "|---|---|---|---|"]
        for pr in a["promotions"]:
            if len(pr["item"]) > 20:
                errors.append(f"promotion item too long ({len(pr['item'])}/20): {pr['item']!r}")
            md.append(f"| {pr['type']} | {pr['discount']} | {pr['item']} | {pr['url']} |")
    md += ["\n## Location asset\n", f"- {a['location']}", "\n## Image assets\n"]
    for img in a["images"]:
        f = camp_dir / img["file"]
        if not f.exists():
            errors.append(f"image missing: {img['file']}")
        md.append(f"- `{img['file']}` ({img['size']}): {img['source']}")
    (out / "assets.md").write_text("\n".join(md) + "\n")

    report = ["VALIDATION REPORT", f"generated {dt.datetime.now():%Y-%m-%d %H:%M}", ""]
    report += [f"ERROR   {e}" for e in errors] + [f"WARNING {w}" for w in warnings] + [f"OK      {n}" for n in notes]
    (out / "validation_report.txt").write_text("\n".join(report) + "\n")
    print("\n".join(report))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1] if len(sys.argv) > 1 else "campaigns/cfo-2933-broadway")))
