/** @module main
 * Bootstrap: restore preferences, build the views, wire the store to the DOM, and start.
 */
import { solarModelAt } from './ui/solar.js';
import { deriveScene } from './core/scene-model.js';
import { loadPreferences, locationKey, savePreferences } from './core/storage.js';
import { createStore } from './core/store.js';
import { createController } from './ui/controller.js';
import { createFeedback } from './ui/feedback.js';
import { EXAMPLE_LOCATION, TEXT, describeBanner } from './ui/strings.js';

const CLOCK_INTERVAL_MS = 30000;
const CRASH_TOAST_INTERVAL_MS = 10000;
const MOUNT_IDS = [
  'sky', 'search', 'locate', 'units', 'open-settings', 'welcome', 'current', 'favorites',
  'hourly', 'daily', 'chart', 'details', 'settings', 'banner', 'status', 'toast'
];

/**
 * Find every mount point the shell must provide.
 * @param {Document} doc
 * @returns {Record<string, HTMLElement>}
 */
function collectMounts(doc) {
  const mounts = {};
  for (const id of MOUNT_IDS) {
    const node = doc.getElementById(id);
    if (!node) throw new Error(`Missing #${id}`);
    mounts[id] = node;
  }
  return mounts;
}

/**
 * Build the initial store state from saved preferences.
 * @param {object} preferences
 * @returns {object}
 */
function initialState({ settings, favorites, lastLocation, recent }) {
  return {
    settings,
    favorites,
    lastLocation,
    recent,
    weather: null,
    status: 'idle',
    stale: false,
    offline: navigator.onLine === false,
    error: null,
    refreshing: false,
    favoriteWeather: {},
    favoritesLoading: false,
    locating: false,
    locateMessage: ''
  };
}

/**
 * Resolve the effective colour theme.
 * @param {'system'|'light'|'dark'} theme
 * @param {MediaQueryList} darkQuery
 * @returns {'light'|'dark'}
 */
function resolveTheme(theme, darkQuery) {
  if (theme === 'system') return darkQuery.matches ? 'dark' : 'light';
  return theme;
}

/**
 * Apply theme, unit system and motion preference to the document element.
 * @param {HTMLElement} root
 * @param {object} settings
 * @param {MediaQueryList} darkQuery
 */
function applyAppearance(root, settings, darkQuery) {
  root.setAttribute('data-theme', resolveTheme(settings.theme, darkQuery));
  root.setAttribute('data-units', settings.units);
  root.setAttribute('data-motion', settings.animations);
}

/**
 * Show a toast when something unexpected throws, at most once per interval.
 * @param {{toast: Function}} feedback
 */
function installErrorBoundary(feedback) {
  let lastShown = 0;
  /** Report a crash unless one was reported very recently. */
  function report() {
    const now = Date.now();
    if (now - lastShown < CRASH_TOAST_INTERVAL_MS) return;
    lastShown = now;
    feedback.toast(TEXT.crashed, { tone: 'error' });
  }
  window.addEventListener('error', event => {
    if (typeof event.message === 'string' && event.message.startsWith('ResizeObserver loop')) return;
    report();
  });
  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    if (reason?.code === 'aborted' || reason?.name === 'AbortError') {
      event.preventDefault();
      return;
    }
    report();
  });
}

/**
 * Wire everything together once the shell is ready.
 * @returns {Promise<void>}
 */
