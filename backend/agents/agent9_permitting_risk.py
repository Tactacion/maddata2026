"""Agent 9 — Permitting Risk: county zoning check + risk classification via OpenRouter / Gemini."""
import os
import requests
from utils.cache import cache_get, cache_set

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

# Pre-loaded permitting data for demo sites
DEMO_PERMITTING = {
    "TX-001": {
        "zoning_class": "A-1 Agricultural",
        "cup_required": True,
        "cup_timeline": "6–18 months",
        "setback_ft": 500,
        "moratorium": False,
        "risk_level": "medium",
        "risk_score": 42,
        "notes": "Wheeler County requires Conditional Use Permit for utility-scale solar. County commissioner approval needed. Standard agricultural setbacks apply.",
        "state_incentives": "Texas has no statewide solar permitting law; county discretion applies.",
        "federal_flags": "No federal land within project boundary.",
        "estimated_permit_timeline": "8–14 months",
    },
    "TX-002": {
        "zoning_class": "A-1 Agricultural",
        "cup_required": False,
        "cup_timeline": "N/A",
        "setback_ft": 300,
        "moratorium": False,
        "risk_level": "low",
        "risk_score": 22,
        "notes": "Gray County allows solar by right in agricultural zones. Building permit and structural review required.",
        "state_incentives": "Texas Chapter 313 replacement incentive may apply.",
        "federal_flags": "None.",
        "estimated_permit_timeline": "3–6 months",
    },
    "TX-003": {
        "zoning_class": "A-1 Agricultural",
        "cup_required": True,
        "cup_timeline": "6–12 months",
        "setback_ft": 500,
        "moratorium": False,
        "risk_level": "medium",
        "risk_score": 38,
        "notes": "Roberts County recently adopted solar ordinance. CUP required for >5MW projects. Visual screening required along county roads.",
        "state_incentives": "Property tax abatement available under Chapter 312.",
        "federal_flags": "None.",
        "estimated_permit_timeline": "6–10 months",
    },
    "TX-004": {
        "zoning_class": "A-1 Agricultural",
        "cup_required": True,
        "cup_timeline": "12–24 months",
        "setback_ft": 750,
        "moratorium": False,
        "risk_level": "high",
        "risk_score": 65,
        "notes": "Hemphill County adopted strict solar ordinance in 2022. 750ft setback from residences. County currently reviewing ordinance amendments — potential delays.",
        "state_incentives": "Limited Chapter 313 availability.",
        "federal_flags": "None.",
        "estimated_permit_timeline": "14–24 months",
    },
    "TX-005": {
        "zoning_class": "A-1 Agricultural",
        "cup_required": False,
        "cup_timeline": "N/A",
        "setback_ft": 300,
        "moratorium": False,
        "risk_level": "low",
        "risk_score": 18,
        "notes": "Collingsworth County has no solar-specific ordinance. Standard agricultural permit process applies.",
        "state_incentives": "Chapter 312 tax abatement eligible.",
        "federal_flags": "None.",
        "estimated_permit_timeline": "2–4 months",
    },
    "AZ-001": {
        "zoning_class": "RU-190 Rural Unincorporated",
        "cup_required": True,
        "cup_timeline": "6–12 months",
        "setback_ft": 400,
        "moratorium": False,
        "risk_level": "medium",
        "risk_score": 35,
        "notes": "Maricopa County requires Special Use Permit. AZ State Land Department involvement if adjacent to state trust lands.",
        "state_incentives": "AZ offers property tax exemption for commercial solar.",
        "federal_flags": "BLM right-of-way may be required for transmission.",
        "estimated_permit_timeline": "6–12 months",
    },
    "OH-001": {
        "zoning_class": "A-1 General Agriculture",
        "cup_required": True,
        "cup_timeline": "12–18 months",
        "setback_ft": 600,
        "moratorium": False,
        "risk_level": "medium",
        "risk_score": 48,
        "notes": "Ohio has state-level preemption for solar >50MW under OPSB process. Projects >50MW bypass local zoning but require OPSB certificate. <50MW subject to county zoning.",
        "state_incentives": "Ohio SREC market and net metering available.",
        "federal_flags": "PJM interconnection queue backlog 2-3 years.",
        "estimated_permit_timeline": "12–24 months (OPSB if >50MW)",
    },
}

RISK_THRESHOLDS = {
    "low": (0, 30),
    "medium": (30, 60),
    "high": (60, 100),
}


