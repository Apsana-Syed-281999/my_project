#!/usr/bin/env bash
# Builds the 6 ChargeWay images and pushes them to your registry.
#   Usage:  ./push-images.sh             uses REGISTRY and TAG from .env
#           TAG=v2 ./push-images.sh      push a new version (then set TAG=v2 in .env on the server)
#   Log in first:  docker login          (Docker Hub; see README for AWS ECR)
#   Building on an Apple-silicon Mac for an x86 server?  PLATFORM=linux/amd64 ./push-images.sh
set -euo pipefail
cd "$(dirname "$0")"

# Values typed on the command line win over the ones in .env.
cli_registry="${REGISTRY:-}"; cli_tag="${TAG:-}"
if [ -f .env ]; then set -a; . ./.env; set +a; fi
REGISTRY="${cli_registry:-${REGISTRY:-}}"
TAG="${cli_tag:-${TAG:-latest}}"
: "${REGISTRY:?Set REGISTRY in .env first (cp .env.example .env)}"

build() {   # build <image-name> <docker build arguments...>
  echo "▶ Building $REGISTRY/$1:$TAG"
  docker build ${PLATFORM:+--platform "$PLATFORM"} -t "$REGISTRY/$1:$TAG" "${@:2}"
}

build chargeway-mysql    database
build chargeway-user     -f backend/user-service/Dockerfile     backend
build chargeway-station  -f backend/station-service/Dockerfile  backend
build chargeway-booking  -f backend/booking-service/Dockerfile  backend
build chargeway-charging -f backend/charging-service/Dockerfile backend
build chargeway-frontend frontend

for img in chargeway-mysql chargeway-user chargeway-station chargeway-booking chargeway-charging chargeway-frontend; do
  echo "▶ Pushing $REGISTRY/$img:$TAG"
  docker push "$REGISTRY/$img:$TAG"
done

echo ""
echo "✔ All 6 images pushed with tag $TAG."
echo "  On the server:  set TAG=$TAG in .env, then  docker compose pull && docker compose up -d"
