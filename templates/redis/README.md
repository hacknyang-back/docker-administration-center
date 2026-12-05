# Redis (데이터 지속성)

--appendonly yes 와 볼륨으로 재시작 후에도 키가 남는지 확인합니다.

## 실행

```bash
cd ~/dac-workspace/redis
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up
2. 터미널: redis-cli SET hello dac → GET hello
3. restart 후 GET hello

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `redis:7-alpine`
