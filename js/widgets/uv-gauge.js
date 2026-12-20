import { display, finite } from '../charts/chart-core.js';
import { uvCategory } from '../core/format.js';
import { widget, fraction } from './widget-core.js';

/** Create the UV index detail widget. */
export function createUvWidget(container) {
  const w = widget(container, 'UV index'); w.visual.classList.add('sc-widget__uv');
  return {
    update(model) {
      const value = model?.current?.uvIndex; const amount = fraction(value, 0, 11);
      w.visual.style.setProperty('--amount', `${(amount ?? 0) * 100}%`);
      w.visual.classList.toggle('sc-widget__missing', amount === null);
      w.value.textContent = display(value, 1);
      w.detail.textContent = `${uvCategory(value)}${finite(value) && value >= 0 ? value < 3 ? ' - Minimal protection needed' : ' - Protect skin and eyes' : ''}`;
    },
    destroy() { w.destroy(); }
  };
}
