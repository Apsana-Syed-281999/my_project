-- ChargeWay — app user for LOCAL development only (MySQL on your own computer).
-- Not used by Docker. Docker creates the user from the secret file instead.
--
--   mysql -u root -p < database/local-dev-user.sql
--   mysql -u root -p < database/init.sql
--
-- The password 'chargeway' matches DB_PASSWORD in start-backend.sh / start-backend.cmd.
CREATE USER IF NOT EXISTS 'chargeway'@'localhost' IDENTIFIED BY 'chargeway';
CREATE USER IF NOT EXISTS 'chargeway'@'%'         IDENTIFIED BY 'chargeway';

GRANT ALL PRIVILEGES ON chargeway_users.*    TO 'chargeway'@'localhost';
GRANT ALL PRIVILEGES ON chargeway_stations.* TO 'chargeway'@'localhost';
GRANT ALL PRIVILEGES ON chargeway_bookings.* TO 'chargeway'@'localhost';
GRANT ALL PRIVILEGES ON chargeway_charging.* TO 'chargeway'@'localhost';
