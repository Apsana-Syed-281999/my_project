# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# ChargeWay · booking-service  (port 8083)
# Build from the backend/ folder (it needs the parent pom + common module):
#   docker build -t chargeway-booking-service -f booking-service/Dockerfile .
# ---------------------------------------------------------------------------

# ---------- Stage 1: build the jar with Maven ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src

# All module poms are needed because the parent pom lists every module.
COPY pom.xml .
COPY common/pom.xml common/
COPY user-service/pom.xml user-service/
COPY station-service/pom.xml station-service/
COPY booking-service/pom.xml booking-service/
COPY charging-service/pom.xml charging-service/

# Only the source this service needs.
COPY common/src common/src
COPY booking-service/src booking-service/src

# -pl = build only this service, -am = also build what it depends on (common).
# The cache mount keeps downloaded dependencies between builds.
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -pl booking-service -am -DskipTests package

# ---------- Stage 2: small runtime image ----------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a normal user, not root.
RUN addgroup -S chargeway && adduser -S chargeway -G chargeway
COPY --from=build /src/booking-service/target/booking-service.jar app.jar
USER chargeway

# ---- Default settings (override with: docker run -e NAME=value ...) ----
# DB_HOST must be the name of your MySQL container on the shared network.
ENV DB_HOST=mysql \
    DB_PORT=3306 \
    DB_USERNAME=chargeway \
    DB_PASSWORD=chargeway \
    JWT_SECRET=chargeway-local-dev-secret-change-me-2026 \
    USER_SERVICE_URL=http://user-service:8081 \
    STATION_SERVICE_URL=http://station-service:8082 \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

EXPOSE 8083

# Docker marks the container "healthy" once the service and its database respond.
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
  CMD wget -qO- http://localhost:8083/api/bookings/health > /dev/null || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
