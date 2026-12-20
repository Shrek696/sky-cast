import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCloudBandOpacities, computeCloudSpeeds } from '../../js/scenes/layers/clouds.js';
import { computeRainCount, computeRainSlantRad } from '../../js/scenes/layers/rain.js';
import { computeSnowCount, stepSnowflake } from '../../js/scenes/layers/snow.js';
import {
  MAX_FLASHES_PER_SECOND,
  canTriggerFlash,
  createLightningLayer,
  generateLightningBolt,
} from '../../js/scenes/layers/lightning.js';

test('cloud opacities and parallax speeds respond monotonically to cloudCover and wind', () => {
  const clear = computeCloudBandOpacities('clear', 5, 0.25);
  const partly = computeCloudBandOpacities('partly-cloudy', 50, 0.78);
  const storm = computeCloudBandOpacities('thunderstorm', 100, 0.98);

  assert.equal(clear.mid, 0);
  assert.equal(clear.low, 0);
  assert.ok(partly.mid > 0.4);
  assert.ok(storm.low > partly.low);

  const calm = computeCloudSpeeds(5);
  const windy = computeCloudSpeeds(45);
  assert.ok(windy.far > calm.far);
  assert.ok(windy.mid > calm.mid);
  assert.ok(windy.low > calm.low);
  assert.ok(windy.low > windy.mid && windy.mid > windy.far);
});

test('rain particle count scales with condition, viewport area, and adaptive quality', () => {
  assert.equal(computeRainCount('clear', 0.5, 1440, 900, 1), 0);
  assert.equal(computeRainCount('snow', 0.8, 1440, 900, 1), 0);

  const phoneRain = computeRainCount('rain', 0.8, 390, 844, 1);
  const desktopRain = computeRainCount('rain', 0.8, 1440, 900, 1);
  const throttledRain = computeRainCount('rain', 0.8, 1440, 900, 0.5);

  assert.ok(desktopRain > phoneRain);
  assert.ok(throttledRain < desktopRain);
  assert.ok(computeRainCount('thunderstorm', 0.95, 1440, 900, 1) > desktopRain);

  const calmSlant = computeRainSlantRad(0);
  const galeSlant = computeRainSlantRad(60);
  assert.ok(galeSlant > calmSlant);
  assert.ok(galeSlant <= (28 * Math.PI) / 180 + 1e-6);
});

test('snow particle count and wobble step behave deterministically', () => {
  assert.equal(computeSnowCount('rain', 0.8, 1440, 900, 1), 0);
  const snowDesktop = computeSnowCount('snow', 0.75, 1440, 900, 1);
  const sleetDesktop = computeSnowCount('sleet', 0.75, 1440, 900, 1);
  assert.ok(snowDesktop > sleetDesktop && sleetDesktop > 0);

  const flake = { x: 100, y: 50, depth: 0.5, speedY: 40, wobbleFreq: 1.5, wobbleAmp: 20, phase: 0 };
  stepSnowflake(flake, 0.05, 0, 20, 1000, 800);
  assert.ok(flake.y > 50);
  assert.ok(flake.x > 100);

  // Wrap around bottom boundary
  flake.y = 820;
  stepSnowflake(flake, 0.05, 1, 20, 1000, 800);
  assert.equal(flake.y, -10);
});

test('lightning enforces hard <= 3 flashes/sec cap and stays off in reduced motion', () => {
  assert.equal(MAX_FLASHES_PER_SECOND, 3);
  assert.equal(canTriggerFlash([1000, 1360, 1720], 1950), false);
  assert.equal(canTriggerFlash([1000, 1360], 1500), false); // below MIN_FLASH_SPACING_MS
  assert.equal(canTriggerFlash([1000, 1360], 1750), true);

  // Deterministic PRNG simulation across 60 seconds of thunderstorm
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const layer = createLightningLayer(rng);
  layer.configure({ condition: 'thunderstorm', intensity: 1 }, { lightning: { boltColor: '#ffffff', flashColor: '#9cb8ff' } });

  const allStrikes = [];
  let prevLen = 0;
  let lastSeenTs = -1;

  for (let ms = 0; ms <= 60000; ms += 16) {
    layer.update(0.016, ms, 1440, 900, false);
    const hist = layer.getFlashHistory();
    assert.ok(hist.length <= 3, `rolling window exceeded 3 flashes at ${ms}ms: ${hist.length}`);
    for (const ts of hist) {
      if (ts > lastSeenTs) {
        allStrikes.push(ts);
        lastSeenTs = ts;
      }
    }
    prevLen = hist.length;
  }

  assert.ok(allStrikes.length > 0, 'thunderstorm should trigger lightning over 60s');
  assert.ok(prevLen <= 3);

  // Verify every sliding 1000 ms window across all recorded strikes has <= 3 flashes
  for (let i = 0; i < allStrikes.length; i++) {
    const inWindow = allStrikes.filter((t) => t >= allStrikes[i] && t < allStrikes[i] + 1000);
    assert.ok(inWindow.length <= 3, `window starting at ${allStrikes[i]} had ${inWindow.length} flashes`);
  }

  // Verify reduced motion produces 0 flashes
  layer.reset();
  layer.configure({ condition: 'thunderstorm', intensity: 1 }, {});
  for (let ms = 0; ms <= 20000; ms += 16) {
    const flash = layer.update(0.016, ms, 1440, 900, true);
    assert.equal(flash, 0);
  }
  assert.equal(layer.getFlashHistory().length, 0);

  // Verify bolt geometry
  const bolt = generateLightningBolt(700, 60, 360, rng);
  assert.ok(bolt.trunk.length >= 10);
  assert.equal(bolt.trunk[0].x, 700);
});
