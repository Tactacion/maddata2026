"""SolarisQ v3.0 — Flask Backend
Multi-agent renewable energy site analysis platform.
"""
import base64
import json
import os
import sys
import threading
import time
import uuid
from datetime import datetime

from dotenv import load_dotenv
from flask import Flask, Response, jsonify, request, send_file
import io

load_dotenv()

# Add backend to path
sys.path.insert(0, os.path.dirname(__file__))

from flask_cors import CORS

from utils.sse_manager import create_session, destroy_session, emit, stream
from utils.pdf_generator import generate_project_packet_pdf

from agents.agent1_query_parser import parse_query
from agents.agent3_gee_scorer import score_sites
from agents.agent4_results_explainer import explain_all_sites
from agents.agent5_land_intelligence import lookup_land
from agents.agent6_grid_connection import estimate_grid_connection
from agents.agent7_financial_model import build_financial_model
from agents.agent8_outreach_email import generate_emails
from agents.agent9_permitting_risk import assess_permitting_risk
from agents.agent10_yield_forecasting import forecast_yield

from mcp.gee_catalog_server import handle_search_gdatasets as handle_search_gee_datasets, MCP_TOOL_SCHEMA as GEE_MCP_SCHEMA
from mcp.land_ownership_server import handle_lookup_land_ownership, MCP_TOOL_SCHEMA as LAND_MCP_SCHEMA

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "solarisq-dev-secret")
CORS(app, resources={r"/api/*": {"origins": "*"}, r"/mcp/*": {"origins": "*"}})

# In-memory session store: {session_id: packet_data}
_sessions: dict = {}
_sessions_lock = threading.Lock()
_SESSION_TTL = 600  # 10 minutes


def _cleanup_sessions():
    """Remove sessions older than _SESSION_TTL seconds."""
    while True:
        time.sleep(60)
        now = time.time()
        with _sessions_lock:
            stale = [sid for sid, s in _sessions.items() if now - s.get("started_at", now) > _SESSION_TTL]
            for sid in stale:
                del _sessions[sid]


_cleanup_thread = threading.Thread(target=_cleanup_sessions, daemon=True)
_cleanup_thread.start()


# ═══════════════════════════════════════════════════════════════════════════════
# Health
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "version": "3.0", "timestamp": datetime.utcnow().isoformat()})


# ═══════════════════════════════════════════════════════════════════════════════
# Phase 1 — Site Discovery
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/search", methods=["POST"])
def search():
    """Kick off Phase 1: parse query → discover datasets → score sites → explain."""
    data = request.get_json(force=True)
    nl_query = data.get("query", "")
    weights = data.get("weights", {})

    if not nl_query:
        return jsonify({"error": "query required"}), 400

    session_id = str(uuid.uuid4())
    create_session(session_id)

    # Store the query in session
    with _sessions_lock:
        _sessions[session_id] = {"query": nl_query, "started_at": time.time()}

    # Run Phase 1 in background thread — stream events via SSE
    thread = threading.Thread(target=_run_phase1, args=(session_id, nl_query, weights))
    thread.daemon = True
    thread.start()

    return jsonify({"session_id": session_id})


