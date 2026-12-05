# PostgreSQL

pg_isready healthcheck으로 "실행 중"과 "접속 가능"을 구분합니다.

## 실행

```bash
cd ~/dac-workspace/postgres
cp -n .env.example .env   # 값 확인
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up --wait (healthy 될 때까지 대기)
2. psql -U postgres
3. 컨테이너 화면의 Health 로그 확인

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `postgres:17-alpine`
