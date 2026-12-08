# Launch checklist: exact steps

Everything is imported **paused**, so nothing spends until Step 7.
Files are in `build/` (regenerate any time with `python3 tools/build_campaign.py campaigns/cfo-2933-broadway`).

## Step 1: Google Ads account (you, about 15 min)
*Account 241-134-1842 already exists. Just check items 4, 6 and 7.*

1. Go to ads.google.com and sign in with the Google account that should own the ads.
2. When Google starts its guided setup, click **"Switch to Expert Mode"** at the bottom, then **"Create an account without a campaign"**.
3. Set **Country: United States**, **Time zone: (GMT-05:00) Eastern Time – New York**, **Currency: USD**. *You can't change these later.*
4. Add billing: **Billing → Settings → payment method**.
5. Complete **advertiser verification** if Google asks (Billing → Advertiser verification).
6. Turn on auto-tagging: **Admin → Account settings → Auto-tagging → "Tag the URL that people click through from my ad"**.
7. Turn off auto-applied recommendations: **Recommendations → Auto-apply → uncheck everything**. Otherwise Google can add broad match keywords and change bids without asking.
8. Send me the **Customer ID** (xxx-xxx-xxxx, top right).

## Step 2: Link the Google Business Profile (corporate controls it)
You don't need to manage the profile. Google Ads can send its owner a link request.
1. In Google Ads: **Admin → Linked accounts → Google Business Profile → Manage & link**. If the listing isn't shown, choose to link a profile you **don't** manage and enter the email address of corporate's Business Profile owner. Google emails them a request.
2. Tell corporate it's coming and ask them to **approve the Google Ads link for the 2933 Broadway listing only**.
3. Once approved: **Campaign → Assets → + Location**, then select 2933 Broadway.
4. This unlocks ads on Google Maps, the address and distance under ads, and "Get directions" conversions. Until then the campaign runs fine without it. Calls and website clicks still work.

*Easier alternative: ask corporate to add your Google login as a **Manager** of that one listing. Then you link it directly.*

## Step 3: Conversion actions (you, about 10 min)
**Goals → Conversions → Summary → + Create conversion action → Phone calls → "Calls from ads using call assets or call-only ads"**
- Name: `Calls from ads 60s+`
- Value: use the same value, **$45**
- Count: **One**
- Call length: **60 seconds**
- Click-through window: 30 days
- Goal: **Primary**

After corporate approves the Business Profile link, open **Goals → Conversions → Summary** and set **"Local actions – Directions"** to **Primary**.

