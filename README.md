# arcline

Type a request like "50-acre solar site in the Texas Panhandle" and get five scored candidate sites on a map. Click one and the backend builds a project packet for it: land owner, grid connection, permitting risk, P50/P90 yield, a financial model and three outreach emails, with a PDF export. A Flask backend runs ten Python "agents" one after another in a background thread and streams their progress to a React UI over Server-Sent Events.

The frontend and the pitch video call it arcline. The backend, `start.sh` and the PDF say SolarisQ, and a few strings say TerraLink (both are earlier names of the same project, see the git log).

![Overview: the React UI posts a query or a chosen site to Flask, a thread runs the agents, and their events come back over SSE](docs/figures/overview.svg)

*Figure 1 - one request's path. The UI gets a `session_id` back at once and follows the agents on an SSE stream. The data APIs are Earth Engine, Regrid, OpenStreetMap Overpass, NREL NSRDB and OpenZoning. Every outside call has a fallback inside the repo.*

No API key is needed for the demo path: each agent falls back to a hardcoded table, a seeded random generator or a formula. Without keys the numbers are demo data, not live lookups (the agent table below says which is which).

## Setup & Run

```bash
cp backend/.env.example backend/.env    # optional keys go here, see the table below
./start.sh
```

Then open http://localhost:3000. The backend is on port 5001 (`GET /api/health` returns `{"status": "ok", ...}`). It needs Python 3.12 or newer (see Issues & Special Notes).

`start.sh` does this:
- copies `backend/.env.example` to `backend/.env` if there is none
- creates `backend/venv` if missing and runs `pip install -q -r requirements.txt` (on every start)
- runs `npm install --legacy-peer-deps` in `frontend/` if `node_modules` is missing
- starts `python app.py`, sleeps 2 s, then starts Vite with `npm run dev -- --port 3000`
- Ctrl+C stops both

By hand it is the same thing in two terminals:

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python app.py
```

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev -- --port 3000
```

These commands come from `start.sh`, `frontend/package.json` and the original README. They were not re-run for this write-up.

### API keys (all optional)

| Variable | Read by | What it turns on |
|---|---|---|
| `MOONSHOT_API_KEY` | agents 1, 4, 9 | Kimi (`moonshot-v1-auto` on `api.moonshot.ai`) - query parsing, site explanations, permitting classification |
| `GOOGLE_API_KEY` | agents 1, 4, 9 | Gemini (`gemini-2.0-flash`) - second choice when Kimi is not set or fails |
| `OPENROUTER_API_KEY` | agent 8 | emails through OpenRouter (`anthropic/claude-sonnet-4-5`) |
| `ANTHROPIC_API_KEY` | agent 8 | emails through the Anthropic SDK (`claude-sonnet-4-6`) - only when there is no OpenRouter key |
| `GEE_SERVICE_ACCOUNT`, `GEE_KEY_FILE` | agent 3 | Earth Engine service account (without them a plain `ee.Initialize()` is tried) |
| `REGRID_API_KEY` | agent 5 | Regrid parcel lookup |
| `NREL_API_KEY` | agent 10 | NSRDB irradiance download |
| `COUNTY_ZONING_TEXT` | agent 9 | zoning ordinance text handed to Kimi (not in `.env.example`) |
| `REDIS_URL` | `utils/cache.py` | Redis instead of the in-process cache (default `redis://localhost:6379/0`) |
| `PORT`, `FLASK_SECRET_KEY` | `app.py` | port (default 5001) and the Flask secret key |

- a key that is empty or still holds its `.env.example` placeholder counts as not set
- `MAPBOX_TOKEN` and `FLASK_ENV` are in `.env.example` but the backend does not read them
- the frontend uses `VITE_API_URL` (default `/api`) and `VITE_SSE_URL` (default `/api/stream`), and Vite proxies `/api` to `localhost:5001`

## How It Works

1. `POST /api/search` with `{query, weights}` creates a session id and an event queue, starts `_run_phase1` in a daemon thread and returns `{session_id}` right away
2. the UI opens an `EventSource` on `/api/stream/<session_id>`. Every agent emits `agent_start`, `agent_thought` and `agent_result`, and the stream ends with `phase1_complete`, which carries the sites and the parsed params
3. clicking a site sends it to `POST /api/packet`. That starts `_run_phases23` under a new session id, and its stream ends with `packet_complete`, which carries the whole packet
4. Export PDF posts the packet to `/api/export-pdf` and gets a ReportLab PDF back

