import { tripsService } from '../services/trips.service.js';

function parseCalcQuery(query) {
  const keys = ['distance', 'consumption', 'fuelPrice', 'passengers'];
  const hasAny = keys.some((k) => query[k] !== undefined && String(query[k]).trim() !== '');
  if (!hasAny) return { hasAny: false, values: {}, result: null, errors: null };

  const values = {
    distance: String(query.distance ?? '').trim(),
    consumption: String(query.consumption ?? '').trim(),
    fuelPrice: String(query.fuelPrice ?? '').trim(),
    passengers: String(query.passengers ?? '').trim(),
    tollCosts: String(query.tollCosts ?? '0').trim(),
  };

  const errors = {};
  const d = Number(values.distance);
  const c = Number(values.consumption);
  const p = Number(values.fuelPrice);
  const pax = Number(values.passengers);
  const toll = values.tollCosts === '' ? 0 : Number(values.tollCosts);

  if (!values.distance || Number.isNaN(d) || d <= 0) errors.distance = 'Distance must be > 0';
  if (!values.consumption || Number.isNaN(c) || c <= 0) errors.consumption = 'Consumption must be > 0';
  if (!values.fuelPrice || Number.isNaN(p) || p <= 0) errors.fuelPrice = 'Fuel price must be > 0';
  if (!values.passengers || !Number.isInteger(pax) || pax < 1) errors.passengers = 'Passengers must be integer >= 1';
  if (Number.isNaN(toll) || toll < 0) errors.tollCosts = 'Toll costs must be >= 0';

  if (Object.keys(errors).length > 0) {
    return { hasAny: true, values, result: null, errors };
  }

  const result = tripsService.calculateStandalone({
    distance: d,
    consumption: c,
    fuelPrice: p,
    passengers: pax,
    tollCosts: toll,
  });

  return { hasAny: true, values, result, errors: null };
}

export function calculatorPage(req, res) {
  const { hasAny, values, result, errors } = parseCalcQuery(req.query);
  const status = hasAny && errors ? 400 : 200;
  res.status(status).render('calculator', {
    title: 'Road-Trip Cost Calculator',
    values,
    result,
    errors,
  });
}

export function calculateApi(req, res) {
  const { hasAny, result, errors } = parseCalcQuery(req.query);
  if (!hasAny || errors) {
    return res.status(400).json({
      error: 'ValidationError',
      message: 'Provide valid distance, consumption, fuelPrice, and passengers query parameters',
      details: errors || {
        distance: 'required',
        consumption: 'required',
        fuelPrice: 'required',
        passengers: 'required',
      },
    });
  }
  res.status(200).json(result);
}
