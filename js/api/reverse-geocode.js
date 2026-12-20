import { requestJSON, SkyCastError } from './http.js';
import { round } from '../core/units.js';

function cityName(properties) {
  const candidate = [properties?.city, properties?.name]
    .find(value => typeof value === 'string' && value.trim());
  return candidate?.trim();
}

/**
 * Label device coordinates with an occasional city-level query to Photon.
 * The request uses rounded coordinates. The returned location retains the input.
 * @param {{lat: number, lon: number}} coordinates
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<Location>}
 */
export async function reverseGeocode({ lat, lon }, { signal } = {}) {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    throw new SkyCastError('invalid-data', 'Invalid coordinates.');
  }
  const roundedLat = round(lat, 2).toFixed(2);
  const roundedLon = round(lon, 2).toFixed(2);
  const fallback = { name: `${roundedLat}, ${roundedLon}`, lat, lon };
  const url = new URL('https://photon.komoot.io/reverse');
  url.search = new URLSearchParams({
    lat: roundedLat, lon: roundedLon, lang: 'en', limit: '1', radius: '20'
  });
  url.searchParams.append('layer', 'city');
  url.searchParams.append('layer', 'locality');

  try {
    const data = await requestJSON(url, {
      signal, retries: 0, timeoutMs: 3500,
      validate: result => result?.type === 'FeatureCollection' && Array.isArray(result.features)
    });
    const properties = data.features[0]?.properties;
    const name = cityName(properties);
    if (!name) return fallback;

    const location = { name, lat, lon };
    const admin = properties.state || properties.county;
    if (typeof admin === 'string' && admin) location.admin = admin;
    if (typeof properties.country === 'string' && properties.country) location.country = properties.country;
    if (/^[A-Z]{2}$/.test(properties.countrycode)) location.countryCode = properties.countrycode;
    return location;
  } catch (error) {
    if (error.code === 'aborted') throw error;
    return fallback;
  }
}
