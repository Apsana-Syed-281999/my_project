-- ChargeWay — MySQL setup (MySQL 8.0+)
-- Run once as an admin user:   mysql -u root -p < database/init.sql
--
-- Each service owns its own database (a common microservice pattern).
-- Tables are created automatically by the services on first start.

CREATE DATABASE IF NOT EXISTS chargeway_users    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS chargeway_stations CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS chargeway_bookings CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS chargeway_charging CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- App login used by all services (change the password for anything beyond local use,
-- and set DB_PASSWORD to match before starting the services).
CREATE USER IF NOT EXISTS 'chargeway'@'localhost' IDENTIFIED BY 'chargeway';
CREATE USER IF NOT EXISTS 'chargeway'@'%'         IDENTIFIED BY 'chargeway';

GRANT ALL PRIVILEGES ON chargeway_users.*    TO 'chargeway'@'localhost', 'chargeway'@'%';
GRANT ALL PRIVILEGES ON chargeway_stations.* TO 'chargeway'@'localhost', 'chargeway'@'%';
GRANT ALL PRIVILEGES ON chargeway_bookings.* TO 'chargeway'@'localhost', 'chargeway'@'%';
GRANT ALL PRIVILEGES ON chargeway_charging.* TO 'chargeway'@'localhost', 'chargeway'@'%';
FLUSH PRIVILEGES;
