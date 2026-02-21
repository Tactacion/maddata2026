"""Agent 1 — Query Parser: NL query → structured JSON via OpenRouter / Gemini.
Robust fallback for all 50 US states using full names, abbreviations, and common nicknames.
"""
import json
import os
import re

# ── AI Client: prefer OpenRouter, fallback to Gemini, then rule-based ────────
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

# ── Complete 50-state lookup: name → {state, region, bbox} ─────────────────
# bbox covers the best renewable development zone within each state
ALL_STATES = {
    # Full name → data
    "alabama":        {"state": "AL", "region": "Alabama", "bbox": {"north": 33.0, "south": 31.0, "east": -86.0, "west": -88.5}},
    "alaska":         {"state": "AK", "region": "Alaska", "bbox": {"north": 65.0, "south": 60.0, "east": -147.0, "west": -155.0}},
    "arizona":        {"state": "AZ", "region": "Arizona Sonoran", "bbox": {"north": 34.5, "south": 31.5, "east": -110.0, "west": -114.5}},
    "arkansas":       {"state": "AR", "region": "Arkansas", "bbox": {"north": 36.0, "south": 33.5, "east": -91.5, "west": -94.5}},
    "california":     {"state": "CA", "region": "California Central Valley", "bbox": {"north": 37.0, "south": 35.0, "east": -119.0, "west": -121.5}},
    "colorado":       {"state": "CO", "region": "Colorado Eastern Plains", "bbox": {"north": 40.0, "south": 37.5, "east": -102.0, "west": -104.5}},
    "connecticut":    {"state": "CT", "region": "Connecticut", "bbox": {"north": 42.0, "south": 41.0, "east": -71.8, "west": -73.5}},
    "delaware":       {"state": "DE", "region": "Delaware", "bbox": {"north": 39.8, "south": 38.5, "east": -75.0, "west": -75.8}},
    "florida":        {"state": "FL", "region": "Central Florida", "bbox": {"north": 29.0, "south": 27.0, "east": -81.0, "west": -83.0}},
    "georgia":        {"state": "GA", "region": "South Georgia", "bbox": {"north": 32.0, "south": 30.0, "east": -82.0, "west": -84.5}},
    "hawaii":         {"state": "HI", "region": "Hawaii", "bbox": {"north": 21.7, "south": 18.9, "east": -154.8, "west": -160.2}},
    "idaho":          {"state": "ID", "region": "Southern Idaho", "bbox": {"north": 43.5, "south": 41.5, "east": -113.0, "west": -115.5}},
    "illinois":       {"state": "IL", "region": "Central Illinois", "bbox": {"north": 41.0, "south": 39.0, "east": -87.5, "west": -90.0}},
    "indiana":        {"state": "IN", "region": "Indiana", "bbox": {"north": 41.0, "south": 39.0, "east": -85.0, "west": -87.5}},
    "iowa":           {"state": "IA", "region": "Iowa", "bbox": {"north": 43.0, "south": 41.0, "east": -91.5, "west": -95.5}},
    "kansas":         {"state": "KS", "region": "Kansas", "bbox": {"north": 38.5, "south": 36.5, "east": -95.5, "west": -100.0}},
    "kentucky":       {"state": "KY", "region": "Kentucky", "bbox": {"north": 38.5, "south": 36.5, "east": -84.0, "west": -87.5}},
    "louisiana":      {"state": "LA", "region": "Louisiana", "bbox": {"north": 31.5, "south": 29.5, "east": -90.5, "west": -93.5}},
    "maine":          {"state": "ME", "region": "Maine", "bbox": {"north": 47.0, "south": 44.0, "east": -67.0, "west": -70.5}},
    "maryland":       {"state": "MD", "region": "Maryland", "bbox": {"north": 39.7, "south": 37.9, "east": -75.0, "west": -79.5}},
    "massachusetts":  {"state": "MA", "region": "Massachusetts", "bbox": {"north": 42.9, "south": 41.2, "east": -69.9, "west": -73.5}},
    "michigan":       {"state": "MI", "region": "Michigan", "bbox": {"north": 44.0, "south": 42.0, "east": -83.5, "west": -86.0}},
    "minnesota":      {"state": "MN", "region": "Southern Minnesota", "bbox": {"north": 44.5, "south": 43.0, "east": -93.5, "west": -96.5}},
    "mississippi":    {"state": "MS", "region": "Mississippi", "bbox": {"north": 33.5, "south": 31.0, "east": -88.5, "west": -91.5}},
    "missouri":       {"state": "MO", "region": "Missouri", "bbox": {"north": 40.5, "south": 36.5, "east": -89.0, "west": -95.8}},
    "montana":        {"state": "MT", "region": "Montana", "bbox": {"north": 48.5, "south": 46.5, "east": -109.5, "west": -112.5}},
    "nebraska":       {"state": "NE", "region": "Nebraska", "bbox": {"north": 41.5, "south": 39.5, "east": -96.5, "west": -100.5}},
    "nevada":         {"state": "NV", "region": "Nevada Desert", "bbox": {"north": 37.0, "south": 35.0, "east": -114.5, "west": -117.0}},
    "new hampshire":  {"state": "NH", "region": "New Hampshire", "bbox": {"north": 45.3, "south": 42.7, "east": -70.7, "west": -72.6}},
    "new jersey":     {"state": "NJ", "region": "New Jersey", "bbox": {"north": 41.4, "south": 38.9, "east": -73.9, "west": -75.6}},
    "new mexico":     {"state": "NM", "region": "New Mexico", "bbox": {"north": 34.5, "south": 31.5, "east": -103.0, "west": -107.0}},
    "new york":       {"state": "NY", "region": "New York", "bbox": {"north": 44.5, "south": 40.5, "east": -73.5, "west": -79.5}},
    "north carolina": {"state": "NC", "region": "North Carolina", "bbox": {"north": 35.5, "south": 33.5, "east": -79.0, "west": -81.5}},
    "north dakota":   {"state": "ND", "region": "North Dakota", "bbox": {"north": 48.5, "south": 46.0, "east": -97.0, "west": -101.0}},
    "ohio":           {"state": "OH", "region": "Ohio", "bbox": {"north": 40.5, "south": 38.5, "east": -80.5, "west": -83.0}},
    "oklahoma":       {"state": "OK", "region": "Oklahoma", "bbox": {"north": 36.5, "south": 34.0, "east": -95.5, "west": -99.5}},
    "oregon":         {"state": "OR", "region": "Eastern Oregon", "bbox": {"north": 44.5, "south": 42.0, "east": -118.5, "west": -120.5}},
    "pennsylvania":   {"state": "PA", "region": "Pennsylvania", "bbox": {"north": 41.5, "south": 39.5, "east": -75.5, "west": -78.5}},
    "rhode island":   {"state": "RI", "region": "Rhode Island", "bbox": {"north": 42.0, "south": 41.1, "east": -71.1, "west": -71.9}},
    "south carolina": {"state": "SC", "region": "South Carolina", "bbox": {"north": 34.5, "south": 32.5, "east": -79.5, "west": -82.0}},
    "south dakota":   {"state": "SD", "region": "South Dakota", "bbox": {"north": 45.5, "south": 43.0, "east": -97.5, "west": -101.5}},
    "tennessee":      {"state": "TN", "region": "Tennessee", "bbox": {"north": 36.7, "south": 34.9, "east": -84.5, "west": -90.3}},
    "texas":          {"state": "TX", "region": "Texas", "bbox": {"north": 32.5, "south": 29.5, "east": -96.0, "west": -99.0}},
    "utah":           {"state": "UT", "region": "Utah", "bbox": {"north": 41.5, "south": 37.0, "east": -109.0, "west": -114.0}},
    "vermont":        {"state": "VT", "region": "Vermont", "bbox": {"north": 45.0, "south": 42.7, "east": -71.5, "west": -73.5}},
    "virginia":       {"state": "VA", "region": "Southern Virginia", "bbox": {"north": 37.5, "south": 36.0, "east": -77.5, "west": -80.0}},
    "washington":     {"state": "WA", "region": "Eastern Washington", "bbox": {"north": 47.5, "south": 45.5, "east": -118.0, "west": -120.5}},
    "west virginia":  {"state": "WV", "region": "West Virginia", "bbox": {"north": 40.0, "south": 37.5, "east": -78.0, "west": -82.5}},
    "wisconsin":      {"state": "WI", "region": "Wisconsin", "bbox": {"north": 46.0, "south": 42.5, "east": -87.0, "west": -92.9}},
    "wyoming":        {"state": "WY", "region": "Wyoming", "bbox": {"north": 42.5, "south": 40.5, "east": -104.0, "west": -107.5}},
    # Sub-regions / common phrases
    "texas panhandle":     {"state": "TX", "region": "Texas Panhandle", "bbox": {"north": 36.5, "south": 34.5, "east": -100.0, "west": -102.5}},
    "west texas":          {"state": "TX", "region": "West Texas", "bbox": {"north": 32.0, "south": 29.5, "east": -101.0, "west": -104.0}},
    "southern california": {"state": "CA", "region": "Southern California", "bbox": {"north": 34.5, "south": 32.5, "east": -115.5, "west": -118.0}},
    "central valley":      {"state": "CA", "region": "California Central Valley", "bbox": {"north": 37.0, "south": 35.0, "east": -119.0, "west": -121.5}},
    "mojave":              {"state": "CA", "region": "Mojave Desert", "bbox": {"north": 35.5, "south": 34.0, "east": -115.5, "west": -117.5}},
    "sonoran":             {"state": "AZ", "region": "Arizona Sonoran", "bbox": {"north": 34.5, "south": 31.5, "east": -110.0, "west": -114.5}},
    "great plains":        {"state": "KS", "region": "Great Plains", "bbox": {"north": 39.0, "south": 37.0, "east": -97.0, "west": -100.0}},
    "appalachia":          {"state": "WV", "region": "Appalachian Region", "bbox": {"north": 39.0, "south": 37.0, "east": -79.0, "west": -82.5}},
    "panhandle":           {"state": "TX", "region": "Texas Panhandle", "bbox": {"north": 36.5, "south": 34.5, "east": -100.0, "west": -102.5}},
    # State abbreviations (2-letter uppercase — matched against original case query)
    "AL": {"state": "AL", "region": "Alabama", "bbox": {"north": 33.0, "south": 31.0, "east": -86.0, "west": -88.5}},
    "AK": {"state": "AK", "region": "Alaska", "bbox": {"north": 65.0, "south": 60.0, "east": -147.0, "west": -155.0}},
    "AZ": {"state": "AZ", "region": "Arizona Sonoran", "bbox": {"north": 34.5, "south": 31.5, "east": -110.0, "west": -114.5}},
    "AR": {"state": "AR", "region": "Arkansas", "bbox": {"north": 36.0, "south": 33.5, "east": -91.5, "west": -94.5}},
    "CA": {"state": "CA", "region": "California", "bbox": {"north": 37.0, "south": 35.0, "east": -119.0, "west": -121.5}},
    "CO": {"state": "CO", "region": "Colorado", "bbox": {"north": 40.0, "south": 37.5, "east": -102.0, "west": -104.5}},
    "CT": {"state": "CT", "region": "Connecticut", "bbox": {"north": 42.0, "south": 41.0, "east": -71.8, "west": -73.5}},
    "DE": {"state": "DE", "region": "Delaware", "bbox": {"north": 39.8, "south": 38.5, "east": -75.0, "west": -75.8}},
    "FL": {"state": "FL", "region": "Florida", "bbox": {"north": 29.0, "south": 27.0, "east": -81.0, "west": -83.0}},
    "GA": {"state": "GA", "region": "Georgia", "bbox": {"north": 32.0, "south": 30.0, "east": -82.0, "west": -84.5}},
    "HI": {"state": "HI", "region": "Hawaii", "bbox": {"north": 21.7, "south": 18.9, "east": -154.8, "west": -160.2}},
    "ID": {"state": "ID", "region": "Idaho", "bbox": {"north": 43.5, "south": 41.5, "east": -113.0, "west": -115.5}},
    "IL": {"state": "IL", "region": "Illinois", "bbox": {"north": 41.0, "south": 39.0, "east": -87.5, "west": -90.0}},
    "IN": {"state": "IN", "region": "Indiana", "bbox": {"north": 41.0, "south": 39.0, "east": -85.0, "west": -87.5}},
    "IA": {"state": "IA", "region": "Iowa", "bbox": {"north": 43.0, "south": 41.0, "east": -91.5, "west": -95.5}},
    "KS": {"state": "KS", "region": "Kansas", "bbox": {"north": 38.5, "south": 36.5, "east": -95.5, "west": -100.0}},
    "KY": {"state": "KY", "region": "Kentucky", "bbox": {"north": 38.5, "south": 36.5, "east": -84.0, "west": -87.5}},
    "LA": {"state": "LA", "region": "Louisiana", "bbox": {"north": 31.5, "south": 29.5, "east": -90.5, "west": -93.5}},
    "ME": {"state": "ME", "region": "Maine", "bbox": {"north": 47.0, "south": 44.0, "east": -67.0, "west": -70.5}},
    "MD": {"state": "MD", "region": "Maryland", "bbox": {"north": 39.7, "south": 37.9, "east": -75.0, "west": -79.5}},
    "MA": {"state": "MA", "region": "Massachusetts", "bbox": {"north": 42.9, "south": 41.2, "east": -69.9, "west": -73.5}},
    "MI": {"state": "MI", "region": "Michigan", "bbox": {"north": 44.0, "south": 42.0, "east": -83.5, "west": -86.0}},
    "MN": {"state": "MN", "region": "Minnesota", "bbox": {"north": 44.5, "south": 43.0, "east": -93.5, "west": -96.5}},
    "MS": {"state": "MS", "region": "Mississippi", "bbox": {"north": 33.5, "south": 31.0, "east": -88.5, "west": -91.5}},
    "MO": {"state": "MO", "region": "Missouri", "bbox": {"north": 40.5, "south": 36.5, "east": -89.0, "west": -95.8}},
    "MT": {"state": "MT", "region": "Montana", "bbox": {"north": 48.5, "south": 46.5, "east": -109.5, "west": -112.5}},
    "NE": {"state": "NE", "region": "Nebraska", "bbox": {"north": 41.5, "south": 39.5, "east": -96.5, "west": -100.5}},
    "NV": {"state": "NV", "region": "Nevada", "bbox": {"north": 37.0, "south": 35.0, "east": -114.5, "west": -117.0}},
    "NH": {"state": "NH", "region": "New Hampshire", "bbox": {"north": 45.3, "south": 42.7, "east": -70.7, "west": -72.6}},
    "NJ": {"state": "NJ", "region": "New Jersey", "bbox": {"north": 41.4, "south": 38.9, "east": -73.9, "west": -75.6}},
    "NM": {"state": "NM", "region": "New Mexico", "bbox": {"north": 34.5, "south": 31.5, "east": -103.0, "west": -107.0}},
    "NY": {"state": "NY", "region": "New York", "bbox": {"north": 44.5, "south": 40.5, "east": -73.5, "west": -79.5}},
    "NC": {"state": "NC", "region": "North Carolina", "bbox": {"north": 35.5, "south": 33.5, "east": -79.0, "west": -81.5}},
    "ND": {"state": "ND", "region": "North Dakota", "bbox": {"north": 48.5, "south": 46.0, "east": -97.0, "west": -101.0}},
    "OH": {"state": "OH", "region": "Ohio", "bbox": {"north": 40.5, "south": 38.5, "east": -80.5, "west": -83.0}},
    "OK": {"state": "OK", "region": "Oklahoma", "bbox": {"north": 36.5, "south": 34.0, "east": -95.5, "west": -99.5}},
    "OR": {"state": "OR", "region": "Oregon", "bbox": {"north": 44.5, "south": 42.0, "east": -118.5, "west": -120.5}},
    "PA": {"state": "PA", "region": "Pennsylvania", "bbox": {"north": 41.5, "south": 39.5, "east": -75.5, "west": -78.5}},
    "RI": {"state": "RI", "region": "Rhode Island", "bbox": {"north": 42.0, "south": 41.1, "east": -71.1, "west": -71.9}},
    "SC": {"state": "SC", "region": "South Carolina", "bbox": {"north": 34.5, "south": 32.5, "east": -79.5, "west": -82.0}},
    "SD": {"state": "SD", "region": "South Dakota", "bbox": {"north": 45.5, "south": 43.0, "east": -97.5, "west": -101.5}},
    "TN": {"state": "TN", "region": "Tennessee", "bbox": {"north": 36.7, "south": 34.9, "east": -84.5, "west": -90.3}},
    "TX": {"state": "TX", "region": "Texas", "bbox": {"north": 32.5, "south": 29.5, "east": -96.0, "west": -99.0}},
    "UT": {"state": "UT", "region": "Utah", "bbox": {"north": 41.5, "south": 37.0, "east": -109.0, "west": -114.0}},
    "VT": {"state": "VT", "region": "Vermont", "bbox": {"north": 45.0, "south": 42.7, "east": -71.5, "west": -73.5}},
    "VA": {"state": "VA", "region": "Virginia", "bbox": {"north": 37.5, "south": 36.0, "east": -77.5, "west": -80.0}},
    "WA": {"state": "WA", "region": "Washington", "bbox": {"north": 47.5, "south": 45.5, "east": -118.0, "west": -120.5}},
    "WV": {"state": "WV", "region": "West Virginia", "bbox": {"north": 40.0, "south": 37.5, "east": -78.0, "west": -82.5}},
    "WI": {"state": "WI", "region": "Wisconsin", "bbox": {"north": 46.0, "south": 42.5, "east": -87.0, "west": -92.9}},
    "WY": {"state": "WY", "region": "Wyoming", "bbox": {"north": 42.5, "south": 40.5, "east": -104.0, "west": -107.5}},
}

