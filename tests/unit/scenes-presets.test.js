import test from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, PHASES } from '../../js/scenes/sky-palettes.js';
import { PRESETS, PRESET_KEYS, getPreset } from '../../js/scenes/presets.js';

test('PRESETS covers the complete 36-entry Cartesian product of 9 conditions x 4 phases', () => {
  assert.equal(PRESET_KEYS.length, 36);
  assert.equal(Object.keys(PRESETS).length, 36);

  for (const condition of CONDITIONS) {
    for (const phase of PHASES) {
      const key = `${condition}-${phase}`;
      assert.equal(Object.hasOwn(PRESETS, key), true, `missing preset ${key}`);
      const d = PRESETS[key];
      assert.equal(d.condition, condition);
      assert.equal(d.phase, phase);
      assert.equal(typeof d.isDay, 'boolean');
      assert.ok(d.intensity >= 0 && d.intensity <= 1);
      assert.ok(d.cloudCover >= 0 && d.cloudCover <= 100);
      assert.ok(d.windSpeedKmh >= 0);
      assert.ok(Number.isFinite(d.temperatureC));
    }
  }
});

test('getPreset uses safe own-property lookup and ignores invalid keys', () => {
  assert.equal(getPreset('partly-cloudy-dawn')?.condition, 'partly-cloudy');
  assert.equal(getPreset('rain-night')?.phase, 'night');
  assert.equal(getPreset('invalid-scene'), null);
  assert.equal(getPreset('toString'), null);
  assert.equal(getPreset('constructor'), null);
  assert.equal(getPreset('__proto__'), null);
  assert.equal(getPreset(''), null);
});