**Website bookings** (only if corporate will do it; without it, conversions stay incomplete and the automation doesn't rely on them). Email Cohen's web team:
> Hi — we're running Google Ads for the 2933 Broadway store (#228). Four requests:
> 1. Please approve the Google Ads link request for the 2933 Broadway Business Profile (or add me as a Manager of that listing).
> 2. Please add a Google Ads conversion tag in GTM-PTDHRPD that fires when an appointment is completed in scheduler.cohensfashionoptical.com/cfo/228. I'll send the conversion ID and label.
> 3. Offers: the /offers/ page says "50% Off Frames With Lens Purchase" and "$99 Complete Pair" ended 11/30/2026, but the store is still running both. Could you update their end dates, and replace the expired BOGO (ended 10/31/2026) on the 2933 Broadway page with these two? Could `/locations/2933-broadway/#schedule` also open the scheduler automatically on page load?
> 4. Could you send the owner-uploaded photos of this store from its Business Profile (full resolution) for use in our ads?
> Thanks!

## Step 4: Build the campaign in Google Ads Editor (you, about 25 min, on a computer)
Google Ads Editor is Google's free desktop app (Windows/Mac). It imports the ad groups, keywords and ads in one go.
1. Download the files from GitHub (branch `claude/gifted-meitner-ovtbp0`, folder `campaigns/cfo-2933-broadway/`): `build/editor_import.csv`, `build/campaign_negatives.txt`, `build/assets.md`, and the two photos in `images/`.
2. Install Editor from ads.google.com/home/tools/ads-editor. Open it, click **Add**, sign in, pick account **241-134-1842** and download it.
3. Select **Campaigns** in the list on the left, click **+ Add campaign** and choose **Search**. If it asks for an objective, choose **Create a campaign without a goal's guidance**, or **Website traffic** if that option isn't offered. Don't choose Sales or Leads: they steer toward conversion-based bidding, which can't work without website tracking. In the edit panel on the right, set:
   - **Campaign name:** `CFO 2933 Bway | Search | Eye Exams` (exactly this; the import file matches on the name)
   - **Status:** Paused
   - **Budget:** 40.00, Daily. Hard limit: Google spends at most 2x the daily budget in a day, so no day can pass $80. Don't raise it: the automation script sets it back to $40.
   - **Bid strategy:** Maximize clicks, **Max CPC bid limit: 7.00**
   - **Networks:** Google Search only. Untick *Search partners* and *Display Network*.
   - **Languages:** English, Spanish, Russian
   - **Ad schedule:** every day 6:00 AM – 11:00 PM
   - **AI Max, text customization ("text asset automation") and Final URL expansion:** all **Off**. Editor 2.14+ turns them on for new Search campaigns. Left on, Google matches much broader searches and writes its own ad text.
   - **Broad match keywords:** Off
   - **Final URL suffix:** `utm_source=google&utm_medium=cpc&utm_campaign=cfo228_search_eye_exams&utm_content={adgroupid}&utm_term={keyword}`
4. **Import:** **Account → Import → From file…**, then choose `editor_import.csv`. The preview should show no new campaign, 8 ad groups, 134 keywords, 71 ad-group negative keywords and 9 ads, including the labeled frames/$99 offer ad. Click **Finish and review changes → Keep**.
5. Click **Check changes** and fix anything red, then **Post**.

## Step 5: Finish in the Google Ads website (about 20 min)
Open the campaign at ads.google.com in account 241-134-1842. If a menu isn't where described, type its name in the search bar at the top.
1. **Location:** **Campaign → Settings → Locations → Enter another location → Advanced search → Radius**. Enter `2933 Broadway, New York, NY 10025`, **1.5 km**, then **Add → Save**. Under **Location options**, choose **Presence: People in or regularly in your included locations**.
2. **Negative keyword list:** **Tools → Shared library → Exclusion lists → +**. Name it `CFO228 negatives` (the automation script looks for this name), paste all of `campaign_negatives.txt` with the quotes, and Save. Then select the list → **Apply to campaigns** → the campaign.
3. **Assets:** **Campaign → Assets → +**, copying everything from `assets.md`:
   - **Sitelinks:** 5
   - **Callouts:** 10
   - **Structured snippets:** "Insurance coverage" and "Service catalog"
   - **Call:** (212) 662-0400, US, conversion action `Calls from ads 60s+`, schedule Mon–Fri 10:00–17:45 and Sat 10:00–16:45
   - **Images:** upload `storefront-landscape-1.91x1.jpg` and `storefront-square-1x1.jpg`. If Google says the account isn't eligible for images yet, skip them.
   - **Location:** after corporate approves the link (Step 2)
   - **Business name and logo:** "Cohen's Fashion Optical" (after verification)
4. **Offer ad on/off switch:** the frames and $99 offers are a separate ad labeled `Offer: Frames 50% + $99 pair` in *Eye Exams - General*. The automation script pauses it when the offer's end date in `campaign.yaml` passes. To stop it sooner: **Ads → filter Label = Offer: Frames 50% + $99 pair → Pause**. Tell me when an offer ends and I'll update the ads.

**Image specs for new photos:**
- landscape 1.91:1 (1200×628 ideal), square 1:1 (1200×1200), portrait 4:5 (960×1200 optional)
- JPG/PNG under 5 MB
- real photos, no added text or logos, no collages
- no close-ups of red or infected eyes (Google restricts graphic health images)
- people only with their permission
- **don't use photos customers posted on Google Maps:** those belong to the people who took them

## Step 6: Checks before launch
1. **Campaign → Settings:** budget $40.00/day, Maximize clicks with a $7.00 limit, Google Search only, 1.5 km around 2933 Broadway, Presence, **AI Max off**.
2. **Ads** tab: no ad says *Disapproved*. *Under review* is normal; healthcare ads can take 1 business day.
3. Click every sitelink and the final URL on a phone and confirm each one loads the 2933 Broadway page.

## Step 7: Go live
1. Enable the campaign: **Campaigns → status dot → Enabled**. Leave **Competitor Test (PAUSED - week 3+)** paused.
2. The next day: **Tools → Ad preview and diagnosis**, location "New York, NY 10025", search "eye doctor near me". The ad should appear once it's approved.

## After launch: the Google Ads Script (setup in `automation/SETUP.md`)
- **Every day:** holds the budget at $40, pauses ads mentioning an ended offer, fixes disapproved headlines.
- **Days 1–14, daily; then Mondays:** adds negative keywords from search terms, swaps Low-rated headlines, steps the max CPC limit, and emails a report covering:
  - where the money went
  - keywords and search terms to judge
  - proposals
- **Week 3+:** if budget is left over, the report proposes turning on the Competitor Test group. Bidding stays on Maximize clicks.
- **Monthly (first Monday):** last month's spend, clicks, CTR and cost per click. Compare with the store's count of new patients from Google.
