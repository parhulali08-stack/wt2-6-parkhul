const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

export async function getCityWeather(city = 'Astana') {
  const normalized = String(city || 'Astana').trim();
  if (!normalized) {
    const err = new Error('city query parameter is required');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const key = normalized.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, cached: true };
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(normalized)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(5000) });
  if (!geoRes.ok) {
    const err = new Error('Failed to reach geocoding service');
    err.status = 502;
    err.code = 'UPSTREAM_ERROR';
    throw err;
  }

  const geoJson = await geoRes.json();
  const place = geoJson?.results?.[0];
  if (!place) {
    const err = new Error('City not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,wind_speed_10m,weather_code`;
  const weatherRes = await fetch(weatherUrl, { signal: AbortSignal.timeout(5000) });
  if (!weatherRes.ok) {
    const err = new Error('Failed to reach weather service');
    err.status = 502;
    err.code = 'UPSTREAM_ERROR';
    throw err;
  }

  const weatherJson = await weatherRes.json();
  const current = weatherJson?.current || {};

  const data = {
    city: place.name,
    country: place.country || '',
    temperature_c: current.temperature_2m ?? null,
    wind_speed_kmh: current.wind_speed_10m ?? null,
    weather_code: current.weather_code ?? null,
  };

  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return { ...data, cached: false };
}
