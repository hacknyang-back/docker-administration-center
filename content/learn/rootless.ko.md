---
id: rootless
area: security
title: Rootless Docker
level: advanced
oneLiner: dockerd 자체를 일반 사용자 권한으로 실행해 데몬 탈취 시 피해를 줄입니다
scenes: []
labs: []
related:
- docker-group
- context
- security-overview
refs:
- rootless
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

docker 그룹(=root) 없이도 Docker를 쓸 수 있는 공식 방법입니다.

## 핵심 원리

- 필요 패키지: uidmap (newuidmap/newgidmap), /etc/subuid·subgid 범위
- dockerd-rootless-setuptool.sh install 로 사용자 서비스 설치
- context: rootless, 소켓: $XDG_RUNTIME_DIR/docker.sock
- 제약: 1024 미만 포트, 일부 네트워크·스토리지 기능, cgroup 위임 필요
- loginctl enable-linger 로 로그아웃 후에도 실행

## 직접 해 보기

```bash
dockerd-rootless-setuptool.sh check
docker context use rootless
```

## 흔한 실수와 오해

- rootful과 rootless 엔진을 혼동해 이미지가 안 보인다고 생각
