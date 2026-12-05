# Python 애플리케이션

Flask API를 이미지로 빌드합니다. requirements.txt를 먼저 복사해 의존성 레이어를 캐시합니다.

## 실행

```bash
cd ~/dac-workspace/python-app
docker compose up -d --build --wait
docker compose ps
```

## 해 볼 것

1. up --build 후 http://127.0.0.1:8104/api/hello
2. app.py만 고쳐 다시 빌드 → pip 단계 CACHED 확인
3. docker compose watch 로 저장 즉시 반영

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `python:3.13-slim`

접속: http://127.0.0.1:8104
