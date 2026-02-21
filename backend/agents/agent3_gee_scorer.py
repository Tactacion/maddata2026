"""Agent 3 — GEE Query + Scorer: fetches satellite imagery and scores sites.
Falls back to dynamically generated demo data keyed by region when GEE auth is unavailable.
"""
import hashlib
import json
import math
import os
import random
from typing import List, Dict

from utils.cache import cache_get, cache_set

# ── State profiles: typical solar irradiance, wind speed, county names ─────
STATE_PROFILES = {
    "TX": {
        "solar": 5.6, "wind": 7.8, "slope_avg": 2.5,
        "counties": ["Wheeler", "Gray", "Roberts", "Hemphill", "Collingsworth",
                     "Potter", "Randall", "Deaf Smith", "Castro", "Swisher",
                     "Parmer", "Bailey", "Lamb", "Hale", "Floyd"],
        "land_covers": ["Cropland / Grassland", "Grassland / Shrubland", "Cropland", "Grassland"],
    },
    "AZ": {
        "solar": 6.2, "wind": 5.1, "slope_avg": 1.2,
        "counties": ["Maricopa", "Pinal", "Yuma", "La Paz", "Mohave",
                     "Pima", "Cochise", "Graham", "Greenlee", "Santa Cruz"],
        "land_covers": ["Sparse Vegetation / Desert", "Desert / Sparse Shrub", "Desert Scrub", "Cropland / Desert"],
    },
    "NM": {
        "solar": 6.0, "wind": 6.5, "slope_avg": 3.0,
        "counties": ["Lea", "Eddy", "Chaves", "Roosevelt", "Curry",
                     "De Baca", "Lincoln", "Otero", "Dona Ana", "Luna"],
        "land_covers": ["Desert Grassland", "Shrubland / Grassland", "Cropland", "Desert Scrub"],
    },
    "NV": {
        "solar": 6.1, "wind": 5.8, "slope_avg": 2.0,
        "counties": ["Clark", "Nye", "Mineral", "Esmeralda", "Lander",
                     "Elko", "Humboldt", "Pershing", "Churchill", "Lyon"],
        "land_covers": ["Desert / Sparse Shrub", "Sagebrush / Scrub", "Desert Basin", "Shrubland"],
    },
    "CA": {
        "solar": 5.8, "wind": 5.5, "slope_avg": 4.0,
        "counties": ["Kern", "San Bernardino", "Riverside", "Imperial", "Los Angeles",
                     "San Diego", "Fresno", "Kings", "Tulare", "Madera"],
        "land_covers": ["Scrubland / Chaparral", "Desert / Sparse Shrub", "Cropland", "Grassland"],
    },
    "CO": {
        "solar": 5.3, "wind": 7.2, "slope_avg": 5.0,
        "counties": ["Weld", "Morgan", "Logan", "Sedgwick", "Phillips",
                     "Yuma", "Kit Carson", "Cheyenne", "Kiowa", "Prowers"],
        "land_covers": ["Grassland / Cropland", "Dryland Farming", "Native Grassland", "Shrubland"],
    },
    "KS": {
        "solar": 5.0, "wind": 8.2, "slope_avg": 1.5,
        "counties": ["Finney", "Kearny", "Hamilton", "Grant", "Stanton",
                     "Morton", "Stevens", "Seward", "Meade", "Clark"],
        "land_covers": ["Cropland / Grassland", "Native Grassland", "Cropland", "Pasture / Hay"],
    },
    "OK": {
        "solar": 5.1, "wind": 8.0, "slope_avg": 2.0,
        "counties": ["Woodward", "Ellis", "Roger Mills", "Dewey", "Custer",
                     "Beckham", "Washita", "Greer", "Harmon", "Jackson"],
        "land_covers": ["Native Grassland", "Cropland / Pasture", "Grassland / Shrubland", "Cropland"],
    },
    "ND": {
        "solar": 4.6, "wind": 8.8, "slope_avg": 1.8,
        "counties": ["Mercer", "Oliver", "Morton", "Burleigh", "McLean",
                     "Ward", "Mountrail", "Burke", "Divide", "Williams"],
        "land_covers": ["Cropland / Pasture", "Native Prairie", "Grassland", "Dryland Farming"],
    },
    "SD": {
        "solar": 4.7, "wind": 8.5, "slope_avg": 2.2,
        "counties": ["Perkins", "Corson", "Dewey", "Ziebach", "Meade",
                     "Haakon", "Stanley", "Jones", "Lyman", "Mellette"],
        "land_covers": ["Native Prairie / Grassland", "Cropland", "Pasture", "Rangeland"],
    },
    "NE": {
        "solar": 4.9, "wind": 7.9, "slope_avg": 1.5,
        "counties": ["Chase", "Hayes", "Frontier", "Gosper", "Furnas",
                     "Harlan", "Phelps", "Kearney", "Adams", "Clay"],
        "land_covers": ["Cropland / Pasture", "Grassland", "Dryland Farming", "Native Prairie"],
    },
    "MN": {
        "solar": 4.4, "wind": 7.5, "slope_avg": 2.0,
        "counties": ["Murray", "Pipestone", "Rock", "Nobles", "Jackson",
                     "Martin", "Faribault", "Freeborn", "Mower", "Fillmore"],
        "land_covers": ["Cropland / Pasture", "Native Prairie", "Grassland", "Agricultural"],
    },
    "IA": {
        "solar": 4.5, "wind": 7.8, "slope_avg": 2.5,
        "counties": ["Sioux", "O'Brien", "Clay", "Palo Alto", "Emmet",
                     "Dickinson", "Osceola", "Lyon", "Plymouth", "Cherokee"],
        "land_covers": ["Cropland", "Pasture / Hay", "Agricultural", "Row Crops"],
    },
    "OH": {
        "solar": 4.1, "wind": 4.5, "slope_avg": 6.0,
        "counties": ["Licking", "Knox", "Muskingum", "Guernsey", "Perry",
                     "Holmes", "Coshocton", "Tuscarawas", "Carroll", "Harrison"],
        "land_covers": ["Cropland / Pasture", "Pasture / Hay", "Mixed Forest / Pasture", "Cropland"],
    },
    "IN": {
        "solar": 4.3, "wind": 5.5, "slope_avg": 3.0,
        "counties": ["Jasper", "Newton", "Benton", "White", "Carroll",
                     "Tippecanoe", "Clinton", "Boone", "Hamilton", "Madison"],
        "land_covers": ["Cropland", "Pasture / Hay", "Row Crops", "Agricultural"],
    },
    "IL": {
        "solar": 4.4, "wind": 6.8, "slope_avg": 2.0,
        "counties": ["McLean", "Sangamon", "Logan", "Macon", "Piatt",
                     "De Witt", "Champaign", "Ford", "Iroquois", "Kankakee"],
        "land_covers": ["Row Crops / Corn", "Cropland", "Pasture", "Agricultural"],
    },
    "FL": {
        "solar": 5.2, "wind": 3.8, "slope_avg": 0.5,
        "counties": ["DeSoto", "Highlands", "Okeechobee", "Glades", "Hardee",
                     "Polk", "Alachua", "Levy", "Marion", "Sumter"],
        "land_covers": ["Pasture / Rangeland", "Flatwoods / Pine", "Cropland", "Agricultural"],
    },
    "GA": {
        "solar": 4.9, "wind": 4.0, "slope_avg": 4.0,
        "counties": ["Tift", "Irwin", "Berrien", "Cook", "Colquitt",
                     "Mitchell", "Dougherty", "Lee", "Sumter", "Webster"],
        "land_covers": ["Pasture / Agricultural", "Cropland", "Timberland / Pasture", "Mixed Agricultural"],
    },
    "NC": {
        "solar": 4.7, "wind": 4.2, "slope_avg": 5.0,
        "counties": ["Scotland", "Richmond", "Anson", "Union", "Cabarrus",
                     "Rowan", "Stanly", "Montgomery", "Moore", "Lee"],
        "land_covers": ["Cropland / Pasture", "Timberland", "Agricultural", "Mixed"],
    },
    "SC": {
        "solar": 4.8, "wind": 4.1, "slope_avg": 3.0,
        "counties": ["Orangeburg", "Calhoun", "Barnwell", "Allendale", "Hampton",
                     "Colleton", "Bamberg", "Aiken", "Lexington", "Richland"],
        "land_covers": ["Cropland / Pasture", "Timberland", "Agricultural", "Flatlands"],
    },
    "WY": {
        "solar": 5.1, "wind": 8.5, "slope_avg": 4.0,
        "counties": ["Laramie", "Albany", "Carbon", "Sweetwater", "Fremont",
                     "Natrona", "Converse", "Niobrara", "Goshen", "Platte"],
        "land_covers": ["Sagebrush / Grassland", "Native Rangeland", "Shrubland", "Grassland"],
    },
    "MT": {
        "solar": 4.8, "wind": 7.5, "slope_avg": 3.5,
        "counties": ["Cascade", "Chouteau", "Teton", "Pondera", "Toole",
                     "Glacier", "Liberty", "Hill", "Blaine", "Phillips"],
        "land_covers": ["Native Prairie", "Dryland Farming", "Grassland / Rangeland", "Agricultural"],
    },
    "ID": {
        "solar": 4.9, "wind": 6.0, "slope_avg": 4.0,
        "counties": ["Twin Falls", "Jerome", "Gooding", "Lincoln", "Minidoka",
                     "Cassia", "Oneida", "Power", "Bingham", "Bannock"],
        "land_covers": ["Cropland / Irrigation", "Sagebrush / Scrub", "Pasture", "Agricultural"],
    },
    "OR": {
        "solar": 4.2, "wind": 6.5, "slope_avg": 5.0,
        "counties": ["Malheur", "Harney", "Lake", "Klamath", "Jackson",
                     "Douglas", "Josephine", "Curry", "Coos", "Lane"],
        "land_covers": ["Sagebrush / Scrub", "Rangelands", "Pasture", "Mixed Shrubland"],
    },
    "WA": {
        "solar": 3.8, "wind": 6.2, "slope_avg": 5.0,
        "counties": ["Adams", "Grant", "Lincoln", "Whitman", "Garfield",
                     "Asotin", "Columbia", "Franklin", "Walla Walla", "Benton"],
        "land_covers": ["Dryland Wheat / Grassland", "Cropland", "Pasture", "Shrub-steppe"],
    },
    "VA": {
        "solar": 4.5, "wind": 4.5, "slope_avg": 6.0,
        "counties": ["Pittsylvania", "Halifax", "Charlotte", "Mecklenburg", "Brunswick",
                     "Lunenburg", "Nottoway", "Dinwiddie", "Sussex", "Greensville"],
        "land_covers": ["Pasture / Timberland", "Cropland", "Agricultural", "Mixed"],
    },
    "PA": {
        "solar": 4.0, "wind": 5.0, "slope_avg": 8.0,
        "counties": ["Lancaster", "York", "Adams", "Franklin", "Cumberland",
                     "Perry", "Juniata", "Snyder", "Union", "Northumberland"],
        "land_covers": ["Cropland / Pasture", "Pasture / Hay", "Agricultural", "Mixed"],
    },
    "MI": {
        "solar": 4.0, "wind": 6.0, "slope_avg": 3.0,
        "counties": ["Mason", "Oceana", "Newaygo", "Mecosta", "Osceola",
                     "Clare", "Isabella", "Gratiot", "Montcalm", "Ionia"],
        "land_covers": ["Cropland / Pasture", "Pasture / Hay", "Agricultural", "Row Crops"],
    },
    "WI": {
        "solar": 4.2, "wind": 6.5, "slope_avg": 3.5,
        "counties": ["Fond du Lac", "Dodge", "Jefferson", "Columbia", "Dane",
                     "Rock", "Green", "Lafayette", "Grant", "Iowa",
                     "Sauk", "Richland", "Crawford", "Vernon", "Monroe"],
        "land_covers": ["Cropland / Dairy", "Pasture / Hay", "Agricultural", "Row Crops"],
    },
    "MO": {
        "solar": 4.8, "wind": 6.5, "slope_avg": 4.0,
        "counties": ["Henry", "Bates", "Vernon", "Barton", "Jasper",
                     "Newton", "McDonald", "Lawrence", "Barry", "Stone"],
        "land_covers": ["Cropland / Pasture", "Native Grassland", "Row Crops", "Agricultural"],
    },
    "KY": {
        "solar": 4.4, "wind": 4.2, "slope_avg": 7.0,
        "counties": ["Christian", "Todd", "Logan", "Simpson", "Allen",
                     "Barren", "Warren", "Butler", "Ohio", "McLean"],
        "land_covers": ["Pasture / Hay", "Cropland", "Agricultural", "Mixed"],
    },
    "TN": {
        "solar": 4.6, "wind": 4.0, "slope_avg": 6.0,
        "counties": ["Shelby", "Fayette", "Haywood", "Madison", "Henderson",
                     "Chester", "Hardeman", "McNairy", "Wayne", "Lawrence"],
        "land_covers": ["Pasture / Agricultural", "Cropland", "Mixed", "Timberland"],
    },
    "AL": {
        "solar": 4.8, "wind": 3.8, "slope_avg": 4.0,
        "counties": ["Limestone", "Lawrence", "Morgan", "Cullman", "Blount",
                     "Etowah", "Calhoun", "Cleburne", "Randolph", "Clay"],
        "land_covers": ["Pasture / Agricultural", "Cropland", "Timberland", "Mixed"],
    },
    "MS": {
        "solar": 4.9, "wind": 3.5, "slope_avg": 3.0,
        "counties": ["Sunflower", "Bolivar", "Washington", "Humphreys", "Yazoo",
                     "Holmes", "Carroll", "Attala", "Choctaw", "Webster"],
        "land_covers": ["Cropland / Delta", "Pasture", "Agricultural", "Row Crops"],
    },
    "AR": {
        "solar": 4.8, "wind": 4.5, "slope_avg": 4.0,
        "counties": ["Mississippi", "Craighead", "Greene", "Lawrence", "Sharp",
                     "Fulton", "Izard", "Stone", "Cleburne", "Independence"],
        "land_covers": ["Cropland / Pasture", "Row Crops", "Agricultural", "Pasture"],
    },
    "LA": {
        "solar": 5.0, "wind": 4.2, "slope_avg": 1.0,
        "counties": ["Beauregard", "Vernon", "Sabine", "Natchitoches", "Grant",
                     "Winn", "Union", "Morehouse", "West Carroll", "East Carroll"],
        "land_covers": ["Pasture / Agricultural", "Cropland", "Flatlands", "Mixed"],
    },
    "UT": {
        "solar": 5.5, "wind": 6.0, "slope_avg": 5.0,
        "counties": ["Millard", "Beaver", "Iron", "Washington", "Kane",
                     "Garfield", "Wayne", "Emery", "Carbon", "Sevier"],
        "land_covers": ["Desert Shrubland", "Sagebrush / Scrub", "Rangeland", "Grassland"],
    },
    "WV": {
        "solar": 4.0, "wind": 6.5, "slope_avg": 12.0,
        "counties": ["Hardy", "Pendleton", "Grant", "Mineral", "Hampshire",
                     "Morgan", "Berkeley", "Jefferson", "Marion", "Monongalia"],
        "land_covers": ["Pasture / Mixed Forest", "Agricultural", "Timberland", "Mixed"],
    },
    "NY": {
        "solar": 4.0, "wind": 6.0, "slope_avg": 5.0,
        "counties": ["Erie", "Chautauqua", "Cattaraugus", "Allegany", "Steuben",
                     "Yates", "Ontario", "Wayne", "Cayuga", "Seneca"],
        "land_covers": ["Cropland / Pasture", "Pasture / Hay", "Agricultural", "Mixed"],
    },
    "NJ": {
        "solar": 4.3, "wind": 5.5, "slope_avg": 4.0,
        "counties": ["Salem", "Cumberland", "Cape May", "Atlantic", "Burlington",
                     "Gloucester", "Camden", "Ocean", "Monmouth", "Mercer"],
        "land_covers": ["Agricultural / Pine Barrens", "Cropland", "Pasture", "Mixed"],
    },
    "MD": {
        "solar": 4.4, "wind": 5.0, "slope_avg": 5.0,
        "counties": ["Garrett", "Allegany", "Washington", "Frederick", "Carroll",
                     "Baltimore", "Harford", "Cecil", "Kent", "Queen Anne"],
        "land_covers": ["Cropland / Pasture", "Agricultural", "Mixed", "Pasture"],
    },
}

