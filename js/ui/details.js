/** @module ui/details
 * Six detail cards. A5 owns the article.sc-card mounts, A4's widgets fill them.
 */
import { createHumidityWidget } from '../widgets/humidity-ring.js';
import { createPrecipWidget } from '../widgets/precip-card.js';
import { createPressureWidget } from '../widgets/pressure-gauge.js';
import { createSunWidget } from '../widgets/sun-arc.js';
import { createUvWidget } from '../widgets/uv-gauge.js';
import { createWindWidget } from '../widgets/wind-compass.js';
import { el, skeleton } from './dom.js';
import { solarModelAt } from './solar.js';
import { TEXT } from './strings.js';

const WIDGET_FACTORIES = [
  createSunWidget,
  createWindWidget,
  createUvWidget,
  createHumidityWidget,
  createPressureWidget,
  createPrecipWidget
];

/**
 * Create the details grid.
 * @param {HTMLElement} mount The #details section.
 * @returns {{update: (state: {status: string, model: object|null, units: string, now: number}) => void, tick: (model: object, now: number) => void, destroy: () => void}}
 */
export function createDetailsView(mount) {
  const cards = WIDGET_FACTORIES.map(() => el('article', { className: 'sc-card sc-details__card' }));
  let widgets = null;
  mount.replaceChildren(el('h2', { className: 'sc-sr-only', text: TEXT.detailsTitle }), ...cards);

  /** Show placeholder blocks in each card. */
  function showPlaceholders() {
    for (const card of cards) {
      card.setAttribute('aria-busy', 'true');
      card.replaceChildren(skeleton('sc-details__skeleton-title'), skeleton('sc-details__skeleton-body'));
    }
  }

  /** Destroy every widget instance. */
  function disposeWidgets() {
    widgets?.forEach(widget => widget.destroy());
    widgets = null;
  }

  return {
    /** Create widgets on first data and update them in place afterwards. */
    update({ status, model, units, now }) {
      mount.hidden = status === 'error' && !model;
      mount.setAttribute('aria-busy', String(!model));
      if (!model) {
        disposeWidgets();
        showPlaceholders();
        return;
      }
      if (!widgets) {
        cards.forEach(card => {
          card.removeAttribute('aria-busy');
          card.replaceChildren();
        });
        widgets = WIDGET_FACTORIES.map((create, index) => create(cards[index]));
      }
      widgets.forEach((widget, index) => {
        widget.update(index === 0 ? solarModelAt(model, now) : model, units);
      });
    },
    /** Advance only the solar instrument, leaving the measured values untouched. */
    tick(model, now) {
      widgets?.[0].update(solarModelAt(model, now));
    },
    /** Destroy the widgets and empty the mount. */
    destroy() {
      disposeWidgets();
      mount.replaceChildren();
    }
  };
}
