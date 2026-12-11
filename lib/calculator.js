function roundTo(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateRoadTrip({
  distance,
  consumption,
  fuelPrice,
  passengers,
  tollCosts = 0,
}) {
  const fuelNeededRaw = (distance / 100) * consumption;
  const totalCostRaw = fuelNeededRaw * fuelPrice + tollCosts;
  const costPerPassengerRaw = totalCostRaw / passengers;
  const roundTripCostRaw = totalCostRaw * 2;

  return {
    fuelNeeded: roundTo(fuelNeededRaw, 2),
    totalCost: roundTo(totalCostRaw, 2),
    costPerPassenger: roundTo(costPerPassengerRaw, 2),
    roundTripCost: roundTo(roundTripCostRaw, 2),
  };
}