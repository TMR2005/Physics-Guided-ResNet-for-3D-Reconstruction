#!/usr/bin/env bash
# =================================================================
# AquaVision 3D (AQ3d) - One-Command Startup Script
# =================================================================
set -e

DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

# Colors for terminal output
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${CYAN}=================================================================${NC}"
echo -e "${CYAN}       AquaVision 3D (AQ3d) - One-Command Startup Script         ${NC}"
echo -e "${CYAN}=================================================================${NC}"
echo -e " Directory : ${DIR}"

# Find best Python executable
if [ -f "$DIR/../.venv/bin/python" ]; then
    PYTHON="$DIR/../.venv/bin/python"
elif [ -f "$DIR/.venv/bin/python" ]; then
    PYTHON="$DIR/.venv/bin/python"
elif command -v python3 &>/dev/null; then
    PYTHON="python3"
else
    PYTHON="python"
fi

echo -e " Python    : ${GREEN}$($PYTHON --version 2>&1)${NC} (${PYTHON})"

# Check if model checkpoints are present
if [ -f "$DIR/models/weights/best_model.pth" ]; then
    echo -e " Model     : ${GREEN}Full Proposed Model (Model D) weights verified ✓${NC}"
else
    echo -e " Model     : ${YELLOW}Warning: weights/best_model.pth not found, using DCP physics fallback${NC}"
fi

# Verify models
echo -e "\n${CYAN}[1/2] Verifying Physics & Deep Learning Models...${NC}"
$PYTHON "$DIR/server.py" --check-models

# Launch Viewer
PORT="${PORT:-5173}"
echo -e "\n${CYAN}[2/2] Launching Interactive 3D Web Viewer...${NC}"
echo -e "${GREEN}>>> Open in your browser: http://localhost:${PORT}/${NC}"
echo -e "${YELLOW}Press Ctrl+C anytime to stop.${NC}\n"

exec $PYTHON "$DIR/server.py" --port "$PORT" --open
