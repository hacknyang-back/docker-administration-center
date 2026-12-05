# Local Docker Registry

localhost:5001 레지스트리에 이미지를 push/pull 합니다. 데이터는 볼륨에 남습니다.

## 실행

```bash
cd ~/dac-workspace/local-registry
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up
2. docker tag nginx:alpine localhost:5001/my-nginx:1
3. docker push localhost:5001/my-nginx:1
4. curl http://127.0.0.1:5001/v2/_catalog

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `registry:2`

접속: http://127.0.0.1:5001
