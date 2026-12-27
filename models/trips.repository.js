import { pool } from '../db/pool.js';

const SORT_WHITELIST = {
  title: 'title',
  origin: 'origin',
  destination: 'destination',
  distance_km: 'distance_km',
  fuel_price: 'fuel_price',
  status: 'status',
  departure_date: 'departure_date',
  created_at: 'created_at',
};

export async function listTrips({ q, status, sort = 'created_at', order = 'desc', page = 1, limit = 10 } = {}) {
  const sortCol = SORT_WHITELIST[sort] || 'created_at';
  const sortDir = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const where = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    where.push(`(title ILIKE $${params.length} OR origin ILIKE $${params.length} OR destination ILIKE $${params.length})`);
  }

  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM trips ${whereSql}`, params);
  const total = countRes.rows[0].total;

  params.push(safeLimit, offset);
  const dataRes = await pool.query(
    `SELECT id, title, origin, destination, distance_km, fuel_consumption, fuel_price,
            passengers, toll_costs, status, departure_date, created_at
     FROM trips
     ${whereSql}
     ORDER BY ${sortCol} ${sortDir}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: dataRes.rows, meta: { page: safePage, limit: safeLimit, total } };
}

export async function getTripByIdWithDetails(id) {
  const { rows } = await pool.query(
    `SELECT
       t.*,
       COALESCE(
         json_agg(DISTINCT jsonb_build_object(
           'id', s.id,
           'stop_order', s.stop_order,
           'place_name', s.place_name,
           'note', s.note
         )) FILTER (WHERE s.id IS NOT NULL),
         '[]'::json
       ) AS stops,
       COALESCE(
         json_agg(DISTINCT jsonb_build_object(
           'id', d.id,
           'full_name', d.full_name,
           'license_no', d.license_no,
           'role', td.role
         )) FILTER (WHERE d.id IS NOT NULL),
         '[]'::json
       ) AS drivers
     FROM trips t
     LEFT JOIN trip_stops s ON s.trip_id = t.id
     LEFT JOIN trip_drivers td ON td.trip_id = t.id
     LEFT JOIN drivers d ON d.id = td.driver_id
     WHERE t.id = $1
     GROUP BY t.id`,
    [id]
  );
  return rows[0] || null;
}
