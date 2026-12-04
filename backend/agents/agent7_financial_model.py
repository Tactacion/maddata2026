"""Agent 7 — Financial Model: Capex, IRR, NPV, IRA credit stack, P50/P90 dual case."""
import os
import math
import requests
from utils.cache import cache_get, cache_set

EIA_API_KEY = os.getenv("EIA_API_KEY", os.getenv("NREL_API_KEY", "DEMO_KEY"))

# NREL Annual Technology Baseline 2024 (utility-scale solar, $/W-DC)
NREL_ATB_CAPEX = {
    "solar": {
        "conservative": 1.08,
        "moderate": 0.89,
        "advanced": 0.72,
    },
    "wind": {
        "conservative": 1.52,
        "moderate": 1.31,
        "advanced": 1.12,
    },
    "geothermal": {
        "conservative": 3.80,
        "moderate": 3.20,
        "advanced": 2.60,
    },
    "battery": {
        "conservative": 0.35,
        "moderate": 0.28,
        "advanced": 0.22,
    },
}

# EIA average power prices by state ($/MWh)
EIA_STATE_PRICES = {
    "TX": 35.0, "AZ": 42.0, "CA": 68.0, "NV": 38.0, "NM": 36.0,
    "CO": 40.0, "UT": 37.0, "WY": 32.0, "MT": 33.0, "ID": 30.0,
    "OR": 34.0, "WA": 28.0, "OH": 52.0, "PA": 48.0, "NC": 44.0,
    "SC": 45.0, "GA": 47.0, "FL": 51.0, "AL": 43.0, "MS": 41.0,
    "KS": 34.0, "OK": 33.0, "AR": 38.0, "LA": 36.0, "MO": 42.0,
    "IL": 45.0, "IN": 44.0, "MI": 50.0, "WI": 48.0, "MN": 43.0,
    "IA": 38.0, "ND": 31.0, "SD": 32.0, "NE": 35.0,
}

# IRA Energy Community counties (partial list for demo)
IRA_ENERGY_COMMUNITIES = {
    "Wheeler": True, "Gray": True, "Roberts": True, "Hemphill": True,
    "Collingsworth": True, "Guernsey": True, "Perry": True, "Muskingum": True,
}