def assess_permitting_risk(lat: float, lon: float, state: str, county: str = None,
                            energy_type: str = "solar", site_id: str = None) -> dict:
    """Assess permitting risk for a site."""
    cache_key = {"lat": round(lat, 4), "lon": round(lon, 4), "state": state}
    cached = cache_get("permitting", cache_key)
    if cached:
        return cached

    # Use demo data for known sites
    if site_id and site_id in DEMO_PERMITTING:
        result = DEMO_PERMITTING[site_id]
        cache_set("permitting", cache_key, result, ttl=86400)
        return result

    # Try real OpenZoning API
    result = _query_openzoning(lat, lon, state, county, energy_type)
    if not result:
        result = _estimate_permitting(lat, lon, state, county, energy_type)

    cache_set("permitting", cache_key, result, ttl=86400)
    return result


def _query_openzoning(lat, lon, state, county, energy_type) -> dict:
    """Query OpenZoning API for zoning data."""
    try:
        # OpenZoning API endpoint
        url = "https://api.openzoning.org/v1/zoning"
        params = {"lat": lat, "lon": lon, "format": "json"}
        resp = requests.get(url, params=params, timeout=8)
        if resp.status_code != 200:
            return {}

        data = resp.json()
        zone = data.get("zone", {})
        zone_code = zone.get("code", "A-1")
        zone_desc = zone.get("description", "Agricultural")

        # Use Gemini to classify zoning risk
        risk = _classify_risk_with_ai(zone_code, zone_desc, state, energy_type)
        return risk
    except Exception:
        return {}


def _classify_risk_with_ai(zone_code: str, zone_desc: str, state: str, energy_type: str) -> dict:
    """Use OpenRouter/Gemini to interpret zoning text and classify risk."""
    import json as _json, re as _re
    prompt = f"""Analyze this zoning classification for {energy_type} energy development risk.

Zoning code: {zone_code}
Description: {zone_desc}
State: {state}

Return JSON only:
{{
  "zoning_class": "{zone_code} — {zone_desc}",
  "cup_required": true/false,
  "cup_timeline": "X–Y months",
  "setback_ft": number,
  "moratorium": true/false,
  "risk_level": "low"/"medium"/"high",
  "risk_score": 0-100,
  "notes": "brief explanation",
  "estimated_permit_timeline": "X–Y months"
}}"""

    # Try OpenRouter
    if _openrouter_client:
        try:
            resp = _openrouter_client.chat.completions.create(
                model="google/gemini-2.0-flash-001",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=400,
            )
            text = resp.choices[0].message.content.strip()
            text = _re.sub(r"```(?:json)?", "", text).strip()
            match = _re.search(r"\{.*\}", text, _re.DOTALL)
            if match:
                print(f"[Agent 9] OpenRouter risk classification OK")
                return _json.loads(match.group())
        except Exception as e:
            print(f"[Agent 9] OpenRouter failed: {e}")

    # Fallback to direct Gemini
    if _genai_client:
        try:
            resp = _genai_client.models.generate_content(model="gemini-2.0-flash", contents=prompt)
            match = _re.search(r"\{.*\}", resp.text, _re.DOTALL)
            if match:
                print(f"[Agent 9] Gemini risk classification OK")
                return _json.loads(match.group())
        except Exception as e:
            print(f"[Agent 9] Gemini failed: {e}")

    return {}


def _estimate_permitting(lat, lon, state, county, energy_type) -> dict:
    """Fallback permitting risk estimate based on state and location."""
    # States with challenging solar permitting
    high_risk_states = ["VT", "NH", "MA", "CT"]
    medium_risk_states = ["OH", "PA", "NC", "MN", "WI"]
    low_risk_states = ["TX", "AZ", "NV", "CA", "NM", "CO"]

    if state in high_risk_states:
        risk_level = "high"
        risk_score = 72
        cup = True
        timeline = "18–36 months"
        setback = 750
    elif state in medium_risk_states:
        risk_level = "medium"
        risk_score = 45
        cup = True
        timeline = "12–18 months"
        setback = 500
    else:
        risk_level = "low"
        risk_score = 25
        cup = state not in low_risk_states
        timeline = "4–8 months"
        setback = 300

    return {
        "zoning_class": f"Agricultural ({state})",
        "cup_required": cup,
        "cup_timeline": "6–12 months" if cup else "N/A",
        "setback_ft": setback,
        "moratorium": False,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "notes": f"{state} permitting assessment based on state-level data. County-specific review recommended.",
        "state_incentives": f"Contact {state} State Energy Office for current incentives.",
        "federal_flags": "Review NEPA requirements for sites near federal land.",
        "estimated_permit_timeline": timeline,
    }
