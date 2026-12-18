import {
  tripsService,
  TRIP_STATUSES,
  ALLOWED_SORT_FIELDS,
} from '../services/trips.service.js';

const MSG_MAP = {
  created: 'Trip created successfully.',
  updated: 'Trip updated successfully.',
  deleted: 'Trip deleted successfully.',
};

function renderListMeta(query) {
  return {
    filters: {
      q: String(query.q ?? ''),
      status: String(query.status ?? ''),
      sort: String(query.sort ?? 'createdAt'),
      order: String(query.order ?? 'desc'),
    },
    statuses: TRIP_STATUSES,
    sortFields: ALLOWED_SORT_FIELDS,
    message: MSG_MAP[query.msg] ?? null,
  };
}

export async function listPage(req, res) {
  const trips = await tripsService.list(req.query);
  res.render('trips/list', {
    title: 'Trips — Travel Planner',
    trips,
    ...renderListMeta(req.query),
  });
}

export function newPage(req, res) {
  res.render('trips/form', {
    title: 'New Trip — Travel Planner',
    mode: 'create',
    action: '/trips',
    formData: { status: 'planned', passengers: 1, tollCosts: 0 },
    errors: {},
    statuses: TRIP_STATUSES,
  });
}

export function showPage(req, res) {
  res.render('trips/show', {
    title: `${req.item.title} — Travel Planner`,
    trip: req.item,
    message: MSG_MAP[req.query.msg] ?? null,
  });
}

export function editPage(req, res) {
  res.render('trips/form', {
    title: `Edit ${req.item.title} — Travel Planner`,
    mode: 'edit',
    action: `/trips/${req.item.id}`,
    formData: req.item,
    errors: {},
    statuses: TRIP_STATUSES,
  });
}

export async function createAction(req, res) {
  req.validationView = {
    template: 'trips/form',
    data: {
      title: 'New Trip — Travel Planner',
      mode: 'create',
      action: '/trips',
      statuses: TRIP_STATUSES,
    },
  };
  const created = await tripsService.create(req.body);
  res.redirect(303, `/trips/${created.id}?msg=created`);
}

export async function updateAction(req, res) {
  req.validationView = {
    template: 'trips/form',
    data: {
      title: `Edit ${req.item.title} — Travel Planner`,
      mode: 'edit',
      action: `/trips/${req.item.id}`,
      statuses: TRIP_STATUSES,
    },
  };
  const updated = await tripsService.update(req.item.id, req.body);
  res.redirect(303, `/trips/${updated.id}?msg=updated`);
}

export async function deleteAction(req, res) {
  await tripsService.remove(req.item.id);
  res.redirect(303, '/trips?msg=deleted');
}

export async function listApi(req, res) {
  const trips = await tripsService.list(req.query);
  res.status(200).json(trips);
}

export function getOneApi(req, res) {
  res.status(200).json(req.item);
}