async function start() {
  const mounts = collectMounts(document);
  const root = document.documentElement;
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const store = createStore(initialState(loadPreferences()));
  const feedback = createFeedback({ status: mounts.status, toast: mounts.toast, banner: mounts.banner });
  installErrorBoundary(feedback);
  const controller = createController({ store, feedback });
  window.addEventListener('online', () => controller.setOffline(false));
  window.addEventListener('offline', () => controller.setOffline(true));
  controller.start();
  const {
    createCurrentView, createDailyView, createDetailsView, createFavoritesView,
    createChartView, createHourlyView, createSearch, createSettingsDialog,
    createUnitsToggle, createWelcomeView
  } = await import('./ui/dashboard.js');
  let scene = null;
  const sceneOverride = new URLSearchParams(window.location.search).get('scene');
  let sceneLocked = false;
  let sceneRequested = false;
  let sceneSignature = '';

  /** Choose a location from search, the welcome panel or a favorite, then land on the hero. */
  function chooseLocation(location) {
    controller.selectLocation(location);
    views.current.focusHeading();
  }

  /** Return focus to the result only when the original control still owns it or became hidden. */
  async function locate(opener, explained = false) {
    const selected = await controller.locate({ opener, explained });
    if (selected && (document.activeElement === opener || document.activeElement === document.body)) {
      views.current.focusHeading();
    }
  }

  const views = {
    search: createSearch(mounts.search, { onSelect: chooseLocation, announce: feedback.announce }),
    units: createUnitsToggle(mounts.units, { onChange: units => controller.updateSettings({ units }) }),
    settings: createSettingsDialog(mounts.settings, { onChange: controller.updateSettings }),
    welcome: createWelcomeView(mounts.welcome, {
      onLocate: opener => locate(opener, true),
      onSelectCity: chooseLocation
    }),
    current: createCurrentView(mounts.current, {
      onToggleFavorite: () => controller.toggleFavorite(currentPlace()),
      onRefresh: controller.refresh
    }),
    favorites: createFavoritesView(mounts.favorites, {
      onSelect: chooseLocation,
      onRemove: controller.removeFavorite
    }),
    hourly: createHourlyView(mounts.hourly),
    daily: createDailyView(mounts.daily),
    chart: createChartView(mounts.chart),
    details: createDetailsView(mounts.details)
  };

  /** The place the hero is showing, preferring the resolved forecast location. */
  function currentPlace() {
    const { weather } = store.getState();
    const active = controller.activeLocation();
    return weather && locationKey(weather.location) === locationKey(active) ? weather.location : active;
  }

  /** Run one render step, reporting a failure once without breaking the others. */
  function guarded(step) {
    try {
      step();
    } catch {
      feedback.toast(TEXT.renderFailed, { tone: 'error' });
    }
  }

  /** Push the weather-derived scene to the scenery, skipping unchanged descriptors. */
  function renderScene(state) {
    if (!sceneRequested && (state.weather || sceneOverride)) {
      sceneRequested = true;
      loadScene();
      return;
    }
    if (!scene || sceneLocked || !state.weather) return;
    const descriptor = deriveScene(solarModelAt(state.weather, Date.now()));
    const signature = JSON.stringify(descriptor);
    if (signature === sceneSignature) return;
    sceneSignature = signature;
    scene.setScene(descriptor);
  }

  /** Apply the motion preference to the scenery. */
  function renderMotion(settings) {
    scene?.setReducedMotion(settings.animations === 'off' || motionQuery.matches);
  }

  /** Show the offline or refresh-failed banner derived from state. */
  function renderBanner(state) {
    const banner = describeBanner(state, Date.now());
    feedback.setBanner(banner && { ...banner, onAction: controller.refresh });
  }

  /** Reflect the locating state on the header button. */
  function renderLocateButton(locating) {
    mounts.locate.setAttribute('aria-busy', String(locating));
    mounts.locate.toggleAttribute('data-busy', locating);
  }

  /** Render the views affected by the difference between two states. */
  function render(next, prev) {
    const changed = (...keys) => !prev || keys.some(key => next[key] !== prev[key]);
    const now = Date.now();
    const units = next.settings.units;
    const active = next.lastLocation ?? EXAMPLE_LOCATION;
    const activeKey = locationKey(active);
    const data = { status: next.status, model: next.weather, units, now };

    if (changed('settings')) {
      guarded(() => applyAppearance(root, next.settings, darkQuery));
      guarded(() => renderMotion(next.settings));
      guarded(() => views.settings.update(next.settings));
      guarded(() => views.units.update(units));
    }
    if (changed('recent')) guarded(() => views.search.setRecent(next.recent));
    if (changed('lastLocation', 'locating', 'locateMessage')) {
      guarded(() => views.welcome.update({
        visible: !next.lastLocation,
        locating: next.locating,
        message: next.locateMessage
      }));
    }
    if (changed('locating')) guarded(() => renderLocateButton(next.locating));
    if (changed('weather', 'status', 'error', 'lastLocation', 'favorites', 'refreshing', 'stale', 'settings')) {
      guarded(() => views.current.update({
        location: active,
        model: next.weather,
        status: next.status,
        error: next.error,
        units,
        isFavorite: next.favorites.some(item => locationKey(item) === activeKey),
        isExample: !next.lastLocation,
        stale: next.stale,
        refreshing: next.refreshing,
        now
      }));
    }
    if (changed('weather', 'status', 'settings')) {
      guarded(() => views.hourly.update(data));
      guarded(() => views.daily.update(data));
      guarded(() => views.chart.update(data));
      guarded(() => views.details.update(data));
    }
    if (changed('favorites', 'favoriteWeather', 'favoritesLoading', 'lastLocation', 'settings')) {
      guarded(() => views.favorites.update({
        favorites: next.favorites,
        activeKey,
        weather: next.favoriteWeather,
        loading: next.favoritesLoading,
        units
      }));
    }
    if (changed('weather')) guarded(() => renderScene(next));
    if (changed('offline', 'weather', 'error')) guarded(() => renderBanner(next));
  }

  /** Persist preferences when any of them changes. */
  function persist(next, prev) {
    const keys = ['settings', 'favorites', 'lastLocation', 'recent'];
    if (!keys.some(key => next[key] !== prev[key])) return;
    const { settings, favorites, lastLocation, recent } = next;
    if (!savePreferences({ settings, favorites, lastLocation, recent })) controller.reportSaveFailure();
  }

  /** Per-interval refresh of clock-driven text and the phase of the day. */
  function tickClock() {
    const state = store.getState();
    if (document.hidden) return;
    if (state.weather && !state.stale && !state.error) controller.revalidate();
    const now = Date.now();
    views.current.tick(now);
    if (state.weather) guarded(() => views.details.tick(state.weather, now));
    guarded(() => renderScene(state));
    guarded(() => renderBanner(state));
  }

  store.subscribe((next, prev) => {
    render(next, prev);
    persist(next, prev);
  });
  mounts.locate.addEventListener('click', () => locate(mounts.locate));
  mounts['open-settings'].addEventListener('click', () => views.settings.open(mounts['open-settings']));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      controller.revalidate();
      tickClock();
    }
  });
  darkQuery.addEventListener('change', () => applyAppearance(root, store.getState().settings, darkQuery));
  motionQuery.addEventListener('change', () => renderMotion(store.getState().settings));
  setInterval(tickClock, CLOCK_INTERVAL_MS);

  render(store.getState(), null);

  /** Download the illustration once we know which conditions to display. */
  async function loadScene() {
    try {
      const [{ createSceneManager }, presets] = await Promise.all([
        import('./scenes/scene-manager.js'),
        sceneOverride ? import('./scenes/presets.js') : null
      ]);
      sceneLocked = !!presets && Object.hasOwn(presets.PRESETS, sceneOverride);
      scene = createSceneManager(mounts.sky);
      const state = store.getState();
      renderMotion(state.settings);
      if (sceneLocked) scene.setScene(presets.PRESETS[sceneOverride]);
      else renderScene(state);
    } catch {
      // The static sky and the forecast remain usable if a scene module is unavailable.
      scene?.destroy();
      scene = null;
      mounts.sky.replaceChildren();
    }
  }
}

start().catch(() => {
  document.body.textContent = TEXT.startFailed;
});
