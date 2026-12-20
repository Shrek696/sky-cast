import { widget, measurement, fraction } from './widget-core.js';

/** Create the humidity detail widget. */
export function createHumidityWidget(container) {
  const w = widget(container, 'Humidity'); w.visual.classList.add('sc-widget__ring');
  return {
    update(model) {
      const value = model?.current?.humidity; const amount = fraction(value, 0, 100);
      w.visual.style.setProperty('--amount', `${(amount ?? 0) * 100}%`);
      w.visual.classList.toggle('sc-widget__missing', amount === null);
      w.value.textContent = measurement(value, '%'); w.detail.textContent = 'Relative humidity';
    },
    destroy() { w.destroy(); }
  };
}
