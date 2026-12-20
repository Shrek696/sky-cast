/** @module ui/daily
 * Heading and mount for the 7-day range list, which A4's chart module renders.
 */
import { createDailyRangeChart } from '../charts/daily-range-chart.js';
import { el, icon, skeleton } from './dom.js';
import { TEXT } from './strings.js';

const SKELETON_ROWS = 7;

/**
 * Create the daily forecast section.
 * @param {HTMLElement} mount The #daily section.
 * @returns {{update: (state: {status: string, model: object|null, units: string}) => void, destroy: () => void}}
 */
export function createDailyView(mount) {
  let chart = null;
  const plot = el('div', { className: 'sc-daily__plot' });
  mount.replaceChildren(el('h2', { className: 'sc-heading sc-daily__title', text: TEXT.dailyTitle }), plot);

  mount.firstElementChild.prepend(icon('calendar'));

  /** Remove the chart instance, if any. */
  function disposeChart() {
    chart?.destroy();
    chart = null;
  }

  return {
    /** Render the range list for a model, or placeholder rows while loading. */
    update({ status, model, units }) {
      mount.hidden = status === 'error' && !model;
      mount.setAttribute('aria-busy', String(!model));
      if (!model) {
        disposeChart();
        plot.replaceChildren(...Array.from({ length: SKELETON_ROWS }, () => skeleton('sc-daily__skeleton-row')));
        return;
      }
      if (!chart) {
        plot.replaceChildren();
        chart = createDailyRangeChart(plot);
      }
      chart.update(model, units);
    },
    /** Destroy the chart and empty the mount. */
    destroy() {
      disposeChart();
      mount.replaceChildren();
    }
  };
}
