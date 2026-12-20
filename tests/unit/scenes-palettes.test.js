import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONDITIONS,
  PHASES,
  buildSkyGradient,
  contrastRatio,
  getPalette,
  getPhaseBlendedPalette,
  interpolateColor,
  interpolatePalette,
  relativeLuminance,
  resolveScenePalette,
} from '../../js/scenes/sky-palettes.js';

const HEX_RE = /^#[0-9a-f]{6}$/;

test('all 36 condition x phase palettes exist with valid structure and colors', () => {
  assert.equal(CONDITIONS.length, 9);
  assert.equal(PHASES.length, 4);

  for (const condition of CONDITIONS) {
    for (const phase of PHASES) {
      const p = getPalette(condition, phase);
      assert.ok(p.tone === 'bright' || p.tone === 'dim', `${condition}-${phase} tone`);
      assert.equal(p.skyStops.length, 5, `${condition}-${phase} stop count`);
      for (const stop of p.skyStops) {
        assert.match(stop, HEX_RE, `${condition}-${phase} stop ${stop}`);
      }
      assert.equal(p.sun.isMoon, phase === 'night', `${condition}-${phase} moon flag`);
      assert.match(p.mountains.farLit, HEX_RE);
      assert.match(p.mountains.pineColor, HEX_RE);
      assert.match(p.lake.topColor, HEX_RE);
      assert.match(p.lake.deepColor, HEX_RE);
    }
  }
});

test('all 36 palettes meet WCAG AA (>= 4.5:1) contrast in the upper hero sky for their declared scene tone', () => {
  const darkInk = '#0f172a';
  const lightInk = '#f8fafc';

  for (const condition of CONDITIONS) {
    for (const phase of PHASES) {
      const p = getPalette(condition, phase);
      const heroInk = p.tone === 'bright' ? darkInk : lightInk;
      // Stops 0, 1, 2 span 0%..42% (the upper 400px hero region)
      for (let i = 0; i < 3; i++) {
        const ratio = contrastRatio(p.skyStops[i], heroInk);
        assert.ok(
          ratio >= 4.5,
          `${condition}-${phase} (${p.tone}) skyStop[${i}] ${p.skyStops[i]} vs ${heroInk} contrast ${ratio.toFixed(2)} < 4.5`,
        );
      }
    }
  }
});

test('interpolateColor blends endpoints and midpoints cleanly', () => {
  assert.equal(interpolateColor('#000000', '#ffffff', 0), '#000000');
  assert.equal(interpolateColor('#000000', '#ffffff', 1), '#ffffff');
  assert.equal(interpolateColor('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(interpolateColor('#102030', '#304050', -2), '#102030');
  assert.equal(interpolateColor('#102030', '#304050', 3), '#304050');
});

test('interpolatePalette and getPhaseBlendedPalette smoothly bridge phase boundaries', () => {
  const night = getPalette('clear', 'night');
  const dawn = getPalette('clear', 'dawn');
  const mid = interpolatePalette(night, dawn, 0.5);

  assert.equal(mid.skyStops.length, 5);
  assert.ok(relativeLuminance(mid.skyStops[0]) > relativeLuminance(night.skyStops[0]));
  assert.ok(relativeLuminance(mid.skyStops[0]) < relativeLuminance(dawn.skyStops[0]));

  // Boundary wraparound: dusk (3) -> night (4/0)
  const duskToNight = getPhaseBlendedPalette('clear', 3.5);
  const dusk = getPalette('clear', 'dusk');
  assert.equal(duskToNight.skyStops[0], interpolateColor(dusk.skyStops[0], night.skyStops[0], 0.5));
  assert.equal(getPhaseBlendedPalette('clear', 4).skyStops[0], night.skyStops[0]);
});

test('resolveScenePalette tunes snowpack and sun visibility from descriptor fields', () => {
  const warmDay = resolveScenePalette({ condition: 'clear', phase: 'day', cloudCover: 5, temperatureC: 22, intensity: 0.1 });
  const coldDay = resolveScenePalette({ condition: 'clear', phase: 'day', cloudCover: 5, temperatureC: -8, intensity: 0.1 });
  const cloudyDay = resolveScenePalette({ condition: 'partly-cloudy', phase: 'day', cloudCover: 90, temperatureC: 15, intensity: 0.5 });
  const clearerDay = resolveScenePalette({ condition: 'partly-cloudy', phase: 'day', cloudCover: 10, temperatureC: 15, intensity: 0.5 });

  assert.ok(coldDay.mountains.snowOpacity > warmDay.mountains.snowOpacity);
  assert.ok(cloudyDay.sun.opacity < clearerDay.sun.opacity);

  const grad = buildSkyGradient(warmDay);
  assert.ok(grad.startsWith('linear-gradient(180deg,'));
  assert.ok(grad.includes('0%') && grad.includes('100%'));
});
