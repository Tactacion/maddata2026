# SolarisQ v4.0

**From satellite score to investor-ready project — in 60 seconds.**

> 10-Agent AI Pipeline · MCP Server Architecture · SSE Streaming · P50/P90 Yield Forecasting · Permitting Intelligence

---

## Quick Start

### 1. Add API Keys

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and add:
# ANTHROPIC_API_KEY=sk-ant-...
# GOOGLE_API_KEY=AIza...
# REGRID_API_KEY=...  (optional — demo data works without it)
# NREL_API_KEY=...    (optional — demo data works without it)
```

### 2. Start Everything

```bash
./start.sh
```

Then open **http://localhost:3000**

---

## What It Does

1. Type: *"Find me a 50-acre solar site in the Texas Panhandle"*
2. 10 AI agents fire — streamed live via SSE
3. Map shows top 5 scored sites
4. Click a site → full project packet in ~55 seconds:
   - **Land:** Owner name, parcel ID, acreage, last sale price
   - **Grid:** Nearest substation, interconnection cost estimate, queue region
   - **Permitting:** Zoning class, CUP status, setback, risk level
   - **Financials:** Capex, P50/P90 revenue, IRA credit stack, dual-case IRR
   - **Community:** Acceptance score, IRA energy community eligibility
   - **Email:** 3 tone-variant outreach emails (Formal/Warm/Concise) — editable inline
5. Click **Export PDF** → investor-ready one-page packet

---

## Architecture

### 10-Agent Pipeline

| Phase | Agent | Name | Tech |
|-------|-------|------|------|
| 1 | 1 | Query Parser | Gemini 1.5 Pro |
| 1 | 2 | Dataset Discovery | GEE Catalog + MCP |
| 1 | 3 | GEE Scorer | Google Earth Engine |
| 1 | 4 | Results Explainer | Gemini 1.5 Pro |
| 2 | 5 | Land Intelligence | REGRID via MCP |
| 2 | 6 | Grid Connection | OpenStreetMap Overpass |
| 2 | 7 | Financial Model | NREL ATB + EIA + IRA |
| 2 | 8 | Outreach Email + PDF | Claude Sonnet + ReportLab |
| 3 | 9 | Permitting Risk | OpenZoning + Gemini |
| 3 | 10 | Yield Forecasting P50/P90 | NSRDB + XGBoost |

### MCP Servers

- **`/mcp/gee-catalog`** — GEE dataset search tool (`search_gee_datasets`)
- **`/mcp/land-ownership`** — REGRID parcel lookup tool (`lookup_land_ownership`)

### SSE Streaming

Each agent emits `agent_start`, `agent_thought`, `agent_result` events — consumed by the React frontend to animate the 10 agent cards in real-time. Falls back to polling if SSE drops.

---

## Tech Stack

| Layer | Tool |
|-------|------|
| Frontend | React 18 + Tailwind CSS |
| Map | MapLibre GL (free tiles) |
| Charts | Recharts |
| Backend | Flask + Python 3.11+ |
| AI | Gemini 1.5 Pro + Claude Sonnet |
| Satellite | Google Earth Engine |
| Parcels | REGRID API (MCP-wrapped) |
| Grid | OpenStreetMap Overpass API |
| Financial | NREL ATB + EIA API + IRA §48E |
| Yield | NSRDB + XGBoost gradient boosting |
| Permitting | OpenZoning + NREL Permit DB |
| PDF | ReportLab |
| Caching | In-memory (Redis optional) |

---

## Demo Regions (Pre-cached)

| Region | State | Score Range |
|--------|-------|-------------|
| Texas Panhandle | TX | 82–94 |
| Arizona Sonoran | AZ | 87–97 |
| Ohio Appalachian | OH | 65–76 |

---

## API Endpoints

```
GET  /api/health
POST /api/search          — Phase 1: parse + score sites
POST /api/packet          — Phase 2+3: full project packet
GET  /api/stream/:id      — SSE event stream
GET  /api/status/:id      — Polling fallback
POST /api/reweight        — Re-score with new weights
POST /api/export-pdf      — Generate investor PDF

GET/POST /mcp/gee-catalog     — MCP Server 1
GET/POST /mcp/land-ownership  — MCP Server 2
```

---

*Built at MadData 2026 — 36-hour hackathon*

## Running the tests

```bash
cd backend
pip install pytest requests
python -m pytest tests
```

No Redis server, API keys or network are needed: the cache is forced to its in-memory backend.

**Covered:** `utils/cache.py` (key determinism and collisions, round trip, TTL expiry, permanent entries),
`utils/sse_manager.py` (SSE wire format, multi-line payloads, stream termination, heartbeats, queue limits) and
`agents/agent7_financial_model.py` (NPV, IRR and payback against hand-computed values; the full model for a known site).

**Known bugs, pinned as strict `xfail`:**
- Payback uses `round()`, so 2.4 years reports Year 2.
- An explicit grid cost of 0 is replaced by the defaults (`or`).
- The financial-model cache key ignores county, yields and grid costs, so a second call can return another site's numbers.

**Not covered:** the other nine agents (LLM, Earth Engine and HTTP wrappers), `pdf_generator.py`, the Flask app and the frontend.
