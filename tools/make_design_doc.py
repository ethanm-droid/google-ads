import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
                                KeepTogether, PageBreak)
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Polygon

out = sys.argv[1]
ss = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=ss["Heading1"], fontSize=15, spaceBefore=10, spaceAfter=6, textColor=colors.HexColor("#1a3c5a"))
H2 = ParagraphStyle("H2", parent=ss["Heading2"], fontSize=12, spaceBefore=8, spaceAfter=4, textColor=colors.HexColor("#1a3c5a"))
B = ParagraphStyle("B", parent=ss["BodyText"], fontSize=9.5, leading=13.5)
SM = ParagraphStyle("SM", parent=B, fontSize=8.5, leading=11)
TITLE = ParagraphStyle("T", parent=ss["Title"], fontSize=20, textColor=colors.HexColor("#1a3c5a"))
NAVY = colors.HexColor("#1a3c5a"); LIGHT = colors.HexColor("#eef3f7"); GRID = colors.HexColor("#b8c7d3")

def table(rows, widths, header=True):
    data = [[Paragraph(str(c), SM) for c in r] for r in rows]
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    st = [("GRID", (0,0), (-1,-1), 0.5, GRID), ("VALIGN", (0,0), (-1,-1), "TOP"),
          ("LEFTPADDING", (0,0), (-1,-1), 5), ("RIGHTPADDING", (0,0), (-1,-1), 5)]
    if header:
        st += [("BACKGROUND", (0,0), (-1,0), NAVY), ("TEXTCOLOR", (0,0), (-1,0), colors.white)]
        data[0] = [Paragraph(f"<font color='white'><b>{c}</b></font>", SM) for c in rows[0]]
        t = Table(data, colWidths=widths, repeatRows=1)
    st += [("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, LIGHT])]
    t.setStyle(TableStyle(st)); return t

def bullets(items):
    return [Paragraph(f"&bull;&nbsp; {i}", B) for i in items]

def arch():
    d = Drawing(6.9*inch, 2.3*inch)
    boxes = [
        (0, 95, 112, 60, "Campaign specs", "YAML in private Git repo\n(keywords, ads, rules)"),
        (140, 95, 112, 60, "Validation", "character limits, policy\nchecks, approved claims"),
        (280, 95, 112, 60, "Automation jobs", "Python + official Google\nAds API client library"),
        (420, 95, 75, 60, "Google Ads API", "OAuth2, MCC\nlogin-customer-id"),
        (280, 5, 112, 55, "Guardrails", "auto / needs approval /\nnever (pause-only)"),
        (140, 5, 112, 55, "Reports", "weekly + monthly to\nagency staff"),
    ]
    for x, y, w, h, t, s in boxes:
        d.add(Rect(x, y, w, h, fillColor=LIGHT, strokeColor=NAVY, strokeWidth=1, rx=4, ry=4))
        d.add(String(x + w/2, y + h - 15, t, fontName="Helvetica-Bold", fontSize=8.5, textAnchor="middle", fillColor=NAVY))
        for i, line in enumerate(s.split("\n")):
            d.add(String(x + w/2, y + h - 29 - i*10, line, fontName="Helvetica", fontSize=7, textAnchor="middle"))
    def arrow(x1, y1, x2, y2):
        d.add(Line(x1, y1, x2, y2, strokeColor=NAVY, strokeWidth=1.2))
        import math
        a = math.atan2(y2-y1, x2-x1); s = 5
        d.add(Polygon([x2, y2, x2 - s*math.cos(a-0.4), y2 - s*math.sin(a-0.4), x2 - s*math.cos(a+0.4), y2 - s*math.sin(a+0.4)], fillColor=NAVY, strokeColor=NAVY))
    arrow(112, 125, 140, 125); arrow(252, 125, 280, 125); arrow(392, 132, 420, 132); arrow(420, 118, 392, 118)
    arrow(336, 60, 336, 95); arrow(280, 32, 252, 32)
    return d

def footer(c, doc):
    c.saveState(); c.setFont("Helvetica", 7.5); c.setFillColor(colors.grey)
    c.drawString(0.75*inch, 0.5*inch, "Mulkandov Marketing  |  Google Ads API Tool Design Document  |  Internal use only")
    c.drawRightString(7.75*inch, 0.5*inch, f"Page {doc.page}"); c.restoreState()

s = []
s += [Paragraph("Google Ads API Tool Design Document", TITLE),
      Paragraph("<b>Applicant:</b> Mulkandov Marketing &nbsp;&nbsp; <b>Manager (MCC) account:</b> 260-160-7462 &nbsp;&nbsp; <b>Access requested:</b> Basic", B),
      Paragraph("<b>Tool:</b> internal campaign management and reporting tool (\"Store Ads Manager\") &nbsp;&nbsp; <b>Date:</b> December 2026", B),
      Spacer(1, 8)]

s += [Paragraph("1. Company and business model", H1),
      Paragraph("Mulkandov Marketing is a marketing agency that plans, builds and manages Google Ads campaigns for local retail optical stores "
                "(Cohen's Fashion Optical locations in New York City). Each store has its own Google Ads account, linked under our "
                "manager account 260-160-7462. Campaigns are local Search campaigns whose goals are booked eye exams, phone calls and "
                "store visits. We do not resell API access, offer a public product, or manage accounts outside our manager account.", B)]

s += [Paragraph("2. Purpose of the tool", H1),
      Paragraph("The tool lets our team manage our clients' accounts accurately and consistently. It does four things:", B)]
s += bullets([
    "<b>Campaign creation and updates:</b> builds Search campaigns, ad groups, keywords, negative keywords, responsive search ads and assets "
    "(sitelinks, callouts, structured snippets, call assets) from reviewed campaign specifications.",
    "<b>Reporting:</b> pulls campaign, keyword, search term, ad asset, location and conversion data into weekly and monthly reports for our staff, "
    "who share summaries with the store owners.",
    "<b>Rule-based optimization:</b> applies a small set of routine, rule-limited changes, such as adding irrelevant search terms as negative "
    "keywords or pausing keywords that spent with no conversions. Larger changes are proposed to a person for approval.",
    "<b>Quality checks:</b> validates ad text against Google Ads character limits and policies, blocks expired offers, and checks claims "
    "(insurance plans, services) against each store's approved facts before anything is uploaded.",
])

s += [Paragraph("3. Users and access", H1)]
s += bullets([
    "<b>Internal use only.</b> Agency staff (including contractors working for the agency) run the tool. No external users, no public sign-up, "
    "no client log-ins.",
    "The tool only reaches accounts linked under manager account 260-160-7462, using OAuth2 with a dedicated Google login that has Standard access.",
    "Credentials (developer token, OAuth client, refresh token) are kept in private environment variables, never in source code or shared documents.",
    "Every change is visible in Google Ads change history and in the tool's own change log. Access can be revoked by removing the user from the manager account.",
])

s += [KeepTogether([Paragraph("4. Architecture", H1), arch(),
      Paragraph("Campaign specifications are kept in a private Git repository and reviewed by staff. A validation step checks every specification "
                "before the automation jobs call the Google Ads API through Google's official Python client library. Scheduled jobs (daily "
                "for the first two weeks after a launch, then weekly) read performance data, apply only changes allowed by the guardrails, "
                "and write a report.", B)])]

s += [Paragraph("5. Google Ads API services used", H1),
      table([["Area", "Services / resources", "Read or write"],
             ["Account structure", "CustomerService.ListAccessibleCustomers; GoogleAdsService (customer_client) to list accounts under the MCC", "Read"],
             ["Reporting", "GoogleAdsService Search / SearchStream: campaign, ad_group, keyword_view, search_term_view, ad_group_ad, "
                           "ad_group_ad_asset_view, location_view, conversion_action, metrics and segments by date", "Read"],
             ["Campaign management", "CampaignBudgetService, CampaignService, AdGroupService, AdGroupCriterionService (keywords, ad-group negatives), "
                                     "AdGroupAdService (responsive search ads), CampaignCriterionService (radius location, languages, ad schedule, negatives)", "Write"],
             ["Negative keyword lists", "SharedSetService, SharedCriterionService, CampaignSharedSetService", "Write"],
             ["Assets", "AssetService, CampaignAssetService, AdGroupAssetService (sitelinks, callouts, structured snippets, call, images)", "Write"],
             ["Labels", "LabelService, AdGroupAdLabelService (marking offer ads so they can be paused on time)", "Write"],
             ["Conversions", "ConversionActionService (read settings; create call conversion actions when staff request it)", "Read / write"]],
            [1.35*inch, 4.45*inch, 0.9*inch])]

s += [Paragraph("6. Features and rules", H1),
      table([["Change type", "How the tool handles it"],
             ["Add irrelevant search terms as negative keywords", "Automatic, limited to 25 per account per week; exact or phrase match only"],
             ["Pause non-converting keywords", "Automatic when cost >= $40, clicks >= 15 and 0 conversions in 30 days; max 5 per account per week"],
             ["Replace low-performing headlines", "Automatic, using only claims pre-approved for that store"],
             ["Max CPC limit (Maximize clicks)", "Automatic, +/- $1 per week within a fixed range"],
             ["Budgets, bidding strategy, locations, new campaigns, new ad claims or offers", "Proposed in the report; applied only after a staff member approves"],
             ["Billing, users, account settings, deletions", "Never changed by the tool (pause-only, so every change can be undone)"]],
            [2.6*inch, 4.1*inch])]

s += [Paragraph("7. Report mock-up", H1),
      Paragraph("Example layout of the weekly report sent to agency staff (figures below are illustrative, not real data):", B), Spacer(1, 4),
      table([["Store", "Cost", "Clicks", "Avg. CPC", "Calls", "Bookings", "Cost / lead", "Changes made", "Needs approval"],
             ["Store A", "$350", "70", "$5.00", "9", "6", "$23", "8 negatives added; 1 keyword paused", "Raise budget to $60/day?"],
             ["Store B", "$340", "62", "$5.48", "7", "4", "$31", "5 negatives added", "None"],
             ["Store C", "$345", "75", "$4.60", "10", "5", "$23", "2 headlines replaced", "Switch to Maximize conversions?"]],
            [0.6*inch, 0.5*inch, 0.5*inch, 0.6*inch, 0.45*inch, 0.72*inch, 0.65*inch, 1.43*inch, 1.25*inch]),
      Spacer(1, 6)]

s += [KeepTogether([Paragraph("8. Volume and compliance", H1)] + bullets([
    "Scale: three client accounts today, each with one Search campaign. Expected usage is well under 1,000 API operations per day.",
    "Requests are batched, and reporting uses SearchStream to keep the number of calls low.",
    "Data is used only to manage and report on the accounts it comes from. It is not sold, shared with third parties, or combined across advertisers.",
    "Ad content follows Google Ads policies: no unverified superlatives, no phone numbers in ad text, no expired offers, and competitor trademarks are never used in ad text.",
    "Contact for API matters: the API contact email registered in the manager account's API Center.",
]))]

doc = SimpleDocTemplate(out, pagesize=letter, leftMargin=0.75*inch, rightMargin=0.75*inch, topMargin=0.7*inch, bottomMargin=0.8*inch,
                        title="Google Ads API Tool Design Document", author="Mulkandov Marketing")
doc.build(s, onFirstPage=footer, onLaterPages=footer)
print("wrote", out)