If the `EventSource` errors, `useSSE.js` switches to polling `/api/status/<id>` every 2 s.

![How the agents run: params from the query parser feed the other phase 1 agents, then four lookups fill a packet dict that the financial model and the email agent read from](docs/figures/how-it-works.svg)

*Figure 2 - agents run one at a time, left to right, top row first. Arrows show what each one reads. Agent 2's dataset list only goes into the session. Agent 7 needs acreage, yield and grid cost, so 10 and 6 run before it.*

What the packet holds (the right-hand panel and the PDF are built from it):
- land - owner, parcel ID, acreage, last sale price, land use
- grid - nearest substation, distance, interconnection cost range, queue region
- permitting - zoning class, CUP requirement, setback, moratorium flag, risk level, permit timeline
- yield - P50 and P90 MWh per year, capacity factors, a 20-point yearly chart
- financials - size, capex, opex, power price, P50/P90 revenue, IRA credit, P50/P90 IRR, NPV, payback
- community - acceptance score, IRA energy community flag, employment rate
- email - formal, warm and concise variants, editable in the UI

### The ten agents

All in `backend/agents/`. Each one tries the middle column first and falls through to the right. The UI groups them as Discovery (1-4), Intelligence (5-8) and Risk (9-10).

| # | Agent | Tries first | Falls back to |
|---|---|---|---|
| 1 | Query Parser | Kimi, then Gemini, asked for JSON with energy type, state, bbox, acreage, MW and weights (a bad state or bbox is replaced from the state table) | keyword parser over 50 state names, 50 abbreviations and 9 sub-regions. Nothing matched gives the Texas Panhandle, no acreage gives 500 |
| 2 | Dataset Discovery | - | static catalog of Earth Engine dataset IDs (4 solar, 4 wind, 2 geothermal, 2 battery) sorted by a hardcoded relevance score |
| 3 | GEE Scorer | Earth Engine: 20 random points in the bbox, MODIS reflectance and SRTM slope sampled at each, first 5 kept | 5 hardcoded demo sites for TX, AZ or OH when at least half of them fall inside the bbox, otherwise 5 seeded random sites from a per-state profile (41 states, one default) |
| 4 | Results Explainer | Kimi in one batch call for all sites, then Kimi or Gemini per site | a template sentence built from the site's numbers |
| 5 | Land Intelligence | demo parcel for 8 site IDs | Regrid `/parcels/point` if a key is set, else a seeded random owner and parcel |
| 6 | Grid Connection | demo entry for 7 site IDs | Overpass query for substations within 50 km (nearest wins, cost from distance and voltage), else an estimate from latitude |
| 7 | Financial Model | - | arithmetic on hardcoded tables, see below |
| 8 | Outreach Email | Claude through OpenRouter or the Anthropic SDK, reply split on `===FORMAL===`, `===WARM===`, `===CONCISE===` | three template emails |
| 9 | Permitting Risk | demo entry for 7 site IDs | OpenZoning lookup classified by Kimi or Gemini, else a three-bucket list of states |
| 10 | Yield P50/P90 | demo entry for 8 site IDs, scaled by `mw / 50` | NSRDB GHI for 2022 if a key is set, else GHI estimated from latitude and longitude. Yield is `GHI * 365 * 0.80 * MW` |

### The rest

- scoring - `_apply_weights()` takes the weighted mean of the site's stored 0-1 criterion scores (a missing one counts as 0.75), times 100, as an int capped at 100. The WEIGHTS tab calls `POST /api/reweight`, which re-ranks the session's sites without a new search
- financial model - size is acreage / acres per MW (solar 5, wind 60, geothermal 2, battery 0.5) and DC is 1.2 x AC. Capex is DC watts times the "moderate" $/W in `NREL_ATB_CAPEX` (solar 0.89) plus the midpoint of the grid cost range. Revenue is yield times a per-state price from `EIA_STATE_PRICES` (34 states, 40 $/MWh otherwise). The tax credit is 30% + 10% if the county is one of 8 in `IRA_ENERGY_COMMUNITIES` + 10% domestic content (always assumed). IRR by bisection on a flat 25-year cashflow, NPV at 8%, simple payback
- community score - not an agent. `_compute_community_score()` in `app.py` has 7 hardcoded entries, then a formula from state, latitude and energy-community status
- events - one `queue.Queue(maxsize=500)` per session, events are dropped when it is full. The stream sends a heartbeat comment after every 0.5 s of silence and stops after 60 s idle
- sessions - a dict in memory. A cleanup thread drops sessions older than 10 minutes
- cache - Redis when the `REDIS_URL` server answers a ping at import, else a dict in the process. TTLs are 2 h for sites, 24 h for land, grid, permitting and yield, 1 h for financials
- `/mcp/gee-catalog` and `/mcp/land-ownership` - `GET` returns a tool schema, `POST {tool_name, parameters}` runs `search_gee_datasets` or `lookup_land_ownership` and returns `{result}`
- UI - query box, four tabs (SITES, AGENTS, COMPARE, WEIGHTS), a command palette on Cmd/Ctrl+K with four canned searches, and the packet panel with Overview, Financial, Permitting, Yield and Email tabs
- map - MapLibre GL with Stadia's `alidade_smooth_dark` style. If it has not loaded after 15 s an SVG fallback map is drawn instead

