---
id: volumes
area: storage
title: Volume · Bind Mount · tmpfs
level: beginner
oneLiner: 컨테이너가 사라져도 남아야 하는 데이터를 위한 세 가지 저장 방식
scenes:
- scene-volumes
labs:
- easy-08-volumes
related:
- writable-layer
- prune
refs:
- storage-volumes
- storage-bind-mounts
- storage-tmpfs
- storage-volumes-backup
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

쓰기 레이어는 컨테이너와 함께 삭제됩니다. 데이터베이스, 업로드 파일은 반드시 볼륨에 두어야 합니다.

## 핵심 원리

- Named Volume: Docker가 관리 (/var/lib/docker/volumes), 이식성·성능 좋음 — 권장
- Bind Mount: 호스트 경로를 그대로 연결, 개발 중 소스 공유에 편리
- tmpfs: 메모리에만 (비밀, 캐시)
- 빈 볼륨을 내용이 있는 경로에 연결하면 이미지 내용이 볼륨으로 복사됨 (bind는 가림)
- 백업: 임시 컨테이너로 tar

## 직접 해 보기

```bash
docker volume create dac-data
docker run --rm -v dac-data:/data busybox sh -c "echo hi > /data/a"
docker run --rm -v dac-data:/data busybox cat /data/a
```

## 흔한 실수와 오해

- -v 오타로 의도치 않은 익명 볼륨/디렉터리 생성
- docker compose down -v 로 DB 데이터 삭제
