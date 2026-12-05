#!/bin/bash
# Optional: install a root-owned copy of the DAC helper and allow ONLY that script via sudo without a password.
#   sudo ./privileged/setup-helper.sh            install
#   sudo ./privileged/setup-helper.sh --remove   uninstall
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "sudo로 실행하세요: sudo $0" >&2; exit 1; }
U="${SUDO_USER:?SUDO_USER 없음 — sudo로 실행하세요}"
DEST=/usr/local/lib/dac; RULE=/etc/sudoers.d/dac-helper
if [ "${1:-}" = --remove ]; then rm -f "$RULE"; rm -rf "$DEST"; echo "helper 제거됨"; exit 0; fi
install -d -o root -g root -m 0755 "$DEST"
install -o root -g root -m 0755 "$(dirname "$0")/dac-helper.sh" "$DEST/dac-helper.sh"
TMP=$(mktemp); echo "$U ALL=(root) NOPASSWD: $DEST/dac-helper.sh" > "$TMP"
visudo -cf "$TMP" >/dev/null && install -o root -g root -m 0440 "$TMP" "$RULE"; rm -f "$TMP"
echo "설치됨: $DEST/dac-helper.sh (사용자 $U, 이 스크립트만 비밀번호 없이 sudo 가능)"
echo "주의: helper를 수정하면 이 스크립트를 다시 실행해야 반영됩니다."
