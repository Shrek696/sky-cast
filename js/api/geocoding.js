import { requestJSON } from './http.js';

function isSearchResponse(data) {
  return data !== null && typeof data === 'object' && !Array.isArray(data) &&
    !data.error && (data.results === undefined || Array.isArray(data.results));
}

function normalizeResult(result) {
  const { latitude: lat, longitude: lon } = result ?? {};
  const name = typeof result?.name === 'string' ? result.name.trim() : '';
  if (!name || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      !Number.isFinite(lon) || Math.abs(lon) > 180) return null;

  const location = {
    name, lat, lon,
    population: Number.isInteger(result.population) && result.population >= 0 ? result.population : null
  };
  if (typeof result.admin1 === 'string' && result.admin1) location.admin = result.admin1;
  if (typeof result.country === 'string' && result.country) location.country = result.country;
  if (/^[A-Z]{2}$/.test(result.country_code)) location.countryCode = result.country_code;
  if (typeof result.timezone === 'string' && result.timezone) location.timezone = result.timezone;
  return location;
}

/**
 * Find cities or postal codes. Open-Meteo uses exact matching for two characters.
 * @param {string} query
 * @param {{signal?: AbortSignal, language?: string}} [options]
 * @returns {Promise<Location[]>}
 */
export async function searchCities(query, { signal, language = 'en' } = {}) {
  const name = typeof query === 'string' ? query.trim() : '';
  if ([...name].length < 2) return [];
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name, language, count: '10', format: 'json' });
  const data = await requestJSON(url, { signal, validate: isSearchResponse });
  return (data.results ?? []).map(normalizeResult).filter(Boolean);
}
