# Campaign plan: Cohen's Fashion Optical, 2933 Broadway

**Goal:** booked eye exams (website scheduler), phone calls and walk-ins. No online sales.
**Budget:** $40/day, at most about $1,216/month. **Hard limit (owner, 2026-12-04): no day over $80.** Google can spend up to 2x the daily budget on a busy day, so $40/day makes $80 the most any single day can cost. The automation sets the budget back to $40 if anyone raises it.

## 1. Store facts (from the location page only)

| | |
|---|---|
| Name | Cohen's Fashion Optical |
| Address (official, matches Google Business Profile) | **2933 Broadway, New York, NY 10025** |
| Address in ad copy | **Broadway & 114th St** or **2933 Broadway at W 114th St** |
| Neighborhood | Morningside Heights, inside Columbia University's campus. The page header also says "Upper West Side". |
| Phone | (212) 662-0400 |
| Hours | Mon–Fri 10 AM–6 PM, Sat 10 AM–5 PM, Sun closed |
| Languages | English, Spanish, Russian |
| Booking | Online scheduler (store #228), phone, walk-in |
| Insurance | 36 plans (EyeMed, Davis Vision, Aetna, Emblem/GHI/HIP, Fidelis, Metro Plus, union plans 1199/DC37/32BJ/UFT…). **Not VSP.** |
| Payments | Affirm, Alphaeon Credit, TEMPOE financing; all major cards, cash, check |

**How the address is written:**
- Google Ads location targeting, the call asset and the Business Profile use the full postal address exactly as the page shows it, so Google matches them to the same place.
- Ad copy uses "Broadway & 114th St". New Yorkers navigate by cross street, and it fits a 30-character headline.
- The ads don't say "Columbia University" so they don't imply an affiliation, but one keyword ("optometrist near columbia") still targets those searches.

## 2. Structure: one Search campaign, eight ad groups

| Ad group | Status | Why |
|---|---|---|
| Eye Exams - General | **On** | Core volume: "eye doctor near me", "optometrist upper west side" |
| Contact Lens Exams | **On** | Priority service; the page lists bifocal/multifocal and color lenses |
| Vision Insurance | **On** | Searches like "1199 eye doctor" and "EyeMed optometrist" are close to booking, and this store takes 36 plans |
| DMV Vision Test | **On** | Owner priority; cheap, specific searches |
| Brand - Cohen's 114th St | **On** | Cheap clicks; sends people searching "Cohen's" to *this* store (confirmed: corporate doesn't run brand ads) |
| Medical Eye Care | **On** | Dry eye, red/pink eye and infections, eye allergies, diabetic eye exams, glaucoma/eye-pressure checks (confirmed) |
| Kids Eye Exams & Myopia Control | **On** | Kids' exams and myopia control (confirmed) |
| Competitor Test | Paused | Turn on in week 3+ if budget is left over (see §4) |

Frames and sunglasses get no ad group, because you said they're low priority. "Same-day glasses" and "in-house lab" appear as selling points in the exam ads instead.

**Why everything is in one campaign:** at $40/day, splitting into several campaigns starves each one of data. Performance Max is **not** recommended at this budget. Reconsider it if the budget goes past roughly $100/day.

## 3. Location: 1.5 km radius, presence only

You suggested about 1 km. I went slightly bigger, for these reasons:

| Radius | Covers (around 2933 Broadway, 40.8072, -73.9649) | Problem |
|---|---|---|
| 1.0 km | ~W 104th to ~W 124th St; Riverside Dr to ~Frederick Douglass Blvd | About a third of the circle is the Hudson, Riverside Park and Morningside Park. Roughly 85k residents, which likely won't support $40/day of eye-exam searches. Expect underspend. |
| **1.5 km** | **~W 98th to ~W 135th St; east to ~Lenox Ave.** All of Morningside Heights, Manhattanville, west Central Harlem and the north tip of the UWS. 1 train stops 103rd, 110th, 116th, 125th and 137th. | About an 18-minute walk or 2 subway stops. Realistic for a walk-in or booked visit. |
| 2 km+ | Reaches W 86th St / Hamilton Heights | Searchers pass 10+ other optical shops on the way, so it's poor value |

- **Presence only.** Ads show only to people physically in or regularly in the circle, not to people elsewhere searching *about* the area.
- **Watch:** another Cohen's (bottom of your map, around W 100th–103rd and Broadway) sits at the southern edge. If one owner runs both stores, that's fine. If not, I can trim the south side.
- **Rule for the weekly review:** if the campaign spends less than about 80% of budget for 2 weeks, widen to 2 km. If the location report shows clicks from the edges not converting, tighten to 1.2 km.

## 4. Competitors (from your map)

| Competitor | Decision | Reason |
|---|---|---|
| **Warby Parker Morningside Heights** | Blocked at launch. Exact-match test in week 3+ (paused group). | People searching the brand name want that store, and those clicks are expensive. "Warby Parker **eye exam**" searchers *might* switch for broader insurance (36 plans) and same-day glasses, so it's worth a small test later. |
| **LensCrafters** | Same as Warby Parker | Big chain with brand loyalty; test "lenscrafters eye exam" only |
| Millenia, Fabulous, Harlem VistaSite, Benjamin, Angel Eyes | **Blocked, never bid** | Tiny search volume for their names, and bidding on small neighbors' names gains nothing. Blocking stops stray matches. |
| Costco, Walmart, Target, America's Best, Pearle, Visionworks, Zenni, 1-800 Contacts… | **Blocked** | Price shoppers and online buyers, not local exam bookings |
| **Cohen's (your own brand)** | **Bid** (Brand ad group) | Cheap; keeps competitors off your name. Confirmed: no corporate brand ads to collide with. |

Competitor names are only ever used as **keywords**, never in ad text (trademark policy).

## 5. Keywords and negatives
- **Match types:** 115 keywords, phrase and exact only. No broad match at this budget, because broad match under "Maximize clicks" wastes money.
- **Routing:** each ad group blocks the others' topics. For example, General blocks "contact", "dmv" and "insurance", so each search gets the most specific ad.
- **Campaign negatives (96):** jobs and schooling, free/online tests, surgery and hospitals (including ColumbiaDoctors/Harkness, so we don't pay for people looking for Columbia's ophthalmology department), pets, sunglasses and repairs, chains, local competitors, and **VSP** (not accepted).

## 6. Ads
- One responsive search ad per ad group, with 11–15 headlines and 4 descriptions each, all checked automatically (`tools/build_campaign.py`).
- **Every claim traces back to the page or to you:**
  - "35+ insurance plans" (36 listed)
  - "same-day service on *most single-vision* prescriptions" (the page's exact limit)
  - in-house lab, walk-ins and DMV (from you)
  - English, Spanish and Russian (page)
- **The BOGO offer is NOT used:** its fine print on the page says it ended **10/31/2026**.
- **Offers:** fine print read from cohensfashionoptical.com/offers on 12/2/2026.

  | Offer | Terms (from /offers/) | Status | In ads? |
  |---|---|---|---|
  | 50% off frames with lens purchase | Lens purchase required; certain brands excluded; not with vision plans or other offers | Running (owner, 12/2). The site still says it ended 11/30. | ✅ |
  | $99 complete pair | Select frames, clear plastic single-vision lenses ±4 sph / 2 cyl; not with vision plans or other offers | Running (owner, 12/2). The site still says it ended 11/30. | ✅ |
  | Up to $250 ACUVUE® reward | — | Owner: don't advertise | ❌ |
  | BOGO 50% off eyeglasses | — | Ended 10/31/2026 | ❌ |

  - **How the two offers run:** as a separate ad in **Eye Exams - General**, labeled `Offer: Frames 50% + $99 pair`.
    - One of the two offer headlines is pinned to position 1, so every version of the ad leads with an offer.
    - The fine print is pinned to description 1: "Excludes vision plans & some brands. $99 pair: select frames, single vision."
    - The regular exam ad keeps running beside it, with no offer text.
  - **Not in the insurance, DMV, contact lens or kids ads:** both offers exclude vision plans, which would clash with the insurance message.
  - **No end date:** both offers are ongoing. When the owner says an offer has ended, set `use_in_ads: false` and its end date in `campaign.yaml`, then pause or rewrite the labeled offer ad. After that the build blocks the offer from coming back.
  - **Website mismatch:** the offers page says both ended 11/30. If a shopper or a Google reviewer checks, that contradicts the ad. Corporate should update the page (email in LAUNCH.md).
  - **The build script fails** if an expired or unapproved offer (BOGO, ACUVUE) appears anywhere, or if any offer lands in an always-on ad.
- **Landing page:** `https://www.cohensfashionoptical.com/locations/2933-broadway/` without `#schedule`. I tested it in a browser: `#schedule` does **not** open the booking form when the page loads. It only works when someone taps a button, so it adds nothing and can interfere with click tracking. Visitors tap the "Book Eye Exam" button, which is at the top of the page.
- **Extras:**
  - 5 sitelinks, which jump to sections of the same page
  - 10 callouts
  - 2 structured snippets: insurance plans and services
  - call asset during store hours
  - location asset from Google Business Profile, which also puts the ad on Google **Maps**, where walk-in searches happen

## 7. Bidding and expected results (estimates)

**Maximize clicks with a $7 max CPC limit, permanently.** The automation moves the limit $1 at a time within $4–$10. Conversions can't be tracked reliably, because we don't have owner access to the website, so the booking tag can't be added (§8). Maximize conversions and target CPA would optimize toward incomplete data. Revisit only if corporate adds the booking tag.

**Rough expectations for this area:** these are estimates to replace with real data after about 30 days.
- Cost per click $3–7, so roughly 175–400 clicks a month.
- 8–15% of clicks turn into a call, booking or directions request, so roughly 15–60 leads a month.
- Cost per lead about $25–75.
- **Value assumption:** about $250–350 first-visit revenue (exam plus the ~50–60% of patients who buy glasses or contacts), plus repeat yearly visits. A cost of **$45 per lead** would be profitable under those assumptions. Google Ads can't measure it without the booking tag, so check it against the store's own count of new patients who found them on Google. Give me real average order values when you have them.

## 8. Conversion tracking

| Conversion | Primary? | Setup | Needs |
|---|---|---|---|
| Calls from ads, 60+ sec | ✅ | Call asset, Google forwarding number | Nothing extra |
| Get directions / map clicks | ✅ (walk-in proxy) | Automatic once the Business Profile is linked | **Corporate approves the link request** |
| Website bookings (scheduler) | ✅ | Google Ads conversion tag fired by **Cohen's corporate** Google Tag Manager (`GTM-PTDHRPD`) when a store-228 booking completes | Corporate web team (email template in LAUNCH.md) |
| Bookings tagged `utm_source=google` | Backup | Final URL suffix adds UTMs; the site already captures UTMs into the scheduler | Monthly count from the scheduler system |

**Update 2026-12-04: treat conversions as incomplete.** We don't have owner access to the website, so website bookings (and the scheduler's UTM counts) depend on corporate.
- Calls from ads (60s+) still work without the website, so set them up anyway (LAUNCH.md Step 3).
- The automation doesn't rely on conversions: it never pauses keywords by itself, and bidding stays on Maximize clicks.
- The real measure of results is the store's own count of new patients from Google.

The website still loads the retired Universal Analytics tag (`UA-58777000-1`), which no longer collects data. Corporate should know.

## 9. Website fixes to ask corporate for
1. Make `…/2933-broadway/#schedule` **open the scheduler on load**. Ads could then land people straight on the booking form, which usually lifts bookings noticeably.
2. Replace the **expired BOGO** on the location page with the 50% frames and $99 pair offers, and update their end dates on /offers/ (it still says 11/30/2026).
3. Add the Google Ads booking conversion (§8).
4. Approve the Google Ads link request for the 2933 Broadway Business Profile, and send the owner-uploaded photos.

## 10. Open questions for you
1. **Photos:** more real photos of the store, exam room and staff (see the image notes in LAUNCH.md).

Answered 2026-12-02: all specialty services offered; MV-619 completed in store; corporate controls the Business Profile; advertise on "Cohen's"; three current offers.
