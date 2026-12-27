import { Router } from 'express';
import { pool } from '../db/pool.js';
import {
  listTrips,
  getTripByIdWithDetails,
} from '../models/trips.repository.js';
import {
  getStopsByTripId,
  createStop,
} from '../models/trip-stops.repository.js';

const router = Router();

function createHttpError(status, message, code = 'BAD_REQUEST') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// GET /api/trips?q=&status=&sort=&order=&page=&limit=
router.get('/trips', async (req, res, next) => {
  try {
    const result = await listTrips({
      q: req.query.q,
      status: req.query.status,
      sort: req.query.sort,
      order: req.query.order,
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/trips/:id (детали + stops + drivers одним JOIN-запросом)
router.get('/trips/:id', async (req, res, next) => {
  try {
    const trip = await getTripByIdWithDetails(req.params.id);
    if (!trip) {
      return next(createHttpError(404, 'Trip not found', 'NOT_FOUND'));
    }
    res.json({ data: trip });
  } catch (err) {
    next(err);
  }
});

// POST /api/trips
router.post('/trips', async (req, res, next) => {
  try {
    const {
      title,
      origin,
      destination,
      distance_km,
      fuel_consumption,
      fuel_price,
      passengers = 1,
      toll_costs = 0,
      status = 'planned',
      departure_date = null,
    } = req.body || {};

    if (!title || !origin || !destination) {
      return next(createHttpError(400, 'title, origin and destination are required', 'VALIDATION_ERROR'));
    }

    const { rows } = await pool.query(
      `INSERT INTO trips (
         title, origin, destination, distance_km, fuel_consumption,
         fuel_price, passengers, toll_costs, status, departure_date
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        title,
        origin,
        destination,
        distance_km,
        fuel_consumption,
        fuel_price,
        passengers,
        toll_costs,
        status,
        departure_date,
      ]
    );

    res.status(201).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/trips/:id
router.put('/trips/:id', async (req, res, next) => {
  try {
    const {
      title,
      origin,
      destination,
      distance_km,
      fuel_consumption,
      fuel_price,
      passengers,
      toll_costs,
      status,
      departure_date,
    } = req.body || {};

    const { rows } = await pool.query(
      `UPDATE trips
       SET title = COALESCE($2, title),
           origin = COALESCE($3, origin),
           destination = COALESCE($4, destination),
           distance_km = COALESCE($5, distance_km),
           fuel_consumption = COALESCE($6, fuel_consumption),
           fuel_price = COALESCE($7, fuel_price),
           passengers = COALESCE($8, passengers),
           toll_costs = COALESCE($9, toll_costs),
           status = COALESCE($10, status),
           departure_date = COALESCE($11, departure_date)
       WHERE id = $1
       RETURNING *`,
      [
        req.params.id,
        title ?? null,
        origin ?? null,
        destination ?? null,
        distance_km ?? null,
        fuel_consumption ?? null,
        fuel_price ?? null,
        passengers ?? null,
        toll_costs ?? null,
        status ?? null,
        departure_date ?? null,
      ]
    );

    if (!rows[0]) {
      return next(createHttpError(404, 'Trip not found', 'NOT_FOUND'));
    }

    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/trips/:id
router.delete('/trips/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM trips WHERE id = $1',
      [req.params.id]
    );

    if (rowCount === 0) {
      return next(createHttpError(404, 'Trip not found', 'NOT_FOUND'));
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// GET /api/trips/:id/stops
router.get('/trips/:id/stops', async (req, res, next) => {
  try {
    const trip = await getTripByIdWithDetails(req.params.id);
    if (!trip) {
      return next(createHttpError(404, 'Trip not found', 'NOT_FOUND'));
    }
    const stops = await getStopsByTripId(req.params.id);
    res.json({ data: stops });
  } catch (err) {
    next(err);
  }
});

// POST /api/trips/:id/stops
router.post('/trips/:id/stops', async (req, res, next) => {
  try {
    const { stop_order, place_name, note = '' } = req.body || {};
    if (!stop_order || !place_name) {
      return next(createHttpError(400, 'stop_order and place_name are required', 'VALIDATION_ERROR'));
    }

    const stop = await createStop({
      tripId: req.params.id,
      stopOrder: stop_order,
      placeName: place_name,
      note,
    });

    res.status(201).json({ data: stop });
  } catch (err) {
    next(err);
  }
});

export default router;
