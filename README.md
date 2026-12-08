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
  build_ads_script.py         generate the Google Ads Script from guardrails.yaml + campaign.yaml
  build_setup_script.py       generate the one-time campaign builder (website path, LAUNCH.md Step 4)
  generate_refresh_token.py   run on your own computer once, to create the API login token
automation/
  guardrails.yaml             what automation may change alone / with approval / never
  SETUP.md                    step-by-step: install the Google Ads Script in the manager account
  google_ads_script.template.js   the script's code (edit this, not build/)
  build/google_ads_script.js  generated; paste this into Google Ads
  create_campaign_script.template.js   one-time builder: adds ad groups, keywords and ads to a
                              campaign created in the website (edit this, not build/)
  build/create_campaign_script.js   generated; paste once if you skip Google Ads Editor
  tests/                      offline tests against a simulated account (node)
```

## Rebuild after editing a campaign

```bash
pip install pyyaml
python3 tools/build_campaign.py campaigns/cfo-2933-broadway
```

The script exits non-zero if any headline, description, path or asset is over Google's character limits, if copy contains a phone number, `!` in a headline or an expired offer, if a claim like "35+ plans" exceeds the store's real list, or if a negative keyword would block one of our own keywords.

## Rebuild the Google Ads Script after editing guardrails or a campaign

```bash
python3 tools/build_ads_script.py
node automation/tests/test_google_ads_script.js
python3 tools/build_setup_script.py
node automation/tests/test_create_campaign_script.js
```

Then paste `automation/build/google_ads_script.js` into the script in Google Ads (see `automation/SETUP.md`). The build fails if a negative-keyword rule would block one of the account's own keywords, or if a budget cap would let a day's spend pass the account's hard limit.

## Roadmap
1. ✅ Campaign built for manual import (Google Ads Editor)
2. ⏳ Google Ads API access. The credentials work, but Google denied Explorer access for the Cloud project (Dec 2026). Next step: ask Google Ads API support to re-review. Until then, campaigns are created through Editor imports.
3. ✅ Scheduled review as a Google Ads Script in the manager account (no API access needed): daily for 14 days after launch, then weekly. It applies the safe changes in `guardrails.yaml` within their limits, proposes the rest, and logs everything to a Google Sheet. It starts in report-only mode. It holds the 2933 Broadway budget at $40/day in every mode, so no day can go over $80, and it doesn't rely on conversions, which can't be tracked without access to the store's website.

Never commit credentials (`google-ads.yaml`, `.env`); they're in `.gitignore`.
