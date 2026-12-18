import crypto from 'node:crypto';
import { calculateRoadTrip } from '../lib/calculator.js';
import { tripsRepository } from '../models/trips.repository.js';

export const TRIP_STATUSES = ['planned', 'in_progress', 'completed'];
export const ALLOWED_SORT_FIELDS = ['createdAt', 'distanceKm', 'fuelPrice', 'passengers', 'title'];

export const tripValidationSchema = {
  title: { type: 'string', required: true, min: 3, max: 120 },
  origin: { type: 'string', required: true, min: 2, max: 80 },
  destination: { type: 'string', required: true, min: 2, max: 80 },
  distanceKm: { type: 'number', required: true, min: 1, max: 20000 },
  fuelConsumption: { type: 'number', required: true, min: 0.5, max: 100 },
  fuelPrice: { type: 'number', required: true, min: 1, max: 10000 },
  passengers: { type: 'integer', required: true, min: 1, max: 50 },
  tollCosts: { type: 'number', required: false, min: 0, max: 1000000 },
  status: { type: 'enum', required: true, values: TRIP_STATUSES },
  departureDate: { type: 'date', required: false },
};

function createDomainError(message, code, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

function normalizeTripInput(input) {
  return {
    title: String(input.title).trim(),
    origin: String(input.origin).trim(),
    destination: String(input.destination).trim(),
    distanceKm: Number(input.distanceKm),
    fuelConsumption: Number(input.fuelConsumption),
    fuelPrice: Number(input.fuelPrice),
    passengers: Number(input.passengers),
    tollCosts:
      input.tollCosts === undefined || String(input.tollCosts).trim() === ''
        ? 0
        : Number(input.tollCosts),
    status: String(input.status).trim(),
    departureDate:
      input.departureDate && String(input.departureDate).trim()
        ? String(input.departureDate).trim()
        : null,
  };
}

export class TripsService {
  constructor(repo = tripsRepository) {
    this.repo = repo;
  }

  async list(query = {}) {
    const { q = '', status = '', sort = 'createdAt', order = 'desc' } = query;

    if (status && !TRIP_STATUSES.includes(String(status))) {
      throw createDomainError(
        `Invalid status filter. Allowed: ${TRIP_STATUSES.join(', ')}`,
        'ValidationError',
        400
      );
    }

    if (!ALLOWED_SORT_FIELDS.includes(String(sort))) {
      throw createDomainError(
        `Invalid sort field. Allowed: ${ALLOWED_SORT_FIELDS.join(', ')}`,
        'ValidationError',
        400
      );
    }

    if (!['asc', 'desc'].includes(String(order))) {
      throw createDomainError(
        'Invalid order value. Allowed: asc, desc',
        'ValidationError',
        400
      );
    }

    let items = await this.repo.findAll();

    if (String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      items = items.filter((item) =>
        [item.title, item.origin, item.destination].some((v) =>
          String(v ?? '').toLowerCase().includes(needle)
        )
      );
    }

    if (status) {
      items = items.filter((item) => item.status === status);
    }

    const dir = order === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      const av = a[sort];
      const bv = b[sort];
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * dir;
      }
      return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
    });

    return items.map((item) => ({
      ...item,
      estimate: this.calculateForTrip(item),
    }));
  }

  async getById(id) {
    const item = await this.repo.findById(id);
    if (!item) return null;
    return {
      ...item,
      estimate: this.calculateForTrip(item),
    };
  }

  async create(input) {
    const normalized = normalizeTripInput(input);
    const existing = await this.repo.findAll();
    const duplicate = existing.some(
      (item) => item.title.toLowerCase() === normalized.title.toLowerCase()
    );
    if (duplicate) {
      throw createDomainError(
        `Trip with title "${normalized.title}" already exists`,
        'ConflictError',
        409
      );
    }

    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      ...normalized,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.repo.create(record);
    return {
      ...saved,
      estimate: this.calculateForTrip(saved),
    };
  }

  async update(id, input) {
    const current = await this.repo.findById(id);
    if (!current) return null;

    const normalized = normalizeTripInput(input);

    if (current.status === 'completed' && normalized.status === 'planned') {
      throw createDomainError(
        'Completed trip cannot be moved back to planned status',
        'ConflictError',
        409
      );
    }

    const existing = await this.repo.findAll();
    const duplicate = existing.some(
      (item) =>
        item.id !== id && item.title.toLowerCase() === normalized.title.toLowerCase()
    );
    if (duplicate) {
      throw createDomainError(
        `Trip with title "${normalized.title}" already exists`,
        'ConflictError',
        409
      );
    }

    const updated = await this.repo.update(id, {
      ...normalized,
      updatedAt: new Date().toISOString(),
    });

    return {
      ...updated,
      estimate: this.calculateForTrip(updated),
    };
  }

  async remove(id) {
    return this.repo.remove(id);
  }

  calculateForTrip(trip) {
    return calculateRoadTrip({
      distance: trip.distanceKm,
      consumption: trip.fuelConsumption,
      fuelPrice: trip.fuelPrice,
      passengers: trip.passengers,
      tollCosts: trip.tollCosts ?? 0,
    });
  }

  calculateStandalone(query) {
    return calculateRoadTrip({
      distance: query.distance,
      consumption: query.consumption,
      fuelPrice: query.fuelPrice,
      passengers: query.passengers,
      tollCosts: query.tollCosts ?? 0,
    });
  }
}

export const tripsService = new TripsService();
