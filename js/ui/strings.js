/** @module ui/strings
 * User-facing copy and the pure formatting helpers that build it. No DOM access.
 */
import { round, temperature } from '../core/units.js';

const MISSING = '\u2014';
const MINUTE_MS = 60000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;

/** Well-known cities offered on the welcome panel. The first one is the first-run example. */
export const POPULAR_CITIES = Object.freeze([
  Object.freeze({ name: 'Stockholm', lat: 59.3293, lon: 18.0686, timezone: 'Europe/Stockholm', admin: 'Stockholm', country: 'Sweden', countryCode: 'SE' }),
  Object.freeze({ name: 'London', lat: 51.5085, lon: -0.1257, timezone: 'Europe/London', admin: 'England', country: 'United Kingdom', countryCode: 'GB' }),
  Object.freeze({ name: 'New York', lat: 40.7143, lon: -74.006, timezone: 'America/New_York', admin: 'New York', country: 'United States', countryCode: 'US' }),
  Object.freeze({ name: 'Tokyo', lat: 35.6895, lon: 139.6917, timezone: 'Asia/Tokyo', admin: 'Tokyo', country: 'Japan', countryCode: 'JP' }),
  Object.freeze({ name: 'Sydney', lat: -33.8678, lon: 151.2073, timezone: 'Australia/Sydney', admin: 'New South Wales', country: 'Australia', countryCode: 'AU' }),
  Object.freeze({ name: 'Cape Town', lat: -33.9258, lon: 18.4232, timezone: 'Africa/Johannesburg', admin: 'Western Cape', country: 'South Africa', countryCode: 'ZA' })
]);

/** The forecast shown on first run, before any location has been chosen. */
export const EXAMPLE_LOCATION = POPULAR_CITIES[0];

/** Static interface copy. */
export const TEXT = Object.freeze({
  missing: MISSING,
  searchLabel: 'Search for a city',
  searchPlaceholder: 'Search for a city',
  searchClear: 'Clear search',
  searchHint: 'Type at least 2 characters.',
  searchLoading: 'Searching\u2026',
  searchRecent: 'Recent',
  searchRecentLabel: 'Recent cities',
  searchResultsLabel: 'City suggestions',
  searchRetry: 'Search failed. Select to try again.',
  welcomeTitle: 'Choose a location',
  welcomeLead: 'Welcome to SkyCast. Start with a city below.',
  welcomeLocate: 'Use my location',
  welcomeLocating: 'Finding you\u2026',
  welcomeExplain: 'With your permission, Open-Meteo gets your coordinates and Photon gets a rounded location.',
  welcomePopular: 'Popular cities',
  exampleChip: 'Example city',
  staleChip: 'Saved forecast',
  favorite: 'Favorite',
  refresh: 'Refresh forecast',
  refreshing: 'Refreshing\u2026',
  high: 'High',
  low: 'Low',
  feelsLike: 'Feels like',
  retry: 'Try again',
  hourlyTitle: 'Next 24 hours',
  hourlyRegion: 'Hourly forecast, scrollable',
  now: 'Now',
  dailyTitle: '7-day forecast',
  chartTitle: 'Hourly trends',
  chartMetric: 'Chart metric',
  detailsTitle: 'Weather details',
  favoritesTitle: 'Favorites',
  favoritesEmpty: 'Star a city to see its weather here.',
  settingsTitle: 'Settings',
  settingsClose: 'Close settings',
  unitsLabel: 'Temperature units',
  settingsUnits: 'Units',
  settingsTheme: 'Theme',
  settingsMotion: 'Animations',
  settingsMotionHint: 'Auto follows your device\u2019s reduced-motion setting.',
  aboutTitle: 'About',
  aboutData: 'Weather data by',
  aboutPlaces: 'Place names for your location by',
  aboutPrivacy: 'Settings, favorites and your last city stay on this device. SkyCast has no accounts and no tracking.',
  locateConfirmTitle: 'Use your location?',
  locateConfirmBody: 'SkyCast sends coordinates to Open-Meteo for weather and a rounded position to Photon for a place name. Your last location is saved on this device.',
  locateConfirm: 'Continue',
  locateCancel: 'Not now',
  crashed: 'Something went wrong. Reload the page if SkyCast stops responding.',
  startFailed: 'SkyCast could not start. Please reload the page.',
  renderFailed: 'Part of the page could not be displayed.',
  storageFailed: 'Your settings could not be saved on this device.',
  favoritesFull: 'You can keep up to 12 favorites. Remove one to add another.',
  favoritesFailed: 'Could not load the temperatures for your favorites.',
  offlineNoData: 'You\u2019re offline and there is no saved forecast for this place.'
});

