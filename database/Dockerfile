# ---------------------------------------------------------------------------
# ChargeWay · MySQL 8  (port 3306)
# Build from the database/ folder:
#   docker build -t chargeway-mysql .
#
# init.sql runs automatically the FIRST time the container starts with an
# empty data volume. It creates the 4 databases and the 'chargeway' user.
# ---------------------------------------------------------------------------
FROM mysql:8.4

# ---- Default settings (override with: docker run -e NAME=value ...) ----
# The services log in with DB_USERNAME/DB_PASSWORD = chargeway/chargeway (created by init.sql).
ENV MYSQL_ROOT_PASSWORD=root \
    TZ=UTC

COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 3306

# Keep data by mounting a volume at /var/lib/mysql when you run the container.
VOLUME /var/lib/mysql

HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=10 \
  CMD mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD" --silent || exit 1
