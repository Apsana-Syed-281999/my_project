# ⚡ ChargeWay

An EV charging app: sign in, find a charger on a live map, book a bay, and watch your car charge in real time.

* **Frontend:** React + Vite. It has an animated login page and a dark dashboard.
* **Backend:** 4 Spring Boot microservices (Java 21).
* **Database:** MySQL 8. Each service has its own database.

```
 Browser (React, :5173)
     │  /api/...  (Vite forwards each path to the right service)
     ├──► user-service      :8081  → MySQL chargeway_users     (accounts, login, vehicles)
     ├──► station-service   :8082  → MySQL chargeway_stations  (stations, free bays)
     ├──► booking-service   :8083  → MySQL chargeway_bookings  (reservations)
     │        └── calls user-service + station-service
     └──► charging-service  :8084  → MySQL chargeway_charging  (live sessions, history, notifications)
              └── calls booking-service
```

---

## 1. What you need


| Tool         | Version | Check with        |
| ------------ | ------- | ----------------- |
| Java (JDK)   | 21      | `java -version`   |
| Maven        | 3\.9+   | `mvn -v`          |
| Node.js      | 18+     | `node -v`         |
| MySQL Server | 8\.0+   | `mysql --version` |


## 2. Set up MySQL (one time)

Make sure MySQL is running, then run:

```bash
mysql -u root -p < database/local-dev-user.sql
mysql -u root -p < database/init.sql
```

This creates an app user called `chargeway` (password `chargeway`, for local use only) and the 4 databases. The **tables are created automatically** when each service starts. You don't need to write any SQL.

