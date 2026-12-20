import { finite, linear, niceTicks, monotonePath, svgNode, display, convert, label } from './chart-core.js';
import { formatTime } from '../core/format.js';

const FIELDS = {
  temperature: ['temperatureC', 'feelsLikeC'],
  precipitation: ['precipitationMm', 'precipitationProbability'],
  wind: ['windSpeedKmh', 'windGustsKmh'],
  humidity: ['humidity']
};

/** Create a responsive, keyboard and pointer accessible hourly chart. */
export function createHourlyChart(container, opts = {}) {
  let data = [];
  let units = 'metric';
  let metric = Object.hasOwn(FIELDS, opts.metric) ? opts.metric : 'temperature';
  let selected = 0;
  let width = 640;
  let positions = [];
  const root = document.createElement('div');
  root.className = 'sc-chart';
  const svg = svgNode('svg', { role: 'img', tabindex: '0' });
  const tooltip = document.createElement('div');
  tooltip.className = 'sc-chart__tooltip';
  tooltip.hidden = true;
  const readout = document.createElement('div');
  readout.className = 'sc-sr-only';
  readout.setAttribute('aria-live', 'polite');
  const tooltipArea = document.createElement('div');
  tooltipArea.className = 'sc-chart__tooltip-area';
  tooltipArea.append(tooltip);
  root.append(tooltipArea, svg, readout);
  container.replaceChildren(root);
  let crosshair;
  let marker;

  function value(row, index) {
    const raw = row?.[FIELDS[metric][index]];
    return metric === 'precipitation' && index === 1 ? raw : convert(raw, metric, units);
  }
  function describe(row, index) {
    if (!row) return 'No hourly data available';
    const digits = metric === 'precipitation' ? (units === 'imperial' ? 2 : 1) : 0;
    const first = `${display(value(row, 0), digits)} ${label(metric, units)}`;
    const names = { temperature: 'feels like', wind: 'gusts', precipitation: 'chance' };
    const second = FIELDS[metric][1] ? `, ${names[metric]} ${display(value(row, 1))} ${metric === 'precipitation' ? '%' : label(metric, units)}` : '';
    const matches = data.reduce((indices, item, i) => {
      if (item.time === row.time) indices.push(i);
      return indices;
    }, []);
    const occurrence = matches.length > 1 ? ` (occurrence ${matches.indexOf(index) + 1} of ${matches.length})` : '';
    return `${formatTime(row.time)}${occurrence}: ${first}${second}`;
  }
  function scrub() {
    if (!data.length || !crosshair) return;
    const x = positions[selected];
    crosshair.setAttribute('x1', x);
    crosshair.setAttribute('x2', x);
    const y = marker.getAttribute(`data-y-${selected}`);
    marker.setAttribute('visibility', y === null ? 'hidden' : 'visible');
    if (y !== null) { marker.setAttribute('cx', x); marker.setAttribute('cy', y); }
    const description = describe(data[selected], selected);
    readout.textContent = description;
    tooltip.textContent = description;
    tooltip.hidden = false;
    tooltipArea.classList.toggle('sc-chart__tooltip-area--right', x > width / 2);
  }
  function render() {
    svg.replaceChildren();
    tooltip.hidden = true;
    const height = 220;
    const left = 46;
    const right = metric === 'precipitation' ? 47 : 12;
    const top = 16;
    const bottom = 184;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    selected = Math.min(selected, Math.max(0, data.length - 1));
    svg.setAttribute('aria-label', `${metric} forecast for ${data.length} hours. Use arrow keys, Home and End to inspect. ${data.length ? `First: ${describe(data[0], 0)}. Last: ${describe(data.at(-1), data.length - 1)}.` : 'No data available.'}`);
    if (!data.length) { readout.textContent = 'No hourly data available'; return; }
    positions = data.map((_, i) => linear(i, 0, Math.max(1, data.length - 1), left, width - right));
    const values = data.flatMap(row => FIELDS[metric].map((_, i) => metric === 'precipitation' && i === 1 ? null : value(row, i))).filter(finite);
    let min = values.length ? Math.min(...values) : 0;
    let max = values.length ? Math.max(...values) : 1;
    if (metric === 'precipitation' || metric === 'wind') min = 0;
    if (metric === 'humidity') { min = 0; max = 100; }
    const pad = Math.max((max - min) * .12, metric === 'precipitation' && units === 'imperial' ? .05 : 1);
    if (metric === 'temperature') min -= pad;
    if (metric !== 'humidity') max += pad;
    const y = v => linear(v, min, max, bottom, top);
    const addText = (text, attrs) => { const node = svgNode('text', { class: 'sc-chart__axis', ...attrs }); node.textContent = text; svg.append(node); };
    niceTicks(min, max, 4).forEach(tick => {
      svg.append(svgNode('line', { x1: left, x2: width - right, y1: y(tick), y2: y(tick), class: 'sc-chart__grid' }));
      addText(display(tick, 2), { x: left - 6, y: y(tick) + 4, 'text-anchor': 'end' });
    });
    addText(metric === 'precipitation' ? `Amount (${label(metric, units)}) - chance (%)` : `${label(metric, units)}${metric === 'temperature' ? ' - feels like dashed' : metric === 'wind' ? ' - gusts dashed' : ''}`, { x: left, y: 11 });
    if (metric === 'precipitation') {
      [0, 25, 50, 75, 100].forEach(tick => addText(`${tick}%`, { x: width - right + 5, y: linear(tick, 0, 100, bottom, top) + 4 }));
    }
    const count = Math.max(2, Math.floor((width - left - right) / 75));
    for (let i = 0; i < Math.min(count, data.length); i++) {
      const index = Math.round(i * (data.length - 1) / Math.max(1, Math.min(count, data.length) - 1));
      addText(formatTime(data[index].time), { x: positions[index], y: 208, 'text-anchor': i === 0 ? 'start' : i === Math.min(count, data.length) - 1 ? 'end' : 'middle' });
    }
    const defs = svgNode('defs');
    const gradient = svgNode('linearGradient', { id: root.dataset.gradient, x1: '0', y1: '0', x2: '0', y2: '1' });
    gradient.append(svgNode('stop', { offset: '0%', 'stop-color': 'var(--sc-accent)', 'stop-opacity': '.28' }), svgNode('stop', { offset: '100%', 'stop-color': 'var(--sc-accent)', 'stop-opacity': '0' }));
    defs.append(gradient); svg.append(defs);
    FIELDS[metric].forEach((_, series) => {
      let segment = [];
      function flush() {
        if (segment.length > 1) {
          const path = monotonePath(segment);
          if (series === 0) svg.append(svgNode('path', { d: `${path} L ${segment.at(-1)[0]} ${bottom} L ${segment[0][0]} ${bottom} Z`, fill: `url(#${root.dataset.gradient})` }));
          svg.append(svgNode('path', { d: path, class: `sc-chart__line sc-chart__line--${series}` }));
        } else if (segment.length) svg.append(svgNode('circle', { cx: segment[0][0], cy: segment[0][1], r: 3, class: 'sc-chart__dot' }));
        segment = [];
      }
      data.forEach((row, i) => {
        const v = value(row, series);
        if (finite(v) && (!segment.length || positions[i] > segment.at(-1)[0])) segment.push([positions[i], metric === 'precipitation' && series === 1 ? linear(v, 0, 100, bottom, top) : y(v)]);
        else { flush(); if (finite(v)) segment.push([positions[i], metric === 'precipitation' && series === 1 ? linear(v, 0, 100, bottom, top) : y(v)]); }
      });
      flush();
    });
    crosshair = svgNode('line', { y1: top, y2: bottom, class: 'sc-chart__crosshair' });
    marker = svgNode('circle', { r: 4, class: 'sc-chart__dot' });
    data.forEach((row, i) => { if (finite(value(row, 0))) marker.setAttribute(`data-y-${i}`, y(value(row, 0))); });
    svg.append(crosshair, marker);
    scrub();
  }
  function pointer(event) {
    if (!data.length) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const x = (event.clientX - rect.left) / rect.width * width;
    selected = positions.reduce((best, point, i) => Math.abs(point - x) < Math.abs(positions[best] - x) ? i : best, 0);
    scrub();
  }
  function key(event) {
    const next = { ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: data.length - 1 }[event.key];
    if (next === undefined || !data.length) return;
    event.preventDefault(); selected = Math.max(0, Math.min(data.length - 1, next)); scrub();
  }
  root.dataset.gradient = `sc-chart-gradient-${Math.random().toString(36).slice(2)}`;
  svg.addEventListener('pointerdown', pointer);
  svg.addEventListener('pointermove', pointer);
  svg.addEventListener('keydown', key);
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    const next = Math.max(160, Math.round(entries[0].contentRect.width));
    if (next !== width) { width = next; render(); }
  });
  observer?.observe(root);
  render();
  return {
    update(hourly, nextUnits) { data = Array.isArray(hourly) ? hourly.slice(0, 24) : []; units = nextUnits || 'metric'; selected = 0; render(); },
    setMetric(next) { if (Object.hasOwn(FIELDS, next)) { metric = next; render(); } },
    destroy() { observer?.disconnect(); svg.removeEventListener('pointerdown', pointer); svg.removeEventListener('pointermove', pointer); svg.removeEventListener('keydown', key); root.remove(); }
  };
}
