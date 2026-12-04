# Set up the Google Ads Autopilot script

The script does the daily/weekly review in `guardrails.yaml` from inside Google Ads. It doesn't need Google Ads API access, so the denied Explorer application doesn't block it.

Expect it to take about 20 minutes, plus a week of reading report-only emails before you switch it to live.

## What it does

| When | What |
|---|---|
| Days 1–14 after the campaign starts spending: **every day** | Full review |
| After day 14: **Mondays** | Full review; on the first Monday of the month, also last month's summary |
| **Every day**, whatever the day | Holds the daily budget at **$40** (in every mode, report-only included), alerts if a day ever went over **$80**, pauses ads that mention an offer `campaign.yaml` marks ended or not approved, fixes disapproved headlines |

**The full review covers:**
- **Negative keywords:** adds phrase negatives for clearly irrelevant searches (jobs, products the store doesn't sell, online-only sellers, competitor names, other neighborhoods), up to 25 a week. It never adds one that would block one of your keywords, or one matching a search that converted.
- **Keywords:** lists where the money went (top keywords by spend) and proposes pausing any keyword that spent $40+ in 30 days with a CTR under 2%. It never pauses keywords itself, because conversions can't be tracked reliably.
- **Headlines:** swaps headlines Google rates "Low" after 2,000+ impressions, using only headlines already approved in `campaign.yaml`, at most 3 per ad per month. Google doesn't allow editing an ad, so it creates a copy with the swap and pauses the old ad.
- **Max CPC limit:** while bidding is Maximize clicks, moves the limit by $1 at most once a week, within $4–$10.
- **Proposals:** radius change and turning on Competitor Test. These are only ever suggested.
- **Report:** everything goes into an email and into a Google Sheet that also holds the settings and a log of every change.

**Budget:** $40/day, and no day can cost more than $80. Google spends at most 2× the daily budget in a day. If anyone raises the budget, the next morning's run sets it back to $40 and emails an alert.

**What it never touches:** billing, users and access, account settings, budget increases, bidding strategy, targeting, new campaigns or ad groups, new ad claims. It never deletes anything (it only pauses), and never uses broad match, Display or Search Partners.

## Before you start
- You can sign in to the **manager account 260-160-7462**.
- **Check that the 2933 Broadway account is linked to the manager account.** In the manager account, open **Accounts**; 241-134-1842 should be listed.
  If it isn't:
  1. In the manager account, open **Accounts**, click **+**, choose **Link existing account**, and enter `241-134-1842`.
  2. Then, in the 2933 Broadway account, accept the request under **Admin → Access and security → Managers**.
- **The campaign doesn't need to be live yet.** Until it spends, the script only runs the daily checks and says it's waiting.
- **For the negative-keyword step**, the shared list **`CFO228 negatives`** should exist and be applied to the campaign (LAUNCH.md Step 4.5). If it's missing, the script adds negatives to the campaign directly and says so in the report.

## Step 1: Copy the script
1. On GitHub, open this repository and the file **`automation/build/google_ads_script.js`**.
2. Click the **Copy raw file** button (two overlapping squares, top right of the file).

Copy this file, not `google_ads_script.template.js`. The template has no settings filled in, and stops with an error if pasted.

## Step 2: Create the script in the manager account
1. Go to ads.google.com and switch to the **manager account (260-160-7462)** using the account picker at the top.
2. Open **Tools** (wrench icon) → **Bulk actions** → **Scripts**.
3. Click the blue **+** → **New script**.
4. Name it **`Autopilot (guardrails)`**.
5. Delete the sample code in the editor (Ctrl/Cmd+A, then Delete), then paste (Ctrl/Cmd+V).

## Step 3: Authorize
1. Click **Authorize** when the yellow bar asks, choose your Google login, and click **Allow**.
2. It asks for three permissions:
   - **Google Ads:** read and change the accounts under the manager account.
   - **Google Sheets / Drive:** create and update its one settings-and-log sheet.
   - **Send email as you:** the report goes from your Gmail to the address you set in Step 5.

## Step 4: Preview, then run once
1. Click **Preview** at the bottom and wait 1–3 minutes. Preview changes nothing.
2. Open the **Logs** tab and read the report. "CHANGES IT WOULD MAKE" lists what live mode would do.
   - Red errors at the bottom or under **ERRORS** in the report: send me the text and I'll fix it.
   - A line saying a query field is unknown means Google renamed something since the script was written. Send it to me.
3. Click **Save**, then **Run**, then confirm.
   - The script starts in **report-only** mode, so this real run still changes nothing in Google Ads.
   - It creates the sheet and saves the first report.

## Step 5: Settings sheet
In **Google Drive**, open the new sheet **`Google Ads Autopilot log (260-160-7462)`**. The link is also at the top of the report in the Logs.

The **Settings** tab has three settings:

| Setting | Set it to | Meaning |
|---|---|---|
| Mode | leave at `report-only` for now | `report-only`: email what it would do (the $40 budget cap is still enforced). `live`: make the changes. |
| Email report to | your email address(es), comma-separated | where the report goes |
| Pause everything | `no` | `yes` stops the script completely: no changes, no emails |

The other tabs are filled in by the script:
- **Log:** every change it makes.
- **Latest report:** the last report.

These settings live in the sheet, not the script, so they survive when you paste an updated script.

## Step 6: Schedule it
1. Go back to **Tools → Bulk actions → Scripts**.
2. In the **Frequency** column of `Autopilot (guardrails)`, click the pencil.
3. Choose **Daily**, **7:00 AM**, then **Save**.

The script decides each morning whether it's a review day, so Daily is right even after day 14.

## Step 7: Read a week of report-only emails, then go live
1. For about a week, read the emails. Each one has:
   - **CHANGES IT WOULD MAKE**
   - **NEEDS YOUR APPROVAL**: things the script never does itself
   - **ALERTS**
   - **SEARCH TERMS FOR YOU TO JUDGE**
   - **NOTES**: what it skipped, and why
2. If a proposed change looks wrong, tell me what and I'll adjust the rules. Examples: a neighborhood that shouldn't be blocked, or a headline that shouldn't be swapped.
3. When you're happy, set **Mode** to **`live`** in the Settings tab. The next run makes the changes.

**Where to see what it did:**
- the **Log** tab
- **Google Ads → Tools → Change history**: filter by **User = Google Ads scripts**, or look for changes made by the script.

## Stopping and undoing
- **Stop at once:** set **Pause everything** to `yes`. You can also set the script's Frequency to none, or delete the script.
- **Undo a change:** nothing is ever deleted, so every change can be reversed:
  - re-enable a paused keyword or ad
  - remove a negative from `CFO228 negatives`
  - set the max CPC limit back in the campaign settings

## When something changes (an offer ends, a new location, a rule tweak)
1. Tell me. I'll update `campaign.yaml` or `guardrails.yaml` and rebuild the script.
   If you'd rather do it yourself, run:
   ```bash
   python3 tools/build_ads_script.py
   ```
2. Open the script in Google Ads, select everything, paste the new `automation/build/google_ads_script.js`, then **Save**. Your settings and log are kept.
3. **If an offer ends:** the script pauses the offer ad on its next run after you paste the update. To stop it the same day without waiting, pause it yourself: **Ads → filter Label = Offer: Frames 50% + $99 pair → Pause**.

## Rules in effect (confirmed 2026-12-04)
- **Budget:** $40/day cap, $80/day hard limit. The build refuses to produce a script whose cap could let Google pass the limit.
- **No reliance on conversions.** We don't have owner access to the website, so conversions are incomplete:
  - keywords are only proposed for pausing, never paused automatically
  - bidding stays on Maximize clicks
  - reports show spend, clicks, CTR and cost per click, plus tracked calls if any
- **"Clearly irrelevant" phrase lists** (`irrelevant_phrases`) and **neighborhoods outside the radius** (`other_places`). A phrase is only added after a real search matched it.
- **Max CPC rule:** move $1 at most once a week, within $4–$10:
  - **raise** when the last 7 days spent under 85% of budget and lost 30%+ of impressions to ad rank;
  - **lower** when 20%+ of impressions were lost to budget and the average CPC is 75%+ of the limit.
- **Headline swaps** use only headlines from the same ad group in `campaign.yaml`, or ones used in 2+ ad groups. Pinned offer and fine-print lines are never swapped.

## For maintainers
```bash
python3 tools/build_ads_script.py                 # validate + regenerate automation/build/google_ads_script.js
node automation/tests/test_google_ads_script.js   # 14 offline tests against a simulated account
```

**What the build checks:**
- every rule phrase against every keyword in the account (enabled or paused), so it fails rather than block one of your own keywords
- that 2× the budget cap stays within the hard daily limit
- that each account's `campaign.yaml` matches its customer ID

**What the tests cover:**
- weekly caps, keyword conflicts, protecting searches that converted
- keyword proposals, the budget cap in every mode, the over-$80 alert, and running with no conversions
- offers, disapprovals and Low-rated headlines
- the max CPC step, proposals
- report-only vs live, preview, the pause switch, and the first run

**What they don't cover:** Google's real API. Those details were checked against Google's documentation, which is why the first run is a Preview.
