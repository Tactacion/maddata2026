"""Agent 8 — Outreach Email: 3 tone-variant emails via OpenRouter or Anthropic."""
import os

# ── Client setup: prefer OpenRouter (free tier), fallback to Anthropic direct ──
_client = None
_use_openrouter = False

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

if OPENROUTER_API_KEY and not OPENROUTER_API_KEY.startswith("your_"):
    try:
        from openai import OpenAI
        _client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=OPENROUTER_API_KEY,
        )
        _use_openrouter = True
    except Exception:
        _client = None

if _client is None and ANTHROPIC_API_KEY and not ANTHROPIC_API_KEY.startswith("your_"):
    try:
        import anthropic
        _client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        _use_openrouter = False
    except Exception:
        _client = None


def generate_emails(packet: dict) -> dict:
    """Generate 3 tone-variant outreach emails using Claude via OpenRouter or Anthropic."""
    land = packet.get("land", {})
    financials = packet.get("financials", {})
    site = packet.get("site", {})
    grid = packet.get("grid", {})

    owner = land.get("owner_name", "Landowner")
    first_name = owner.split()[0] if owner and owner != "Landowner" else "there"
    parcel_id = land.get("parcel_id", "N/A")
    acreage = land.get("acreage", 500)
    county = land.get("county", site.get("state", ""))
    state = land.get("state", site.get("state", ""))
    site_name = site.get("name", "your property")
    energy_type = site.get("energy_type", "solar")
    p50_revenue = financials.get("p50_revenue", "$3.8M/yr")
    project_size = financials.get("project_size_mw", "50 MW")
    ira_credit = financials.get("ira_credit", "$13.4M in IRA tax credits")
    irr = financials.get("p50_irr", "17.8%")
    grid_dist = grid.get("distance_mi", "1.1 mi")

    context = f"""
Landowner name: {owner}
Property: {acreage} acres in {county} County, {state} (Parcel {parcel_id})
Energy type: {energy_type} farm
Project size: {project_size}
Estimated annual revenue for landowner: ${int(acreage) * 1200:,}/year in lease payments
Project IRR: {irr}
Grid proximity: {grid_dist} to nearest substation
IRA credits available: {ira_credit}
"""

    prompt = f"""You are writing landowner outreach emails for a renewable energy developer.
Generate exactly 3 email variants for this lease solicitation.

Context:
{context}

Write EXACTLY this structure — 3 clearly separated variants:

===FORMAL===
[Professional email variant here]

===WARM===
[Warm, conversational email variant here]

===CONCISE===
[3 sentences maximum — offer, income, ask]

Rules:
- Address landowner by first name: {first_name}
- Be specific about dollar amounts and project details
- Each variant should have Subject line, greeting, body, and signature
- Developer name: TerraLink Energy Development
- Contact: projects@terralink.energy | (855) 837-7465
- Do not use placeholder text — use the real numbers above"""

    if _client is None:
        return _fallback_emails(owner, first_name, acreage, county, state, p50_revenue, project_size)

    try:
        if _use_openrouter:
            # OpenRouter — OpenAI-compatible API, supports Claude models
            response = _client.chat.completions.create(
                model="anthropic/claude-sonnet-4-5",  # free tier available on OpenRouter
                max_tokens=2000,
                messages=[{"role": "user", "content": prompt}],
                extra_headers={
                    "HTTP-Referer": "https://terralink.energy",
                    "X-Title": "TerraLink v3.0",
                }
            )
            response_text = response.choices[0].message.content
        else:
            # Direct Anthropic SDK
            message = _client.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=2000,
                messages=[{"role": "user", "content": prompt}]
            )
            response_text = message.content[0].text

        return _parse_email_variants(response_text, owner)
    except Exception:
        return _fallback_emails(owner, first_name, acreage, county, state, p50_revenue, project_size)


def _parse_email_variants(text: str, owner: str) -> dict:
    """Parse the 3 email variants from Claude's response."""
    variants = {"formal": "", "warm": "", "concise": ""}
    current = None

    for line in text.split("\n"):
        stripped = line.strip()
        if "===FORMAL===" in stripped or "FORMAL:" in stripped:
            current = "formal"
        elif "===WARM===" in stripped or "WARM:" in stripped:
            current = "warm"
        elif "===CONCISE===" in stripped or "CONCISE:" in stripped:
            current = "concise"
        elif current:
            variants[current] += line + "\n"

    for key in variants:
        variants[key] = variants[key].strip()
        if not variants[key]:
            variants[key] = f"[{key.title()} email not generated. Check API key.]"

    variants["owner_name"] = owner
    return variants


def _fallback_emails(owner, first_name, acreage, county, state, p50_revenue, project_size) -> dict:
    """Fallback emails when no AI API is available."""
    lease_income = f"${int(acreage) * 1200:,}"

    formal = f"""Subject: Solar Energy Lease Opportunity — {acreage} Acres in {county} County

Dear {owner},

My name is Sarah Chen, and I represent TerraLink Energy Development, a renewable energy company actively developing utility-scale solar projects in {county} County, {state}.

After conducting satellite analysis and site assessments, we have identified your property (approximately {acreage} acres) as an exceptional candidate for a {project_size} solar energy facility. Your land's irradiance characteristics, terrain, and proximity to transmission infrastructure make it ideally suited for this purpose.

We would like to propose a long-term ground lease agreement that would provide you with {lease_income} per year in guaranteed annual payments, with inflation adjustments every five years. The project would generate {p50_revenue} in annual revenue at current market rates, and landowner lease payments represent our top priority obligation.

Our development process is non-intrusive during the assessment phase. We handle all permitting, grid interconnection, and construction at our cost. Your land continues to qualify for agricultural tax exemptions under Texas solar lease provisions.

I would welcome the opportunity to speak with you at your convenience. Please contact me at projects@terralink.energy or (855) 837-7465.

Sincerely,
Sarah Chen
TerraLink Energy Development
projects@terralink.energy | (855) 837-7465"""

    warm = f"""Subject: Your Land Could Power 15,000 Homes — Let's Talk

Hi {first_name},

I hope this letter finds you well. I'm Sarah with TerraLink Energy — we've been working in {county} County for the past year, and I have to say, your property is genuinely one of the finest pieces of land we've come across in the Panhandle.

The combination of exceptional sun exposure and the quality of your land makes it a perfect fit for the solar project we're developing. If you're open to it, we'd love to offer you {lease_income}/year in lease payments — guaranteed income while your land keeps doing what it does best.

This is completely your call, and there's zero obligation to commit to anything. We'd just love to sit down and share what we've found.

Give me a ring anytime — (855) 837-7465.

Warmly,
Sarah Chen
TerraLink Energy Development"""

    concise = f"""Subject: Solar Lease Offer — {acreage} Acres, {lease_income}/yr

{first_name} — TerraLink Energy would like to lease your {acreage}-acre property in {county} County for a {project_size} solar project, offering {lease_income}/year in guaranteed lease payments. Reply or call (855) 837-7465 to discuss terms.

Sarah Chen | TerraLink Energy | projects@terralink.energy"""

    return {"formal": formal, "warm": warm, "concise": concise, "owner_name": owner}
