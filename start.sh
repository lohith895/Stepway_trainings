#!/usr/bin/env bash

# ==============================================================================
# Stepway Trainings - Single Project Startup Script
# Starts both Spring Boot backend (port 8081) and React frontend (port 5176)
# ==============================================================================

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

# Load local .env if present (provides MAIL_USERNAME, MAIL_PASSWORD, ports, etc.)
if [ -f "$PROJECT_DIR/.env" ]; then
    set -a
    # shellcheck disable=SC1091
    . "$PROJECT_DIR/.env"
    set +a
fi

export SERVER_PORT="${SERVER_PORT:-8081}"
export VITE_PORT="${VITE_PORT:-5176}"
export VITE_API_BASE_URL="${VITE_API_BASE_URL:-http://localhost:${SERVER_PORT}/api}"
export APP_FRONTEND_URL="${APP_FRONTEND_URL:-http://localhost:${VITE_PORT}}"

echo "=========================================================="
echo " Starting Stepway Trainings Platform"
echo " Backend:  http://localhost:${SERVER_PORT}"
echo " Frontend: http://localhost:${VITE_PORT}"
echo "=========================================================="

# Start Spring Boot backend in background
echo "-> Starting Spring Boot Backend (Port ${SERVER_PORT})..."
(cd "$PROJECT_DIR/backend" && ./mvnw spring-boot:run) &
BACKEND_PID=$!

# Start React frontend in background
echo "-> Starting React Frontend (Port ${VITE_PORT})..."
(cd "$PROJECT_DIR/frontend" && npm run dev -- --port "${VITE_PORT}") &
FRONTEND_PID=$!

# Trap SIGINT (Ctrl+C) and terminate both child processes cleanly
cleanup() {
    echo ""
    echo "Stopping Stepway Trainings services..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    echo "Done."
}

trap cleanup SIGINT SIGTERM EXIT

# Keep script running and wait for background jobs
wait
