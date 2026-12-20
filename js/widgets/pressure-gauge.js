import { convert, label } from '../charts/chart-core.js';
import { widget, measurement, fraction } from './widget-core.js';

/** Create the sea-level pressure detail widget. */
export function createPressureWidget(container) {
  const w = widget(container, 'Pressure'); w.visual.classList.add('sc-widget__pressure');
  return {
    update(model, units = 'metric') {
      const value = model?.current?.pressureHpa; const amount = fraction(value, 950, 1050);
      w.visual.style.setProperty('--pressure-angle', `${-90 + (amount ?? .5) * 180}deg`);
      w.visual.classList.toggle('sc-widget__missing', amount === null);
      w.value.textContent = measurement(convert(value, 'pressure', units), label('pressure', units), units === 'imperial' ? 2 : 0);
      w.detail.textContent = 'Sea level pressure';
    },
    destroy() { w.destroy(); }
  };
}