def _run_phase1(session_id: str, nl_query: str, weights: dict):
    try:
        # Agent 1 — Query Parser
        emit(session_id, "agent_start", {"agent_id": 1, "name": "Query Parser"})
        emit(session_id, "agent_thought", {"agent_id": 1, "message": f"Parsing: '{nl_query[:80]}'..."})
        params = parse_query(nl_query)
        if weights:
            params["criteria_weights"].update(weights)
        emit(session_id, "agent_result", {"agent_id": 1, "payload": {
            "energy_type": params.get("energy_type"),
            "region": params.get("region"),
            "acreage": params.get("acreage"),
        }})

        # Agent 2 — Dataset Discovery (MCP)
        emit(session_id, "agent_start", {"agent_id": 2, "name": "Dataset Discovery (MCP)"})
        emit(session_id, "agent_thought", {"agent_id": 2, "message": f"Querying GEE catalog for {params['energy_type']} datasets via MCP tool..."})
        datasets = handle_search_gee_datasets(params["energy_type"], criteria=list(params["criteria_weights"].keys()), region_bbox=params.get("bbox"))
        emit(session_id, "agent_result", {"agent_id": 2, "payload": {
            "datasets_found": len(datasets),
            "top_dataset": datasets[0]["name"] if datasets else "N/A",
        }})

        # Agent 3 — GEE Scorer
        emit(session_id, "agent_start", {"agent_id": 3, "name": "GEE Satellite Scorer"})
        emit(session_id, "agent_thought", {"agent_id": 3, "message": f"Fetching satellite data for {params['region']}..."})
        emit(session_id, "agent_thought", {"agent_id": 3, "message": "Applying weighted scoring across irradiance, slope, land cover, grid proximity..."})
        sites = score_sites(params)
        emit(session_id, "agent_result", {"agent_id": 3, "payload": {
            "sites_scored": len(sites),
            "top_score": sites[0]["satellite_score"] if sites else 0,
        }})

        # Agent 4 — Results Explainer
        emit(session_id, "agent_start", {"agent_id": 4, "name": "Results Explainer"})
        emit(session_id, "agent_thought", {"agent_id": 4, "message": "Generating natural language insights for top 5 sites..."})
        sites = explain_all_sites(sites, params["energy_type"])
        emit(session_id, "agent_result", {"agent_id": 4, "payload": {"sites_explained": len(sites)}})

        # Store Phase 1 results
        with _sessions_lock:
            _sessions[session_id].update({
                "params": params,
                "datasets": datasets,
                "sites": sites,
                "phase1_complete": True,
            })

        elapsed = int((time.time() - _sessions[session_id]["started_at"]) * 1000)
        emit(session_id, "phase1_complete", {
            "session_id": session_id,
            "sites": sites,
            "params": params,
            "elapsed_ms": elapsed,
        })

    except Exception as e:
        emit(session_id, "agent_error", {"agent_id": 0, "fallback": f"Phase 1 error: {str(e)}"})
        emit(session_id, "packet_complete", {"elapsed_ms": 0, "error": str(e)})


# ═══════════════════════════════════════════════════════════════════════════════
# Phase 2+3 — Project Packet
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/packet", methods=["POST"])
def build_packet():
    """Build full project packet for a selected site (Phases 2 + 3)."""
    data = request.get_json(force=True)
    session_id = data.get("session_id")
    site_index = data.get("site_index", 0)
    site_data = data.get("site")  # can pass site directly

    if not session_id and not site_data:
        return jsonify({"error": "session_id or site required"}), 400

    # Create a new SSE session for packet streaming
    packet_session_id = str(uuid.uuid4())
    create_session(packet_session_id)

    # Get site data
    if not site_data:
        with _sessions_lock:
            session = _sessions.get(session_id, {})
        sites = session.get("sites", [])
        if not sites:
            return jsonify({"error": "No sites found for session"}), 404
        site_data = sites[min(site_index, len(sites) - 1)]
        params = session.get("params", {})
    else:
        params = data.get("params", {"energy_type": "solar", "state": "TX", "acreage": 50})

    # Store in packet session
    with _sessions_lock:
        _sessions[packet_session_id] = {
            "site": site_data,
            "params": params,
            "started_at": time.time(),
        }

    # Run phases 2+3 in background
    thread = threading.Thread(target=_run_phases23, args=(packet_session_id, site_data, params))
    thread.daemon = True
    thread.start()

    return jsonify({"session_id": packet_session_id})