def build_financial_model(
    acreage: float,
    state: str,
    energy_type: str,
    p50_yield_mwh: float = None,
    p90_yield_mwh: float = None,
    grid_cost_low: int = None,
    grid_cost_high: int = None,
    county: str = None,
    site_id: str = None,
) -> dict:
    """Generate comprehensive financial model."""
    cache_key = {"acreage": acreage, "state": state, "energy_type": energy_type, "site_id": site_id}
    cached = cache_get("financials", cache_key)
    if cached:
        return cached

    # ── Sizing ────────────────────────────────────────────────────────────────
    acres_per_mw = {"solar": 5, "wind": 60, "geothermal": 2, "battery": 0.5}
    mw = round(acreage / acres_per_mw.get(energy_type, 5), 1)
    mw_dc = round(mw * 1.2, 1)  # DC/AC ratio 1.2x

    # ── Capex ─────────────────────────────────────────────────────────────────
    capex_per_w = NREL_ATB_CAPEX.get(energy_type, NREL_ATB_CAPEX["solar"])["moderate"]
    capex_raw = mw_dc * 1_000_000 * capex_per_w
    # Add grid interconnection cost (midpoint)
    grid_mid = ((grid_cost_low or 500_000) + (grid_cost_high or 800_000)) / 2
    total_capex = capex_raw + grid_mid
    capex_str = f"${total_capex / 1_000_000:.1f}M"

    # ── Energy Price ──────────────────────────────────────────────────────────
    power_price = EIA_STATE_PRICES.get(state, 40.0)

    # ── Yield & Revenue ───────────────────────────────────────────────────────
    if p50_yield_mwh is None:
        capacity_factor = {"solar": 0.24, "wind": 0.35, "geothermal": 0.85, "battery": 0.50}
        cf = capacity_factor.get(energy_type, 0.24)
        p50_yield_mwh = round(mw * cf * 8760, 0)

    if p90_yield_mwh is None:
        p90_yield_mwh = round(p50_yield_mwh * 0.88, 0)

    p50_revenue = round(p50_yield_mwh * power_price / 1_000_000, 2)
    p90_revenue = round(p90_yield_mwh * power_price / 1_000_000, 2)

    # ── IRA Tax Credits ───────────────────────────────────────────────────────
    base_itc = 0.30  # §48E base ITC
    is_energy_community = IRA_ENERGY_COMMUNITIES.get(county or "", False)
    ec_adder = 0.10 if is_energy_community else 0.0
    dom_content_adder = 0.10  # assume domestic content met
    total_itc_pct = base_itc + ec_adder + dom_content_adder
    ira_credit = round(capex_raw * total_itc_pct / 1_000_000, 2)
    net_capex = total_capex - (ira_credit * 1_000_000)

    ira_credit_str = (
        f"${ira_credit:.1f}M ({int(base_itc*100)}% base"
        + (f" + {int(ec_adder*100)}% EC adder" if is_energy_community else "")
        + f" + {int(dom_content_adder*100)}% domestic content)"
    )

    # ── IRR Calculation (simplified DCF) ─────────────────────────────────────
    p50_irr = _calculate_irr(net_capex, p50_revenue * 1_000_000, project_life=25)
    p90_irr = _calculate_irr(net_capex, p90_revenue * 1_000_000, project_life=25)
    npv_p50 = _calculate_npv(net_capex, p50_revenue * 1_000_000, discount_rate=0.08, project_life=25)
    payback_year = _calculate_payback(net_capex, p50_revenue * 1_000_000)

    # ── Opex ──────────────────────────────────────────────────────────────────
    opex_per_mw_yr = {"solar": 17_500, "wind": 45_000, "geothermal": 95_000, "battery": 12_000}
    annual_opex = mw * opex_per_mw_yr.get(energy_type, 17_500)

    result = {
        "project_size_mw": f"{mw} MW AC ({mw_dc} MW DC)",
        "project_size_mw_num": mw,
        "capex": capex_str,
        "capex_raw": total_capex,
        "capex_per_w": f"${capex_per_w}/W-DC",
        "annual_opex": f"${annual_opex:,.0f}/yr",
        "power_price": f"${power_price}/MWh",
        "p50_yield_mwh": f"{p50_yield_mwh:,.0f} MWh/yr",
        "p90_yield_mwh": f"{p90_yield_mwh:,.0f} MWh/yr",
        "p50_revenue": f"${p50_revenue:.1f}M/yr",
        "p90_revenue": f"${p90_revenue:.1f}M/yr (downside)",
        "p50_revenue_raw": p50_revenue * 1_000_000,
        "p90_revenue_raw": p90_revenue * 1_000_000,
        "ira_credit": ira_credit_str,
        "ira_credit_raw": ira_credit * 1_000_000,
        "ira_itc_pct": f"{int(total_itc_pct * 100)}%",
        "is_energy_community": is_energy_community,
        "ec_adder": f"+{int(ec_adder*100)}% EC adder" if is_energy_community else "Not eligible",
        "net_capex": f"${net_capex/1_000_000:.1f}M (after IRA credit)",
        "p50_irr": f"{p50_irr:.1f}%",
        "p90_irr": f"{p90_irr:.1f}%",
        "npv": f"${npv_p50/1_000_000:.1f}M (P50, 8% discount)",
        "payback_year": f"Year {payback_year}",
        "project_life": "25 years",
    }

    cache_set("financials", cache_key, result, ttl=3600)
    return result


def _calculate_irr(initial_investment: float, annual_cashflow: float, project_life: int = 25) -> float:
    """Simplified IRR via binary search (assumes constant cashflow)."""
    if annual_cashflow <= 0 or initial_investment <= 0:
        return 0.0

    # Binary search for IRR
    lo, hi = 0.001, 2.0
    for _ in range(100):
        mid = (lo + hi) / 2
        npv = sum(annual_cashflow / (1 + mid) ** t for t in range(1, project_life + 1)) - initial_investment
        prev = (lo, hi)
        if npv > 0:
            lo = mid
        else:
            hi = mid
        # opt: stop once lo/hi stop changing - later passes only redo the same npv sum (doubles settle after ~60 of the 100)
        if (lo, hi) == prev:
            break
    return round((lo + hi) / 2 * 100, 1)


def _calculate_npv(initial_investment: float, annual_cashflow: float, discount_rate: float, project_life: int) -> float:
    """Calculate NPV of project."""
    pv = sum(annual_cashflow / (1 + discount_rate) ** t for t in range(1, project_life + 1))
    return pv - initial_investment


def _calculate_payback(initial_investment: float, annual_cashflow: float) -> int:
    """Simple payback period in years."""
    if annual_cashflow <= 0:
        return 99
    return min(99, round(initial_investment / annual_cashflow))