> Want to use your own MySQL user instead? Set these before starting the services: `DB_USERNAME`, `DB_PASSWORD` (and `DB_HOST` / `DB_PORT` if MySQL isn't on `localhost:3306`).

## 3. Start the backend (4 services)

**Windows:** double-click `start-backend.cmd`. This opens one window per service.

**Mac / Linux:**

```bash
./start-backend.sh     # stop later with ./stop-backend.sh
```

```bash
cd backend
mvn clean install -DskipTests          # builds everything once
export DB_PASSWORD=chargeway JWT_SECRET=chargeway-local-dev-secret-change-me-2026   # in every terminal

java -jar user-service/target/user-service.jar          # terminal 1
java -jar station-service/target/station-service.jar    # terminal 2
java -jar booking-service/target/booking-service.jar    # terminal 3
java -jar charging-service/target/charging-service.jar  # terminal 4
```

Start `user-service` first so the demo user gets id 1. The sample charging history is attached to that id.

## 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Then either:

* click **"Explore with the demo account"** (`demo@chargeway.com` / `Charge@123`), or
* create your own account on the **Create account** tab.

The **System status** card at the bottom of the sidebar shows whether each service is running (green dot).

---

## Run with Docker Compose (easiest)

`docker-compose.yml` does **not** build anything. It **pulls the 6 images from your registry** (Docker Hub, AWS ECR, ...) and runs them. You build and push the images once, from any machine that has the code.

```
 your laptop / build machine              registry                     server (EC2)
 ./push-images.sh  ── docker push ──►  REGISTRY/chargeway-*:TAG  ◄── docker compose pull / up
```

### Step 0: say which registry to use (both machines)

```bash
cp .env.example .env      # then open .env and set REGISTRY (and TAG)
```

| Registry | `REGISTRY=` | Log in with |
| --- | --- | --- |
| Docker Hub | `docker.io/<your-dockerhub-username>` | `docker login` |
| AWS ECR | `<account-id>.dkr.ecr.<region>.amazonaws.com` | `aws ecr get-login-password --region <region> \| docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com` |

Docker Compose reads `.env` automatically. It is git-ignored; `.env.example` is the template that goes to Git.

### Step 1: build and push the images (build machine)

```bash
docker login                 # or the ECR command above
./push-images.sh             # builds all 6 images and pushes REGISTRY/chargeway-*:TAG
```

* **AWS ECR only:** create the 6 repositories once:
  `for r in mysql user station booking charging frontend; do aws ecr create-repository --repository-name chargeway-$r; done`
* **New version:** `TAG=v2 ./push-images.sh`, then set `TAG=v2` in the server's `.env`.
* **Mac with Apple silicon → x86 server:** `PLATFORM=linux/amd64 ./push-images.sh`.
* The images contain **no secrets**, so pushing them to a registry is safe.

### Step 2: run it (server)

The server doesn't need the source code. It only needs these files:

```
docker-compose.yml   .env   env/   secrets/   create-secrets.sh
```

```bash
docker login                 # only if your repositories are private
./create-secrets.sh          # first time only: 3 random values in secrets/ (git-ignored)
docker compose up -d         # pulls the images, then starts everything
```

Watch the start-up with `docker compose ps`, and open **http://localhost:8080** once `frontend` is running.

Containers start in this order, each one waiting until the one before is **healthy**:

1. `mysql`
2. `user-service` and `station-service`
3. `booking-service`
4. `charging-service`
5. `frontend`


| Command                                     | What it does                                                      |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `docker compose ps`                         | status and health of each container                               |
| `docker compose logs -f booking-service`    | follow one service's log                                          |
| `docker compose pull && docker compose up -d` | get the newest images for `TAG` and recreate what changed          |
| `docker compose up -d user-service`         | recreate just one service (e.g. after editing `env/backend.env`)  |
| `docker compose down`                       | stop and remove the containers (data is kept)                     |
| `docker compose down -v`                    | also delete the MySQL volume (fresh start; `init.sql` runs again) |


### Where the settings live

No password or key is stored in any Dockerfile or image.

| What | File | How it gets into the container |
| --- | --- | --- |
| Passwords + JWT secret | `secrets/db_root_password.txt`, `secrets/db_password.txt`, `secrets/jwt_secret.txt` | `secrets:` in Compose. Mounted as files in `/run/secrets/` |
| MySQL settings | `env/mysql.env` | `env_file:` in Compose |
| Backend settings (DB host/user, service URLs, allowed origins) | `env/backend.env` | `env_file:` in Compose |

* MySQL reads its passwords with `MYSQL_ROOT_PASSWORD_FILE` / `MYSQL_PASSWORD_FILE`.
* The Spring services read `/run/secrets/db_password` and `/run/secrets/jwt_secret` with Spring Boot's `configtree` import (see `application.yml`). Secrets never show up in `docker inspect`.

### Networks and volume

| Name | Who is on it | Why |
| --- | --- | --- |
| `chargeway-frontend-net` | frontend + 4 services | nginx forwards `/api/...` to the services |
| `chargeway-backend-net` (internal) | 4 services + MySQL | MySQL is private: no published port, no internet |
| `chargeway-db-data` (volume) | MySQL | keeps the data when containers are recreated |

To open a MySQL shell: `docker exec -it mysql mysql -u chargeway -p` and paste the value from `secrets/db_password.txt`.

---

## Run with Docker

Each part has its own Dockerfile. The images contain **no secrets**. Settings are passed with `--env-file env/...`, and secrets are mounted as files in `/run/secrets/`.


| Image            | Dockerfile                            | Build from folder | Port |
| ---------------- | ------------------------------------- | ----------------- | ---- |
| MySQL            | `database/Dockerfile`                 | `database/`       | 3306 |
| user-service     | `backend/user-service/Dockerfile`     | `backend/`        | 8081 |
| station-service  | `backend/station-service/Dockerfile`  | `backend/`        | 8082 |
| booking-service  | `backend/booking-service/Dockerfile`  | `backend/`        | 8083 |
| charging-service | `backend/charging-service/Dockerfile` | `backend/`        | 8084 |
| frontend (nginx) | `frontend/Dockerfile`                 | `frontend/`       | 80   |


> The 4 services are built from `backend/` (not their own folder), because they all need the shared `common` module and the parent `pom.xml`.

### 1. Build the images

```bash
docker build -t chargeway-mysql    database
docker build -t chargeway-user     -f backend/user-service/Dockerfile     backend
docker build -t chargeway-station  -f backend/station-service/Dockerfile  backend
docker build -t chargeway-booking  -f backend/booking-service/Dockerfile  backend
docker build -t chargeway-charging -f backend/charging-service/Dockerfile backend
docker build -t chargeway-frontend frontend
```

### 2. Create the secrets, networks and volume

```bash
./create-secrets.sh
docker network create chargeway-frontend-net
docker network create --internal chargeway-backend-net
docker volume create chargeway-db-data
```

### 3. Run the containers

**Container names matter.** `env/backend.env` and the frontend look for containers named `mysql`, `user-service`, `station-service`, `booking-service` and `charging-service`.

Plain `docker run` has no `secrets:` option, so each secret file is mounted read-only (`:ro`) into `/run/secrets/`. That is exactly what Compose does for you.

```bash
S="$(pwd)/secrets"

docker run -d --name mysql --network chargeway-backend-net \
  --env-file env/mysql.env \
  -v chargeway-db-data:/var/lib/mysql \
  -v "$S/db_root_password.txt:/run/secrets/db_root_password:ro" \
  -v "$S/db_password.txt:/run/secrets/db_password:ro" \
  chargeway-mysql
# wait until MySQL shows "healthy" in: docker ps
```

Each backend service joins **both** networks. `docker create` makes the container, `docker network connect` adds the second network, then `docker start` runs it:

```bash
docker create --name user-service --network chargeway-frontend-net -p 8081:8081 \
  --env-file env/backend.env \
  -v "$S/db_password.txt:/run/secrets/db_password:ro" \
  -v "$S/jwt_secret.txt:/run/secrets/jwt_secret:ro" \
  chargeway-user
docker network connect chargeway-backend-net user-service
docker start user-service
# wait ~20 s so the demo user is created first (gets id 1)
```

Repeat that block for the other three services, changing the name, port and image:

| `--name` | `-p` | image |
| --- | --- | --- |
| `station-service` | `8082:8082` | `chargeway-station` |
| `booking-service` | `8083:8083` | `chargeway-booking` |
| `charging-service` | `8084:8084` | `chargeway-charging` |

Then the frontend (front network only):

```bash
docker run -d --name frontend --network chargeway-frontend-net -p 8080:80 chargeway-frontend
```

Open **http://localhost:8080**.

* Only the frontend port (`8080:80`) is required. The `-p` for 8081–8084 are just for testing with curl.
* MySQL has no published port. It's only reachable by the services on `chargeway-backend-net`.

### Settings

| Variable | Value | Where it's set |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` / `DB_USERNAME` | `mysql` / `3306` / `chargeway` | `env/backend.env` |
| DB password | random | `secrets/db_password.txt` → `/run/secrets/db_password` |
| JWT secret (**same for all 4**) | random | `secrets/jwt_secret.txt` → `/run/secrets/jwt_secret` |
| `USER_SERVICE_URL`, `STATION_SERVICE_URL`, `BOOKING_SERVICE_URL` | `http://<name>:<port>` | `env/backend.env` |
| `CHARGEWAY_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:8080` | `env/backend.env` |
| `MYSQL_USER`, `MYSQL_ROOT_PASSWORD_FILE`, `MYSQL_PASSWORD_FILE` | `chargeway`, `/run/secrets/...` | `env/mysql.env` |
| MySQL root password | random | `secrets/db_root_password.txt` → `/run/secrets/db_root_password` |
| `JAVA_OPTS` | `-XX:MaxRAMPercentage=75 ...` | backend Dockerfiles (not secret) |
| frontend `*_SERVICE_URL`, `DNS_RESOLVER` | container names, `127.0.0.11` | `frontend/Dockerfile` (not secret) |

### Useful commands

```bash
docker ps                          # status and health of every container
docker logs -f booking-service     # follow one service's log
docker exec -it mysql mysql -u chargeway -p          # open a MySQL shell (password: secrets/db_password.txt)
docker rm -f frontend charging-service booking-service station-service user-service mysql   # stop and remove
```

`database/init.sql` only runs when the MySQL volume is **empty**. To start over with fresh data, remove the volume: `docker volume rm chargeway-db-data`.

---

## Try it out

1. **Find a charger**: filter by plug (CCS/NACS), sort by distance, speed, or price, and click a pin on the map.
2. **Book bay**: pick a vehicle, day, time, and duration. You'll see the estimated cost before you confirm.
3. **My bookings**: press **Start** to begin charging.
4. **Live charging**: the ring fills up live. Charging runs at **30× speed**, so a session finishes in about 1–2 minutes. It stops on its own when the target is reached, or you can press **Stop charging**.
5. Check the 🔔 notifications, the history chart, and the receipts table.

## Look at the data in MySQL

`database/useful-queries.sql` has ready-made queries (users, vehicles, bays, bookings, totals):

```bash
mysql -u chargeway -pchargeway < database/useful-queries.sql          # local MySQL

docker exec -i mysql mysql -t -uchargeway -p"$(cat secrets/db_password.txt)" < database/useful-queries.sql   # Docker
```

Passwords are stored as **BCrypt hashes**, never as plain text.

---

## API reference

All endpoints except login/register and `/health` need the header `Authorization: Bearer <token>`. Errors always come back as `{"message": "..."}`.


| Service  | Method &amp; path                                            | What it does                                         |
| -------- | ------------------------------------------------------------ | ---------------------------------------------------- |
| user     | `POST /api/auth/register`                                    | Create account → returns `{token, user}`             |
| user     | `POST /api/auth/login`                                       | Sign in → returns `{token, user}`                    |
| user     | `GET / PUT /api/users/me`                                    | Read / update your profile                           |
| user     | `GET / POST /api/vehicles`, `DELETE /api/vehicles/{id}`      | Your garage                                          |
| station  | `GET /api/stations?connector=CCS&q=river`                    | List / search stations                               |
| station  | `GET /api/stations/{id}`                                     | One station                                          |
| station  | `PATCH /api/stations/{id}/bays`                              | Hold/release a bay (used by booking-service)         |
| booking  | `GET / POST /api/bookings`                                   | Your bookings / make a booking                       |
| booking  | `POST /api/bookings/{id}/cancel`                             | Cancel (frees the bay)                               |
| booking  | `PATCH /api/bookings/{id}/status`                            | BOOKED→CHARGING→COMPLETED (used by charging-service) |
| charging | `POST /api/sessions/start` `{bookingId}`                     | Start charging                                       |
| charging | `GET /api/sessions/active`                                   | Running session (204 if none)                        |
| charging | `POST /api/sessions/{id}/stop`                               | Stop and save the receipt                            |
| charging | `GET /api/sessions`, `GET /api/sessions/stats`               | History and totals                                   |
| charging | `GET /api/notifications`, `POST /api/notifications/read-all` | Notifications                                        |
| each     | `GET /api/{auth,stations,bookings,sessions}/health`          | Service + database status                            |


Quick test with curl:

```bash
TOKEN=$(curl -s -X POST localhost:8081/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"demo@chargeway.com","password":"Charge@123"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')
curl -s localhost:8082/api/stations -H "Authorization: Bearer $TOKEN"
```

## Settings you can change


| Setting                             | Where                                                  | Default                                       |
| ----------------------------------- | ------------------------------------------------------ | --------------------------------------------- |
| DB host / port / user               | env `DB_HOST`, `DB_PORT`, `DB_USERNAME`                | `localhost`, `3306`, `chargeway`              |
| DB password                         | secret file `db_password`, or env `DB_PASSWORD`        | none in the code (local scripts use `chargeway`) |
| Login token secret (same for all 4) | secret file `jwt_secret`, or env `JWT_SECRET` (32+ characters) | none in the code (local scripts set a dev value) |
| Charging speed-up                   | `chargeway.simulation.speed` in charging-service       | `30`                                          |
| Service ports                       | `server.port` in each `application.yml`                | 8081–8084                                     |


## Project layout

```
chargeway/
├── backend/
│   ├── pom.xml                 parent Maven project (builds everything)
│   ├── common/                 shared: JWT login check, error handling, service-to-service calls, health
│   ├── user-service/           accounts, BCrypt passwords, vehicles
│   ├── station-service/        stations + bay availability (seeded with 6 Detroit stations)
│   ├── booking-service/        bookings, cost estimate, overlap checks
│   └── charging-service/       live session simulation, history, stats, notifications
├── frontend/
│   └── src/
│       ├── pages/              Login, Dashboard, Overview, Stations, Bookings, Charging, Garage, Profile
│       ├── components/         map, charge ring, modals, cards, chart
│       ├── api.js              fetch helper (adds the token, handles errors)
│       └── style.css           the theme
├── database/
│   ├── init.sql                creates the MySQL databases + grants (used by Docker too)
│   ├── local-dev-user.sql      app user for local MySQL only
│   └── useful-queries.sql
├── env/                        non-secret settings: backend.env, mysql.env
├── secrets/                    secret files (git-ignored), made by create-secrets.sh
├── create-secrets.sh           creates the 3 random secret files
├── push-images.sh              builds the 6 images and pushes them to REGISTRY
├── .env.example                template for .env (REGISTRY, TAG) used by compose
├── start-backend.sh / .cmd     one-click start (without Docker)
├── */Dockerfile                 one per service, plus frontend/ and database/
└── docker-compose.yml          pulls the images from the registry and runs everything
```

## Troubleshooting

* **"Cannot reach the server"** on the login page: the user-service isn't running. Check its window/log.
* **`Access denied for user 'chargeway'`**: locally, run `database/local-dev-user.sql` and `database/init.sql`. With Docker, MySQL only takes the passwords from `secrets/` the **first** time its volume is empty. If you changed a secret file afterwards, run `docker compose down -v` (deletes data) and start again.
* **`required variable REGISTRY is missing`**: create `.env` (`cp .env.example .env`) next to `docker-compose.yml` and set `REGISTRY`.
* **`pull access denied` / `manifest unknown`**: run `docker login` on the server, check `REGISTRY` and `TAG` in `.env`, and make sure `./push-images.sh` pushed that tag.
* **`exec format error`**: the image was built for a different CPU. Rebuild with `PLATFORM=linux/amd64 ./push-images.sh` (or `linux/arm64` for Graviton servers).
* **`secret file ... not found`** or **`Could not resolve placeholder 'DB_PASSWORD'`**: the secret files are missing. Run `./create-secrets.sh`.
* **`Communications link failure`**: MySQL isn't running, or it's on a different host or port.
* **Red banner "Could not load data from the … service"**: start that service, then press **Retry**.
* **Port already in use**: another app is using 8081–8084 or 5173. Stop it, or change `server.port`.
* **Start over with fresh data**: drop the 4 `chargeway_*` databases, run `init.sql` again, and restart the services.

* **"The server blocked this request (403)"** (or "Request failed (403)") when you sign in or sign up from a server IP or domain: the services rejected the call as cross-site (CORS). The nginx config in `frontend/` now prevents this, so rebuild and recreate the **frontend** container. If you call the services directly from another site, set `CHARGEWAY_ALLOWED_ORIGINS=http://your-host:port` on the 4 backend containers.

