import { pool } from '../db/pool.js';

export async function listDrivers() {
  const { rows } = await pool.query(
    `SELECT id, full_name, license_no, created_at
     FROM drivers
     ORDER BY full_name ASC`
  );
  return rows;
}

export async function assignDriverToTrip({ tripId, driverId, role = 'primary' }, client = pool) {
  const { rows } = await client.query(
    `INSERT INTO trip_drivers (trip_id, driver_id, role)
     VALUES ($1, $2, $3)
     RETURNING trip_id, driver_id, role, created_at`,
    [tripId, driverId, role]
  );
  return rows[0];
}
