"""Agent 2 — Dataset Discovery: finds relevant GEE dataset IDs for energy type."""
import os
from typing import List, Dict

# GEE dataset catalog — curated by energy type
GEE_CATALOG = {
    "solar": [
        {
            "dataset_id": "NASA/POWER/LARC_DAILY_V11",
            "name": "NASA POWER Solar Irradiance",
            "band": "ALLSKY_SFC_SW_DWN",
            "resolution": "0.5 deg",
            "coverage": "Global",
            "relevance_score": 0.95,
            "description": "All-sky surface shortwave downward irradiance (Wh/m²/day)",
        },
        {
            "dataset_id": "CGIAR/SRTM90_V4",
            "name": "SRTM Digital Elevation Model",
            "band": "elevation",
            "resolution": "90m",
            "coverage": "Global",
            "relevance_score": 0.85,
            "description": "Terrain elevation for slope analysis",
        },
        {
            "dataset_id": "USGS/NLCD_RELEASES/2021_REL/NLCD",
            "name": "NLCD Land Cover 2021",
            "band": "landcover",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.80,
            "description": "National Land Cover Database — identifies cropland/grassland",
        },
        {
            "dataset_id": "USGS/GAP/PAD-US/v30/proclamation",
            "name": "Protected Areas Database",
            "band": "GAP_Sts",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.75,
            "description": "Protected area boundaries — avoid exclusion zones",
        },
    ],
    "wind": [
        {
            "dataset_id": "NOAA/GFS0P25",
            "name": "Global Forecast System Wind Speed",
            "band": "u_component_of_wind_10m_above_ground",
            "resolution": "0.25 deg",
            "coverage": "Global",
            "relevance_score": 0.92,
            "description": "10m wind speed components (u/v vectors)",
        },
        {
            "dataset_id": "CGIAR/SRTM90_V4",
            "name": "SRTM Digital Elevation Model",
            "band": "elevation",
            "resolution": "90m",
            "coverage": "Global",
            "relevance_score": 0.80,
            "description": "Terrain elevation — ridgelines ideal for wind",
        },
        {
            "dataset_id": "USGS/NLCD_RELEASES/2021_REL/NLCD",
            "name": "NLCD Land Cover 2021",
            "band": "landcover",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.70,
            "description": "Avoid dense forest and urban areas",
        },
        {
            "dataset_id": "USGS/GAP/PAD-US/v30/proclamation",
            "name": "Protected Areas Database",
            "band": "GAP_Sts",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.75,
            "description": "Protected area exclusion zones",
        },
    ],
    "geothermal": [
        {
            "dataset_id": "CGIAR/SRTM90_V4",
            "name": "SRTM Digital Elevation Model",
            "band": "elevation",
            "resolution": "90m",
            "coverage": "Global",
            "relevance_score": 0.70,
            "description": "Terrain analysis for drilling site access",
        },
        {
            "dataset_id": "USGS/NLCD_RELEASES/2021_REL/NLCD",
            "name": "NLCD Land Cover 2021",
            "band": "landcover",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.65,
            "description": "Land cover for site suitability",
        },
    ],
    "battery": [
        {
            "dataset_id": "CGIAR/SRTM90_V4",
            "name": "SRTM Digital Elevation Model",
            "band": "elevation",
            "resolution": "90m",
            "coverage": "Global",
            "relevance_score": 0.75,
            "description": "Flat terrain preferred for battery storage",
        },
        {
            "dataset_id": "USGS/NLCD_RELEASES/2021_REL/NLCD",
            "name": "NLCD Land Cover 2021",
            "band": "landcover",
            "resolution": "30m",
            "coverage": "CONUS",
            "relevance_score": 0.80,
            "description": "Industrial or brownfield land cover preferred",
        },
    ],
}


def discover_datasets(energy_type: str, criteria: list = None, region_bbox: dict = None) -> List[Dict]:
    """Return relevant GEE dataset IDs for the given energy type."""
    datasets = GEE_CATALOG.get(energy_type.lower(), GEE_CATALOG["solar"])
    # Sort by relevance
    return sorted(datasets, key=lambda d: d["relevance_score"], reverse=True)


def get_dataset_ids(energy_type: str) -> List[str]:
    datasets = discover_datasets(energy_type)
    return [d["dataset_id"] for d in datasets]