# Default profile for unlisted states
_DEFAULT_PROFILE = {
    "solar": 4.8, "wind": 5.5, "slope_avg": 4.0,
    "counties": ["County A", "County B", "County C", "County D", "County E",
                 "County F", "County G", "County H", "County I", "County J"],
    "land_covers": ["Cropland / Pasture", "Grassland", "Agricultural", "Mixed"],
}

# Pre-computed high-quality demo data for frequently used regions
DEMO_SITES = {
    "TX": [
        {"id": "TX-001", "name": "Wheeler County Site A",
         "coordinates": {"lat": 35.842, "lon": -100.274}, "state": "TX", "county": "Wheeler",
         "satellite_score": 94, "solar_irradiance": 5.8, "slope": 2.1, "slope_rating": "Excellent",
         "land_cover": "Cropland / Grassland", "protected_area": "None within 2 miles",
         "scores": {"solar_irradiance": 0.94, "slope": 0.96, "land_cover": 0.88, "grid_proximity": 0.82, "protected_area": 0.98}, "rank": 1},
        {"id": "TX-002", "name": "Gray County Site B",
         "coordinates": {"lat": 35.561, "lon": -100.812}, "state": "TX", "county": "Gray",
         "satellite_score": 91, "solar_irradiance": 5.7, "slope": 1.8, "slope_rating": "Excellent",
         "land_cover": "Grassland / Shrubland", "protected_area": "None within 3 miles",
         "scores": {"solar_irradiance": 0.91, "slope": 0.97, "land_cover": 0.84, "grid_proximity": 0.79, "protected_area": 0.99}, "rank": 2},
        {"id": "TX-003", "name": "Roberts County Site C",
         "coordinates": {"lat": 35.734, "lon": -100.542}, "state": "TX", "county": "Roberts",
         "satellite_score": 88, "solar_irradiance": 5.6, "slope": 3.2, "slope_rating": "Good",
         "land_cover": "Cropland", "protected_area": "None within 1.5 miles",
         "scores": {"solar_irradiance": 0.88, "slope": 0.87, "land_cover": 0.90, "grid_proximity": 0.75, "protected_area": 0.97}, "rank": 3},
        {"id": "TX-004", "name": "Hemphill County Site D",
         "coordinates": {"lat": 35.413, "lon": -100.102}, "state": "TX", "county": "Hemphill",
         "satellite_score": 85, "solar_irradiance": 5.5, "slope": 4.1, "slope_rating": "Good",
         "land_cover": "Grassland", "protected_area": "None within 2.5 miles",
         "scores": {"solar_irradiance": 0.85, "slope": 0.83, "land_cover": 0.86, "grid_proximity": 0.71, "protected_area": 0.95}, "rank": 4},
        {"id": "TX-005", "name": "Collingsworth County Site E",
         "coordinates": {"lat": 35.123, "lon": -100.311}, "state": "TX", "county": "Collingsworth",
         "satellite_score": 82, "solar_irradiance": 5.4, "slope": 2.9, "slope_rating": "Good",
         "land_cover": "Cropland / Hay", "protected_area": "None within 1.8 miles",
         "scores": {"solar_irradiance": 0.82, "slope": 0.89, "land_cover": 0.83, "grid_proximity": 0.68, "protected_area": 0.96}, "rank": 5},
    ],
    "AZ": [
        {"id": "AZ-001", "name": "Maricopa County Site A",
         "coordinates": {"lat": 33.241, "lon": -112.452}, "state": "AZ", "county": "Maricopa",
         "satellite_score": 97, "solar_irradiance": 6.3, "slope": 0.8, "slope_rating": "Excellent",
         "land_cover": "Sparse Vegetation / Desert", "protected_area": "None within 4 miles",
         "scores": {"solar_irradiance": 0.97, "slope": 0.99, "land_cover": 0.80, "grid_proximity": 0.85, "protected_area": 0.92}, "rank": 1},
        {"id": "AZ-002", "name": "Pinal County Site B",
         "coordinates": {"lat": 32.812, "lon": -111.891}, "state": "AZ", "county": "Pinal",
         "satellite_score": 95, "solar_irradiance": 6.2, "slope": 1.2, "slope_rating": "Excellent",
         "land_cover": "Desert / Sparse Shrub", "protected_area": "None within 3 miles",
         "scores": {"solar_irradiance": 0.95, "slope": 0.98, "land_cover": 0.78, "grid_proximity": 0.81, "protected_area": 0.90}, "rank": 2},
        {"id": "AZ-003", "name": "Yuma County Site C",
         "coordinates": {"lat": 32.541, "lon": -114.221}, "state": "AZ", "county": "Yuma",
         "satellite_score": 93, "solar_irradiance": 6.1, "slope": 0.5, "slope_rating": "Excellent",
         "land_cover": "Cropland / Desert", "protected_area": "1.2 miles from BLM boundary",
         "scores": {"solar_irradiance": 0.93, "slope": 0.99, "land_cover": 0.82, "grid_proximity": 0.70, "protected_area": 0.75}, "rank": 3},
        {"id": "AZ-004", "name": "La Paz County Site D",
         "coordinates": {"lat": 33.671, "lon": -113.411}, "state": "AZ", "county": "La Paz",
         "satellite_score": 90, "solar_irradiance": 6.0, "slope": 1.9, "slope_rating": "Excellent",
         "land_cover": "Desert Scrub", "protected_area": "None within 5 miles",
         "scores": {"solar_irradiance": 0.90, "slope": 0.96, "land_cover": 0.75, "grid_proximity": 0.65, "protected_area": 0.98}, "rank": 4},
        {"id": "AZ-005", "name": "Mohave County Site E",
         "coordinates": {"lat": 34.121, "lon": -113.812}, "state": "AZ", "county": "Mohave",
         "satellite_score": 87, "solar_irradiance": 5.9, "slope": 3.4, "slope_rating": "Good",
         "land_cover": "Desert / Rock", "protected_area": "None within 2 miles",
         "scores": {"solar_irradiance": 0.87, "slope": 0.86, "land_cover": 0.71, "grid_proximity": 0.62, "protected_area": 0.94}, "rank": 5},
    ],
    "OH": [
        {"id": "OH-001", "name": "Licking County Site A",
         "coordinates": {"lat": 40.102, "lon": -82.431}, "state": "OH", "county": "Licking",
         "satellite_score": 76, "solar_irradiance": 4.2, "slope": 5.1, "slope_rating": "Fair",
         "land_cover": "Cropland / Pasture", "protected_area": "None within 2 miles",
         "scores": {"solar_irradiance": 0.76, "slope": 0.79, "land_cover": 0.88, "grid_proximity": 0.88, "protected_area": 0.94}, "rank": 1},
        {"id": "OH-002", "name": "Knox County Site B",
         "coordinates": {"lat": 40.412, "lon": -82.211}, "state": "OH", "county": "Knox",
         "satellite_score": 73, "solar_irradiance": 4.1, "slope": 6.2, "slope_rating": "Fair",
         "land_cover": "Pasture / Hay", "protected_area": "None within 1.5 miles",
         "scores": {"solar_irradiance": 0.73, "slope": 0.76, "land_cover": 0.85, "grid_proximity": 0.84, "protected_area": 0.96}, "rank": 2},
        {"id": "OH-003", "name": "Muskingum County Site C",
         "coordinates": {"lat": 39.842, "lon": -81.921}, "state": "OH", "county": "Muskingum",
         "satellite_score": 71, "solar_irradiance": 4.0, "slope": 7.1, "slope_rating": "Moderate",
         "land_cover": "Mixed Forest / Pasture", "protected_area": "None within 3 miles",
         "scores": {"solar_irradiance": 0.71, "slope": 0.72, "land_cover": 0.79, "grid_proximity": 0.81, "protected_area": 0.92}, "rank": 3},
        {"id": "OH-004", "name": "Guernsey County Site D",
         "coordinates": {"lat": 39.942, "lon": -81.511}, "state": "OH", "county": "Guernsey",
         "satellite_score": 68, "solar_irradiance": 3.9, "slope": 8.3, "slope_rating": "Moderate",
         "land_cover": "Cropland", "protected_area": "None within 2.5 miles",
         "scores": {"solar_irradiance": 0.68, "slope": 0.68, "land_cover": 0.87, "grid_proximity": 0.77, "protected_area": 0.93}, "rank": 4},
        {"id": "OH-005", "name": "Perry County Site E",
         "coordinates": {"lat": 39.741, "lon": -82.201}, "state": "OH", "county": "Perry",
         "satellite_score": 65, "solar_irradiance": 3.8, "slope": 9.2, "slope_rating": "Challenging",
         "land_cover": "Mixed Pasture", "protected_area": "State Forest 0.8 miles",
         "scores": {"solar_irradiance": 0.65, "slope": 0.64, "land_cover": 0.82, "grid_proximity": 0.73, "protected_area": 0.78}, "rank": 5},
    ],
}


