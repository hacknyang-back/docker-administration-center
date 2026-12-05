# Apache 웹 서버 (httpd)

httpd 공식 이미지에 웹 루트와(선택) 설정 파일을 마운트합니다.

## 실행

```bash
cd ~/dac-workspace/apache-httpd
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up 후 http://127.0.0.1:8102
2. 기본 설정 꺼내기: docker run --rm httpd:2.4-alpine cat /usr/local/apache2/conf/httpd.conf > my-httpd.conf
3. compose.yaml 의 설정 마운트 주석을 풀고 up

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `httpd:2.4-alpine`

접속: http://127.0.0.1:8102