## API Endpoints

```
GET  /api/health
POST /api/search          phase 1: parse the query, score and explain sites
POST /api/packet          phases 2+3: full project packet for one site
GET  /api/stream/:id      SSE event stream
GET  /api/status/:id      polling fallback
POST /api/reweight        re-score a session's sites with new weights
POST /api/export-pdf      packet in, PDF out

GET/POST /mcp/gee-catalog       tool schema / search_gee_datasets
GET/POST /mcp/land-ownership    tool schema / lookup_land_ownership
```

## What's In The Repo

```
start.sh                      installs deps, starts backend and frontend
backend/
  app.py                      Flask routes, the two pipeline threads, community score
  agents/agent1..10_*.py      one module per agent
  mcp/                        the two tool handlers and schemas behind /mcp/*
  utils/sse_manager.py        per-session event queues and the SSE generator
  utils/cache.py              Redis or in-memory cache
  utils/pdf_generator.py      packet PDF (ReportLab)
  requirements.txt, .env.example
frontend/                     Vite + React 18 app, plain CSS in src/index.css
  src/App.jsx                 state, the search / packet / reweight calls, layout
  src/hooks/useSSE.js         EventSource with the polling fallback
  src/components/             MapView, SiteList, AgentPanel, ProjectPacket, WeightSliders, ...
video/                        Remotion project for the pitch video
```

### The video

`video/` is separate from the app. The `ArclinePresentation` composition is 4500 frames at 30 fps (2.5 minutes), 1920x1080, in five acts: hook, problem, system, proof, close.

```bash
cd video
npm install
npm run studio     # preview
npm run render     # writes out/arcline.mp4
```

`studio`, `render`, `render:proof` and `render:close` are the scripts in `video/package.json` (not re-run here either).

- it is a scripted animation - the numbers on screen (IRR 17.8%, "11.2 seconds", 147,832 tokens) are typed into the components, nothing is read from the backend
- the "hallucination caught and corrected" beat in `ActSystem.tsx` and the Wasserstein equation in `ActClose.tsx` are part of the script. The backend ranks sites with the weighted sum above
- `Composition.tsx` uses five act components. The other six `Act*` files in `src/components/` and the four `.mp4` files in `public/` are not used by it

## Example

What the code does with the first canned search when no keys are set. Worked out by hand from `_fallback_parse()`, `DEMO_SITES` and `_apply_weights()`, not from a run.

```
query     50-acre solar site in the Texas Panhandle
parsed    solar, TX, "Texas Panhandle", acreage 50, mw_target 10
weights   solar_irradiance 0.35, slope 0.25, land_cover 0.20, grid_proximity 0.15, protected_area 0.05
TX-001    0.35*0.94 + 0.25*0.96 + 0.20*0.88 + 0.15*0.82 + 0.05*0.98 = 0.917 -> score 91
```

The three demo regions, with the scores stored in `DEMO_SITES` and what the default weights turn them into (the UI sends its weights with every search, so the last column is what shows up):

| Demo region | State | Stored scores | With the default weights |
|---|---|---|---|
| Texas Panhandle | TX | 82-94 | 82-91 |
| Arizona Sonoran | AZ | 87-97 | 80-92 |
| Ohio Appalachian | OH | 65-76 | 70-81 |

The order of the five sites stays the same in all three.

## Optimizations Implemented (marked in code with opt: comments)

