/**
 * Canvas rain, drizzle, and sleet precipitation layer.
 * Scales particle density by viewport area, weather intensity, and adaptive quality;
 * applies wind-driven slant and subtle elliptical splashes on the lake and lower shore.
 * Uses fixed reusable pools to prevent GC churn across scene switches.
 *
 * @module scenes/layers/rain
 */

import { clamp } from '../sky-palettes.js';

const REFERENCE_AREA = 1440 * 900;
const MAX_DROPS = 340;
const MAX_SPLASHES = 64;

/**
 * Compute target rain particle count scaled by condition, intensity, viewport area, and adaptive quality.
 *
 * @param {string} condition
 * @param {number} intensity - [0..1]
 * @param {number} width
 * @param {number} height
 * @param {number} [qualityScale=1] - Adaptive performance multiplier [0.35..1]
 * @returns {number}
 */
export function computeRainCount(condition, intensity, width, height, qualityScale = 1) {
  if (condition !== 'drizzle' && condition !== 'rain' && condition !== 'thunderstorm' && condition !== 'sleet') {
    return 0;
  }
  const area = Math.max(1, width * height);
  const areaFactor = clamp(area / REFERENCE_AREA, 0.35, 1.35);
  const q = clamp(qualityScale, 0.35, 1);
  const t = clamp(Number.isFinite(intensity) ? intensity : 0.5, 0.1, 1);

  let base = 0;
  if (condition === 'drizzle') {
    base = 55 + t * 75;
  } else if (condition === 'sleet') {
    base = 80 + t * 110;
  } else if (condition === 'rain') {
    base = 115 + t * 155;
  } else if (condition === 'thunderstorm') {
    base = 165 + t * 175;
  }

  return Math.min(MAX_DROPS, Math.max(0, Math.round(base * areaFactor * q)));
}

/**
 * Compute rain fall angle in radians from wind speed (km/h).
 * Positive angle slants drops to the right as they fall.
 *
 * @param {number} windSpeedKmh
 * @returns {number}
 */
export function computeRainSlantRad(windSpeedKmh) {
  const wind = clamp(Number.isFinite(windSpeedKmh) ? windSpeedKmh : 12, 0, 100);
  const deg = clamp(3 + wind * 0.42, 3, 28);
  return (deg * Math.PI) / 180;
}

/**
 * Create the canvas rain/drizzle/sleet layer.
 *
 * @returns {{configure: (descriptor: object, palette: object, width: number, height: number, qualityScale: number) => void, update: (dtSec: number, width: number, height: number, reducedMotion: boolean) => void, render: (ctx: CanvasRenderingContext2D, reducedMotion: boolean) => void, reset: () => void}}
 */