# Build a reverse map: 2-letter code → bbox/region (for Gemini output correction)
_STATE_CODE_TO_DATA = {}
for _v in ALL_STATES.values():
    code = _v["state"]
    if code not in _STATE_CODE_TO_DATA:
        _STATE_CODE_TO_DATA[code] = _v

SYSTEM_PROMPT = """You are a renewable energy site query parser for the USA.
Convert user natural language queries into structured JSON.

Return ONLY valid JSON with these exact fields (no markdown, no explanation):
{
  "energy_type": "solar" | "wind" | "geothermal" | "battery",
  "region": "human-readable region name",
  "state": "TWO-LETTER US STATE CODE (e.g. WI, CA, TX, FL)",
  "acreage": number,
  "mw_target": number,
  "bbox": {"north": float, "south": float, "east": float, "west": float},
  "criteria_weights": {
    "solar_irradiance": 0.0-1.0,
    "wind_speed": 0.0-1.0,
    "slope": 0.0-1.0,
    "land_cover": 0.0-1.0,
    "grid_proximity": 0.0-1.0,
    "protected_area": 0.0-1.0
  },
  "description": "brief description"
}

Critical rules:
- state MUST be the correct 2-letter abbreviation matching the location mentioned
- Wisconsin = WI, California = CA, Florida = FL, Wisconsin = WI, etc.
- For solar weights: solar_irradiance=0.35, slope=0.25, land_cover=0.2, grid_proximity=0.15, protected_area=0.05, wind_speed=0
- For wind weights: wind_speed=0.4, slope=0.2, land_cover=0.2, grid_proximity=0.15, protected_area=0.05, solar_irradiance=0
- bbox should span approximately 2-3 degrees covering the mentioned region
- Default acreage=500, mw_target=100 if not specified
- Default to solar energy if unclear"""


