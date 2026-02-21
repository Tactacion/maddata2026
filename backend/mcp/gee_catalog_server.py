"""MCP Server 1 — GEE Catalog Search: exposes GEE dataset search as MCP tool."""
from agents.agent2_dataset_discovery import discover_datasets


def handle_search_gee_datasets(energy_type: str, criteria: list = None, region_bbox: dict = None) -> list:
    """MCP tool: search GEE datasets for a given energy type and criteria."""
    datasets = discover_datasets(energy_type, criteria, region_bbox)
    return [
        {
            "dataset_id": d["dataset_id"],
            "name": d["name"],
            "resolution": d["resolution"],
            "coverage": d["coverage"],
            "relevance_score": d["relevance_score"],
            "description": d.get("description", ""),
            "band": d.get("band", ""),
        }
        for d in datasets
    ]


MCP_TOOL_SCHEMA = {
    "name": "search_gee_datasets",
    "description": "Search the Google Earth Engine dataset catalog for datasets relevant to a specific energy type and site criteria.",
    "inputSchema": {
        "type": "object",
        "properties": {
            "energy_type": {
                "type": "string",
                "enum": ["solar", "wind", "geothermal", "battery"],
                "description": "Type of renewable energy project",
            },
            "criteria": {
                "type": "array",
                "items": {"type": "string"},
                "description": "List of site evaluation criteria (e.g., irradiance, slope, land_cover)",
            },
            "region_bbox": {
                "type": "object",
                "properties": {
                    "north": {"type": "number"},
                    "south": {"type": "number"},
                    "east": {"type": "number"},
                    "west": {"type": "number"},
                },
                "description": "Bounding box of the region of interest",
            },
        },
        "required": ["energy_type"],
    },
}
