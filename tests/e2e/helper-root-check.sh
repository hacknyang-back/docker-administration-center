#!/bin/bash
# Runs privileged/dac-helper.sh as real root inside a throwaway container (no host sudo, host untouched):
# apt-get/apt-cache/systemctl/dockerd/usermod/... are stubs, so only the helper's own argument checks are exercised.
# Usage: tests/e2e/helper-root-check.sh [image-with-bash]   → prints one JSON line per check, exits 1 if any fails
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 1
IMG="${1:-postgres:16-alpine}"
docker run --rm -i --network none --label com.hacknyang.dac.audit=security \
  -v "$PWD/privileged/dac-helper.sh:/helper.sh:ro" --entrypoint bash "$IMG" -s <<'EOF'
set -u
mkdir -p /stub && export PATH=/stub:$PATH
for c in apt-get systemctl dockerd usermod groupadd journalctl loginctl curl gpg; do printf '#!/bin/sh\necho "[stub] %s $*"\n' "$c" > /stub/$c; chmod +x /stub/$c; done
# 5000 versions, the wanted one first: grep -q stops reading early (what `apt-cache madison` + pipefail can race on)
printf '#!/bin/sh\necho " docker-ce | 5:29.1.0-1~ubuntu.24.04~noble | https://x stable/amd64 Packages"\ni=0; while [ $i -lt 5000 ]; do echo " docker-ce | 5:20.$i.0-1 | https://x stable/amd64 Packages"; i=$((i+1)); done\n' > /stub/apt-cache; chmod +x /stub/apt-cache
adduser -D -u 1000 dacuser 2>/dev/null
su dacuser -s /bin/sh -c 'echo {\"log-driver\":\"json-file\"} > /tmp/dac-daemon-1-2.json'  # DAC writes it as the user
echo '{}' > /tmp/dac-daemon-7-8.json  # root-owned: what a hard link to a root-only file would look like
echo '{"secret":"root-only"}' > /root/root-only.json && chmod 600 /root/root-only.json
# planted by another local process running as the user, as it would be on the host
su dacuser -s /bin/sh -c 'mkdir -p /tmp/dac-daemon-x && ln -sf /root/root-only.json /tmp/dac-daemon-3-4.json'
n=0; fail=0
check() { # name expected-exit [env] -- helper args...
  local name=$1 want=$2; shift 2
  local out; out=$("$@" 2>&1); local got=$?
  n=$((n+1)); [ "$got" = "$want" ] && r=PASS || { r=FAIL; fail=$((fail+1)); }
  printf '{"check":"%s","want":%s,"got":%s,"result":"%s","out":"%s"}\n' "$name" "$want" "$got" "$r" "$(printf %s "$out" | tail -1 | tr -d '"\\' | cut -c1-120)"
}
check "non-root user is refused"              2  su dacuser -s /bin/sh -c 'bash /helper.sh check'
check "unknown action is refused"            64  bash /helper.sh 'rm -rf /'
check "check (fixed action) runs"             0  bash /helper.sh check
check "service: unit outside whitelist"       3  bash /helper.sh service.restart sshd
check "service: injected unit"                3  bash /helper.sh service.restart 'docker;id'
check "service: whitelisted unit"             0  bash /helper.sh service.restart docker
check "packages: version not offered by apt"  3  bash /helper.sh install.packages '1.0;id'
check "packages: option-like version"         3  bash /helper.sh install.packages -e
for i in 1 2 3 4 5 6 7 8 9 10; do
  check "packages: offered version (run $i)"  0  bash /helper.sh install.packages '5:29.1.0-1~ubuntu.24.04~noble'
done
check "daemon.apply: path outside /tmp/dac-daemon-*" 3 bash /helper.sh daemon.apply /etc/passwd
check "daemon.apply: '..' inside the pattern"  3  bash /helper.sh daemon.apply /tmp/dac-daemon-x/../../root/root-only.json
check "daemon.apply: symlink to a root-only file" 3 bash /helper.sh daemon.apply /tmp/dac-daemon-3-4.json
check "daemon.apply: file not owned by the sudo user" 3 env SUDO_UID=1000 bash /helper.sh daemon.apply /tmp/dac-daemon-7-8.json
check "daemon.apply: no SUDO_UID"             3  env -u SUDO_UID bash /helper.sh daemon.apply /tmp/dac-daemon-1-2.json
check "daemon.apply: DAC's own file format"   0  env SUDO_UID=1000 bash /helper.sh daemon.apply /tmp/dac-daemon-1-2.json
check "daemon.apply: installs the checked content, leaves no root copy" 0 sh -c 'grep -q json-file /etc/docker/daemon.json && ! grep -q root-only /etc/docker/daemon.json && ! ls /tmp/tmp.* 2>/dev/null'
check "docker-group: no SUDO_USER"            3  env -u SUDO_USER bash /helper.sh postinstall.docker-group
check "docker-group: SUDO_USER=root"          3  env SUDO_USER=root bash /helper.sh postinstall.docker-group
echo "{\"total\":$n,\"failed\":$fail}"
[ $fail = 0 ]
EOF
