import { convert, label } from '../charts/chart-core.js';
import { widget, measurement, icon } from './widget-core.js';

/** Create the precipitation detail widget. */
export function createPrecipWidget(container) {
  const w = widget(container, 'Precipitation'); w.visual.classList.add('sc-widget__drop'); icon(w.visual, 'droplet');
  return {
    update(model, units = 'metric') {
      const day = model?.daily?.[0] || {};
      w.value.textContent = measurement(convert(day.precipitationMm, 'precipitation', units), label('precipitation', units), units === 'imperial' ? 2 : 1);
      w.detail.textContent = `Today - Precipitation chance ${measurement(day.precipitationProbability, '%')}`;
    },
    destroy() { w.destroy(); }
  };
}
