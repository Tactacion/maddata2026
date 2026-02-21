"""Agent 6 — Grid Connection Estimator: substation lookup + interconnection cost."""
import math
import os
import requests
from utils.cache import cache_get, cache_set

OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Pre-loaded demo grid data
DEMO_GRID = {
    "TX-001": {
        "substation_name": "Oncor Wheeler Substation",
        "substation_lat": 35.851,
        "substation_lon": -100.261,
        "distance_mi": "1.1 mi",
        "distance_km": 1.8,
        "voltage_kv": 345,
        "utility": "Oncor Electric Delivery",
        "cost_range": "$570K – $820K",
        "cost_low": 570000,
        "cost_high": 820000,
        "queue_region": "ERCOT",
        "queue_status": "Low queue — ERCOT has active solar programs",
        "transmission_capacity": "Available",
        "notes": "345kV line crosses NE corner of parcel. Direct interconnection feasible.",
    },
    "TX-002": {
        "substation_name": "Xcel Energy Gray Sub",
        "substation_lat": 35.549,
        "substation_lon": -100.798,
        "distance_mi": "2.3 mi",
        "distance_km": 3.7,
        "voltage_kv": 115,
        "utility": "Xcel Energy",
        "cost_range": "$890K – $1.2M",
        "cost_low": 890000,
        "cost_high": 1200000,
        "queue_region": "SPP",
        "queue_status": "Moderate queue — SPP active review",
        "transmission_capacity": "Limited",
        "notes": "115kV interconnection. SPP queue study required.",
    },
    "TX-003": {
        "substation_name": "Pioneer Natural Resources Sub",
        "substation_lat": 35.721,
        "substation_lon": -100.531,
        "distance_mi": "1.8 mi",
        "distance_km": 2.9,
        "voltage_kv": 138,
        "utility": "Oncor Electric Delivery",
        "cost_range": "$680K – $950K",
        "cost_low": 680000,
        "cost_high": 950000,
        "queue_region": "ERCOT",
        "queue_status": "Low queue",
        "transmission_capacity": "Available",
        "notes": "138kV line proximity. ERCOT Non-Opt Gen interconnection path.",
    },
    "TX-004": {
        "substation_name": "AEP Texas Hemphill Sub",
        "substation_lat": 35.401,
        "substation_lon": -100.089,
        "distance_mi": "3.1 mi",
        "distance_km": 5.0,
        "voltage_kv": 69,
        "utility": "AEP Texas",
        "cost_range": "$1.1M – $1.5M",
        "cost_low": 1100000,
        "cost_high": 1500000,
        "queue_region": "SPP",
        "queue_status": "Moderate queue",
        "transmission_capacity": "Constrained",
        "notes": "69kV distribution substation. Upgrade likely required for 50MW+ project.",
    },
    "TX-005": {
        "substation_name": "Collingsworth County Electric Sub",
        "substation_lat": 35.111,
        "substation_lon": -100.298,
        "distance_mi": "1.6 mi",
        "distance_km": 2.6,
        "voltage_kv": 138,
        "utility": "Oncor Electric Delivery",
        "cost_range": "$640K – $880K",
        "cost_low": 640000,
        "cost_high": 880000,
        "queue_region": "ERCOT",
        "queue_status": "Low queue",
        "transmission_capacity": "Available",
        "notes": "138kV line 1.6 miles south. ERCOT fast-track queue eligible.",
    },
    "AZ-001": {
        "substation_name": "APS Maricopa South Sub",
        "substation_lat": 33.229,
        "substation_lon": -112.438,
        "distance_mi": "1.4 mi",
        "distance_km": 2.3,
        "voltage_kv": 500,
        "utility": "Arizona Public Service",
        "cost_range": "$420K – $640K",
        "cost_low": 420000,
        "cost_high": 640000,
        "queue_region": "WECC",
        "queue_status": "Low queue — WECC active solar corridor",
        "transmission_capacity": "Available",
        "notes": "500kV transmission backbone. Excellent capacity for 100MW+ projects.",
    },
    "OH-001": {
        "substation_name": "AEP Licking County Sub",
        "substation_lat": 40.091,
        "substation_lon": -82.418,
        "distance_mi": "1.7 mi",
        "distance_km": 2.7,
        "voltage_kv": 138,
        "utility": "AEP Ohio",
        "cost_range": "$720K – $1.0M",
        "cost_low": 720000,
        "cost_high": 1000000,
        "queue_region": "PJM",
        "queue_status": "High queue — PJM backlog 2-3 years",
        "transmission_capacity": "Constrained",
        "notes": "PJM interconnection queue is congested. MISO border proximity adds complexity.",
    },
}


