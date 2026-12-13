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
mysql -u root -p < database/init.sql
```

This creates the 4 databases and an app user called `chargeway` (password `chargeway`). The **tables are created automatically** when each service starts. You don't need to write any SQL.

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

## Run with Docker

Each part has its own Dockerfile. Default settings are set as `ENV` in each Dockerfile, and you can change any of them with `-e NAME=value` when you run the container.

| Image | Dockerfile | Build from folder | Port |
|---|---|---|---|
| MySQL | `database/Dockerfile` | `database/` | 3306 |
| user-service | `backend/user-service/Dockerfile` | `backend/` | 8081 |
| station-service | `backend/station-service/Dockerfile` | `backend/` | 8082 |
| booking-service | `backend/booking-service/Dockerfile` | `backend/` | 8083 |
| charging-service | `backend/charging-service/Dockerfile` | `backend/` | 8084 |
| frontend (nginx) | `frontend/Dockerfile` | `frontend/` | 80 |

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

### 2. Create a network and a volume

```bash
docker network create chargeway-net
docker volume create chargeway-mysql-data
```

### 3. Run the containers

**Container names matter.** The default `ENV` values look for containers named `mysql`, `user-service`, `station-service`, `booking-service` and `charging-service`.

```bash
docker run -d --name mysql            --network chargeway-net -v chargeway-mysql-data:/var/lib/mysql -p 3307:3306 chargeway-mysql
# wait until MySQL shows "healthy" in: docker ps

docker run -d --name user-service     --network chargeway-net -p 8081:8081 chargeway-user
# wait ~20 s so the demo user is created first (gets id 1)
docker run -d --name station-service  --network chargeway-net -p 8082:8082 chargeway-station
docker run -d --name booking-service  --network chargeway-net -p 8083:8083 chargeway-booking
docker run -d --name charging-service --network chargeway-net -p 8084:8084 chargeway-charging
docker run -d --name frontend         --network chargeway-net -p 8080:80   chargeway-frontend
```

Open **http://localhost:8080**.

- Only the frontend port (`8080:80`) is required. The `-p` for 8081–8084 and MySQL are just for testing with curl or a MySQL client.
- MySQL is published on **3307** here, so it doesn't clash with a MySQL already running on your computer.

### Default environment variables

| Variable | Default | Used by |
|---|---|---|
| `DB_HOST` / `DB_PORT` | `mysql` / `3306` | all 4 services |
| `DB_USERNAME` / `DB_PASSWORD` | `chargeway` / `chargeway` | all 4 services |
| `JWT_SECRET` | dev value, **must be the same in all 4** | all 4 services |
| `USER_SERVICE_URL`, `STATION_SERVICE_URL` | `http://user-service:8081`, `http://station-service:8082` | booking-service, frontend |
| `BOOKING_SERVICE_URL` | `http://booking-service:8083` | charging-service, frontend |
| `CHARGING_SERVICE_URL` | `http://charging-service:8084` | frontend |
| `JAVA_OPTS` | `-XX:MaxRAMPercentage=75 ...` | all 4 services |
| `MYSQL_ROOT_PASSWORD` | `root` | MySQL |

> ⚠️ The passwords and `JWT_SECRET` above are for local development only. Before you share or deploy this, pass real values with `-e`, or with a secrets store. Don't hard-code them.

### Useful commands

```bash
docker ps                          # status and health of every container
docker logs -f booking-service     # follow one service's log
docker exec -it mysql mysql -uchargeway -pchargeway   # open a MySQL shell
docker rm -f frontend charging-service booking-service station-service user-service mysql   # stop and remove
```

`database/init.sql` only runs when the MySQL volume is **empty**. To start over with fresh data, remove the volume: `docker volume rm chargeway-mysql-data`.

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
mysql -u chargeway -pchargeway < database/useful-queries.sql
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
| DB host / port / user / password    | env `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` | `localhost`, `3306`, `chargeway`, `chargeway` |
| Login token secret (same for all 4) | env `JWT_SECRET` (32+ characters)                      | dev value in `application.yml`                |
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
│   ├── init.sql                creates the MySQL databases + user
│   └── useful-queries.sql
├── start-backend.sh / .cmd     one-click start (without Docker)
└── */Dockerfile                 one per service, plus frontend/ and database/
```

## Troubleshooting

* **"Cannot reach the server"** on the login page: the user-service isn't running. Check its window/log.
* **`Access denied for user 'chargeway'`**: run `database/init.sql`, or set `DB_USERNAME`/`DB_PASSWORD`.
* **`Communications link failure`**: MySQL isn't running, or it's on a different host or port.
* **Red banner "Could not load data from the … service"**: start that service, then press **Retry**.
* **Port already in use**: another app is using 8081–8084 or 5173. Stop it, or change `server.port`.
* **Start over with fresh data**: drop the 4 `chargeway_*` databases, run `init.sql` again, and restart the services.

