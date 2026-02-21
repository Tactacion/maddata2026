"""Agent 4 — Results Explainer: generates NL insights via OpenRouter / Gemini."""
import os

# ── AI Client: prefer OpenRouter, fallback to Gemini ─────────────────────────
_openrouter_client = None
_genai_client = None

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")

if OPENROUTER_API_KEY and not OPENROUTER_API_KEY.startswith("your_"):
    try:
        from openai import OpenAI
        _openrouter_client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=OPENROUTER_API_KEY,
        )
    except Exception:
        _openrouter_client = None

if GOOGLE_API_KEY and not GOOGLE_API_KEY.startswith("your_"):
    try:
        from google import genai as _genai_mod
        _genai_client = _genai_mod.Client(api_key=GOOGLE_API_KEY)
    except Exception:
        _genai_client = None


def explain_site(site: dict, energy_type: str = "solar") -> str:
    """Generate a natural language explanation for a site's scores."""
    prompt = f"""You are a renewable energy site analyst. Write a 2-3 sentence analysis of this {energy_type} site.
Be specific, professional, and highlight what makes this site strong or weak.

Site data:
- Name: {site.get('name')}
- Satellite Score: {site.get('satellite_score')}/100
- Solar Irradiance: {site.get('solar_irradiance', 'N/A')} kWh/m²/day
- Terrain Slope: {site.get('slope', 'N/A')}° ({site.get('slope_rating', 'N/A')})
- Land Cover: {site.get('land_cover', 'N/A')}
- Protected Area: {site.get('protected_area', 'N/A')}
- Rank: #{site.get('rank', 1)} of 5 sites

Write the analysis starting directly with the key finding. No preamble."""

    # Try OpenRouter first
    if _openrouter_client:
        try:
            response = _openrouter_client.chat.completions.create(
                model="google/gemini-2.0-flash-001",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=200,
            )
            text = response.choices[0].message.content.strip()
            if text and len(text) > 20:
                print(f"[Agent 4] OpenRouter explanation OK for {site.get('name', '?')}")
                return text
        except Exception as e:
            print(f"[Agent 4] OpenRouter failed: {e}")

    # Fallback to direct Gemini
    if _genai_client:
        try:
            response = _genai_client.models.generate_content(
                model="gemini-2.0-flash",
                contents=prompt,
            )
            text = response.text.strip()
            if text and len(text) > 20:
                print(f"[Agent 4] Gemini explanation OK for {site.get('name', '?')}")
                return text
        except Exception as e:
            print(f"[Agent 4] Gemini failed: {e}")

    print(f"[Agent 4] Using fallback for {site.get('name', '?')}")
    return _fallback_explanation(site, energy_type)


def _fallback_explanation(site: dict, energy_type: str) -> str:
    score = site.get("satellite_score", 80)
    slope = site.get("slope", 3.0)
    irradiance = site.get("solar_irradiance", 5.5)
    land_cover = site.get("land_cover", "Cropland")
    rank = site.get("rank", 1)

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
    """Add explanations to all sites."""
    for site in sites:
        site["explanation"] = explain_site(site, energy_type)
    return sites
