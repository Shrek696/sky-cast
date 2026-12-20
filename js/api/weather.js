import { requestJSON, SkyCastError } from './http.js';
import { localIsoAt } from '../core/format.js';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const READING_FIELDS = {
  temperatureC: 'temperature_2m',
  feelsLikeC: 'apparent_temperature',
  weatherCode: 'weather_code',
  windSpeedKmh: 'wind_speed_10m',
  windGustsKmh: 'wind_gusts_10m',
  windDirectionDeg: 'wind_direction_10m',
  humidity: 'relative_humidity_2m',
  pressureHpa: 'pressure_msl',
  precipitationMm: 'precipitation',
  precipitationProbability: 'precipitation_probability',
  uvIndex: 'uv_index',
  cloudCover: 'cloud_cover'
};
const DAILY_FIELDS = {
  minC: 'temperature_2m_min',
  maxC: 'temperature_2m_max',
  weatherCode: 'weather_code',
  sunrise: 'sunrise',
  sunset: 'sunset',
  precipitationMm: 'precipitation_sum',
  precipitationProbability: 'precipitation_probability_max',
  uvIndexMax: 'uv_index_max'
};
const READING_PARAMETERS = [...Object.values(READING_FIELDS), 'is_day'];
const DAILY_PARAMETERS = Object.values(DAILY_FIELDS);

function forecastUrl(locations, fields) {
  if (locations.some(location =>
    !Number.isFinite(location?.lat) || Math.abs(location.lat) > 90 ||
    !Number.isFinite(location?.lon) || Math.abs(location.lon) > 180)) {
    throw new SkyCastError('invalid-data', 'Invalid forecast coordinates.');
  }

  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: locations.map(location => location.lat).join(','),
    longitude: locations.map(location => location.lon).join(','),
    timezone: 'auto',
    timeformat: 'unixtime',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
    ...fields
  });
  return url;
}

function isTimestamp(value) {
  return Number.isInteger(value) && value >= -62135596800 && value <= 253402300799;
}

function hasCurrent(data) {
  return typeof data?.timezone === 'string' && data.timezone.trim().length > 0 &&
    Number.isInteger(data.utc_offset_seconds) && Math.abs(data.utc_offset_seconds) < 86400 &&
    isTimestamp(data.current?.time);
}

function hasSeries(section, fields) {
  const times = section?.time;
  if (!Array.isArray(times) || times.length === 0 || !times.every((time, index) =>
    isTimestamp(time) && (index === 0 || time > times[index - 1]))) return false;
  return fields.every(field => section[field] == null ||
    (Array.isArray(section[field]) && section[field].length === times.length));
}

function isForecast(data) {
  return hasCurrent(data) && hasSeries(data.hourly, READING_PARAMETERS) &&
    hasSeries(data.daily, DAILY_PARAMETERS);
}

function numberOrNull(value) {
  return Number.isFinite(value) ? value : null;
}

function percent(value) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function readSolarTime(value, dayStart, location) {
  // Polar events can use either midnight boundary of the API's fixed-offset day.
  if (!isTimestamp(value) || value === 0 || value === dayStart || value === dayStart + 86400) {
    return null;
  }
  return localIsoAt(value * 1000, location);
}

function normalizeDay(daily, index, location) {
  const start = daily.time[index];
  // Aggregation boundaries use the API's fixed offset across DST transitions.
  const day = { date: localIsoAt(start * 1000, { utcOffsetSeconds: location.utcOffsetSeconds }).slice(0, 10) };
  for (const [field, parameter] of Object.entries(DAILY_FIELDS)) {
    const value = daily[parameter]?.[index];
    if (field === 'sunrise' || field === 'sunset') {
      day[field] = readSolarTime(value, start, location);
    } else {
      day[field] = field === 'precipitationProbability' ? percent(value) : numberOrNull(value);
    }
  }
  return day;
}

function dayFlag(value, time, daily) {
  if (value === 1 || value === 0) return value === 1;
  const day = daily.find(entry => entry.date === time.slice(0, 10));
  if (day?.sunrise && day.sunset) return time >= day.sunrise && time < day.sunset;
  return false;
}

function normalizeReading(time, get, location, daily) {
  const reading = { time: localIsoAt(time * 1000, location) };
  for (const [field, parameter] of Object.entries(READING_FIELDS)) {
    reading[field] = numberOrNull(get(parameter));
  }
  reading.humidity = percent(reading.humidity);
  reading.cloudCover = percent(reading.cloudCover);
  reading.precipitationProbability = percent(reading.precipitationProbability);
  reading.isDay = dayFlag(get('is_day'), reading.time, daily);
  return reading;
}

/**
 * Fetch a metric forecast and normalize its times into the forecast city's wall time.
 * @param {Location} location
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<WeatherModel>}
 */
export async function fetchForecast(location, { signal } = {}) {
  const url = forecastUrl([location], {
    current: READING_PARAMETERS.join(','),
    hourly: READING_PARAMETERS.join(','),
    daily: DAILY_PARAMETERS.join(','),
    forecast_days: '7'
  });
  const data = await requestJSON(url, { signal, validate: isForecast });
  const fetchedAt = Date.now();
  const forecastLocation = { ...location, timezone: data.timezone, utcOffsetSeconds: data.utc_offset_seconds };
  const currentTime = localIsoAt(data.current.time * 1000, forecastLocation);
  const daily = data.daily.time
    .map((_, index) => normalizeDay(data.daily, index, forecastLocation))
    .filter(day => day.date >= currentTime.slice(0, 10))
    .slice(0, 7);
  const current = normalizeReading(data.current.time, key => data.current[key], forecastLocation, daily);

  // Find the latest hourly instant at or before the current observation, including repeated DST hours.
  const afterCurrent = data.hourly.time.findIndex(time => time > data.current.time);
  const start = afterCurrent === -1 ? data.hourly.time.length - 1 : Math.max(0, afterCurrent - 1);
  const hourly = data.hourly.time.slice(start, start + 24).map((time, offset) =>
    normalizeReading(time, key => data.hourly[key]?.[start + offset], forecastLocation, daily));
  return { location: forecastLocation, current, hourly, daily, fetchedAt };
}

/**
 * Fetch the favorites' current conditions in one request, in input order.
 * @param {Location[]} locations
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<Array<{location: Location, temperatureC: number|null, weatherCode: number|null, isDay: boolean}>>}
 */
export async function fetchFavoriteWeather(locations, { signal } = {}) {
  if (locations.length === 0) return [];
  const url = forecastUrl(locations, { current: 'temperature_2m,weather_code,is_day' });
  const data = await requestJSON(url, {
    signal,
    validate: result => Array.isArray(result)
      ? result.length === locations.length && result.every(hasCurrent)
      : locations.length === 1 && hasCurrent(result)
  });
  const forecasts = Array.isArray(data) ? data : [data];
  return forecasts.map(({ current }, index) => ({
    location: locations[index],
    temperatureC: numberOrNull(current.temperature_2m),
    weatherCode: numberOrNull(current.weather_code),
    isDay: current.is_day === 1
  }));
}