def _run_phases23(session_id: str, site: dict, params: dict):
    """Run all Phase 2 and Phase 3 agents, streaming via SSE."""
    with _sessions_lock:
        start_time = _sessions[session_id]["started_at"]
    packet = {"site": site}
    site_id = site.get("id")
    lat = site["coordinates"]["lat"]
    lon = site["coordinates"]["lon"]
    state = site.get("state", params.get("state", "TX"))
    county = site.get("county")
    acreage = params.get("acreage", 50)
    energy_type = params.get("energy_type", "solar")
    mw_target = params.get("mw_target", max(1, acreage // 5))

    try:
        # ── Agent 5: Land Intelligence ─────────────────────────────────────
        emit(session_id, "agent_start", {"agent_id": 5, "name": "Land Intelligence"})
        emit(session_id, "agent_thought", {"agent_id": 5, "message": f"Querying REGRID parcel database via MCP for {site.get('name')}..."})
        land = lookup_land(lat, lon, state, site_id, county)
        emit(session_id, "agent_thought", {"agent_id": 5, "message": f"Owner identified: {land.get('owner_name', 'N/A')} | Parcel: {land.get('parcel_id', 'N/A')}"})
        emit(session_id, "agent_result", {"agent_id": 5, "payload": {
            "owner_name": land.get("owner_name"),
            "parcel_id": land.get("parcel_id"),
            "acreage": land.get("acreage"),
        }})
        packet["land"] = land

        # ── Agent 10: Yield Forecasting (run early — needed for Agent 7) ──
        emit(session_id, "agent_start", {"agent_id": 10, "name": "Yield Forecasting P50/P90"})
        emit(session_id, "agent_thought", {"agent_id": 10, "message": "Pulling 20-year NSRDB hourly irradiance data..."})
        emit(session_id, "agent_thought", {"agent_id": 10, "message": "Running XGBoost model on GHI variance and soiling index..."})
        yield_data = forecast_yield(lat, lon, energy_type, mw_target, site_id)
        emit(session_id, "agent_result", {"agent_id": 10, "payload": {
            "p50": yield_data.get("p50_label"),
            "p90": yield_data.get("p90_label"),
            "variance": f"{yield_data.get('variance_pct', 0)}%",
        }})
        packet["yield_forecast"] = yield_data

        # ── Agent 6: Grid Connection ───────────────────────────────────────
        emit(session_id, "agent_start", {"agent_id": 6, "name": "Grid Connection Estimator"})
        emit(session_id, "agent_thought", {"agent_id": 6, "message": "Querying OpenStreetMap Overpass API for substations within 50km..."})
        grid = estimate_grid_connection(lat, lon, state, site_id, mw_target)
        emit(session_id, "agent_thought", {"agent_id": 6, "message": f"Nearest: {grid.get('substation_name')} — {grid.get('distance_mi')} | {grid.get('queue_region')} queue"})
        emit(session_id, "agent_result", {"agent_id": 6, "payload": {
            "substation": grid.get("substation_name"),
            "distance": grid.get("distance_mi"),
            "cost_range": grid.get("cost_range"),
            "queue": grid.get("queue_region"),
        }})
        packet["grid"] = grid

        # ── Agent 9: Permitting Risk ───────────────────────────────────────
        emit(session_id, "agent_start", {"agent_id": 9, "name": "Permitting Risk Agent"})
        emit(session_id, "agent_thought", {"agent_id": 9, "message": f"Cross-referencing OpenZoning DB for {county or state} county ordinances..."})
        perm = assess_permitting_risk(lat, lon, state, county, energy_type, site_id)
        emit(session_id, "agent_thought", {"agent_id": 9, "message": f"Zoning: {perm.get('zoning_class')} | CUP: {'Required' if perm.get('cup_required') else 'Not required'} | Risk: {perm.get('risk_level', 'unknown').upper()}"})
        emit(session_id, "agent_result", {"agent_id": 9, "payload": {
            "zoning": perm.get("zoning_class"),
            "cup_required": perm.get("cup_required"),
            "risk_level": perm.get("risk_level"),
            "setback_ft": perm.get("setback_ft"),
        }})
        packet["permitting"] = perm

        # ── Agent 7: Financial Model ───────────────────────────────────────
        emit(session_id, "agent_start", {"agent_id": 7, "name": "Financial Model Generator"})
        emit(session_id, "agent_thought", {"agent_id": 7, "message": "Loading NREL ATB 2024 capex benchmarks + EIA regional power prices..."})
        emit(session_id, "agent_thought", {"agent_id": 7, "message": "Computing IRA §48E credit stack: base 30% + EC adder + domestic content..."})
        emit(session_id, "agent_thought", {"agent_id": 7, "message": "Running dual-case DCF: P50 base case | P90 downside..."})
        financials = build_financial_model(
            acreage=land.get("acreage", acreage),
            state=state,
            energy_type=energy_type,
            p50_yield_mwh=yield_data.get("p50_mwh_yr"),
            p90_yield_mwh=yield_data.get("p90_mwh_yr"),
            grid_cost_low=grid.get("cost_low"),
            grid_cost_high=grid.get("cost_high"),
            county=county,
            site_id=site_id,
        )
        emit(session_id, "agent_result", {"agent_id": 7, "payload": {
            "capex": financials.get("capex"),
            "p50_irr": financials.get("p50_irr"),
            "p90_irr": financials.get("p90_irr"),
            "ira_credit": financials.get("ira_credit"),
            "is_energy_community": financials.get("is_energy_community"),
        }})
        packet["financials"] = financials

        # ── Community Score ────────────────────────────────────────────────
        community = _compute_community_score(lat, lon, state, county, site_id)
        packet["community"] = community

        # ── Agent 8: Email + PDF ───────────────────────────────────────────
        emit(session_id, "agent_start", {"agent_id": 8, "name": "Outreach Email + PDF"})
        emit(session_id, "agent_thought", {"agent_id": 8, "message": f"Generating 3 tone-variant lease emails for {land.get('owner_name', 'landowner')} via Claude API..."})
        packet["site"]["energy_type"] = energy_type
        emails = generate_emails(packet)
        emit(session_id, "agent_thought", {"agent_id": 8, "message": "Formal | Warm | Concise variants ready. Compiling investor PDF..."})
        emit(session_id, "agent_result", {"agent_id": 8, "payload": {
            "emails_generated": 3,
            "owner": land.get("owner_name"),
        }})
        packet["email"] = emails

        # Store completed packet
        elapsed_ms = int((time.time() - start_time) * 1000)
        with _sessions_lock:
            _sessions[session_id]["packet"] = packet
            _sessions[session_id]["elapsed_ms"] = elapsed_ms

        emit(session_id, "packet_complete", {
            "elapsed_ms": elapsed_ms,
            "packet": packet,
        })

    except Exception as e:
        elapsed_ms = int((time.time() - start_time) * 1000)
        emit(session_id, "agent_error", {"agent_id": 0, "fallback": f"Packet build error: {str(e)}"})
        emit(session_id, "packet_complete", {"elapsed_ms": elapsed_ms, "error": str(e)})


def _compute_community_score(lat, lon, state, county, site_id) -> dict:
    """Compute community acceptance score from census proxy data."""
    # Pre-computed for demo sites
    demo_community = {
        "TX-001": {"score": 72, "ira_community": True, "income_percentile": 38, "employment_rate": 91.2, "energy_industry_jobs": 15.3, "rating": "Good", "notes": "Energy community designation confirmed. Wheeler County has existing O&G infrastructure."},
        "TX-002": {"score": 68, "ira_community": True, "income_percentile": 41, "employment_rate": 92.1, "energy_industry_jobs": 12.8, "rating": "Good", "notes": "Good community fit. IRA energy community adder applies."},
        "TX-003": {"score": 65, "ira_community": True, "income_percentile": 35, "employment_rate": 89.8, "energy_industry_jobs": 18.2, "rating": "Good", "notes": "Strong energy community credentials with existing oil and gas workforce."},
        "TX-004": {"score": 58, "ira_community": True, "income_percentile": 40, "employment_rate": 90.5, "energy_industry_jobs": 11.4, "rating": "Fair", "notes": "Moderate community fit. Local opposition to large-scale solar noted at recent commissioners meetings."},
        "TX-005": {"score": 74, "ira_community": True, "income_percentile": 36, "employment_rate": 91.8, "energy_industry_jobs": 13.7, "rating": "Good", "notes": "Strong community acceptance. Historical solar-positive voting record."},
        "AZ-001": {"score": 61, "ira_community": False, "income_percentile": 55, "employment_rate": 93.2, "energy_industry_jobs": 8.2, "rating": "Fair", "notes": "No IRA energy community designation. Suburban growth pressure may affect permitting."},
        "OH-001": {"score": 70, "ira_community": True, "income_percentile": 42, "employment_rate": 90.1, "energy_industry_jobs": 14.8, "rating": "Good", "notes": "Former coal region qualifies as energy community. Strong workforce retraining interest."},
    }
    if site_id and site_id in demo_community:
        return demo_community[site_id]

    # Dynamic estimation based on location and state data
    return _estimate_community(lat, lon, state, county)


def _estimate_community(lat: float, lon: float, state: str, county: str) -> dict:
    """Estimate community acceptance score from location heuristics."""
    from agents.agent7_financial_model import IRA_ENERGY_COMMUNITIES

    # Check IRA energy community designation
    is_ec = IRA_ENERGY_COMMUNITIES.get(county or "", False)

    # Base score from state solar-friendliness (higher = more accepting)
    state_scores = {
        "TX": 68, "AZ": 64, "NV": 66, "NM": 70, "CA": 72, "CO": 67,
        "OH": 62, "PA": 60, "NC": 65, "FL": 63, "GA": 58, "IN": 55,
        "IL": 64, "MI": 59, "MN": 66, "IA": 68, "KS": 65, "OK": 64,
    }
    base = state_scores.get(state, 60)

    # Rural areas tend more accepting of utility-scale solar
    # Use latitude as a rough proxy — lower lat = sunbelt = generally more accepting
    lat_adj = max(-5, min(5, (35 - abs(lat)) * 0.5))
    score = max(30, min(95, base + lat_adj + (8 if is_ec else 0)))

    if score >= 70:
        rating = "Good"
    elif score >= 55:
        rating = "Fair"
    else:
        rating = "Challenging"

    # Estimate employment / income
    emp_rate = round(89.0 + (score - 60) * 0.08, 1)
    energy_jobs = round(8.0 + (5.0 if is_ec else 0), 1)

    notes = []
    if is_ec:
        notes.append(f"Energy community designation confirmed for {county} County.")
    else:
        notes.append("No IRA energy community designation for this location.")
    notes.append(f"Community score estimated from {state} state-level data and regional factors.")

    return {
        "score": round(score),
        "ira_community": is_ec,
        "income_percentile": max(20, min(80, 50 - round((score - 60) * 0.5))),
        "employment_rate": emp_rate,
        "energy_industry_jobs": energy_jobs,
        "rating": rating,
        "notes": " ".join(notes),
    }


# ═══════════════════════════════════════════════════════════════════════════════
# SSE Streaming Endpoint
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/stream/<session_id>")
def stream_events(session_id: str):
    """SSE endpoint — streams agent events to the frontend."""
    def generate():
        yield from stream(session_id)
        destroy_session(session_id)

    return Response(
        generate(),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


# ═══════════════════════════════════════════════════════════════════════════════
# PDF Export
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/export-pdf", methods=["POST"])
def export_pdf():
    """Generate and return the investor project packet PDF."""
    data = request.get_json(force=True)
    packet = data.get("packet")
    session_id = data.get("session_id")

    if not packet and session_id:
        with _sessions_lock:
            session = _sessions.get(session_id, {})
        packet = session.get("packet")

    if not packet:
        return jsonify({"error": "packet data required"}), 400

    try:
        pdf_bytes = generate_project_packet_pdf(packet)
        site_name = packet.get("site", {}).get("name", "solarisq-project")
        filename = f"SolarisQ_{site_name.replace(' ', '_')[:30]}.pdf"
        return send_file(
            io.BytesIO(pdf_bytes),
            mimetype="application/pdf",
            as_attachment=True,
            download_name=filename,
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ═══════════════════════════════════════════════════════════════════════════════
# Session / Status
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/status/<session_id>")
def get_status(session_id: str):
    """Polling fallback — returns current session state."""
    with _sessions_lock:
        session = _sessions.get(session_id, {})
    if not session:
        return jsonify({"error": "session not found"}), 404
    return jsonify({
        "session_id": session_id,
        "phase1_complete": session.get("phase1_complete", False),
        "packet_complete": "packet" in session,
        "sites": session.get("sites", []),
        "packet": session.get("packet"),
        "elapsed_ms": session.get("elapsed_ms", 0),
    })


@app.route("/api/reweight", methods=["POST"])
def reweight():
    """Re-score sites with new criteria weights (no re-query)."""
    data = request.get_json(force=True)
    session_id = data.get("session_id")
    weights = data.get("weights", {})

    with _sessions_lock:
        session = _sessions.get(session_id, {})
    if not session:
        return jsonify({"error": "session not found"}), 404

    from agents.agent3_gee_scorer import _apply_weights
    sites = session.get("sites", [])
    reweighted = _apply_weights([dict(s) for s in sites], weights)
    return jsonify({"sites": reweighted})


# ═══════════════════════════════════════════════════════════════════════════════
# MCP Endpoints
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/mcp/gee-catalog", methods=["GET", "POST"])
def mcp_gee_catalog():
    """MCP Server 1 — GEE Catalog Search."""
    if request.method == "GET":
        return jsonify({
            "name": "SolarisQ GEE Catalog MCP Server",
            "version": "1.0",
            "tools": [GEE_MCP_SCHEMA],
        })
    data = request.get_json(force=True)
    tool = data.get("tool_name", "search_gee_datasets")
    params = data.get("parameters", {})
    if tool == "search_gee_datasets":
        result = handle_search_gee_datasets(**params)
        return jsonify({"result": result})
    return jsonify({"error": f"Unknown tool: {tool}"}), 400


@app.route("/mcp/land-ownership", methods=["GET", "POST"])
def mcp_land_ownership():
    """MCP Server 2 — Land Ownership Lookup."""
    if request.method == "GET":
        return jsonify({
            "name": "SolarisQ Land Ownership MCP Server",
            "version": "1.0",
            "tools": [LAND_MCP_SCHEMA],
        })
    data = request.get_json(force=True)
    tool = data.get("tool_name", "lookup_land_ownership")
    params = data.get("parameters", {})
    if tool == "lookup_land_ownership":
        result = handle_lookup_land_ownership(**params)
        return jsonify({"result": result})
    return jsonify({"error": f"Unknown tool: {tool}"}), 400


# ═══════════════════════════════════════════════════════════════════════════════
# Entry Point
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5001))
    print(f"""
╔═══════════════════════════════════════════════════════╗
║            SolarisQ v3.0 — Backend Ready              ║
║  From satellite score to investor-ready in 60 seconds ║
╠═══════════════════════════════════════════════════════╣
║  API:      http://localhost:{port}/api                    ║
║  MCP GEE:  http://localhost:{port}/mcp/gee-catalog        ║
║  MCP Land: http://localhost:{port}/mcp/land-ownership     ║
╚═══════════════════════════════════════════════════════╝
""")
    app.run(host="0.0.0.0", port=port, debug=True, threaded=True)
