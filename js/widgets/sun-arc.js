import { svgNode } from '../charts/chart-core.js';
import { formatTime } from '../core/format.js';
import { widget, minutes, sunPosition } from './widget-core.js';

/** Create the sunrise and sunset detail widget. */
export function createSunWidget(container) {
  const w = widget(container, 'Sunrise & sunset');
  w.visual.classList.add('sc-widget__sun');
  const svg = svgNode('svg', { viewBox: '0 0 200 100' });
  svg.append(svgNode('path', { d: 'M 20 90 A 80 70 0 0 1 180 90', class: 'sc-widget__sun-path' }));
  const sun = svgNode('circle', { r: 7, class: 'sc-widget__sun-marker' });
  svg.append(sun, svgNode('path', { d: 'M 10 90 H 190', class: 'sc-widget__sun-horizon' }));
  w.visual.append(svg);
  return {
    update(model) {
      const day = model?.daily?.[0] || {};
      const rise = minutes(day.sunrise); const set = minutes(day.sunset); const now = minutes(model?.current?.time);
      const valid = rise !== null && set !== null && set > rise;
      const daylight = valid && now !== null && now >= rise && now <= set;
      const point = daylight ? sunPosition((now - rise) / (set - rise)) : null;
      sun.setAttribute('visibility', point ? 'visible' : 'hidden');
      if (point) { sun.setAttribute('cx', point.x); sun.setAttribute('cy', point.y); }
      w.value.textContent = `${formatTime(day.sunrise)} - ${formatTime(day.sunset)}`;
      w.detail.textContent = valid ? `${now !== null && !daylight ? 'Night - ' : ''}Daylight ${Math.floor((set - rise) / 60)}h ${(set - rise) % 60}m` : 'Daylight unavailable';
    },
    destroy() { w.destroy(); }
  };
}