def _demo_sites_in_bbox(demo_sites: List[Dict], bbox: dict) -> bool:
    """Check if at least half the demo sites fall within the query bounding box."""
    if not bbox:
        return True
    n = bbox.get("north", 90)
    s = bbox.get("south", -90)
    e = bbox.get("east", 180)
    w = bbox.get("west", -180)
    inside = 0
    for site in demo_sites:
        lat = site["coordinates"]["lat"]
        lon = site["coordinates"]["lon"]
        if s <= lat <= n and w <= lon <= e:
            inside += 1
    return inside >= len(demo_sites) / 2


def _generate_dynamic_sites(state: str, bbox: dict, energy_type: str, n: int = 5) -> List[Dict]:
    """Generate realistic sites for any state using state profile data."""
    profile = STATE_PROFILES.get(state, _DEFAULT_PROFILE)

    # Deterministic seed per state + bbox so same query → same results
    seed_str = f"{state}{bbox.get('north',0):.1f}{bbox.get('south',0):.1f}{energy_type}"
    seed = int(hashlib.md5(seed_str.encode()).hexdigest(), 16) % (2 ** 32)
    rng = random.Random(seed)

    lat_min = bbox.get("south", 35.0)
    lat_max = bbox.get("north", 37.0)
    lon_min = bbox.get("west", -102.0)
    lon_max = bbox.get("east", -100.0)

    base_solar = profile["solar"]
    base_wind = profile["wind"]
    base_slope = profile["slope_avg"]
    counties = profile["counties"]
    land_covers = profile["land_covers"]

    # Score modifier: Southwest states score higher for solar
    solar_max = 7.0
    solar_norm_base = base_solar / solar_max
    wind_max = 12.0
    wind_norm_base = base_wind / wind_max

    sites = []
    used_counties = rng.sample(counties, min(n, len(counties)))
    if len(used_counties) < n:
        used_counties = (used_counties * 2)[:n]

    for i in range(n):
        lat = round(rng.uniform(lat_min + 0.1, lat_max - 0.1), 4)
        lon = round(rng.uniform(lon_min + 0.1, lon_max - 0.1), 4)

        # Vary solar/wind slightly per site
        solar_irr = round(base_solar + rng.uniform(-0.3, 0.3), 1)
        wind_speed = round(base_wind + rng.uniform(-0.8, 0.8), 1)
        slope = round(max(0.3, base_slope + rng.uniform(-1.5, 2.0)), 1)
        land_cover = rng.choice(land_covers)

        if slope < 3:
            slope_rating = "Excellent"
            slope_norm = 0.95 - slope * 0.02
        elif slope < 6:
            slope_rating = "Good"
            slope_norm = 0.85 - (slope - 3) * 0.03
        elif slope < 10:
            slope_rating = "Fair"
            slope_norm = 0.72 - (slope - 6) * 0.02
        else:
            slope_rating = "Challenging"
            slope_norm = 0.55

        solar_norm = min(1.0, solar_irr / solar_max)
        wind_norm = min(1.0, wind_speed / wind_max)
        land_norm = rng.uniform(0.72, 0.94)
        grid_norm = rng.uniform(0.62, 0.92)
        protected_norm = rng.uniform(0.78, 0.99)

        # Composite score depends on energy type
        if energy_type == "wind":
            raw = (wind_norm * 0.40 + slope_norm * 0.20 + land_norm * 0.20 +
                   grid_norm * 0.15 + protected_norm * 0.05)
        else:
            raw = (solar_norm * 0.35 + slope_norm * 0.25 + land_norm * 0.20 +
                   grid_norm * 0.15 + protected_norm * 0.05)

        satellite_score = min(99, max(50, int(raw * 100)))
        county = used_counties[i]

        # Protected area note
        dist = round(rng.uniform(0.5, 5.0), 1)
        has_restriction = rng.random() < 0.15
        if has_restriction:
            protected_area = f"BLM boundary {dist} miles"
            protected_norm = max(0.60, protected_norm - 0.15)
        else:
            protected_area = f"None within {dist} miles"

        sites.append({
            "id": f"{state}-{i+1:03d}",
            "name": f"{county} County Site {'ABCDE'[i]}",
            "coordinates": {"lat": lat, "lon": lon},
            "state": state,
            "county": county,
            "satellite_score": satellite_score,
            "solar_irradiance": solar_irr,
            "wind_speed": wind_speed,
            "slope": slope,
            "slope_rating": slope_rating,
            "land_cover": land_cover,
            "protected_area": protected_area,
            "scores": {
                "solar_irradiance": round(solar_norm, 3),
                "wind_speed": round(wind_norm, 3),
                "slope": round(slope_norm, 3),
                "land_cover": round(land_norm, 3),
                "grid_proximity": round(grid_norm, 3),
                "protected_area": round(protected_norm, 3),
            },
            "rank": i + 1,
        })

    # Sort by score descending and re-rank
    sites.sort(key=lambda x: x["satellite_score"], reverse=True)
    for idx, site in enumerate(sites):
        site["rank"] = idx + 1

    return sites