def estimate_grid_connection(lat: float, lon: float, state: str, site_id: str = None, mw_target: int = 50) -> dict:
    """Estimate grid connection details for a site."""
    cache_key = {"lat": round(lat, 4), "lon": round(lon, 4)}
    cached = cache_get("grid", cache_key)
    if cached:
        return cached

    # Use demo data for known sites
    if site_id and site_id in DEMO_GRID:
        result = DEMO_GRID[site_id]
        cache_set("grid", cache_key, result, ttl=86400)
        return result

    # Try Overpass API for real substation data
    result = _query_overpass(lat, lon) or _estimate_from_location(lat, lon, state, mw_target)
    cache_set("grid", cache_key, result, ttl=86400)
    return result


def _query_overpass(lat: float, lon: float) -> dict:
    """Query OpenStreetMap for nearby substations via Overpass API."""
    try:
        radius = 50000  # 50km search radius
        query = f"""
[out:json][timeout:15];
(
  node["power"="substation"]["voltage"~"^[0-9]+"](around:{radius},{lat},{lon});
  way["power"="substation"]["voltage"~"^[0-9]+"](around:{radius},{lat},{lon});
);
out center 5;
"""
        resp = requests.post(OVERPASS_URL, data={"data": query}, timeout=15)
        elements = resp.json().get("elements", [])
        if not elements:
            return {}

        # Find nearest
        best = None
        best_dist = float("inf")
        for el in elements:
            sub_lat = el.get("lat") or el.get("center", {}).get("lat")
            sub_lon = el.get("lon") or el.get("center", {}).get("lon")
            if sub_lat and sub_lon:
                dist = _haversine(lat, lon, sub_lat, sub_lon)
                if dist < best_dist:
                    best_dist = dist
                    best = {"lat": sub_lat, "lon": sub_lon, "tags": el.get("tags", {})}

        if not best:
            return {}

        voltage = best["tags"].get("voltage", "138000")
        try:
            voltage_kv = int(voltage.split(";")[0]) // 1000
        except Exception:
            voltage_kv = 138

        dist_mi = round(best_dist * 0.621371, 1)
        cost_low, cost_high = _lbnl_cost_model(best_dist, voltage_kv)

        return {
            "substation_name": best["tags"].get("name", f"Substation ({voltage_kv}kV)"),
            "substation_lat": best["lat"],
            "substation_lon": best["lon"],
            "distance_mi": f"{dist_mi} mi",
            "distance_km": round(best_dist, 1),
            "voltage_kv": voltage_kv,
            "utility": best["tags"].get("operator", "Local Utility"),
            "cost_range": f"${cost_low:,.0f} – ${cost_high:,.0f}",
            "cost_low": cost_low,
            "cost_high": cost_high,
            "queue_region": _get_queue_region(lat, lon),
            "queue_status": "Review required",
            "transmission_capacity": "Unknown — study required",
            "notes": f"{voltage_kv}kV substation located {dist_mi} away.",
        }
    except Exception:
        return {}


def _lbnl_cost_model(distance_km: float, voltage_kv: int) -> tuple:
    """LBNL interconnection cost model based on distance and voltage."""
    # Base cost per km of transmission line
    cost_per_km = 450_000 if voltage_kv >= 345 else (320_000 if voltage_kv >= 115 else 180_000)
    base = distance_km * cost_per_km
    # Substation upgrade costs
    sub_cost = 150_000 if voltage_kv >= 345 else (250_000 if voltage_kv >= 115 else 400_000)
    total_low = int(base + sub_cost * 0.8)
    total_high = int(base + sub_cost * 1.4)
    return total_low, total_high


def _get_queue_region(lat: float, lon: float) -> str:
    """Estimate ISO/RTO region from coordinates."""
    if lon < -114:
        return "WECC"
    elif lon < -104:
        return "ERCOT" if lat < 37 else "SPP"
    elif lon < -90:
        return "SPP" if lat < 40 else "MISO"
    elif lon < -67:
        return "PJM" if lat < 42 else "NYISO"
    return "MISO"


def _haversine(lat1, lon1, lat2, lon2) -> float:
    """Calculate distance in km between two coordinates."""
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    return R * 2 * math.asin(math.sqrt(a))


def _estimate_from_location(lat: float, lon: float, state: str, mw_target: int) -> dict:
    """Fallback estimation."""
    queue = _get_queue_region(lat, lon)
    dist_mi = round(2.5 + (abs(lat) % 3), 1)
    cost_low = int(dist_mi * 350000)
    cost_high = int(dist_mi * 500000)
    return {
        "substation_name": f"{state} Area Substation (estimate)",
        "substation_lat": lat + 0.02,
        "substation_lon": lon + 0.02,
        "distance_mi": f"{dist_mi} mi",
        "distance_km": round(dist_mi * 1.609, 1),
        "voltage_kv": 138,
        "utility": "Regional Utility",
        "cost_range": f"${cost_low:,} – ${cost_high:,}",
        "cost_low": cost_low,
        "cost_high": cost_high,
        "queue_region": queue,
        "queue_status": "Interconnection study required",
        "transmission_capacity": "Assessment required",
        "notes": "Live substation data requires Overpass API access.",
    }
