# Java / Tomcat 애플리케이션

JDK 단계에서 WAR를 만들고 JRE 기반 Tomcat 이미지에만 결과를 복사합니다.

## 실행

```bash
cd ~/dac-workspace/java-tomcat
docker compose up -d --build --wait
docker compose ps
```

## 해 볼 것

1. up --build (처음엔 이미지 다운로드가 큼)
2. http://127.0.0.1:8106
3. 빌드 단계 이미지와 최종 이미지 크기 비교

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `eclipse-temurin:21-jdk`, `tomcat:11.0-jre21`

접속: http://127.0.0.1:8106