/** Option lists for the settings controls and the chart selector. */
export const OPTIONS = Object.freeze({
  units: [
    { value: 'metric', text: 'Metric', detail: '\u00b0C, km/h' },
    { value: 'imperial', text: 'Imperial', detail: '\u00b0F, mph' }
  ],
  headerUnits: [
    { value: 'metric', text: '\u00b0C' },
    { value: 'imperial', text: '\u00b0F' }
  ],
  theme: [
    { value: 'system', text: 'System' },
    { value: 'light', text: 'Light' },
    { value: 'dark', text: 'Dark' }
  ],
  animations: [
    { value: 'auto', text: 'Auto' },
    { value: 'off', text: 'Off' }
  ],
  metrics: [
    { value: 'temperature', text: 'Temp' },
    { value: 'precipitation', text: 'Rain' },
    { value: 'wind', text: 'Wind' },
    { value: 'humidity', text: 'Humidity' }
  ]
});

/**
 * Format a Celsius value for the selected unit system, rounded, with a degree sign.
 * @param {number|null} celsius
 * @param {'metric'|'imperial'} units
 * @returns {string}
 */
export function formatTemperature(celsius, units) {
  const value = round(temperature(celsius, units));
  return value === null ? MISSING : `${value}\u00b0`;
}

/**
 * Format a 0-100 percentage.
 * @param {number|null} value
 * @returns {string}
 */
export function formatPercent(value) {
  const rounded = round(value);
  return rounded === null ? MISSING : `${rounded}%`;
}

/**
 * Describe how long ago a forecast was fetched.
 * @param {number} fetchedAt Epoch milliseconds.
 * @param {number} now Epoch milliseconds.
 * @returns {string}
 */
export function formatAge(fetchedAt, now) {
  const minutes = Math.max(0, Math.floor((now - fetchedAt) / MINUTE_MS));
  if (minutes < 1) return 'just now';
  if (minutes < HOUR_MINUTES) return `${minutes} min ago`;
  const hours = Math.floor(minutes / HOUR_MINUTES);
  if (hours < DAY_HOURS) return `${hours} h ago`;
  return `${Math.floor(hours / DAY_HOURS)} d ago`;
}

/**
 * Describe coordinates when no place name is known.
 * @param {number} lat
 * @param {number} lon
 * @returns {string}
 */
export function coordinatesLabel(lat, lon) {
  const latitude = `${Math.abs(lat).toFixed(2)}\u00b0 ${lat >= 0 ? 'N' : 'S'}`;
  const longitude = `${Math.abs(lon).toFixed(2)}\u00b0 ${lon >= 0 ? 'E' : 'W'}`;
  return `${latitude}, ${longitude}`;
}

/**
 * Build the secondary line for a place: region and country, without repeating the name.
 * @param {{name: string, admin?: string, country?: string}} location
 * @returns {string}
 */
export function locationSubtitle(location) {
  const parts = [location?.admin, location?.country].filter(part => part && part !== location.name);
  return parts.join(', ');
}

/**
 * Turn an error code into a calm, actionable sentence.
 * @param {string} code ErrorCode or 'offline'.
 * @param {{retryAfter?: number, context?: 'forecast'|'location'|'search'}} [details]
 * @returns {string}
 */
export function errorMessage(code, { retryAfter, context = 'forecast' } = {}) {
  switch (code) {
    case 'denied':
      return 'Location access is blocked. Allow it in your browser\u2019s site settings, or search for a city instead.';
    case 'unavailable':
      return 'Your position could not be determined. Search for a city instead.';
    case 'unsupported':
      return 'This browser cannot share your location. Search for a city instead.';
    case 'insecure':
      return 'Location needs a secure (HTTPS) connection. Search for a city instead.';
    case 'timeout':
      return context === 'location'
        ? 'Finding your location took too long. Try again or search for a city.'
        : 'The request took too long. Check your connection and try again.';
    case 'rate-limit':
      return Number.isFinite(retryAfter) && retryAfter > 0
        ? `Too many requests right now. Try again in ${Math.ceil(retryAfter)} seconds.`
        : 'Too many requests right now. Try again in a moment.';
    case 'http':
      return 'The weather service had a problem. Try again shortly.';
    case 'invalid-data':
      return 'The weather service sent something unexpected. Try again shortly.';
    case 'offline':
      return TEXT.offlineNoData;
    default:
      return 'Could not reach the weather service. Check your connection and try again.';
  }
}

/**
 * Describe the banner for the current app state, or null when none is needed.
 * @param {{offline: boolean, weather: object|null, error: {code: string, retryAfter?: number}|null}} state
 * @param {number} now Epoch milliseconds.
 * @returns {{message: string, tone: 'warning', actionLabel?: string}|null}
 */
export function describeBanner({ offline, weather, error }, now) {
  if (offline) {
    return {
      tone: 'warning',
      message: weather
        ? `You\u2019re offline. Showing the forecast saved ${formatAge(weather.fetchedAt, now)}.`
        : 'You\u2019re offline.'
    };
  }
  if (error && weather) {
    return {
      tone: 'warning',
      message: `Could not refresh. Showing the forecast from ${formatAge(weather.fetchedAt, now)}.`,
      actionLabel: TEXT.retry
    };
  }
  return null;
}
