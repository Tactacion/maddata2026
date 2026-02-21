"""MCP Server 2 — Land Ownership Lookup: wraps REGRID parcel API as MCP tool."""
from agents.agent5_land_intelligence import lookup_land


def handle_lookup_land_ownership(lat: float, lon: float, state: str, site_id: str = None) -> dict:
    """MCP tool: lookup parcel ownership data for a coordinate."""
    result = lookup_land(lat, lon, state, site_id)
    return {
        "owner_name": result.get("owner_name", "Unknown"),
        "mailing_address": result.get("mailing_address", "N/A"),
        "parcel_id": result.get("parcel_id", "N/A"),
        "acreage": result.get("acreage", 0),
        "last_sale_price": result.get("last_sale_price", "N/A"),
        "tax_assessment": result.get("tax_assessment", "N/A"),
        "land_use": result.get("land_use", "Agricultural"),
        "county": result.get("county", state),
        "state": state,
    }


MCP_TOOL_SCHEMA = {
    "name": "lookup_land_ownership",
    "description": "Look up parcel ownership and property data for a geographic coordinate using the REGRID parcel database.",
    "inputSchema": {
        "type": "object",
        "properties": {
            "lat": {"type": "number", "description": "Latitude of the parcel"},
            "lon": {"type": "number", "description": "Longitude of the parcel"},
            "state": {"type": "string", "description": "Two-letter US state code"},
            "site_id": {"type": "string", "description": "Optional internal site ID for cache lookup"},
        },
        "required": ["lat", "lon", "state"],
    },
}
