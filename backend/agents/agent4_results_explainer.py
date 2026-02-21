"""Agent 4 — Results Explainer: generates NL insights for each scored site."""
import os
try:
    from google import genai as _genai_mod
    _genai_client = _genai_mod.Client(api_key=os.getenv("GOOGLE_API_KEY", "dummy"))
except Exception:
    _genai_client = None


def explain_site(site: dict, energy_type: str = "solar") -> str:
    """Generate a natural language explanation for a site's scores."""
    try:
        if not _genai_client:
            return _fallback_explanation(site, energy_type)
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

        response = _genai_client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
        )
        return response.text.strip()
    except Exception:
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
