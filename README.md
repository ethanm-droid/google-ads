# google-ads

Google Ads campaigns, kept as code. Each campaign lives in `campaigns/<name>/campaign.yaml`, the single source of truth. A build script validates it against Google's limits and policy rules and generates import files.

```
campaigns/
  cfo-2933-broadway/          Cohen's Fashion Optical, 2933 Broadway (Morningside Heights)
    campaign.yaml             store facts, settings, keywords, ads, assets
    PLAN.md                   strategy and reasoning (radius, competitors, bidding, tracking)
    LAUNCH.md                 click-by-click launch steps
    build/                    generated; do not edit by hand
      editor_import.csv       Google Ads Editor import (ad groups, keywords, ads)
      campaign_negatives.txt  paste into a shared negative keyword list
      assets.md               sitelinks, callouts, snippets, call asset
      validation_report.txt
tools/
  build_campaign.py           validate + generate build/
  generate_refresh_token.py   run on your own computer once, to create the API login token
automation/
  guardrails.yaml             what automation may change alone / with approval / never
```

## Rebuild after editing a campaign

```bash
pip install pyyaml
python3 tools/build_campaign.py campaigns/cfo-2933-broadway
```

The script exits non-zero if any headline, description, path or asset is over Google's character limits, if copy contains a phone number, `!` in a headline or an expired offer, if a claim like "35+ plans" exceeds the store's real list, or if a negative keyword would block one of our own keywords.

## Roadmap
1. ✅ Campaign built for manual import (Google Ads Editor)
2. ⏳ Google Ads API access (developer token, OAuth), then scripts that read `campaign.yaml` to create and update the campaign directly
3. ⏳ Scheduled weekly review: pull performance and search terms, apply safe changes within limits, flag big ones for approval

Never commit credentials (`google-ads.yaml`, `.env`); they're in `.gitignore`.
