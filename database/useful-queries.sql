-- Handy queries to look at the data while the app runs.

-- Who has signed up? (passwords are stored as BCrypt hashes)
SELECT id, full_name, email, city, created_at FROM chargeway_users.users;

-- Vehicles per user
SELECT u.full_name, v.make, v.model, v.connector_type, v.battery_kwh
FROM chargeway_users.vehicles v JOIN chargeway_users.users u ON u.id = v.user_id;

-- Station availability
SELECT name, connector_type, power_kw, available_bays, total_bays FROM chargeway_stations.stations;

-- Latest bookings
SELECT reference, station_name, vehicle_label, starts_at, duration_minutes, status
FROM chargeway_bookings.bookings ORDER BY created_at DESC LIMIT 20;

-- Charging history with totals
SELECT station_name, energy_kwh, cost, status, started_at FROM chargeway_charging.charging_sessions ORDER BY started_at DESC;
SELECT user_id, COUNT(*) AS sessions, ROUND(SUM(energy_kwh), 1) AS kwh, ROUND(SUM(cost), 2) AS spent
FROM chargeway_charging.charging_sessions WHERE status = 'COMPLETED' GROUP BY user_id;
