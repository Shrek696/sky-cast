/** @module ui/current
 * The left-aligned hero over the sky: place and local time, temperature, condition,
 * high/low, feels-like, freshness, and the favorite and refresh actions.
 */
import { formatDate, formatTime, localIsoAt } from '../core/format.js';
import { describeWeather } from '../core/wmo.js';
import { button, el, icon, setIcon, skeleton } from './dom.js';
import { TEXT, errorMessage, formatAge, formatTemperature, locationSubtitle } from './strings.js';

/**
 * Create the hero view.
 * @param {HTMLElement} mount The #current section.
 * @param {{onToggleFavorite: () => void, onRefresh: () => void}} hooks
 * @returns {{update: (state: object) => void, tick: (now: number) => void, focusHeading: () => void, destroy: () => void}}
 */
export function createCurrentView(mount, { onToggleFavorite, onRefresh }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let last = null;

  const city = el('h2', { className: 'sc-hero__city', attrs: { tabindex: '-1' } });
  const region = el('span', { className: 'sc-hero__region' });
  const time = el('span', { className: 'sc-hero__time' });
  const favorite = button({
    className: 'sc-icon-button sc-hero__action',
    label: TEXT.favorite,
    iconName: 'star',
    attrs: { 'aria-pressed': 'false', title: TEXT.favorite },
    onClick: () => onToggleFavorite(),
    signal
  });
  const refresh = button({
    className: 'sc-icon-button sc-hero__action sc-hero__refresh',
    label: TEXT.refresh,
    iconName: 'refresh',
    attrs: { title: TEXT.refresh },
    onClick: () => {
      if (refresh.getAttribute('aria-busy') !== 'true') onRefresh();
    },
    signal
  });
  const favoriteIcon = favorite.querySelector('svg');

  const temp = el('p', { className: 'sc-hero__temp' });
  const conditionIcon = icon('cloud', 'sc-hero__icon');
  const conditionText = el('span', { className: 'sc-hero__label' });
  const metaValues = {
    high: el('span', { className: 'sc-hero__meta-value' }),
    low: el('span', { className: 'sc-hero__meta-value' }),
    feels: el('span', { className: 'sc-hero__meta-value' })
  };
  const meta = el('ul', { className: 'sc-hero__meta', children: [
    metaItem(TEXT.high, metaValues.high),
    metaItem(TEXT.low, metaValues.low),
    metaItem(TEXT.feelsLike, metaValues.feels)
  ] });
  const updated = el('span', { className: 'sc-hero__updated' });
  const chips = el('span', { className: 'sc-hero__chips' });

  const readout = el('div', { className: 'sc-hero__body', children: [
    el('div', { className: 'sc-hero__reading', children: [
      temp,
      el('p', { className: 'sc-hero__condition', children: [conditionIcon, conditionText] })
    ] }),
    meta,
    el('p', { className: 'sc-hero__status', children: [updated, chips] })
  ] });
  const loading = el('div', { className: 'sc-hero__body sc-hero__body--loading', attrs: { 'aria-hidden': 'true' }, children: [
    skeleton('sc-hero__skeleton-temp'),
    skeleton('sc-hero__skeleton-line'),
    skeleton('sc-hero__skeleton-meta')
  ] });
  const errorText = el('p', { className: 'sc-hero__error-text' });
  const errorPanel = el('div', { className: 'sc-hero__error', children: [
    errorText,
    button({ className: 'sc-button sc-button--primary', text: TEXT.retry, onClick: () => onRefresh(), signal })
  ] });

  const root = el('div', { className: 'sc-hero', children: [
    el('div', { className: 'sc-hero__head', children: [
      el('div', { className: 'sc-hero__place', children: [
        city,
        el('p', { className: 'sc-hero__sub', children: [region, time] })
      ] }),
      el('div', { className: 'sc-hero__actions', children: [favorite, refresh] })
    ] }),
    readout,
    loading,
    errorPanel
  ] });
  mount.replaceChildren(root);

  /** Build a labelled meta entry. */
  function metaItem(label, value) {
    return el('li', { className: 'sc-hero__meta-item', children: [
      el('span', { className: 'sc-hero__meta-label', text: label }),
      value
    ] });
  }

  /** Refresh the elements that depend on the clock. */
  function paintClock(now) {
    if (!last) return;
    const { model, stale, isExample } = last;
    if (model) {
      const iso = localIsoAt(now, model.location);
      time.textContent = `${formatDate(iso)} \u00b7 ${formatTime(iso)}`;
      updated.textContent = `Updated ${formatAge(model.fetchedAt, now)}`;
    } else {
      time.textContent = '';
      updated.textContent = '';
    }
    chips.replaceChildren(
      ...[isExample ? TEXT.exampleChip : null, stale && model ? TEXT.staleChip : null]
        .filter(Boolean)
        .map(text => el('span', { className: 'sc-chip sc-hero__chip', text }))
    );
  }

  /** Fill the readout from a loaded model. */
  function paintReading(model, units) {
    const { current } = model;
    const today = model.daily[0];
    const weather = describeWeather(current.weatherCode, current.isDay);
    temp.textContent = formatTemperature(current.temperatureC, units);
    setIcon(conditionIcon, weather.icon);
    conditionText.textContent = weather.label;
    metaValues.high.textContent = formatTemperature(today?.maxC ?? null, units);
    metaValues.low.textContent = formatTemperature(today?.minC ?? null, units);
    metaValues.feels.textContent = formatTemperature(current.feelsLikeC, units);
  }

  return {
    /**
     * Render the hero for the given state.
     * @param {{location: object, model: object|null, status: string, error: object|null, units: string, isFavorite: boolean, isExample: boolean, stale: boolean, refreshing: boolean, now: number}} state
     */
    update(state) {
      last = state;
      const { location, model, status, error, units, isFavorite, refreshing } = state;
      const place = model?.location ?? location;
      city.textContent = place.name;
      region.textContent = locationSubtitle(place);
      favorite.setAttribute('aria-pressed', String(isFavorite));
      setIcon(favoriteIcon, isFavorite ? 'star-filled' : 'star');
      refresh.setAttribute('aria-busy', String(refreshing));
      refresh.title = refreshing ? TEXT.refreshing : TEXT.refresh;

      const failed = status === 'error' && !model;
      readout.hidden = !model;
      loading.hidden = Boolean(model) || failed;
      errorPanel.hidden = !failed;
      mount.setAttribute('aria-busy', String(!model && !failed));
      if (failed) errorText.textContent = errorMessage(error?.code, { retryAfter: error?.retryAfter });
      if (model) paintReading(model, units);
      paintClock(state.now);
    },
    /** Update clock-driven text without re-rendering. */
    tick(now) {
      paintClock(now);
    },
    /** Move focus to the city heading so keyboard and screen-reader users land on the result. */
    focusHeading() {
      city.focus();
    },
    /** Remove listeners and empty the mount. */
    destroy() {
      lifetime.abort();
      mount.replaceChildren();
    }
  };
}
