#!/bin/bash
# Static security scans for the Security & Trust record (docs/SECURITY_ASSURANCE_REPORT.md).
# Raw output → .security/raw/<date>/ (git-ignored, internal). One JSON line per tool run → runs.jsonl: tool, version, exit code, times.
# A tool that is not installed is recorded as "not-run", never as a pass. Nothing is installed by this script.
#   SEC_TOOLS=<dir with gitleaks, trivy, shellcheck>  SEC_VENV=<venv with semgrep, bandit>  scripts/security-scan.sh [--no-docker]
# --no-docker skips ClamAV and the root-helper check (both run in throwaway containers). DAST/behaviour: see the report, section 4.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
OUT=".security/raw/$(date +%F)"; mkdir -p "$OUT"; RUNS="$OUT/runs.jsonl"
T="${SEC_TOOLS:-}"; V="${SEC_VENV:-}"
bin() { if [ -n "$T" ] && [ -x "$T/$1" ]; then echo "$T/$1"; elif [ -n "$V" ] && [ -x "$V/bin/$1" ]; then echo "$V/bin/$1"; else command -v "$1"; fi; }
rec() { printf '{"tool":"%s","version":"%s","exit":%s,"start":"%s","end":"%s","output":"%s"}\n' "$1" "$2" "$3" "$4" "$(date -Is)" "$5" >> "$RUNS"; }
# run <name> <version-cmd> <output-file> <command...>: exit code is the tool's own (findings usually = non-zero)
run() {
  local name=$1 vcmd=$2 out=$3; shift 3
  local b; b=$(bin "${1##*/}") || true
  if [ -z "$b" ]; then echo "SKIP  $name (not installed)"; rec "$name" "-" '"not-run"' "$(date -Is)" ""; return; fi
  local ver; ver=$(eval "$vcmd" 2>/dev/null | head -1 | tr -d '"')
  local t0; t0=$(date -Is); shift; "$b" "$@" > "$OUT/$out" 2> "$OUT/$out.stderr"; local c=$?
  echo "RAN   $name $ver → exit $c ($OUT/$out)"; rec "$name" "$ver" "$c" "$t0" "$OUT/$out"
}
GL=$(bin gitleaks); TV=$(bin trivy); SC=$(bin shellcheck); SG=$(bin semgrep); BD=$(bin bandit)

run gitleaks-history "$GL version" gitleaks-git.json gitleaks git --redact --no-banner --report-format json --report-path /dev/stdout .
run gitleaks-dist "$GL version" gitleaks-dist.json gitleaks dir --redact --no-banner --report-format json --report-path /dev/stdout dist/web
run semgrep "$SG --version" semgrep.json semgrep scan --metrics=off --disable-version-check --json \
  --config p/javascript --config p/typescript --config p/react --config p/nodejsscan --config p/owasp-top-ten --config p/command-injection \
  --config p/secrets --config p/dockerfile --config p/docker-compose --exclude node_modules --exclude dist --exclude .security .
run shellcheck "$SC --version | sed -n 2p" shellcheck.json shellcheck -f json1 install.sh run.sh privileged/dac-helper.sh privileged/setup-helper.sh scripts/mock.sh scripts/security-scan.sh tests/e2e/helper-root-check.sh
run bandit "$BD --version" bandit.json bandit -f json scripts/gen-reference-mapping.py templates/python-app/app.py
run npm-audit "npm --version" npm-audit-all.json npm audit --json
run npm-audit-prod "npm --version" npm-audit-prod.json npm audit --omit=dev --json
run npm-audit-signatures "npm --version" npm-audit-signatures.txt npm audit signatures
run trivy-fs "$TV --version" trivy-fs.json trivy fs --quiet --scanners vuln,secret,misconfig --skip-dirs node_modules --skip-dirs dist --skip-dirs .security --format json .

if [ "${1:-}" != --no-docker ]; then
  run clamav "echo clamav/clamav:stable" clamav.log docker run --rm --label com.hacknyang.dac.audit=security --entrypoint sh -v "$PWD:/scan:ro" clamav/clamav:stable -c \
    'freshclam --stdout --quiet; clamscan --version; clamscan -r -i --stdout --exclude-dir="^/scan/.security" /scan'
  run helper-root-check "echo tests/e2e/helper-root-check.sh" helper-root.jsonl bash tests/e2e/helper-root-check.sh
fi
git ls-files -z | xargs -0 sha256sum > "$OUT/tracked-files.sha256" 2>/dev/null
echo "→ $RUNS"
