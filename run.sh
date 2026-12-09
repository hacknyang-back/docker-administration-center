#!/usr/bin/env bash
# Launch DAC (default http://127.0.0.1:8002).
set -euo pipefail
cd "$(dirname "$0")"

export DAC_OPEN_BROWSER=1
while [ "$#" -gt 0 ]; do
  case "$1" in
    --no-browser) export DAC_OPEN_BROWSER=0 ;;
    --port)
      if [ "$#" -lt 2 ]; then echo "사용법: ./run.sh [--no-browser] [--port N]" >&2; exit 2; fi
      export DAC_PORT="$2"
      shift ;;
    *) echo "알 수 없는 옵션: $1" >&2; exit 2 ;;
  esac
  shift
done

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then . "$NVM_DIR/nvm.sh"; fi
if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 18) ? 0 : 1)' 2>/dev/null; then
  echo "Node.js 22.18 이상이 필요합니다. 먼저 ./install.sh 를 실행하세요." >&2
  exit 1
fi
[ -d node_modules ] || { echo "의존성이 없습니다. 먼저 ./install.sh 를 실행하세요." >&2; exit 1; }
[ -f dist/web/index.html ] || npm run build --silent

# Apply newly granted Docker group membership while preserving launch settings.
if getent group docker | cut -d: -f4 | tr ',' '\n' | grep -Fx "$(id -un)" >/dev/null && ! id -nG | tr ' ' '\n' | grep -Fx docker >/dev/null; then
  echo "[DAC] 이 세션에 docker 그룹을 적용합니다."
  exec sg docker -c 'exec node apps/server/main.ts'
fi

exec node apps/server/main.ts
