/** @module ui/controller
 * Application effects: forecast loading with cancellation and caching, location selection,
 * the geolocation flow, favorites, settings and connectivity. It owns no DOM; it reads and
 * writes the store and talks to the user through the feedback controller.
 */
import { fetchFavoriteWeather, fetchForecast } from '../api/weather.js';
import { getPosition } from '../api/geolocation.js';
import { reverseGeocode } from '../api/reverse-geocode.js';
import { locationKey, readForecast, saveForecast } from '../core/storage.js';
import { describeWeather } from '../core/wmo.js';
import { EXAMPLE_LOCATION, TEXT, coordinatesLabel, errorMessage, formatTemperature } from './strings.js';

/** Maximum saved favorites and recent cities, per the architecture contract. */
export const MAX_FAVORITES = 12;
export const MAX_RECENT = 5;
const FORECAST_TTL_MS = 600000;

/**
 * @param {unknown} error
 * @returns {boolean} True when the failure was a deliberate cancellation.
 */
function isAbort(error) {
  return error?.code === 'aborted' || error?.name === 'AbortError';
}

/**
 * Reduce an error to the small, serialisable shape kept in the store.
 * @param {any} error
 * @returns {{code: string, retryAfter?: number}}
 */
export function toErrorInfo(error) {
  const info = { code: typeof error?.code === 'string' ? error.code : 'network' };
  if (Number.isFinite(error?.retryAfter)) info.retryAfter = error.retryAfter;
  return info;
}

/**
 * Keep only the Location fields, dropping anything else a source object carries.
 * @param {object} source
 * @returns {object}
 */
export function toLocation(source) {
  const location = { name: source.name, lat: source.lat, lon: source.lon };
  for (const field of ['timezone', 'utcOffsetSeconds', 'admin', 'country', 'countryCode', 'population']) {
    if (source[field] !== undefined && source[field] !== null) location[field] = source[field];
  }
  return location;
}

/**
 * Add a city to the front of the recent list, without duplicates, within the cap.
 * @param {object[]} recent
 * @param {object} location
 * @returns {object[]}
 */
export function withRecent(recent, location) {
  const key = locationKey(location);
  return [toLocation(location), ...recent.filter(item => locationKey(item) !== key)].slice(0, MAX_RECENT);
}

/**
 * Create the controller.
 * @param {{store: {getState: Function, setState: Function}, feedback: {announce: Function, toast: Function, confirm: Function}}} deps
 * @returns {{start: () => void, selectLocation: (location: object) => void, refresh: () => void, locate: (options?: {opener?: HTMLElement, explained?: boolean}) => Promise<boolean|undefined>, toggleFavorite: (location: object) => void, removeFavorite: (location: object) => void, updateSettings: (patch: object) => void, setOffline: (offline: boolean) => void, revalidate: () => void, activeLocation: () => object, reportSaveFailure: () => void}}
 */
