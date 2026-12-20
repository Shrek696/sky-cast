import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fraction, minutes, sunPosition } from '../../js/widgets/widget-core.js';
import { rangeGeometry } from '../../js/charts/daily-range-chart.js';

test('gauge fractions clamp and preserve missing values', () => {
  assert.equal(fraction(50, 0, 100), .5);
  assert.equal(fraction(-1, 0, 100), 0);
  assert.equal(fraction(110, 0, 100), 1);
  assert.equal(fraction(null, 0, 100), null);
  assert.equal(fraction(1, 1, 1), null);
});
test('sun marker follows its arc and parses wall-clock fields', () => {
  assert.deepEqual(sunPosition(0), { x: 20, y: 89.99999999999999 });
  assert.equal(sunPosition(.5).y, 20);
  assert.equal(sunPosition(1).x, 180);
  assert.equal(sunPosition(null), null);
  assert.equal(minutes('2026-01-01T23:59'), 1439);
  assert.equal(minutes('2026-01-01T24:00'), null);
});
test('daily ranges handle flat, missing and ordinary domains', () => {
  assert.deepEqual(rangeGeometry(5, 15, 0, 20), { start: 25, width: 50 });
  assert.deepEqual(rangeGeometry(5, 5, 5, 5), { start: 0, width: 100 });
  assert.equal(rangeGeometry(null, 5, 0, 5), null);
  assert.equal(rangeGeometry(5, 1, 0, 5), null);
});

test('all widget modules load', async () => {
  for (const name of ['sun-arc', 'wind-compass', 'uv-gauge', 'pressure-gauge', 'humidity-ring', 'precip-card']) {
    assert.ok(await import(`../../js/widgets/${name}.js`));
  }
});
