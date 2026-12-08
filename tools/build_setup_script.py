#!/usr/bin/env python3
"""Build the one-time campaign builder script, for when the campaign is created in the Google Ads website.

Usage:  python3 tools/build_setup_script.py [campaigns/cfo-2933-broadway]

Reads the campaign's already-validated build/editor_import.csv (run tools/build_campaign.py first),
so the website path gets exactly the ad groups, keywords, negatives and ads the Editor import would.
Writes automation/build/create_campaign_script.js. Steps: LAUNCH.md, "Step 4 (website instead of Editor)".
"""
import csv
import datetime as dt
import json
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "automation" / "create_campaign_script.template.js"
OUT = ROOT / "automation" / "build" / "create_campaign_script.js"
MATCH = {"Phrase": "PHRASE", "Exact": "EXACT"}
STATUS = {"Enabled": "ENABLED", "Paused": "PAUSED", "": "ENABLED"}


def main(camp_dir: Path) -> int:
    errors = []
    spec = yaml.safe_load((camp_dir / "campaign.yaml").read_text())
    account_id = spec["account"]["customer_id"]
    campaign_name = spec["campaign"]["name"]
    rows = list(csv.DictReader((camp_dir / "build" / "editor_import.csv").open(encoding="utf-8-sig")))

    groups, order = {}, []

    def group(name):
        if name not in groups:
            groups[name] = {"name": name, "status": "ENABLED", "keywords": [], "negatives": [], "ads": []}
            order.append(name)
        return groups[name]

    for i, r in enumerate(rows, start=2):
        where = f"editor_import.csv line {i}"
        if r["Campaign"] != campaign_name:
            errors.append(f"{where}: campaign {r['Campaign']!r} is not {campaign_name!r}")
            continue
        g = group(r["Ad group"])
        if r["Ad type"]:
            if r["Ad type"] != "Responsive search ad":
                errors.append(f"{where}: unsupported ad type {r['Ad type']!r}")
                continue
            heads, descs = [], []
            for n in range(1, 16):
                text, pos = r.get(f"Headline {n}", ""), r.get(f"Headline {n} position", "")
                if text:
                    if pos and pos not in ("1", "2", "3"):
                        errors.append(f"{where}: headline {n} position {pos!r}")
                    heads.append({"text": text, "pin": f"HEADLINE_{pos}" if pos else None})
            for n in range(1, 5):
                text, pos = r.get(f"Description {n}", ""), r.get(f"Description {n} position", "")
                if text:
                    if pos and pos not in ("1", "2"):
                        errors.append(f"{where}: description {n} position {pos!r}")
                    descs.append({"text": text, "pin": f"DESCRIPTION_{pos}" if pos else None})
            if not 3 <= len(heads) <= 15 or not 2 <= len(descs) <= 4:
                errors.append(f"{where}: an ad needs 3-15 headlines and 2-4 descriptions")
            if any(len(h["text"]) > 30 for h in heads) or any(len(d["text"]) > 90 for d in descs):
                errors.append(f"{where}: headline over 30 or description over 90 characters")
            g["ads"].append({
                "headlines": heads, "descriptions": descs,
                "path1": r["Path 1"], "path2": r["Path 2"], "finalUrl": r["Final URL"],
                "status": STATUS.get(r["Status"], "ENABLED"),
                "labels": [l.strip() for l in r["Labels"].split(";") if l.strip()],
            })
        elif r["Keyword"]:
            ctype = r["Criterion Type"]
            if ctype == "Negative Phrase":
                g["negatives"].append(r["Keyword"])
            elif ctype in MATCH:
                g["keywords"].append({"text": r["Keyword"], "match": MATCH[ctype]})
            else:
                errors.append(f"{where}: unsupported criterion type {ctype!r} (never broad match)")
        elif r["Ad Group Status"]:
            g["status"] = STATUS[r["Ad Group Status"]]

    data = {
        "generatedAt": dt.date.today().isoformat(),
        "accountId": account_id,
        "campaignName": campaign_name,
        "adGroups": [groups[n] for n in order],
    }
    counts = {
        "adGroups": len(order),
        "keywords": sum(len(g["keywords"]) for g in groups.values()),
        "negatives": sum(len(g["negatives"]) for g in groups.values()),
        "ads": sum(len(g["ads"]) for g in groups.values()),
    }
    for g in groups.values():
        if not g["ads"] or not g["keywords"]:
            errors.append(f"ad group {g['name']!r} has no ads or no keywords")
    data["counts"] = counts

    template = TEMPLATE.read_text()
    for marker in ("__DATA__", "__GENERATED_NOTE__"):
        if template.count(marker) != 1:
            errors.append(f"template must contain {marker} exactly once")
    if errors:
        print("\n".join(f"ERROR   {e}" for e in errors))
        print("\nNot written: fix the errors above.")
        return 1

    script = (template
              .replace("__DATA__", json.dumps(data, indent=2, ensure_ascii=False))
              .replace("__GENERATED_NOTE__",
                       f"GENERATED {data['generatedAt']} by tools/build_setup_script.py from "
                       f"{(camp_dir / 'build' / 'editor_import.csv').relative_to(ROOT)}. Don't edit this file."))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(script)
    print(f"OK      {campaign_name} ({account_id}): {counts['adGroups']} ad groups, {counts['keywords']} keywords, "
          f"{counts['negatives']} ad-group negatives, {counts['ads']} ads")
    print(f"OK      wrote {OUT.relative_to(ROOT)} ({len(script.splitlines())} lines)")
    return 0


if __name__ == "__main__":
    arg = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("campaigns/cfo-2933-broadway")
    sys.exit(main((ROOT / arg) if not arg.is_absolute() else arg))
