import { temperature, speed, precipitation, pressure, unitLabels } from '../core/units.js';

/** Test whether a value is a finite number. */
export const finite = value => typeof value === 'number' && Number.isFinite(value);
/** Map a value between linear domains. */
export function linear(value, min, max, start, end) {
  return min === max ? (start + end) / 2 : start + (value - min) / (max - min) * (end - start);
}
/** Return readable ticks spanning a numeric range. */
export function niceTicks(min, max, count = 4) {
  if (!finite(min) || !finite(max) || max < min) return [];
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find(n => n * power >= raw) * power;
  const ticks = [];
  for (let x = Math.ceil(min / step) * step; x <= max + step * 1e-8; x += step) ticks.push(Number(x.toPrecision(12)));
  return ticks;
}
/** Generate a monotone cubic path without overshooting adjacent values. */
export function monotonePath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  const slopes = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === points.length - 1) return slopes.at(-1);
    if (slopes[i - 1] * slopes[i] <= 0) return 0;
    return Math.sign(slopes[i]) * Math.min(Math.abs((slopes[i - 1] + slopes[i]) / 2), 3 * Math.abs(slopes[i - 1]), 3 * Math.abs(slopes[i]));
  });
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < slopes.length; i++) {
    const dx = (points[i + 1][0] - points[i][0]) / 3;
    path += ` C ${points[i][0] + dx} ${points[i][1] + tangents[i] * dx} ${points[i + 1][0] - dx} ${points[i + 1][1] - tangents[i + 1] * dx} ${points[i + 1][0]} ${points[i + 1][1]}`;
  }
  return path;
}
/** Create an SVG element with attributes. */
export function svgNode(name, attrs = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}
/** Format a nullable number. */
export function display(value, digits = 0) {
  return finite(value) ? Number(value.toFixed(digits)).toString() : '\u2014';
}
/** Convert a measurement with the shared unit functions. */
export function convert(value, kind, units) {
  const converters = { temperature, wind: speed, precipitation, pressure };
  return converters[kind] ? converters[kind](value, units) : finite(value) ? value : null;
}
/** Get the label for a measurement. */
export function label(kind, units) {
  const labels = unitLabels(units);
  return ({ ...labels, wind: labels.speed, humidity: '%', probability: '%' })[kind];
}
