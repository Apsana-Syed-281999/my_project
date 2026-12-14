# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# ChargeWay · charging-service  (port 8084)
# Build from the backend/ folder (it needs the parent pom + common module):
#   docker build -t chargeway-charging-service -f charging-service/Dockerfile .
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
COPY charging-service/src charging-service/src

# -pl = build only this service, -am = also build what it depends on (common).
# The cache mount keeps downloaded dependencies between builds.
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -q -pl charging-service -am -DskipTests package

# ---------- Stage 2: small runtime image ----------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a normal user, not root.
RUN addgroup -S chargeway && adduser -S chargeway -G chargeway
COPY --from=build /src/charging-service/target/charging-service.jar app.jar
USER chargeway

# ---- Settings ----
# No passwords or keys are stored in this image.
#   * Secrets (DB password, JWT secret) are read at start-up from files in
#     /run/secrets/  -> see "secrets:" in docker-compose.yml
#   * Other settings (DB host/user, service URLs, allowed origins) come from
#     env/backend.env -> see "env_file:" in docker-compose.yml
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

EXPOSE 8084

# Docker marks the container "healthy" once the service and its database respond.
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
  CMD wget -qO- http://localhost:8084/api/sessions/health > /dev/null || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
