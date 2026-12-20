/**
 * Canvas snow layer with multi-depth flakes, gentle sinusoidal wobble, and wind drift.
 * Uses a fixed pre-allocated flake pool for steady memory usage across scene switches.
 *
 * @module scenes/layers/snow
 */

import { clamp } from '../sky-palettes.js';

const REFERENCE_AREA = 1440 * 900;
const MAX_FLAKES = 220;

/**
 * Compute target snowflake count from condition, intensity, viewport area, and adaptive quality.
 *
 * @param {string} condition
 * @param {number} intensity - [0..1]
 * @param {number} width
 * @param {number} height
 * @param {number} [qualityScale=1]
 * @returns {number}
 */
export function computeSnowCount(condition, intensity, width, height, qualityScale = 1) {
  if (condition !== 'snow' && condition !== 'sleet') return 0;

  const area = Math.max(1, width * height);
  const areaFactor = clamp(area / REFERENCE_AREA, 0.35, 1.35);
  const q = clamp(qualityScale, 0.35, 1);
  const t = clamp(Number.isFinite(intensity) ? intensity : 0.6, 0.1, 1);

  const base = condition === 'snow' ? 75 + t * 135 : 30 + t * 48;
  return Math.min(MAX_FLAKES, Math.max(0, Math.round(base * areaFactor * q)));
}

/**
 * Advance a single snowflake position with gravity, sinusoidal horizontal wobble, and wind drift.
 * Exported as a pure helper for unit testing.
 *
 * @param {{x: number, y: number, depth: number, speedY: number, wobbleFreq: number, wobbleAmp: number, phase: number}} flake
 * @param {number} dtSec
 * @param {number} elapsedSec
 * @param {number} windDriftPxPerSec
 * @param {number} width
 * @param {number} height
 */
export function stepSnowflake(flake, dtSec, elapsedSec, windDriftPxPerSec, width, height) {
  const dt = clamp(dtSec, 0, 0.06);
  const wobbleVx = Math.cos(elapsedSec * flake.wobbleFreq + flake.phase) * flake.wobbleAmp;
  flake.x += (windDriftPxPerSec * (0.45 + flake.depth * 0.75) + wobbleVx) * dt;
  flake.y += flake.speedY * dt;

  if (flake.y > height + 14) {
    flake.y = -10;
    flake.x = Math.random() * width;
  }
  if (flake.x > width + 18) {
    flake.x = -14;
  } else if (flake.x < -18) {
    flake.x = width + 14;
  }
}

/**
 * Create the canvas snow layer.
 *
 * @returns {{configure: (descriptor: object, palette: object, width: number, height: number, qualityScale: number) => void, update: (dtSec: number, elapsedSec: number, width: number, height: number, reducedMotion: boolean) => void, render: (ctx: CanvasRenderingContext2D, reducedMotion: boolean) => void, reset: () => void}}
 */
export function createSnowLayer() {
  /** @type {Array<{x: number, y: number, depth: number, radius: number, speedY: number, wobbleFreq: number, wobbleAmp: number, phase: number, alpha: number}>} */
  const flakes = [];
  for (let i = 0; i < MAX_FLAKES; i++) {
    flakes.push({
      x: 0,
      y: 0,
      depth: 0.5,
      radius: 2,
      speedY: 40,
      wobbleFreq: 1.2,
      wobbleAmp: 18,
      phase: 0,
      alpha: 0.6,
    });
  }

  let activeCount = 0;
  let windDrift = 18;
  let snowColor = '#f5f9ff';
  let initialized = false;

  /**
   * Populate a flake with depth-stratified visual properties.
   *
   * @param {typeof flakes[number]} f
   * @param {number} width
   * @param {number} height
   * @param {boolean} randomY
   */
  function spawnFlake(f, width, height, randomY) {
    const depth = Math.random();
    f.depth = depth;
    f.x = Math.random() * width;
    f.y = randomY ? Math.random() * height : -12 - Math.random() * 60;
    f.radius = 0.9 + depth * 2.9;
    f.speedY = 24 + depth * 64;
    f.wobbleFreq = 0.75 + (1 - depth * 0.4) * 1.35;
    f.wobbleAmp = 12 + depth * 26;
    f.phase = Math.random() * Math.PI * 2;
    f.alpha = 0.28 + depth * 0.62;
  }

  /**
   * Configure snow density, wind drift, and flake color.
   *
   * @param {object} descriptor
   * @param {object} palette
   * @param {number} width
   * @param {number} height
   * @param {number} qualityScale
   */
  function configure(descriptor, palette, width, height, qualityScale) {
    const prevCount = activeCount;
    const condition = descriptor?.condition ?? 'clear';
    const intensity = clamp(descriptor?.intensity ?? 0.6, 0, 1);
    const wind = clamp(descriptor?.windSpeedKmh ?? 12, 0, 90);

    windDrift = 6 + wind * 1.45;
    snowColor = palette?.precipitation?.snowColor ?? '#f5f9ff';
    activeCount = computeSnowCount(condition, intensity, width, height, qualityScale);

    if (activeCount === 0) {
      initialized = false;
      return;
    }

    if (!initialized) {
      for (let i = 0; i < activeCount; i++) {
        spawnFlake(flakes[i], width, height, true);
      }
      initialized = true;
    } else if (activeCount > prevCount) {
      for (let i = prevCount; i < activeCount; i++) {
        spawnFlake(flakes[i], width, height, true);
      }
    }
  }

  /**
   * Update snowflake motion.
   *
   * @param {number} dtSec
   * @param {number} elapsedSec
   * @param {number} width
   * @param {number} height
   * @param {boolean} reducedMotion
   */
  function update(dtSec, elapsedSec, width, height, reducedMotion) {
    if (reducedMotion || activeCount === 0) return;
    for (let i = 0; i < activeCount; i++) {
      stepSnowflake(flakes[i], dtSec, elapsedSec, windDrift, width, height);
    }
  }

  /**
   * Render multi-depth snowflakes with soft luminous halos.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {boolean} reducedMotion
   */
  function render(ctx, reducedMotion) {
    if (reducedMotion || activeCount === 0) return;

    ctx.save();
    ctx.fillStyle = snowColor;

    for (let i = 0; i < activeCount; i++) {
      const f = flakes[i];
      // Soft outer bokeh halo for near/mid flakes
      if (f.depth > 0.45) {
        ctx.globalAlpha = f.alpha * 0.24;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp luminous snowflake core
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Clear active snowfall state.
   */
  function reset() {
    activeCount = 0;
    initialized = false;
  }

  return {
    configure,
    update,
    render,
    reset,
  };
}
