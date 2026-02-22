"""Agent 4 — Results Explainer: generates NL insights via Kimi k2.5 (moonshot-v1-auto).
Kimi's long context window allows ingesting all 5 sites in one pass for comparative framing.
"""
import os

# ── AI Client: Kimi k2.5 primary, Gemini fallback ────────────────────────────
_kimi_client = None
_genai_client = None

MOONSHOT_API_KEY = os.getenv("MOONSHOT_API_KEY", "")
GOOGLE_API_KEY   = os.getenv("GOOGLE_API_KEY", "")

if MOONSHOT_API_KEY and not MOONSHOT_API_KEY.startswith("your_"):
    try:
        from openai import OpenAI
        _kimi_client = OpenAI(
            base_url="https://api.moonshot.ai/v1",
            api_key=MOONSHOT_API_KEY,
        )
        print("[Agent 4] Kimi k2.5 client initialised")
    except Exception as e:
        print(f"[Agent 4] Kimi init failed: {e}")

if GOOGLE_API_KEY and not GOOGLE_API_KEY.startswith("your_"):
    try:
        from google import genai as _genai_mod
        _genai_client = _genai_mod.Client(api_key=GOOGLE_API_KEY)
    except Exception:
        _genai_client = None


def explain_site(site: dict, energy_type: str = "solar") -> str:
    """Generate a natural language explanation for a single site's scores."""
    prompt = f"""You are a renewable energy site analyst at a top-tier infrastructure fund.
Write exactly 2-3 sentences analyzing this {energy_type} site.
Be specific, data-driven, and highlight the single most important risk or opportunity.
Do NOT repeat the site name or score verbatim as the first word.

Site data:
- Name: {site.get('name')}
- Satellite Score: {site.get('satellite_score')}/100
- Solar Irradiance: {site.get('solar_irradiance', 'N/A')} kWh/m²/day
- Terrain Slope: {site.get('slope', 'N/A')}° ({site.get('slope_rating', 'N/A')})
- Land Cover: {site.get('land_cover', 'N/A')}
- Protected Area: {site.get('protected_area', 'N/A')}
- Rank: #{site.get('rank', 1)} of 5 sites

Write the analysis starting directly with the key finding. No preamble."""

    # Primary: Kimi k2.5
    if _kimi_client:
        try:
            response = _kimi_client.chat.completions.create(
                model="moonshot-v1-auto",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=250,
            )
            text = response.choices[0].message.content.strip()
            if text and len(text) > 20:
                print(f"[Agent 4] Kimi explanation OK: {site.get('name', '?')}")
                return text
        except Exception as e:
            print(f"[Agent 4] Kimi failed: {e}")

    # Fallback: Gemini
    if _genai_client:
        try:
            response = _genai_client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
            )
            text = response.text.strip()
            if text and len(text) > 20:
                print(f"[Agent 4] Gemini fallback OK: {site.get('name', '?')}")
                return text
        except Exception as e:
            print(f"[Agent 4] Gemini failed: {e}")

    print(f"[Agent 4] Using template fallback: {site.get('name', '?')}")
    return _fallback_explanation(site, energy_type)


def _fallback_explanation(site: dict, energy_type: str) -> str:
    score      = site.get("satellite_score", 80)
    slope      = site.get("slope", 3.0)
    irradiance = site.get("solar_irradiance", 5.5)
    land_cover = site.get("land_cover", "Cropland")
    rank       = site.get("rank", 1)

    if score >= 90:
        quality = "exceptional"
    elif score >= 80:
        quality = "strong"
    elif score >= 70:
        quality = "good"
    else:
        quality = "moderate"

    return (
        f"This {quality} {energy_type} site ranks #{rank} with a composite score of {score}/100. "
        f"Solar irradiance of {irradiance} kWh/m²/day combined with {slope}° terrain slope "
        f"({site.get('slope_rating', 'Good')}) makes this {'an ideal' if score >= 85 else 'a viable'} location. "
        f"{land_cover} land cover supports {'minimal' if 'Crop' in land_cover or 'Grass' in land_cover else 'moderate'} "
        f"development complexity with {site.get('protected_area', 'no protected areas nearby')}."
    )


def explain_all_sites(sites: list, energy_type: str = "solar") -> list:
    """Add explanations to all sites. Uses Kimi's long context to explain all 5 in one pass when possible."""
    # Attempt batch explanation via Kimi for coherent comparative analysis
    if _kimi_client and len(sites) > 1:
        try:
            sites_text = "\n\n".join([
                f"Site #{i+1} — {s.get('name')} (Score: {s.get('satellite_score')}/100)\n"
                f"  Irradiance: {s.get('solar_irradiance', 'N/A')} kWh/m²/day | "
                f"Slope: {s.get('slope', 'N/A')}° | Land: {s.get('land_cover', 'N/A')}"
                for i, s in enumerate(sites)
            ])
            batch_prompt = f"""You are a renewable energy analyst. Write one 2-3 sentence analysis for EACH of these {len(sites)} {energy_type} sites.
Format your response as JSON array of strings, one per site, in the same order.
Be comparative — reference how each site compares to the others when relevant.
Use precise data. No preamble.

Sites:
{sites_text}

Return: ["analysis for site 1", "analysis for site 2", ...]"""

            response = _kimi_client.chat.completions.create(
                model="moonshot-v1-auto",
                messages=[{"role": "user", "content": batch_prompt}],
                temperature=0.3,
                max_tokens=1000,
            )
            import json, re
            text = response.choices[0].message.content.strip()
            match = re.search(r'\[.*\]', text, re.DOTALL)
            if match:
                explanations = json.loads(match.group())
                if len(explanations) == len(sites):
                    for i, site in enumerate(sites):
                        site["explanation"] = explanations[i]
                    print(f"[Agent 4] Kimi batch explanation OK for {len(sites)} sites")
                    return sites
        except Exception as e:
            print(f"[Agent 4] Kimi batch failed, falling back to per-site: {e}")

    # Per-site fallback
    for site in sites:
        site["explanation"] = explain_site(site, energy_type)
    return sites
