import { localIsoAt } from './format.js';
import { round } from './units.js';

const PREFERENCES_KEY = 'skycast:preferences:v1';
const FORECASTS_KEY = 'skycast:forecasts:v1';
const VERSION = 1;
const FORECAST_LIMIT = 12;
const FORECAST_TTL = 600000;
const HOUR_MS = 3600000;
const DAY_MS = 86400000;
const DEFAULT_SETTINGS = { units: 'metric', theme: 'system', animations: 'auto' };
const READING_NUMBERS = [
  'temperatureC', 'feelsLikeC', 'weatherCode', 'windSpeedKmh', 'windGustsKmh',
  'windDirectionDeg', 'pressureHpa', 'precipitationMm', 'uvIndex'
];
const DAILY_NUMBERS = ['minC', 'maxC', 'weatherCode', 'precipitationMm', 'uvIndexMax'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/;

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getDocument(key) {
  try {
    const data = JSON.parse(globalThis.localStorage.getItem(key));
    return isRecord(data) && data.version === VERSION ? data : null;
  } catch {
    return null;
  }
}

function setDocument(key, data) {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify({ version: VERSION, ...data }));
    return true;
  } catch {
    return false;
  }
}

function hasCoordinates(location) {
  return Number.isFinite(location?.lat) && Math.abs(location.lat) <= 90 &&
    Number.isFinite(location?.lon) && Math.abs(location.lon) <= 180;
}

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isUtcOffset(value) {
  return Number.isInteger(value) && Math.abs(value) < 86400;
}

function normalizeLocation(value) {
  if (!isRecord(value) || !hasCoordinates(value) || !hasText(value.name)) return null;

  const location = { name: value.name.trim(), lat: value.lat, lon: value.lon };
  for (const key of ['timezone', 'admin', 'country']) {
    if (hasText(value[key])) location[key] = value[key].trim();
  }
  if (typeof value.countryCode === 'string' && /^[A-Z]{2}$/.test(value.countryCode)) {
    location.countryCode = value.countryCode;
  }
  if (value.population === null || (Number.isSafeInteger(value.population) && value.population >= 0)) {
    location.population = value.population;
  }
  if (isUtcOffset(value.utcOffsetSeconds)) location.utcOffsetSeconds = value.utcOffsetSeconds;
  return location;
}

/** Return the cache or favorites key for valid coordinates, rounded to two decimals. */
export function locationKey(location) {
  if (!hasCoordinates(location)) return '';
  return `${round(location.lat, 2).toFixed(2)},${round(location.lon, 2).toFixed(2)}`;
}

function normalizeList(list, limit) {
  if (!Array.isArray(list)) return [];
  const locations = new Map();
  for (const value of list) {
    const location = normalizeLocation(value);
    if (!location) continue;
    const key = locationKey(location);
    if (!locations.has(key)) locations.set(key, location);
    if (locations.size === limit) break;
  }
  return [...locations.values()];
}

function normalizePreferences(value) {
  const settings = { ...DEFAULT_SETTINGS };
  if (value?.settings?.units === 'imperial') settings.units = 'imperial';
  if (['light', 'dark'].includes(value?.settings?.theme)) settings.theme = value.settings.theme;
  if (value?.settings?.animations === 'off') settings.animations = 'off';
  return {
    settings,
    favorites: normalizeList(value?.favorites, 12),
    lastLocation: normalizeLocation(value?.lastLocation),
    recent: normalizeList(value?.recent, 5)
  };
}

/** Load versioned, validated preferences with fresh defaults for missing fields. */
export function loadPreferences() {
  return normalizePreferences(getDocument(PREFERENCES_KEY));
}

/** Validate and persist user preferences. Return false when storage is unavailable. */
export function savePreferences(preferences) {
  return setDocument(PREFERENCES_KEY, normalizePreferences(preferences));
}

function validDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validTime(value) {
  return typeof value === 'string' && ISO_TIME.test(value) && validDate(value.slice(0, 10));
}

function nullableNumbers(record, fields) {
  return fields.every(key => record[key] === null || Number.isFinite(record[key]));
}

