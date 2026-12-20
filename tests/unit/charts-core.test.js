import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linear, niceTicks, monotonePath, convert, display } from '../../js/charts/chart-core.js';
test('scales and tick marks handle ordinary and flat domains', () => {
  assert.equal(linear(5, 0, 10, 0, 100), 50);
  assert.equal(linear(5, 5, 5, 0, 100), 50);
  assert.deepEqual(niceTicks(0, 10), [0, 5, 10]);
});
test('curve avoids overshoot at a peak', () => {
  assert.equal(monotonePath([[0, 0], [3, 3], [6, 0]]), 'M 0 0 C 1 1 2 3 3 3 C 4 3 5 1 6 0');
});
test('conversions and missing values retain meaning', () => {
  assert.equal(convert(0, 'temperature', 'imperial'), 32);
  assert.equal(convert(null, 'wind', 'imperial'), null);
  assert.equal(display(null), '\u2014');
});

test('ticks and conversions handle invalid values and imperial units', () => {
  assert.deepEqual(niceTicks(null, 1), []);
  assert.deepEqual(niceTicks(2, 1), []);
  assert.equal(convert(25.4, 'precipitation', 'imperial'), 1);
  assert.equal(convert(100, 'humidity', 'metric'), 100);
});