export function createController({ store, feedback }) {
  let forecastRequest = null;
  let forecastGeneration = 0;
  let favoritesRequest = null;
  let favoritesGeneration = 0;
  let locateRequest = null;
  let locateGeneration = 0;
  let storageWarned = false;

  /** The location being shown: the saved one, or the first-run example. */
  function activeLocation() {
    return store.getState().lastLocation ?? EXAMPLE_LOCATION;
  }

  /** Tell the user, once, what the forecast looks like now. */
  function announceForecast(model) {
    const { current, location } = model;
    const weather = describeWeather(current.weatherCode, current.isDay);
    const units = store.getState().settings.units;
    feedback.announce(`${location.name}: ${formatTemperature(current.temperatureC, units)}, ${weather.label}.`);
  }

  /** Handle a failed forecast request for the current generation. */
  function failForecast(error) {
    const info = toErrorInfo(error);
    const { weather } = store.getState();
    if (weather) {
      store.setState({ status: 'ready', stale: true, refreshing: false, error: info });
      feedback.toast(`Could not refresh. ${errorMessage(info.code, info)}`, { tone: 'error' });
    } else {
      store.setState({ status: 'error', refreshing: false, error: info });
      feedback.announce(errorMessage(info.code, info));
    }
  }

  /**
   * Load a forecast: cache first, then the network when needed.
   * @param {object} location
   * @param {{force?: boolean, announce?: boolean}} [options] force bypasses the cache and the offline shortcut.
   */
  async function loadForecast(location, { force = false, announce = false } = {}) {
    forecastRequest?.abort();
    forecastRequest = new AbortController();
    const { signal } = forecastRequest;
    forecastGeneration += 1;
    const generation = forecastGeneration;

    const key = locationKey(location);
    const shown = store.getState().weather;
    const sameLocation = Boolean(shown) && locationKey(shown.location) === key;
    const cached = force ? null : readForecast(location);

    if (cached) {
      store.setState({ weather: cached.model, status: 'ready', stale: cached.stale, error: null, refreshing: false });
      if (!cached.stale) {
        if (announce) announceForecast(cached.model);
        return;
      }
    } else if (!sameLocation) {
      store.setState({ weather: null, status: 'loading', stale: false, error: null, refreshing: false });
    }

    if (store.getState().offline && !force) {
      if (store.getState().weather) store.setState({ refreshing: false });
      else store.setState({ status: 'error', error: { code: 'offline' }, refreshing: false });
      return;
    }

    store.setState({ refreshing: true });
    try {
      const model = await fetchForecast(location, { signal });
      if (generation !== forecastGeneration) return;
      saveForecast(model);
      store.setState({ weather: model, status: 'ready', stale: false, refreshing: false, error: null });
      if (announce) announceForecast(model);
    } catch (error) {
      if (generation !== forecastGeneration || isAbort(error)) return;
      failForecast(error);
    }
  }

  /** Load the current temperatures of all favorites in one request. */
  async function loadFavorites() {
    favoritesRequest?.abort();
    favoritesRequest = new AbortController();
    const { signal } = favoritesRequest;
    favoritesGeneration += 1;
    const generation = favoritesGeneration;
    const { favorites } = store.getState();

    if (favorites.length === 0 || store.getState().offline) {
      store.setState({ favoriteWeather: {}, favoritesLoading: false });
      return;
    }
    store.setState({ favoritesLoading: true });
    try {
      const rows = await fetchFavoriteWeather(favorites, { signal });
      if (generation !== favoritesGeneration) return;
      const favoriteWeather = {};
      const retained = new Set(store.getState().favorites.map(locationKey));
      for (const row of rows) {
        const key = locationKey(row.location);
        if (retained.has(key)) favoriteWeather[key] = row;
      }
      store.setState({ favoriteWeather, favoritesLoading: false });
    } catch (error) {
      if (generation !== favoritesGeneration || isAbort(error)) return;
      store.setState({ favoritesLoading: false });
      feedback.toast(TEXT.favoritesFailed, { tone: 'error' });
    }
  }

  /** Make a location the active one and load its forecast. */
  function selectLocation(location) {
    locateGeneration += 1;
    locateRequest?.abort();
    const chosen = toLocation(location);
    const { recent } = store.getState();
    store.setState({ locating: false, lastLocation: chosen, recent: withRecent(recent, chosen), locateMessage: '' });
    loadForecast(chosen, { announce: true });
  }

  /** Explicit refresh: bypass the cache and try the network even if the browser claims to be offline. */
  function refresh() {
    loadForecast(activeLocation(), { force: true, announce: true });
    loadFavorites();
  }

  /** Quietly refresh expired or failed data when connectivity or visibility returns. */
  function revalidate() {
    const state = store.getState();
    if (state.offline || state.refreshing) return;
    const expired = state.weather && Date.now() - state.weather.fetchedAt > FORECAST_TTL_MS;
    if (state.stale || expired || (state.status === 'error' && !state.weather)) {
      loadForecast(activeLocation(), { force: true });
    }
  }

  /** Update connectivity and revalidate when it returns. */
  function setOffline(offline) {
    if (store.getState().offline === offline) return;
    store.setState({ offline });
    feedback.announce(offline ? 'You are offline.' : 'Back online.');
    if (!offline) {
      revalidate();
      if (Object.keys(store.getState().favoriteWeather).length < store.getState().favorites.length) loadFavorites();
    }
  }

  /** True when the browser already granted location access, so no explanation is needed. */
  async function permissionGranted() {
    try {
      const status = await navigator.permissions?.query({ name: 'geolocation' });
      return status?.state === 'granted';
    } catch {
      return false;
    }
  }

  /** Report a failed location attempt with guidance. */
  function failLocate(error) {
    const message = errorMessage(error?.code, { context: 'location' });
    store.setState({ locating: false, locateMessage: message });
    feedback.toast(message, { tone: 'error', durationMs: 9000 });
  }

  /**
   * The geolocation flow. It explains first, then asks the browser, then names the place.
   * @param {{opener?: HTMLElement, explained?: boolean}} [options] `explained` skips the dialog when the caller already explained.
   */
  async function locate({ opener, explained = false } = {}) {
    if (store.getState().locating) return;
    const generation = ++locateGeneration;
    if (!explained && !(await permissionGranted())) {
      if (generation !== locateGeneration) return;
      const agreed = await feedback.confirm({
        title: TEXT.locateConfirmTitle,
        body: TEXT.locateConfirmBody,
        confirmLabel: TEXT.locateConfirm,
        cancelLabel: TEXT.locateCancel,
        opener
      });
      if (!agreed) return;
    }
    if (generation !== locateGeneration) return;
    locateRequest?.abort();
    locateRequest = new AbortController();
    const { signal } = locateRequest;
    store.setState({ locating: true, locateMessage: '' });
    feedback.announce(TEXT.welcomeLocating);

    try {
      const position = await getPosition();
      if (generation !== locateGeneration) return;
      const place = await reverseGeocode(position, { signal }).catch(error => {
        if (isAbort(error)) throw error;
        return { name: coordinatesLabel(position.lat, position.lon), lat: position.lat, lon: position.lon };
      });
      if (generation !== locateGeneration) return;
      selectLocation({ ...place, lat: position.lat, lon: position.lon });
      return true;
    } catch (error) {
      if (generation !== locateGeneration || isAbort(error)) return;
      failLocate(error);
    }
  }

  /** Warn once if preferences cannot be persisted. */
  function reportSaveFailure() {
    if (storageWarned) return;
    storageWarned = true;
    feedback.toast(TEXT.storageFailed, { tone: 'error' });
  }

  /** Add or remove a favorite. */
  function toggleFavorite(location) {
    const { favorites } = store.getState();
    const key = locationKey(location);
    if (favorites.some(item => locationKey(item) === key)) {
      removeFavorite(location);
      return;
    }
    if (favorites.length >= MAX_FAVORITES) {
      feedback.toast(TEXT.favoritesFull, { tone: 'error' });
      return;
    }
    store.setState({ favorites: [...favorites, toLocation(location)] });
    feedback.toast(`Added ${location.name} to favorites.`);
    loadFavorites();
  }

  /** Remove a favorite without a network request. */
  function removeFavorite(location) {
    const key = locationKey(location);
    const { favorites, favoriteWeather } = store.getState();
    const remaining = favorites.filter(item => locationKey(item) !== key);
    const kept = { ...favoriteWeather };
    delete kept[key];
    store.setState({ favorites: remaining, favoriteWeather: kept });
    feedback.toast(`Removed ${location.name} from favorites.`);
  }

  /** Merge a settings patch. No network request is made. */
  function updateSettings(patch) {
    const { settings } = store.getState();
    store.setState({ settings: { ...settings, ...patch } });
  }

  /** Load the restored or example forecast, and the favorites' temperatures. */
  function start() {
    loadForecast(activeLocation());
    if (store.getState().favorites.length > 0 && !store.getState().offline) loadFavorites();
  }

  return {
    start,
    selectLocation,
    refresh,
    locate,
    toggleFavorite,
    removeFavorite,
    updateSettings,
    setOffline,
    revalidate,
    activeLocation,
    reportSaveFailure
  };
}