def score_sites(params: dict) -> List[Dict]:
    """Score sites using GEE data. Falls back to dynamic demo data per region."""
    bbox = params.get("bbox", {})
    state = params.get("state", "TX")
    weights = params.get("criteria_weights", {})
    energy_type = params.get("energy_type", "solar")

    cache_key = f"gee_sites_{state}_{energy_type}_{bbox.get('north',0):.1f}_{bbox.get('south',0):.1f}"
    cached = cache_get("gee_sites", cache_key)
    if cached:
        return _apply_weights(cached, weights)

    # Try real GEE first
    sites = _try_gee_query(params)

    if not sites:
        # Use pre-computed data ONLY if the demo sites fall within the query bbox
        if state in DEMO_SITES and _demo_sites_in_bbox(DEMO_SITES[state], bbox):
            sites = DEMO_SITES[state]
        else:
            sites = _generate_dynamic_sites(state, bbox, energy_type)

    cache_set("gee_sites", cache_key, sites, ttl=7200)
    return _apply_weights(sites, weights)


def _try_gee_query(params: dict) -> List[Dict]:
    """Attempt to query real GEE data."""
    try:
        import ee
        key_file = os.getenv("GEE_KEY_FILE")
        service_account = os.getenv("GEE_SERVICE_ACCOUNT")
        if key_file and service_account and os.path.exists(key_file):
            credentials = ee.ServiceAccountCredentials(service_account, key_file)
            ee.Initialize(credentials)
        else:
            ee.Initialize()

        bbox = params["bbox"]
        region = ee.Geometry.Rectangle([bbox["west"], bbox["south"], bbox["east"], bbox["north"]])
        irradiance = (
            ee.ImageCollection("MODIS/006/MOD09GA")
            .filterBounds(region)
            .filterDate("2023-01-01", "2023-12-31")
            .select(["sur_refl_b01"])
            .mean()
        )
        dem = ee.Image("CGIAR/SRTM90_V4")
        slope = ee.Terrain.slope(dem)
        points = ee.FeatureCollection.randomPoints(region=region, points=20, seed=42)
        sampled = irradiance.addBands(slope).sampleRegions(
            collection=points, scale=500, geometries=True
        )
        features = sampled.getInfo().get("features", [])
        if not features:
            return []

        state = params.get("state", "TX")
        sites = []
        for i, feat in enumerate(features[:5]):
            coords = feat["geometry"]["coordinates"]
            props = feat["properties"]
            irr_val = props.get("sur_refl_b01", 3000)
            slope_val = props.get("slope", 5.0)
            irr_norm = min(1.0, irr_val / 5000)
            slope_norm = max(0, 1 - slope_val / 30)
            score = int((irr_norm * 0.6 + slope_norm * 0.4) * 100)
            sites.append({
                "id": f"{state}-GEE-{i+1:03d}",
                "name": f"GEE Site {i+1} ({state})",
                "coordinates": {"lat": round(coords[1], 4), "lon": round(coords[0], 4)},
                "state": state,
                "satellite_score": score,
                "solar_irradiance": round(irr_norm * 7, 1),
                "slope": round(slope_val, 1),
                "slope_rating": "Excellent" if slope_val < 3 else ("Good" if slope_val < 6 else "Fair"),
                "land_cover": "Natural Vegetation",
                "protected_area": "Unknown",
                "scores": {"solar_irradiance": irr_norm, "slope": slope_norm, "land_cover": 0.8, "grid_proximity": 0.7, "protected_area": 0.9},
                "rank": i + 1,
            })
        return sorted(sites, key=lambda x: x["satellite_score"], reverse=True)
    except Exception:
        return []


def _apply_weights(sites: List[Dict], weights: dict) -> List[Dict]:
    """Re-rank sites based on user-provided criteria weights."""
    if not weights:
        return sites

    for site in sites:
        scores = site.get("scores", {})
        total = 0.0
        weight_sum = sum(weights.values()) or 1
        for criterion, weight in weights.items():
            score_val = scores.get(criterion, 0.75)
            total += score_val * (weight / weight_sum)
        site["satellite_score"] = min(100, int(total * 100))

    return sorted(sites, key=lambda x: x["satellite_score"], reverse=True)