function isPercent(value) {
  return value === null || (Number.isFinite(value) && value >= 0 && value <= 100);
}

function isReading(value) {
  return isRecord(value) && validTime(value.time) && typeof value.isDay === 'boolean' &&
    nullableNumbers(value, READING_NUMBERS) && isPercent(value.humidity) &&
    isPercent(value.cloudCover) && isPercent(value.precipitationProbability);
}

function isDay(value) {
  return isRecord(value) && validDate(value.date) && nullableNumbers(value, DAILY_NUMBERS) &&
    isPercent(value.precipitationProbability) && [value.sunrise, value.sunset].every(
      time => time === null || validTime(time)
    );
}

function isForecastLocation(location) {
  const normalized = normalizeLocation(location);
  return normalized !== null && hasText(normalized.timezone) && isUtcOffset(normalized.utcOffsetSeconds) &&
    ['admin', 'country', 'countryCode', 'population'].every(
      key => location[key] === undefined || normalized[key] !== undefined
    );
}

function hasHourlyCoverage({ current, hourly, location }) {
  const wallTime = Date.parse(`${current.time}Z`);
  const fixedOffset = location.utcOffsetSeconds * 1000;
  const estimate = wallTime - fixedOffset;

  // The cache keeps wall times. Try the offsets around the observation to resolve a DST fold.
  return [estimate, estimate - DAY_MS, estimate + DAY_MS].some(probe => {
    const probeWallTime = Date.parse(`${localIsoAt(probe, location)}Z`);
    const currentInstant = probe + wallTime - probeWallTime;
    if (localIsoAt(currentInstant, location) !== current.time) return false;
    const hourStart = Math.floor((currentInstant + fixedOffset) / HOUR_MS) * HOUR_MS - fixedOffset;
    return hourly.every((reading, index) =>
      reading.time === localIsoAt(hourStart + index * HOUR_MS, location));
  });
}

function hasDailyCoverage({ current, daily }) {
  const today = Date.parse(`${current.time.slice(0, 10)}T00:00:00Z`);
  return daily.every(({ date }, index) => Date.parse(`${date}T00:00:00Z`) === today + index * DAY_MS);
}

function isForecast(model) {
  return isRecord(model) && isForecastLocation(model.location) &&
    Number.isSafeInteger(model.fetchedAt) && model.fetchedAt >= 0 &&
    isReading(model.current) &&
    Array.isArray(model.hourly) && model.hourly.length === 24 && Array.from(model.hourly).every(isReading) &&
    Array.isArray(model.daily) && model.daily.length === 7 && Array.from(model.daily).every(isDay) &&
    hasHourlyCoverage(model) && hasDailyCoverage(model);
}

function readEntries() {
  const entries = getDocument(FORECASTS_KEY)?.entries;
  return isRecord(entries) ? entries : {};
}

function isForecastEntry(key, model) {
  return isForecast(model) && key === locationKey(model.location);
}

/**
 * Read a validated forecast and whether it is stale at the supplied time.
 * @param {Location} location
 * @param {number} [nowMs]
 * @returns {{ model: WeatherModel, stale: boolean }|null}
 */
export function readForecast(location, nowMs = Date.now()) {
  const key = locationKey(location);
  const model = key && readEntries()[key];
  if (!isForecastEntry(key, model)) return null;
  const age = nowMs - model.fetchedAt;
  return { model, stale: age < 0 || age >= FORECAST_TTL };
}

/** Persist a validated forecast and retain the twelve newest entries. */
export function saveForecast(model) {
  if (!isForecast(model)) return false;
  const key = locationKey(model.location);
  const entries = new Map(Object.entries(readEntries()).filter(([entryKey, entry]) =>
    isForecastEntry(entryKey, entry)));
  if ((entries.get(key)?.fetchedAt ?? -1) <= model.fetchedAt) entries.set(key, model);
  const newest = [...entries]
    .sort(([, a], [, b]) => b.fetchedAt - a.fetchedAt)
    .slice(0, FORECAST_LIMIT);
  return setDocument(FORECASTS_KEY, { entries: Object.fromEntries(newest) });
}
