#!/usr/bin/env bash
# Start DAC on http://127.0.0.1:7480 and open the browser with the session token.
#   ./run.sh [--no-browser] [--port N]
set -euo pipefail
cd "$(dirname "$0")"
OPEN=1; PORT="${DAC_PORT:-7480}"
while [ $# -gt 0 ]; do case "$1" in --no-browser) OPEN=0 ;; --port) PORT="$2"; shift ;; --in-sg) ;; esac; shift; done
export DAC_PORT="$PORT"
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
command -v node >/dev/null || { [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"; }
command -v node >/dev/null || { echo "Node.js가 없습니다. 먼저 ./install.sh 를 실행하세요." >&2; exit 1; }
[ -d node_modules ] || { echo "의존성이 없습니다. 먼저 ./install.sh 를 실행하세요." >&2; exit 1; }
[ -f dist/web/index.html ] || npm run build --silent

# docker group added but not active in this login session yet → relaunch through `sg docker` (no logout needed)
if getent group docker | cut -d: -f4 | tr ',' '\n' | grep -qx "$USER" && ! id -nG | tr ' ' '\n' | grep -qx docker; then
  echo "[DAC] docker 그룹을 이 세션에 적용하기 위해 sg docker 로 다시 실행합니다."
  exec sg docker -c "$(printf '%q ' "$0" "$@") --in-sg"
fi

TOKEN_FILE="${XDG_DATA_HOME:-$HOME/.local/share}/dac/token"
URL() { echo "http://127.0.0.1:${PORT}/?token=$(cat "$TOKEN_FILE")"; }
open_browser() { [ "$OPEN" = 1 ] && command -v xdg-open >/dev/null && (sleep 1.2; xdg-open "$(URL)" >/dev/null 2>&1 &) || true; }

if curl -s -o /dev/null "http://127.0.0.1:${PORT}/api/status" 2>/dev/null; then
  echo "[DAC] 이미 실행 중입니다: $(URL)"; open_browser; exit 0
fi
open_browser
exec node apps/server/main.ts
