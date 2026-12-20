import { finite, convert, display, label, svgNode } from './chart-core.js';
import { describeWeather } from '../core/wmo.js';

/** Compute percentage positions for a daily temperature range. */
export function rangeGeometry(min, max, low, high) {
  if (![min, max, low, high].every(finite) || max < min || high < low) return null;
  if (high === low) return { start: 0, width: 100 };
  return { start: Math.max(0, Math.min(100, (min - low) / (high - low) * 100)), width: Math.max(0, Math.min(100, (max - min) / (high - low) * 100)) };
}

/** Create the seven-day temperature range list. */
export function createDailyRangeChart(container) {
  const list = document.createElement('div');
  list.className = 'sc-ranges';
  list.setAttribute('role', 'list');
  container.replaceChildren(list);
  return {
    update(model, units = 'metric') {
      list.replaceChildren();
      const days = (model?.daily || []).slice(0, 7);
      const values = days.flatMap(day => [day.minC, day.maxC]).filter(finite);
      const low = values.length ? Math.min(...values) : 0;
      const high = values.length ? Math.max(...values) : 1;
      days.forEach((day, i) => {
        const row = document.createElement('div'); row.className = 'sc-ranges__row'; row.setAttribute('role', 'listitem');
        const name = document.createElement('span');
        const date = typeof day.date === 'string' ? new Date(`${day.date}T00:00:00Z`) : new Date(NaN);
        name.textContent = i === 0 ? 'Today' : Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(date) : '\u2014';
        const weather = describeWeather(day.weatherCode);
        const icon = svgNode('svg', { viewBox: '0 0 24 24', class: 'sc-ranges__icon', 'aria-hidden': 'true' });
        icon.append(svgNode('use', { href: `assets/icons/sprite.svg#${weather.icon}` }));
        const min = document.createElement('span'); min.textContent = finite(day.minC) ? `${display(convert(day.minC, 'temperature', units))}\u00b0` : '\u2014';
        const track = document.createElement('span'); track.className = 'sc-ranges__track';
        const geometry = rangeGeometry(day.minC, day.maxC, low, high);
        if (geometry) {
          const bar = document.createElement('span'); bar.className = 'sc-ranges__bar';
          bar.style.setProperty('--range-start', `${geometry.start}%`); bar.style.setProperty('--range-width', `${geometry.width}%`); track.append(bar);
        }
        if (i === 0 && finite(model?.current?.temperatureC)) {
          const position = high === low ? 50 : Math.max(0, Math.min(100, (model.current.temperatureC - low) / (high - low) * 100));
          const marker = document.createElement('span'); marker.className = 'sc-ranges__marker'; marker.style.setProperty('--marker-position', `${position}%`); track.append(marker);
        }
        const max = document.createElement('span'); max.textContent = finite(day.maxC) ? `${display(convert(day.maxC, 'temperature', units))}\u00b0` : '\u2014';
        const rain = document.createElement('span'); rain.className = 'sc-ranges__rain'; rain.textContent = finite(day.precipitationProbability) ? `${display(day.precipitationProbability)}%` : '\u2014';
        row.setAttribute('aria-label', `${name.textContent}, ${weather.label}, low ${display(convert(day.minC, 'temperature', units))} ${label('temperature', units)}, high ${display(convert(day.maxC, 'temperature', units))} ${label('temperature', units)}, precipitation chance ${rain.textContent}${i === 0 && finite(model?.current?.temperatureC) ? `, current ${display(convert(model.current.temperatureC, 'temperature', units))} ${label('temperature', units)}` : ''}`);
        row.append(name, icon, rain, min, track, max); list.append(row);
      });
      if (!days.length) list.textContent = 'No daily forecast available';
    },
    destroy() { list.remove(); }
  };
}
