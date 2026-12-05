# Stage 1: JDK로 WAR 패키징
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY webapp/ ./webapp/
RUN cd webapp && jar cf /src/ROOT.war .

# Stage 2: Tomcat(JRE) 실행 환경 — JDK는 포함되지 않음
FROM tomcat:11.0-jre21
COPY --from=build /src/ROOT.war /usr/local/tomcat/webapps/ROOT.war
EXPOSE 8080
