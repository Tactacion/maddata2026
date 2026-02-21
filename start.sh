#!/bin/bash
# TerraLink v3.0 — Start Script
# Starts both backend (Flask) and frontend (React) simultaneously

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

echo ""
echo -e "${GREEN}${BOLD}╔═══════════════════════════════════════════════════════╗${RESET}"
echo -e "${GREEN}${BOLD}║          TerraLink v3.0 — Starting...                 ║${RESET}"
echo -e "${GREEN}${BOLD}║  From satellite score to investor-ready in 60 seconds ║${RESET}"
echo -e "${GREEN}${BOLD}╚═══════════════════════════════════════════════════════╝${RESET}"
echo ""

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

# ── Check .env ────────────────────────────────────────────────────────────────
if [ ! -f "$BACKEND_DIR/.env" ]; then
    echo -e "${YELLOW}⚠️  No .env file found. Copying from .env.example...${RESET}"
    cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
    echo -e "${YELLOW}   Please edit backend/.env and add your API keys.${RESET}"
    echo ""
fi

# ── Install backend dependencies ──────────────────────────────────────────────
echo -e "${CYAN}📦 Installing backend dependencies...${RESET}"
cd "$BACKEND_DIR"

if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

source venv/bin/activate
pip install -q -r requirements.txt
echo -e "${GREEN}✅ Backend dependencies ready${RESET}"

# ── Install frontend dependencies ─────────────────────────────────────────────
echo -e "${CYAN}📦 Installing frontend dependencies...${RESET}"
cd "$FRONTEND_DIR"
if [ ! -d "node_modules" ]; then
    npm install --legacy-peer-deps
fi
echo -e "${GREEN}✅ Frontend dependencies ready${RESET}"
echo ""

# ── Start backend ─────────────────────────────────────────────────────────────
echo -e "${CYAN}🚀 Starting Flask backend on port 5001...${RESET}"
cd "$BACKEND_DIR"
source venv/bin/activate
python app.py &
BACKEND_PID=$!
echo -e "${GREEN}✅ Backend started (PID: $BACKEND_PID)${RESET}"

# Wait for backend to be ready
sleep 2

# ── Start frontend ────────────────────────────────────────────────────────────
echo -e "${CYAN}🚀 Starting React frontend (Vite) on port 3000...${RESET}"
cd "$FRONTEND_DIR"
npm run dev -- --port 3000 &
FRONTEND_PID=$!
echo -e "${GREEN}✅ Frontend started (PID: $FRONTEND_PID)${RESET}"

echo ""
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════════════${RESET}"
echo -e "${GREEN}${BOLD}  TerraLink v3.0 is running!${RESET}"
echo -e "${GREEN}${BOLD}═══════════════════════════════════════════════════════${RESET}"
echo -e "  ${BOLD}Frontend:${RESET} http://localhost:3000"
echo -e "  ${BOLD}Backend:${RESET}  http://localhost:5001"
echo -e "  ${BOLD}API:${RESET}      http://localhost:5001/api/health"
echo -e "  ${BOLD}MCP GEE:${RESET}  http://localhost:5001/mcp/gee-catalog"
echo ""
echo -e "Press ${RED}Ctrl+C${RESET} to stop all services"
echo ""

# Trap Ctrl+C to clean up both processes
trap "echo ''; echo -e '${RED}Shutting down TerraLink...${RESET}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT

wait
