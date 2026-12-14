# ---------------------------------------------------------------------------
# ChargeWay · MySQL 8  (port 3306)
# Build from the database/ folder:
#   docker build -t chargeway-mysql .
#
# init.sql runs automatically the FIRST time the container starts with an
# empty data volume. It creates the 4 databases and gives the app user access.
# ---------------------------------------------------------------------------
FROM mysql:8.4

# ---- Settings ----
# No passwords are stored in this image. At run time the official MySQL image reads:
#   MYSQL_ROOT_PASSWORD_FILE  -> root password        (secret file)
#   MYSQL_USER                -> app user "chargeway"  (creates it)
#   MYSQL_PASSWORD_FILE       -> app user's password   (secret file)
# These come from env/mysql.env and the "secrets:" in docker-compose.yml.
ENV TZ=UTC

COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 3306

# Keep data by mounting a volume at /var/lib/mysql when you run the container.
VOLUME /var/lib/mysql

# Reads the root password from the secret file, so it is never written here.
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=10 \
  CMD mysqladmin ping -h 127.0.0.1 -uroot -p"$(cat "$MYSQL_ROOT_PASSWORD_FILE")" --silent || exit 1
