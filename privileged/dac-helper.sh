#!/bin/bash
# DAC Privileged Helper — runs ONLY the fixed action IDs below, as root via sudo.
# Commands follow https://docs.docker.com/engine/install/ubuntu/ and linux-postinstall/.
# DAC adds -y and DEBIAN_FRONTEND=noninteractive for unattended execution.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive LC_ALL=C.UTF-8
[ "$(id -u)" = 0 ] || { echo "dac-helper: must run as root" >&2; exit 2; }

ACTION="${1:-}"; ARG="${2:-}"
TARGET_USER="${SUDO_USER:-}"
CONFLICTS="docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc"
PKGS="docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin"
say() { printf '\n$ %s\n' "$*"; }

case "$ACTION" in
  install.remove-conflicts)
    found=$(dpkg --get-selections $CONFLICTS 2>/dev/null | awk '$2=="install"{print $1}' | tr '\n' ' ')
    if [ -z "$found" ]; then echo "충돌 패키지 없음 — 건너뜀"; exit 0; fi
    say "apt remove -y $found"; apt-get remove -y $found ;;
  install.apt-update)
    say "apt update"; apt-get update ;;
  install.prereqs)
    say "apt install -y ca-certificates curl"; apt-get install -y ca-certificates curl ;;
  install.keyring)
    say "install -m 0755 -d /etc/apt/keyrings"; install -m 0755 -d /etc/apt/keyrings
    say "curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc"
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    say "chmod a+r /etc/apt/keyrings/docker.asc"; chmod a+r /etc/apt/keyrings/docker.asc
    gpg --show-keys /etc/apt/keyrings/docker.asc 2>/dev/null | head -3 || true ;;
  install.add-repo)
    say "tee /etc/apt/sources.list.d/docker.sources"
    tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
    ;;
  install.packages)
    if [ -n "$ARG" ]; then
      # Whitelist: the version must be one apt actually offers for docker-ce.
      # not grep -q: it stops reading early, awk gets SIGPIPE and pipefail turns an offered version into a refusal
      apt-cache madison docker-ce | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -xF -- "$ARG" >/dev/null || { echo "허용되지 않은 버전: $ARG" >&2; exit 3; }
      say "apt install -y docker-ce=$ARG docker-ce-cli=$ARG containerd.io docker-buildx-plugin docker-compose-plugin"
      apt-get install -y --allow-downgrades "docker-ce=$ARG" "docker-ce-cli=$ARG" containerd.io docker-buildx-plugin docker-compose-plugin
    else
      say "apt install -y $PKGS"; apt-get install -y $PKGS
    fi ;;
  install.ensure-running)
    say "systemctl status docker"
    if ! systemctl is-active --quiet docker; then say "systemctl start docker"; systemctl start docker; fi
    systemctl --no-pager status docker | head -5 ;;
  install.hello-world)
    say "docker run hello-world"; docker run --rm --label com.hacknyang.dac.managed=true --label com.hacknyang.dac.lab=install hello-world ;;
  postinstall.docker-group)
    [ -n "$TARGET_USER" ] && [ "$TARGET_USER" != root ] || { echo "SUDO_USER 없음" >&2; exit 3; }
    say "groupadd docker"; groupadd -f docker
    say "usermod -aG docker $TARGET_USER"; usermod -aG docker "$TARGET_USER"
    id "$TARGET_USER" ;;
  postinstall.fix-dotdocker)
    [ -n "$TARGET_USER" ] || exit 3
    H=$(getent passwd "$TARGET_USER" | cut -d: -f6)
    [ -d "$H/.docker" ] || { echo "$H/.docker 없음 — 건너뜀"; exit 0; }
    say "chown $TARGET_USER:$TARGET_USER $H/.docker -R"; chown "$TARGET_USER":"$TARGET_USER" "$H/.docker" -R
    say "chmod g+rwx $H/.docker -R"; chmod g+rwx "$H/.docker" -R ;;
  service.start|service.stop|service.restart|service.enable|service.disable)
    verb="${ACTION#service.}"
    case "$ARG" in docker|containerd|docker.socket) ;; *) echo "허용되지 않은 서비스: $ARG" >&2; exit 3 ;; esac
    say "systemctl $verb $ARG"; systemctl "$verb" "$ARG"
    systemctl is-active "$ARG" || true; systemctl is-enabled "$ARG" || true ;;
  apt.versions)
    apt-cache madison docker-ce | awk -F'|' '{gsub(/ /,"",$2); print $2}' ;;
  uninstall.purge)
    say "apt purge -y $PKGS docker-ce-rootless-extras"
    apt-get purge -y $PKGS docker-ce-rootless-extras || true ;;
  uninstall.data)
    say "rm -rf /var/lib/docker"; rm -rf /var/lib/docker
    say "rm -rf /var/lib/containerd"; rm -rf /var/lib/containerd ;;
  uninstall.repo)
    say "rm /etc/apt/sources.list.d/docker.sources"; rm -f /etc/apt/sources.list.d/docker.sources
    say "rm /etc/apt/keyrings/docker.asc"; rm -f /etc/apt/keyrings/docker.asc ;;
  data.size)
    du -sb /var/lib/docker /var/lib/containerd 2>/dev/null || true ;;
  daemon.apply)
    # ARG = the candidate daemon.json DAC wrote: exactly /tmp/dac-daemon-<pid>-<ms>.json (a glob would also let '../' through),
    # a regular file and not a link — with a NOPASSWD sudoers rule any process of the user can call this
    [[ "$ARG" =~ ^/tmp/dac-daemon-[0-9]+-[0-9]+\.json$ ]] && [ -f "$ARG" ] && [ ! -L "$ARG" ] || { echo "허용되지 않은 경로" >&2; exit 3; }
    # Open it once and work on a root-owned copy: between the check above and the use below the user could swap the path
    # for a link or new content. The descriptor must be the very file the check saw (same device:inode, a regular file).
    # (fs.protected_symlinks also stops the link on stock Ubuntu; this does not rely on it.)
    # It must also belong to the user who ran sudo: a root-owned file there (a hard link to a root-only file) is refused.
    exec 3< "$ARG" && [ -f /proc/self/fd/3 ] && [ "$(stat -L -c %d:%i /proc/self/fd/3)" = "$(stat -c %d:%i -- "$ARG")" ] \
      && [ "$(stat -L -c %u /proc/self/fd/3)" = "${SUDO_UID:-none}" ] || { echo "허용되지 않은 경로" >&2; exit 3; }
    CAND=$(mktemp); trap 'rm -f "$CAND"' EXIT; cat <&3 > "$CAND"; exec 3<&-
    say "dockerd --validate --config-file $CAND  (copy of $ARG)"; dockerd --validate --config-file "$CAND"
    mkdir -p /etc/docker
    BK=""
    if [ -f /etc/docker/daemon.json ]; then BK="/etc/docker/daemon.json.dac-bak.$(date +%s)"; say "cp /etc/docker/daemon.json $BK"; cp /etc/docker/daemon.json "$BK"; fi
    say "install -m 0644 $CAND /etc/docker/daemon.json"; install -m 0644 "$CAND" /etc/docker/daemon.json
    say "systemctl restart docker"
    if ! systemctl restart docker || ! systemctl is-active --quiet docker; then
      echo "재시작 실패 — 백업으로 복구합니다" >&2
      if [ -n "$BK" ]; then cp "$BK" /etc/docker/daemon.json; else rm -f /etc/docker/daemon.json; fi
      systemctl reset-failed docker || true; systemctl restart docker || true
      journalctl -u docker --no-pager -n 20 >&2 || true
      exit 4
    fi
    echo "적용 완료" ;;
  daemon.restore)
    BK=$(ls -1t /etc/docker/daemon.json.dac-bak.* 2>/dev/null | head -1 || true)
    [ -n "$BK" ] || { echo "백업 없음" >&2; exit 3; }
    say "cp $BK /etc/docker/daemon.json"; cp "$BK" /etc/docker/daemon.json
    say "systemctl restart docker"; systemctl restart docker ;;
  firewall.inspect)
    say "iptables -S DOCKER-USER"; iptables -S DOCKER-USER 2>&1 || true
    say "iptables -t nat -S DOCKER"; iptables -t nat -S DOCKER 2>&1 || true
    say "ufw status"; ufw status 2>&1 || true ;;
  journal.docker)
    journalctl -u docker --no-pager -n 80 ;;
  rootless.linger)
    [ -n "$TARGET_USER" ] || exit 3
    say "loginctl enable-linger $TARGET_USER"; loginctl enable-linger "$TARGET_USER" ;;
  check)
    echo "ok" ;;
  *)
    echo "dac-helper: unknown action '$ACTION'" >&2; exit 64 ;;
esac
