import { finite, convert, label } from '../charts/chart-core.js';
import { compass } from '../core/format.js';
import { widget, measurement } from './widget-core.js';

/** Create the wind detail widget. */
export function createWindWidget(container) {
  const w = widget(container, 'Wind');
  w.visual.classList.add('sc-widget__compass');
  for (const point of ['N', 'E', 'S', 'W']) {
    const text = document.createElement('span'); text.className = `sc-widget__compass-${point.toLowerCase()}`; text.textContent = point; w.visual.append(text);
  }
  const needle = document.createElement('span'); needle.className = 'sc-widget__needle'; w.visual.append(needle);
  return {
    update(model, units = 'metric') {
      const current = model?.current || {}; const direction = current.windDirectionDeg;
      needle.hidden = !finite(direction);
      if (finite(direction)) needle.style.setProperty('--direction', `${direction}deg`);
      w.value.textContent = measurement(convert(current.windSpeedKmh, 'wind', units), label('wind', units));
      w.detail.textContent = `From ${compass(direction)}${finite(direction) ? ` (${Math.round(direction)}\u00b0)` : ''} - Gusts ${measurement(convert(current.windGustsKmh, 'wind', units), label('wind', units))}`;
    },
    destroy() { w.destroy(); }
  };
}
