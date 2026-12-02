# Campaign plan: Cohen's Fashion Optical, 2933 Broadway

**Goal:** booked eye exams (website scheduler), phone calls and walk-ins. No online sales.
**Budget:** $50/day (about $1,520/month; Google can spend up to 2x on a single day but never more than 30.4x per month).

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

**Why everything is in one campaign:** at $50/day, splitting into several campaigns starves each one of data. Performance Max is **not** recommended at this budget. Reconsider it if the budget goes past roughly $100/day.

## 3. Location: 1.5 km radius, presence only

You suggested about 1 km. I went slightly bigger, for these reasons:

| Radius | Covers (around 2933 Broadway, 40.8072, -73.9649) | Problem |
|---|---|---|
| 1.0 km | ~W 104th to ~W 124th St; Riverside Dr to ~Frederick Douglass Blvd | About a third of the circle is the Hudson, Riverside Park and Morningside Park. Roughly 85k residents, which likely won't support $50/day of eye-exam searches. Expect underspend. |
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

  | Offer | Terms | Ends | In ads? |
  |---|---|---|---|
  | 50% off frames with lens purchase | Certain brands excluded; not with vision plans or other offers | 11/30/2026 | ❌ expired |
  | $99 complete pair | Select frames, clear plastic single-vision lenses ±4 sph / 2 cyl; not with vision plans | 11/30/2026 | ❌ expired |
  | Up to $250 ACUVUE® | **Reward**, not an instant discount. Amount depends on product, quantity and new-wearer status. Requires an eye exam and purchase from a participating provider; original receipt required. | 12/31/2026 | ✅ |

  - **How the Acuvue ad works:** it's a separate ad in the Contact Lens Exams group, labeled `Offer: Acuvue - pause 2026-12-31`. Its offer headline is pinned to position 1, and an automatic rule pauses it on 12/31 (LAUNCH.md Step 5). The regular contact-lens ad keeps running without any offer text.
  - **Wording:** "rewards", not "save" or "off", because it's a reward paid after purchase. "Get an eye exam, earn rewards" ties the offer to exam bookings.
  - **No promotion extras:** both discounts have expired, and a reward doesn't fit Google's discount-style promotion format.
  - **The build script now refuses to generate files** if an expired offer appears anywhere, or if a dated offer is put in an always-on ad.
  - **Not used, but available:** "Use your 2026 vision benefits: 30% off an additional complete pair" (ends 12/31/2026; certain designers excluded; second pair not valid with vision plans). December is when people rush to use benefits before they reset, so it could boost the Vision Insurance group. Say the word and I'll add it the same way.
- **Landing page:** `https://www.cohensfashionoptical.com/locations/2933-broadway/` without `#schedule`. I tested it in a browser: `#schedule` does **not** open the booking form when the page loads. It only works when someone taps a button, so it adds nothing and can interfere with click tracking. Visitors tap the "Book Eye Exam" button, which is at the top of the page.
- **Extras:**
  - 5 sitelinks, which jump to sections of the same page
  - 10 callouts
  - 2 structured snippets: insurance plans and services
  - call asset during store hours
  - location asset from Google Business Profile, which also puts the ad on Google **Maps**, where walk-in searches happen

## 7. Bidding and expected results (estimates)

| Phase | Strategy | Switch when |
|---|---|---|
| 1 (weeks 1–3) | Maximize clicks, max CPC $7 | Collecting data |
| 2 | Maximize conversions | 20+ conversions in 30 days |
| 3 | Max conversions with target cost per lead ~$45 | 30+ conversions in 30 days |

**Rough expectations for this area:** these are estimates to replace with real data after about 30 days.
- Cost per click $3–7, so roughly 220–500 clicks a month.
- 8–15% of clicks turn into a call, booking or directions request, so roughly 20–60 leads a month.
- Cost per lead about $25–75.
- **Value assumption:** about $250–350 first-visit revenue (exam plus the ~50–60% of patients who buy glasses or contacts), plus repeat yearly visits. A target of **$45 per lead** is profitable under those assumptions. Give me real average order values when you have them.

## 8. Conversion tracking

| Conversion | Primary? | Setup | Needs |
|---|---|---|---|
| Calls from ads, 60+ sec | ✅ | Call asset, Google forwarding number | Nothing extra |
| Get directions / map clicks | ✅ (walk-in proxy) | Automatic once the Business Profile is linked | **Corporate approves the link request** |
| Website bookings (scheduler) | ✅ | Google Ads conversion tag fired by **Cohen's corporate** Google Tag Manager (`GTM-PTDHRPD`) when a store-228 booking completes | Corporate web team (email template in LAUNCH.md) |
| Bookings tagged `utm_source=google` | Backup | Final URL suffix adds UTMs; the site already captures UTMs into the scheduler | Monthly count from the scheduler system |

The website still loads the retired Universal Analytics tag (`UA-58777000-1`), which no longer collects data. Corporate should know.

## 9. Website fixes to ask corporate for
1. Make `…/2933-broadway/#schedule` **open the scheduler on load**. Ads could then land people straight on the booking form, which usually lifts bookings noticeably.
2. Replace the **expired BOGO** on the location page with the current Acuvue reward (and the vision-benefits offer, if it applies to this store).
3. Add the Google Ads booking conversion (§8).
4. Approve the Google Ads link request for the 2933 Broadway Business Profile, and send the owner-uploaded photos.

## 10. Open questions for you
1. **Participation:** the offers say "participating locations / provider". Confirm 2933 Broadway participates in the Acuvue reward.
2. **Vision-benefits offer:** add the 30% off additional pair offer for December? (see §6)
3. **Photos:** more real photos of the store, exam room and staff (see the image notes in LAUNCH.md).

Answered 2026-12-02: all specialty services offered; MV-619 completed in store; corporate controls the Business Profile; advertise on "Cohen's"; three current offers.