def parse_query(nl_query: str) -> dict:
    """Convert natural language query to structured parameters."""
    result = None

    # Try OpenRouter first (most reliable)
    if _openrouter_client and result is None:
        try:
            response = _openrouter_client.chat.completions.create(
                model="google/gemini-2.0-flash-001",
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": nl_query},
                ],
                temperature=0.1,
                max_tokens=800,
            )
            text = response.choices[0].message.content.strip()
            text = re.sub(r"```(?:json)?", "", text).strip()
            match = re.search(r"\{.*\}", text, re.DOTALL)
            if match:
                result = json.loads(match.group())
            else:
                result = json.loads(text)
            print(f"[Agent 1] OpenRouter parse OK: {result.get('region', '?')}")
        except Exception as e:
            print(f"[Agent 1] OpenRouter failed: {e}")

    # Fallback to direct Gemini
    if _genai_client and result is None:
        try:
            response = _genai_client.models.generate_content(
                model="gemini-2.0-flash",
                contents=f"{SYSTEM_PROMPT}\n\nUser query: {nl_query}",
            )
            text = response.text.strip()
            text = re.sub(r"```(?:json)?", "", text).strip()
            match = re.search(r"\{.*\}", text, re.DOTALL)
            if match:
                result = json.loads(match.group())
            else:
                result = json.loads(text)
            print(f"[Agent 1] Gemini parse OK: {result.get('region', '?')}")
        except Exception as e:
            print(f"[Agent 1] Gemini failed: {e}")

    if result is None:
        result = _fallback_parse(nl_query)
        print(f"[Agent 1] Using rule-based fallback: {result.get('region', '?')}")
    else:
        # Always validate/fix the state code and bbox from our known data
        result = _validate_and_fix(result, nl_query)

    return result


