import { display, finite, svgNode } from '../charts/chart-core.js';

/** Create a reusable detail widget shell. */
export function widget(container, title) {
  const root = document.createElement('div'); root.className = 'sc-widget';
  const heading = document.createElement('h3'); heading.className = 'sc-widget__heading'; heading.textContent = title;
  const visual = document.createElement('div'); visual.className = 'sc-widget__visual'; visual.setAttribute('aria-hidden', 'true');
  const value = document.createElement('div'); value.className = 'sc-widget__value';
  const detail = document.createElement('p'); detail.className = 'sc-widget__detail';
  root.append(heading, visual, value, detail); container.replaceChildren(root);
  return { visual, value, detail, destroy() { root.remove(); } };
}
/** Format a number and its unit, preserving missing values. */
export function measurement(value, unit, digits = 0) {
  const result = display(value, digits);
  return result === '\u2014' ? result : `${result} ${unit}`;
}
/** Clamp a numeric value to a 0-1 gauge fraction. */
export function fraction(value, min, max) {
  return finite(value) && max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : null;
}
/** Position a marker on the upper semicircle. */
export function sunPosition(progress) {
  if (!finite(progress)) return null;
  const angle = Math.PI * (1 - Math.max(0, Math.min(1, progress)));
  return { x: 100 + 80 * Math.cos(angle), y: 90 - 70 * Math.sin(angle) };
}
/** Parse local time fields into minutes after midnight. */
export function minutes(value) {
  const match = typeof value === 'string' && /T([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}
/** Append a sprite icon to a visual container. */
export function icon(visual, name) {
  const svg = svgNode('svg', { viewBox: '0 0 24 24', class: 'sc-widget__icon' });
  svg.append(svgNode('use', { href: `assets/icons/sprite.svg#${name}` }));
  visual.append(svg);
}
