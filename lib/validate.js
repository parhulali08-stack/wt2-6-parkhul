function parseRequiredNumber(rawValue, { min, max, integer = false, fieldLabel }) {
  if (rawValue === undefined || rawValue === null) {
    return { error: `${fieldLabel} is required` };
  }

  const str = String(rawValue).trim();
  if (str === '') {
    return { error: `${fieldLabel} is required` };
  }

  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { error: `${fieldLabel} must be a valid number` };
  }

  if (integer && !Number.isInteger(num)) {
    return { error: `${fieldLabel} must be a whole number` };
  }

  if (min !== undefined && num < min) {
    return { error: `${fieldLabel} must be at least ${min}` };
  }

  if (max !== undefined && num > max) {
    return { error: `${fieldLabel} must be at most ${max}` };
  }

  return { value: num };
}

function parseOptionalNonNegativeNumber(rawValue, { min = 0, max, fieldLabel }) {
  if (rawValue === undefined || rawValue === null) {
    return { value: 0 };
  }

  const str = String(rawValue).trim();
  if (str === '') {
    return { value: 0 };
  }

  const num = Number(str);
  if (!Number.isFinite(num)) {
    return { error: `${fieldLabel} must be a valid number` };
  }

  if (num < min) {
    return { error: `${fieldLabel} must be at least ${min}` };
  }

  if (max !== undefined && num > max) {
    return { error: `${fieldLabel} must be at most ${max}` };
  }

  return { value: num };
}

export function validateRoadTripInput(raw = {}) {
  const values = {
    distance: raw.distance ?? '',
    consumption: raw.consumption ?? '',
    fuelPrice: raw.fuelPrice ?? '',
    passengers: raw.passengers ?? '',
    tollCosts: raw.tollCosts ?? '',
  };

  const errors = {};

  const distanceRes = parseRequiredNumber(values.distance, {
    min: 0.1,
    max: 100000,
    fieldLabel: 'Distance (km)',
  });
  if (distanceRes.error) errors.distance = distanceRes.error;

  const consumptionRes = parseRequiredNumber(values.consumption, {
    min: 0.1,
    max: 200,
    fieldLabel: 'Fuel consumption (L/100 km)',
  });
  if (consumptionRes.error) errors.consumption = consumptionRes.error;

  const fuelPriceRes = parseRequiredNumber(values.fuelPrice, {
    min: 1,
    max: 10000,
    fieldLabel: 'Fuel price (KZT/L)',
  });
  if (fuelPriceRes.error) errors.fuelPrice = fuelPriceRes.error;

  const passengersRes = parseRequiredNumber(values.passengers, {
    min: 1,
    max: 100,
    integer: true,
    fieldLabel: 'Passengers',
  });
  if (passengersRes.error) errors.passengers = passengersRes.error;

  const tollRes = parseOptionalNonNegativeNumber(values.tollCosts, {
    min: 0,
    max: 1000000,
    fieldLabel: 'Toll costs (KZT)',
  });
  if (tollRes.error) errors.tollCosts = tollRes.error;

  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      values,
      errors,
    };
  }

  return {
    ok: true,
    values: {
      distance: distanceRes.value,
      consumption: consumptionRes.value,
      fuelPrice: fuelPriceRes.value,
      passengers: passengersRes.value,
      tollCosts: tollRes.value,
    },
    errors: {},
  };
}