def _validate_and_fix(result: dict, original_query: str) -> dict:
    """Ensure state code and bbox are correct even if Gemini made a mistake."""
    state = result.get("state", "").upper().strip()

    # Check if state code is valid
    if state in _STATE_CODE_TO_DATA:
        known = _STATE_CODE_TO_DATA[state]
        result["state"] = state
        if not result.get("region"):
            result["region"] = known["region"]

        # Only override bbox if the AI didn't provide one or it looks invalid
        ai_bbox = result.get("bbox")
        if not ai_bbox or not _is_valid_bbox(ai_bbox):
            # Check if the original query mentions a sub-region we know about
            sub_region = _detect_subregion(original_query)
            if sub_region:
                result["bbox"] = sub_region["bbox"]
                result["region"] = sub_region["region"]
            else:
                result["bbox"] = known["bbox"]
        else:
            # AI bbox looks valid — keep it, but sanity check it's in the right state
            known_bbox = known["bbox"]
            ai_center_lat = (ai_bbox.get("north", 0) + ai_bbox.get("south", 0)) / 2
            ai_center_lon = (ai_bbox.get("east", 0) + ai_bbox.get("west", 0)) / 2
            # Allow a generous margin (5 degrees) since some state bboxes are small
            k_center_lat = (known_bbox["north"] + known_bbox["south"]) / 2
            k_center_lon = (known_bbox["east"] + known_bbox["west"]) / 2
            if abs(ai_center_lat - k_center_lat) > 8 or abs(ai_center_lon - k_center_lon) > 8:
                # AI bbox is wildly wrong — use our known bbox
                result["bbox"] = known_bbox
    else:
        # Gemini gave wrong state code — try to detect from query
        fallback = _fallback_parse(original_query)
        result["state"] = fallback["state"]
        result["bbox"] = fallback["bbox"]
        result["region"] = fallback["region"]

    # Ensure required fields have sensible defaults
    result.setdefault("energy_type", "solar")
    result.setdefault("acreage", 500)
    result.setdefault("mw_target", 100)
    result.setdefault("criteria_weights", _weights_for(result["energy_type"]))
    result.setdefault("description", f"{result.get('acreage', 500)}-acre {result['energy_type']} site in {result.get('region', result['state'])}")

    return result


