#!/usr/bin/env bash
# Run DAC against the fake Docker Engine (no real Docker needed) on 127.0.0.1:7481.
# Usage: scripts/mock.sh            (Ctrl+C stops both)
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d)
node tests/fixtures/fake-engine.ts "$T/fake.sock" & FE=$!
trap 'kill $FE 2>/dev/null; rm -rf "$T"' EXIT
sleep 1
DAC_PORT=7481 DAC_DOCKER_SOCK="$T/fake.sock" DAC_DB="$T/mock.db" node apps/server/main.ts
