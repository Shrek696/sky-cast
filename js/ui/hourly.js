/** @module ui/hourly
 * The 24-hour strip (scroll-snap) and the hourly trends chart section.
 */
import { createHourlyChart } from '../charts/hourly-chart.js';
import { formatTime, localIsoAt } from '../core/format.js';
import { describeWeather } from '../core/wmo.js';
import { button, createSegmented, el, icon, skeleton } from './dom.js';
import { OPTIONS, TEXT, formatPercent, formatTemperature } from './strings.js';

const SKELETON_SLOTS = 8;
const HOUR_PREFIX_LENGTH = 13;

/**
 * Create the hourly strip.
 * @param {HTMLElement} mount The #hourly section.
 * @returns {{update: (state: {status: string, model: object|null, units: string, now: number}) => void, destroy: () => void}}
 */
export function createHourlyView(mount) {
  const list = el('ol', { className: 'sc-hourly__list' });
  const scroller = el('div', {
    className: 'sc-hourly__scroller',
    attrs: { role: 'region', tabindex: '0', 'aria-label': TEXT.hourlyRegion },
    children: [list]
  });
  const lifetime = new AbortController();
  const heading = el('h2', { className: 'sc-heading sc-hourly__title', text: TEXT.hourlyTitle });
  heading.prepend(icon('clock'));
  const arrows = [-1, 1].map(direction => button({
    className: 'sc-icon-button sc-hourly__arrow',
    label: direction < 0 ? 'Earlier hours' : 'Later hours',
    iconName: 'chevron',
    signal: lifetime.signal,
    onClick: () => scroller.scrollBy({ left: direction * scroller.clientWidth * .8 })
  }));
  function syncArrows() {
    arrows[0].disabled = scroller.scrollLeft <= 1;
    arrows[1].disabled = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1;
  }
  scroller.addEventListener('scroll', syncArrows, { passive: true, signal: lifetime.signal });
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(syncArrows) : null;
  observer?.observe(scroller);
  observer?.observe(list);
  if (!observer) window.addEventListener('resize', syncArrows, { signal: lifetime.signal });
  mount.replaceChildren(el('div', { className: 'sc-hourly__head', children: [heading, ...arrows] }), scroller);

  /** One hour: time, icon, temperature and rain chance in a fixed rhythm. */
  function hourNode(reading, index, state) {
    const weather = describeWeather(reading.weatherCode, reading.isDay);
    const isNow = index === 0 && reading.time.slice(0, HOUR_PREFIX_LENGTH) ===
      localIsoAt(state.now, state.model.location).slice(0, HOUR_PREFIX_LENGTH);
    return el('li', { className: 'sc-hourly__item', children: [
      el('span', { className: 'sc-hourly__time', text: isNow ? TEXT.now : formatTime(reading.time) }),
      icon(weather.icon, 'sc-hourly__icon'),
      el('span', { className: 'sc-sr-only', text: weather.label }),
      el('span', { className: 'sc-hourly__temp', text: formatTemperature(reading.temperatureC, state.units) }),
      el('span', { className: 'sc-hourly__rain', children: [
        icon('droplet', 'sc-hourly__drop'),
        el('span', { text: formatPercent(reading.precipitationProbability) })
      ] })
    ] });
  }

  /** Placeholder column that keeps the final layout stable while loading. */
  function placeholderNode() {
    return el('li', { className: 'sc-hourly__item sc-hourly__item--loading', attrs: { 'aria-hidden': 'true' }, children: [
      skeleton('sc-hourly__skeleton-time'),
      skeleton('sc-hourly__skeleton-icon'),
      skeleton('sc-hourly__skeleton-temp')
    ] });
  }

  return {
    /** Render the strip, or placeholders while there is no model. */
    update(state) {
      const { model } = state;
      mount.hidden = state.status === 'error' && !model;
      mount.setAttribute('aria-busy', String(!model));
      if (!model) {
        list.replaceChildren(...Array.from({ length: SKELETON_SLOTS }, placeholderNode));
        return;
      }
      list.replaceChildren(...model.hourly.map((reading, index) => hourNode(reading, index, state)));
      scroller.scrollLeft = 0;
      if (!observer) syncArrows();
    },
    /** Empty the mount. */
    destroy() {
      lifetime.abort();
      observer?.disconnect();
      mount.replaceChildren();
    }
  };
}

/**
 * Create the chart section: heading, metric selector, and the hourly chart.
 * @param {HTMLElement} mount The #chart section.
 * @returns {{update: (state: {status: string, model: object|null, units: string}) => void, destroy: () => void}}
 */
export function createChartView(mount) {
  const lifetime = new AbortController();
  let metric = 'temperature';
  let chart = null;

  const plot = el('div', { className: 'sc-chart-view__plot' });
  const selector = createSegmented({
    label: TEXT.chartMetric,
    options: OPTIONS.metrics,
    value: metric,
    signal: lifetime.signal,
    onChange(next) {
      metric = next;
      selector.setValue(next);
      chart?.setMetric(next);
    }
  });
  mount.replaceChildren(
    el('div', { className: 'sc-chart-view__head', children: [
      el('h2', { className: 'sc-heading sc-chart-view__title', text: TEXT.chartTitle }),
      selector.element
    ] }),
    plot
  );

  mount.querySelector('h2').prepend(icon('chart'));

  /** Build the loading placeholder in the plot area. */
  function showPlaceholder() {
    plot.replaceChildren(skeleton('sc-chart-view__skeleton'));
  }

  /** Remove the chart instance, if any. */
  function disposeChart() {
    chart?.destroy();
    chart = null;
  }

  return {
    /** Render the chart for a model, or a placeholder while loading. */
    update({ status, model, units }) {
      mount.hidden = status === 'error' && !model;
      mount.setAttribute('aria-busy', String(!model));
      if (!model) {
        disposeChart();
        showPlaceholder();
        return;
      }
      if (!chart) {
        plot.replaceChildren();
        chart = createHourlyChart(plot);
        chart.setMetric(metric);
      }
      chart.update(model.hourly, units);
    },
    /** Destroy the chart and empty the mount. */
    destroy() {
      lifetime.abort();
      disposeChart();
      mount.replaceChildren();
    }
  };
}