def _is_valid_bbox(bbox: dict) -> bool:
    """Check if a bbox has all required keys and reasonable values."""
    if not isinstance(bbox, dict):
        return False
    for key in ("north", "south", "east", "west"):
        if key not in bbox or not isinstance(bbox[key], (int, float)):
            return False
    if bbox["north"] <= bbox["south"]:
        return False
    if bbox["east"] <= bbox["west"]:
        return False
    # Reasonable span (not too tiny, not too huge)
    lat_span = bbox["north"] - bbox["south"]
    lon_span = bbox["east"] - bbox["west"]
    if lat_span < 0.1 or lon_span < 0.1:
        return False
    if lat_span > 30 or lon_span > 30:
        return False
    return True


def _detect_subregion(query: str) -> dict:
    """Check if the query mentions a known sub-region."""
    q_lower = query.lower()
    # Include all named sub-regions (those with spaces in the key, plus single-word
    # region names like "mojave", "sonoran", "panhandle", "appalachia")
    _SUBREGION_KEYS = [
        "texas panhandle", "west texas", "southern california", "central valley",
        "mojave", "sonoran", "great plains", "appalachia", "panhandle",
    ]
    for key in sorted(_SUBREGION_KEYS, key=len, reverse=True):
        if key in q_lower and key in ALL_STATES:
            return ALL_STATES[key]
    return None


