import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateRoadTrip } from '../lib/calculator.js';

describe('calculateRoadTrip (Variant 6)', () => {
  it('calculates fuel needed, total cost, cost per passenger, and round-trip cost', () => {
    const res = calculateRoadTrip({
      distance: 450,
      consumption: 7.5,
      fuelPrice: 210,
      passengers: 3,
      tollCosts: 1200,
    });

    assert.equal(res.fuelNeeded, 33.75);
    assert.equal(res.totalCost, 8287.5);
    assert.equal(res.costPerPassenger, 2762.5);
    assert.equal(res.roundTripCost, 16575);
  });

  it('defaults tollCosts to 0 when omitted', () => {
    const res = calculateRoadTrip({
      distance: 200,
      consumption: 8,
      fuelPrice: 250,
      passengers: 2,
    });

    assert.equal(res.fuelNeeded, 16);
    assert.equal(res.totalCost, 4000);
    assert.equal(res.costPerPassenger, 2000);
    assert.equal(res.roundTripCost, 8000);
  });

  it('handles a single passenger and rounds decimal outputs to 2 places', () => {
    const res = calculateRoadTrip({
      distance: 133.33,
      consumption: 6.7,
      fuelPrice: 205.5,
      passengers: 1,
      tollCosts: 500,
    });

    assert.equal(res.fuelNeeded, 8.93);
    assert.equal(res.totalCost, 2335.75);
    assert.equal(res.costPerPassenger, 2335.75);
    assert.equal(res.roundTripCost, 4671.51);
  });
});