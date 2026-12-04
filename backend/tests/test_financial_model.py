"""Unit tests for agents/agent7_financial_model.py.

The helpers are pure arithmetic, checked against hand-computed values. The
top-level model makes no network call (requests is imported but unused), and the
cache is forced to the in-memory backend by conftest.py.
"""
import pytest

from agents import agent7_financial_model as fm


# --- _calculate_npv ------------------------------------------------------------------

def test_npv_zero_discount_is_plain_sum():
    """At 0% the NPV is just total cash in minus the investment."""
    assert fm._calculate_npv(1000, 100, 0.0, 10) == pytest.approx(0.0)
    assert fm._calculate_npv(1000, 150, 0.0, 10) == pytest.approx(500.0)


def test_npv_one_year_hand_computed():
    """110 received in a year at 10% is worth exactly 100 today."""
    assert fm._calculate_npv(100, 110, 0.10, 1) == pytest.approx(0.0)


def test_npv_negative_cashflow_is_more_negative():
    assert fm._calculate_npv(100, -10, 0.0, 3) == pytest.approx(-130.0)


# --- _calculate_irr --------------------------------------------------------------------

def test_irr_one_year_hand_computed():
    """Invest 100, get 110 after one year: IRR = 10%."""
    assert fm._calculate_irr(100, 110, project_life=1) == pytest.approx(10.0, abs=0.05)


@pytest.mark.parametrize("inv, cf, life", [(1000, 100, 25), (5e6, 9e5, 25), (300, 100, 5)])
def test_irr_is_the_rate_where_npv_is_zero(inv, cf, life):
    """Defining property: discounting at the IRR gives NPV ~ 0 (within the 0.1% rounding)."""
    irr = fm._calculate_irr(inv, cf, life) / 100
    assert fm._calculate_npv(inv, cf, irr + 0.0006, life) < 0 < fm._calculate_npv(inv, cf, irr - 0.0006, life)


@pytest.mark.parametrize("inv, cf", [(1000, 0), (1000, -5), (0, 100), (-1, 100)])
def test_irr_non_positive_inputs_return_zero(inv, cf):
    assert fm._calculate_irr(inv, cf) == 0.0


def test_irr_is_capped_by_search_range():
    """The binary search runs over (0.1%, 200%), so absurd returns report ~200%."""
    assert fm._calculate_irr(1, 1000, 25) == pytest.approx(200.0, abs=0.1)


# --- _calculate_payback -----------------------------------------------------------------

def test_payback_exact_years():
    assert fm._calculate_payback(1000, 250) == 4


def test_payback_no_or_negative_cashflow_is_99():
    assert fm._calculate_payback(1000, 0) == 99
    assert fm._calculate_payback(1000, -1) == 99


def test_payback_is_capped_at_99():
    assert fm._calculate_payback(1e9, 1) == 99


@pytest.mark.xfail(strict=True, reason="BUG: payback uses round(), so 2.4 years reports Year 2 — "
                   "before the investment is actually recovered. Should round up (ceil).")
def test_payback_rounds_up_to_the_year_costs_are_recovered():
    assert fm._calculate_payback(1000, 417) == 3


# --- build_financial_model -----------------------------------------------------------------

def test_solar_model_hand_computed():
    """500 acres of solar in TX, no county: 5 acres/MW -> 100 MW AC, 120 MW DC at $0.89/W,
    + $650k default grid midpoint; 24% CF; $35/MWh; 40% ITC (30% base + 10% domestic)."""
    r = fm.build_financial_model(500, "TX", "solar")
    capex_raw = 120 * 1e6 * 0.89
    assert r["project_size_mw_num"] == 100.0
    assert r["capex_raw"] == pytest.approx(capex_raw + 650_000)
    p50 = round(100 * 0.24 * 8760)
    assert r["p50_yield_mwh"] == f"{p50:,.0f} MWh/yr"
    assert r["p90_yield_mwh"] == f"{round(p50 * 0.88):,.0f} MWh/yr"
    assert r["p50_revenue_raw"] == pytest.approx(round(p50 * 35 / 1e6, 2) * 1e6)
    assert r["ira_credit_raw"] == pytest.approx(round(capex_raw * 0.40 / 1e6, 2) * 1e6)
    assert r["ira_itc_pct"] == "40%" and r["is_energy_community"] is False
    assert r["annual_opex"] == "$1,750,000/yr"


def test_energy_community_adds_ten_points_of_itc():
    r = fm.build_financial_model(500, "TX", "solar", county="Wheeler", site_id="ec")
    assert r["is_energy_community"] is True
    assert r["ira_itc_pct"] == "50%"
    assert "10% EC adder" in r["ira_credit"]


def test_unknown_state_and_energy_type_use_defaults():
    """Unknown state -> $40/MWh; unknown technology -> solar sizing and capex."""
    r = fm.build_financial_model(50, "ZZ", "fusion")
    assert r["power_price"] == "$40.0/MWh"
    assert r["project_size_mw_num"] == 10.0
    assert r["capex_per_w"] == "$0.89/W-DC"


def test_explicit_yields_are_used():
    r = fm.build_financial_model(500, "TX", "solar", p50_yield_mwh=1000, p90_yield_mwh=800, site_id="y")
    assert r["p50_revenue_raw"] == pytest.approx(round(1000 * 35 / 1e6, 2) * 1e6)
    assert r["p90_yield_mwh"] == "800 MWh/yr"


def test_p90_case_never_beats_p50():
    r = fm.build_financial_model(500, "CA", "wind")
    assert float(r["p90_irr"].rstrip("%")) <= float(r["p50_irr"].rstrip("%"))


def test_result_is_cached(memory_cache):
    fm.build_financial_model(500, "TX", "solar", site_id="c")
    assert any(k.startswith("tl:financials:") for k in memory_cache)


@pytest.mark.xfail(strict=True, reason="BUG: grid costs use `or`, so an explicit 0 (no "
                   "interconnection cost) is replaced by the $500k/$800k defaults")
def test_zero_grid_cost_is_respected():
    r = fm.build_financial_model(500, "TX", "solar", grid_cost_low=0, grid_cost_high=0, site_id="g")
    assert r["capex_raw"] == pytest.approx(120 * 1e6 * 0.89)


@pytest.mark.xfail(strict=True, reason="BUG: the cache key holds only acreage/state/type/site_id, "
                   "so a second call that changes county (or yields or grid costs) returns the "
                   "first call's cached result")
def test_cache_key_includes_all_inputs():
    a = fm.build_financial_model(500, "TX", "solar", site_id="same")
    b = fm.build_financial_model(500, "TX", "solar", county="Wheeler", site_id="same")
    assert a["ira_itc_pct"] == "40%"
    assert b["ira_itc_pct"] == "50%"
