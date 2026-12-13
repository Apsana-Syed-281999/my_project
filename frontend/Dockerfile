# syntax=docker/dockerfile:1
# ---------------------------------------------------------------------------
# ChargeWay · frontend  (React build served by nginx on port 80)
# Build from the frontend/ folder:
#   docker build -t chargeway-frontend .
# ---------------------------------------------------------------------------

# ---------- Stage 1: build the React app ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm install --no-audit --no-fund
COPY . .
RUN npm run build

# ---------- Stage 2: serve it with nginx ----------
FROM nginx:1.27-alpine

# nginx fills in the ${...} values below when the container starts.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# ---- Default settings (override with: docker run -e NAME=value ...) ----
# Each URL must use the container name of that service on the shared network.
ENV USER_SERVICE_URL=http://user-service:8081 \
    STATION_SERVICE_URL=http://station-service:8082 \
    BOOKING_SERVICE_URL=http://booking-service:8083 \
    CHARGING_SERVICE_URL=http://charging-service:8084 \
    DNS_RESOLVER=127.0.0.11

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/ > /dev/null || exit 1