def _fallback_parse(query: str) -> dict:
    """Comprehensive rule-based parser covering all 50 states + abbreviations."""
    q_lower = " " + query.lower().strip() + " "
    q_upper = query.upper()  # for abbreviation matching

    # Energy type detection
    energy_type = "solar"
    if re.search(r'\bwind\b', q_lower):
        energy_type = "wind"
    elif re.search(r'\bgeothermal\b', q_lower):
        energy_type = "geothermal"
    elif re.search(r'\bbattery\b|\bbess\b|\bstorage\b', q_lower):
        energy_type = "battery"

    # Separate full-name keys from abbreviation keys
    full_name_keys = {k: v for k, v in ALL_STATES.items() if not k.strip().isupper()}
    abbrev_keys = {k.strip(): v for k, v in ALL_STATES.items() if k.strip().isupper()}

    # Step 1: match full names (longest first to handle "north dakota" before "north")
    region_data = None
    for key in sorted(full_name_keys.keys(), key=len, reverse=True):
        if key in q_lower:
            region_data = full_name_keys[key]
            break

    # Step 2: if no full name matched, look for 2-letter uppercase abbreviations in original query.
    # Ambiguous abbreviations that are also common English words — only use if unambiguous.
    _AMBIGUOUS = {"IN", "OR", "ME", "OK", "HI", "MA", "LA", "DE", "CO", "AR", "MT", "ID"}
    if not region_data:
        all_abbrev_keys = list(abbrev_keys.keys())
        all_matches = list(re.finditer(
            r'\b(' + '|'.join(re.escape(k) for k in all_abbrev_keys) + r')\b',
            q_upper
        ))
        # Prefer: last match that is NOT an ambiguous common word
        # Fall back to last match if all are ambiguous
        chosen = None
        for m in reversed(all_matches):
            token = m.group(1)
            if token not in _AMBIGUOUS:
                chosen = token
                break
        if chosen is None and all_matches:
            # All ambiguous — take the last one only if it's at the very end of the string
            last = all_matches[-1]
            if last.end() >= len(q_upper.rstrip()):
                chosen = last.group(1)
        if chosen:
            region_data = abbrev_keys[chosen]

    # Default to Texas Panhandle if nothing found
    if not region_data:
        region_data = {"state": "TX", "region": "Texas Panhandle",
                       "bbox": {"north": 36.5, "south": 34.5, "east": -100.0, "west": -102.5}}

    # Acreage detection
    acreage_match = re.search(r"(\d[\d,]*)\s*[-–]?\s*acres?", q_lower)
    acreage = int(acreage_match.group(1).replace(",", "")) if acreage_match else 500
    mw_match = re.search(r"(\d+)\s*mw", q_lower)
    mw_target = int(mw_match.group(1)) if mw_match else max(1, acreage // 5)

    return {
        "energy_type": energy_type,
        "region": region_data["region"],
        "state": region_data["state"],
        "acreage": acreage,
        "mw_target": mw_target,
        "bbox": region_data["bbox"],
        "criteria_weights": _weights_for(energy_type),
        "description": f"{acreage}-acre {energy_type} site in {region_data['region']}",
    }


def _weights_for(energy_type: str) -> dict:
    if energy_type == "wind":
        return {"solar_irradiance": 0.0, "wind_speed": 0.4, "slope": 0.2,
                "land_cover": 0.2, "grid_proximity": 0.15, "protected_area": 0.05}
    elif energy_type == "geothermal":
        return {"solar_irradiance": 0.0, "wind_speed": 0.0, "slope": 0.3,
                "land_cover": 0.2, "grid_proximity": 0.3, "protected_area": 0.2}
    else:  # solar / battery
        return {"solar_irradiance": 0.35, "wind_speed": 0.0, "slope": 0.25,
                "land_cover": 0.2, "grid_proximity": 0.15, "protected_area": 0.05}