- `backend/agents/agent7_financial_model.py` `_calculate_irr()` - the bisection loop stops once `lo` and `hi` stop changing - after that every pass recomputed the same 25-term NPV sum. The doubles settle after about 60 of the 100 passes, the result is the same for every input, and it runs twice per packet, so the saving is small

## Optimizations Worth Doing Next (not done here)

- `backend/app.py` `_run_phases23()` - agents 5, 10, 6 and 9 do not use each other's output, but they run one after another and each can wait on its own network call (timeouts in the code: Regrid 10 s, NSRDB 30 s, Overpass 15 s, OpenZoning 8 s). Running the four in a thread pool, then 7 and 8, makes the wait the slowest lookup instead of the sum. Not done because the four agents' SSE events would interleave instead of arriving one agent at a time
- `backend/utils/sse_manager.py` `stream()` - every open stream wakes up each 0.5 s to send a heartbeat comment. A 15 s `q.get()` timeout would cut the idle wakeups 30x. The idle cutoff is counted in those 0.5 s ticks (`max_timeouts = 120`), so it has to change with it
- `backend/utils/cache.py` `cache_set()` - `json.dumps(value)` runs before the `USE_REDIS` check and the in-memory branch never uses the string. Moving it into the Redis branch saves one full serialisation per cache write. The catch: the in-memory path would stop raising on values JSON cannot encode (no caller passes one today)
- `backend/utils/cache.py` in-memory mode - expired entries are skipped on read but never deleted, so the dict only grows. Deleting on an expired read, or sweeping in the 60 s session-cleanup loop in `app.py`, would stop that (a sweep from another thread needs a lock)
- `frontend/src/components/MapView.jsx` `startSonarPulse()` - while a site is selected, every animation frame rebuilds three 129-point GeoJSON circles and calls `setData` on three sources. One point feature with an animated `circle-radius` would leave the geometry alone. JSX cannot be checked here, and the ring size would be in pixels instead of degrees

## Issues & Special Notes

- needs Python 3.12 or newer - `backend/utils/pdf_generator.py` line 264 has a backslash inside an f-string expression, which older versions reject as a syntax error, and `app.py` imports that file at startup (the original README said 3.11+)
- demo data - the three demo regions have hand-written sites, parcels, substations, permitting and yield entries keyed by site ID (`TX-001` and so on). Elsewhere sites, owners and parcels come from seeded random generators and the rest from formulas
- no ML model is trained or loaded in the repo - agent 10's progress messages mention XGBoost and 20 years of NSRDB data, and the code is the GHI formula in the agent table with an NSRDB request for 2022
- NREL ATB capex, EIA power prices and the IRA energy-community counties are hardcoded tables in `agent7_financial_model.py`, not API calls
- the `/mcp/*` routes are plain JSON endpoints shaped like MCP tool schemas. `requirements.txt` has no MCP SDK, and the pipeline calls the same Python functions in-process
- agent 9's "read the whole zoning ordinance" path needs a Moonshot key and `COUNTY_ZONING_TEXT` set by hand (every URL in `COUNTY_ZONING_URLS` is `None`), and it only runs for the 7 demo sites
- the template emails (used when there is no Claude key) mention solar, Texas and the Panhandle whatever the site is. Edits made in the Email tab stay in the browser - Export PDF posts the packet as it was generated
- `app.py` starts Flask's dev server with `debug=True` on `0.0.0.0`, and CORS allows any origin on `/api/*` and `/mcp/*`. `gunicorn` is in `requirements.txt` but nothing starts it

## Requirements

- Python 3.12+ and the packages in `backend/requirements.txt` (flask 3.0.3, flask-cors 4.0.1, anthropic 0.34.2, openai >= 1.30.0, google-genai >= 1.0.0, earthengine-api 0.1.413, requests 2.32.3, python-dotenv 1.0.1, reportlab 4.2.2, redis 5.0.8, gunicorn 22.0.0)
- Node and npm for `frontend/` (React 18, Vite 6, framer-motion, maplibre-gl, recharts, cmdk, sonner) and for `video/` (Remotion 4, React 19). No Node version is pinned anywhere
- internet for the map style (`tiles.stadiamaps.com`) and Google Fonts, also on the demo path
- Redis is optional

The pipeline, the streaming and the UI are all wired up. Without keys almost every number comes from a demo table, a seeded generator or a formula, and the live paths (Earth Engine, Regrid, NSRDB, OpenZoning and the LLM calls) were not exercised for this write-up.

*Built at MadData 2026 - 36-hour hackathon*
