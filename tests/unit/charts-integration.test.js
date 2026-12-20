import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHourlyChart } from '../../js/charts/hourly-chart.js';
import { createDailyRangeChart } from '../../js/charts/daily-range-chart.js';
import { localIsoAt } from '../../js/core/format.js';

class Element {
  constructor(name) {
    this.name = name; this.children = []; this.attributes = {}; this.dataset = {};
    this.listeners = {}; this.style = { setProperty() {} };
    this.classList = { toggle: (name, enabled) => { this.toggled = { name, enabled }; } };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  removeEventListener() {}
  remove() {}
}

globalThis.document = {
  createElement: name => new Element(name),
  createElementNS: (_, name) => new Element(name)
};

function checkTransition(start, expected) {
  const data = Array.from({ length: 5 }, (_, i) => ({
    time: localIsoAt(Date.parse(start) + i * 3600000, { timezone: 'Europe/Stockholm' }),
    temperatureC: i + 1, feelsLikeC: i
  }));
  assert.deepEqual(data.map(row => row.time.slice(11)), expected);
  const container = new Element('div');
  const chart = createHourlyChart(container);
  chart.update(data, 'metric');
  const root = container.children[0];
  const [area, svg, live] = root.children;
  const paths = svg.children.filter(node => node.name === 'path' && node.attributes.class?.includes('sc-chart__line'));
  assert.equal(paths.length, 2);
  for (const path of paths) {
    assert.doesNotMatch(path.attributes.d, /NaN|Infinity/);
    const coords = path.attributes.d.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const xs = coords.filter((_, i) => i % 2 === 0);
    assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]));
    const anchors = xs.filter((_, i) => i % 3 === 0);
    const spacing = anchors[1] - anchors[0];
    assert.ok(anchors.slice(1).every((x, i) => Math.abs(x - anchors[i] - spacing) < 1e-8));
  }
  assert.equal(svg.children.filter(node => node.attributes.class === 'sc-chart__axis' && expected.includes(node.textContent)).length > 0, true);
  return { chart, area, svg, live };
}

test('spring transition uses consecutive elapsed hours without a gap', () => {
  const { chart } = checkTransition('2026-03-29T00:00:00Z', ['01:00', '03:00', '04:00', '05:00', '06:00']);
  chart.destroy();
});

test('fall transition keeps repeated hours distinct and identifies each readout', () => {
  const { chart, area, svg, live } = checkTransition('2026-10-25T00:00:00Z', ['02:00', '02:00', '03:00', '04:00', '05:00']);
  assert.match(live.textContent, /02:00 \(occurrence 1 of 2\)/);
  svg.listeners.keydown({ key: 'ArrowRight', preventDefault() {} });
  assert.match(live.textContent, /02:00 \(occurrence 2 of 2\)/);
  assert.equal(area.children[0].textContent, live.textContent);
  svg.listeners.keydown({ key: 'End', preventDefault() {} });
  assert.equal(area.toggled.enabled, true);
  chart.destroy();
});

test('daily rows expose meaningful accessible list items', () => {
  const container = new Element('div');
  const chart = createDailyRangeChart(container);
  chart.update({ current: { temperatureC: 4 }, daily: [{ date: '2026-03-29', minC: 1, maxC: 8, weatherCode: 0, precipitationProbability: 20 }] });
  const list = container.children[0];
  assert.equal(list.attributes.role, 'list');
  assert.equal(list.children[0].attributes.role, 'listitem');
  assert.match(list.children[0].attributes['aria-label'], /Today.*low 1.*high 8.*20%.*current 4/);
  chart.destroy();
});