export function createRainLayer() {
  /** @type {Array<{x: number, y: number, depth: number, len: number, speed: number, alpha: number, isPellet: boolean}>} */
  const drops = [];
  for (let i = 0; i < MAX_DROPS; i++) {
    drops.push({ x: 0, y: 0, depth: 0.5, len: 14, speed: 600, alpha: 0.4, isPellet: false });
  }

  /** @type {Array<{active: boolean, x: number, y: number, age: number, maxAge: number, maxRx: number, alpha: number}>} */
  const splashes = [];
  for (let i = 0; i < MAX_SPLASHES; i++) {
    splashes.push({ active: false, x: 0, y: 0, age: 0, maxAge: 0.34, maxRx: 7, alpha: 0.4 });
  }

  let activeCount = 0;
  let splashCursor = 0;
  let condition = 'clear';
  let intensity = 0;
  let slantRad = 0.14;
  let rainColor = '#bfd9f8';
  let splashColor = '#d9ecff';
  let sleetColor = '#d2e4f8';
  let initialized = false;

  /**
   * Initialize or respawn a single raindrop in the pool.
   *
   * @param {typeof drops[number]} drop
   * @param {number} width
   * @param {number} height
   * @param {boolean} randomY
   */
  function spawnDrop(drop, width, height, randomY) {
    const depth = Math.random();
    const isDrizzle = condition === 'drizzle';
    const isSleet = condition === 'sleet';
    const isPellet = isSleet && Math.random() < 0.42;

    drop.depth = depth;
    drop.isPellet = isPellet;
    drop.x = (Math.random() * 1.35 - 0.25) * width;
    drop.y = randomY ? Math.random() * height : -20 - Math.random() * 90;

    if (isPellet) {
      drop.len = 4 + depth * 5;
      drop.speed = (480 + depth * 340) * (0.85 + intensity * 0.35);
      drop.alpha = 0.42 + depth * 0.42;
    } else if (isDrizzle) {
      drop.len = 8 + depth * 10;
      drop.speed = (360 + depth * 280) * (0.8 + intensity * 0.3);
      drop.alpha = 0.16 + depth * 0.24;
    } else {
      drop.len = 14 + depth * 22;
      drop.speed = (620 + depth * 480) * (0.85 + intensity * 0.4);
      drop.alpha = 0.22 + depth * 0.4;
    }
  }

  /**
   * Spawn a delicate lake/ground splash ripple from the fixed splash pool.
   *
   * @param {number} x
   * @param {number} y
   * @param {number} depth
   */
  function spawnSplash(x, y, depth) {
    const sp = splashes[splashCursor];
    splashCursor = (splashCursor + 1) % MAX_SPLASHES;
    sp.active = true;
    sp.x = x;
    sp.y = y;
    sp.age = 0;
    sp.maxAge = 0.24 + depth * 0.18;
    sp.maxRx = 4 + depth * 7;
    sp.alpha = 0.22 + depth * 0.28;
  }

  /**
   * Configure rain state for current descriptor, palette, viewport, and adaptive quality.
   *
   * @param {object} descriptor
   * @param {object} palette
   * @param {number} width
   * @param {number} height
   * @param {number} qualityScale
   */
  function configure(descriptor, palette, width, height, qualityScale) {
    const prevCount = activeCount;
    condition = descriptor?.condition ?? 'clear';
    intensity = clamp(descriptor?.intensity ?? 0.5, 0, 1);
    slantRad = computeRainSlantRad(descriptor?.windSpeedKmh ?? 12);
    rainColor = palette?.precipitation?.rainColor ?? '#bfd9f8';
    splashColor = palette?.precipitation?.rainSplashColor ?? '#d9ecff';
    sleetColor = palette?.precipitation?.sleetColor ?? '#d2e4f8';

    activeCount = computeRainCount(condition, intensity, width, height, qualityScale);

    if (activeCount === 0) {
      initialized = false;
      for (let i = 0; i < MAX_SPLASHES; i++) {
        splashes[i].active = false;
      }
      return;
    }

    if (!initialized) {
      for (let i = 0; i < activeCount; i++) {
        spawnDrop(drops[i], width, height, true);
      }
      initialized = true;
    } else if (activeCount > prevCount) {
      for (let i = prevCount; i < activeCount; i++) {
        spawnDrop(drops[i], width, height, true);
      }
    }
  }

  /**
   * Advance raindrops and splash rings.
   *
   * @param {number} dtSec
   * @param {number} width
   * @param {number} height
   * @param {boolean} reducedMotion
   */
  function update(dtSec, width, height, reducedMotion) {
    if (reducedMotion || activeCount === 0) return;

    const dt = clamp(dtSec, 0, 0.06);
    const sinA = Math.sin(slantRad);
    const cosA = Math.cos(slantRad);
    const splashMinY = height * 0.44;
    const splashMaxY = height * 0.96;

    for (let i = 0; i < activeCount; i++) {
      const d = drops[i];
      d.x += sinA * d.speed * dt;
      d.y += cosA * d.speed * dt;

      // Ground / lake surface impact height scales with perspective depth
      const impactY = splashMinY + d.depth * (splashMaxY - splashMinY);
      if (d.y >= impactY && d.depth > 0.35 && Math.random() < (condition === 'drizzle' ? 0.14 : 0.32)) {
        spawnSplash(d.x, impactY, d.depth);
        spawnDrop(d, width, height, false);
      } else if (d.y > height + 30 || d.x > width + 80) {
        spawnDrop(d, width, height, false);
      }
    }

    for (let i = 0; i < MAX_SPLASHES; i++) {
      const sp = splashes[i];
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.maxAge) {
        sp.active = false;
      }
    }
  }

  /**
   * Render active raindrops and splash rings onto the shared weather canvas.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {boolean} reducedMotion
   */
  function render(ctx, reducedMotion) {
    if (reducedMotion || activeCount === 0) return;

    const sinA = Math.sin(slantRad);
    const cosA = Math.cos(slantRad);

    ctx.save();
    ctx.lineCap = 'round';

    // Draw rain streaks
    for (let i = 0; i < activeCount; i++) {
      const d = drops[i];
      ctx.globalAlpha = d.alpha;
      if (d.isPellet) {
        ctx.fillStyle = sleetColor;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 1.3 + d.depth * 1.1, 2.2 + d.depth * 1.8, -slantRad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = rainColor;
        ctx.lineWidth = 0.75 + d.depth * 1.05;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - sinA * d.len, d.y - cosA * d.len);
        ctx.stroke();
      }
    }

    // Draw elliptical water / ground splash ripples
    ctx.strokeStyle = splashColor;
    ctx.lineWidth = 0.9;
    for (let i = 0; i < MAX_SPLASHES; i++) {
      const sp = splashes[i];
      if (!sp.active) continue;
      const p = sp.age / sp.maxAge;
      const rx = sp.maxRx * (0.25 + p * 0.95);
      const ry = rx * 0.28;
      ctx.globalAlpha = sp.alpha * (1 - p);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny crown bounce droplet in early splash phase
      if (p < 0.45) {
        const bounceY = sp.y - Math.sin((p / 0.45) * Math.PI) * (3 + sp.maxRx * 0.35);
        ctx.fillStyle = splashColor;
        ctx.beginPath();
        ctx.arc(sp.x, bounceY, 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /**
   * Reset all active drops and splashes.
   */
  function reset() {
    activeCount = 0;
    initialized = false;
    for (let i = 0; i < MAX_SPLASHES; i++) {
      splashes[i].active = false;
    }
  }

  return {
    configure,
    update,
    render,
    reset,
  };
}
