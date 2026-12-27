import { pool } from '../db/pool.js';

export async function getStopsByTripId(tripId) {
  const { rows } = await pool.query(
    `SELECT id, trip_id, stop_order, place_name, note, created_at
     FROM trip_stops
     WHERE trip_id = $1
     ORDER BY stop_order ASC`,
    [tripId]
  );
  return rows;
}

export async function createStop({ tripId, stopOrder, placeName, note = '' }) {
  const { rows } = await pool.query(
    `INSERT INTO trip_stops (trip_id, stop_order, place_name, note)
     VALUES ($1, $2, $3, $4)
     RETURNING id, trip_id, stop_order, place_name, note, created_at`,
    [tripId, stopOrder, placeName, note]
  );
  return rows[0];
}
