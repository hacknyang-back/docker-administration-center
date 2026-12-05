# MySQL (초기화 스크립트)

/docker-entrypoint-initdb.d 의 SQL은 데이터 디렉터리가 비어 있을 때(처음 한 번)만 실행됩니다.

## 실행

```bash
cd ~/dac-workspace/mysql
cp -n .env.example .env   # 값 확인
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up --wait
2. select * from dac.notes → 2행
3. SQL을 바꿔도 다시 실행되지 않는 이유: 볼륨에 데이터가 이미 있음 (down --volumes 후 재시도)

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `mysql:8.4`
