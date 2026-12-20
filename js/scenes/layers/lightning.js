/**
 * Thunderstorm lightning bolt and atmospheric sky flash layer.
 * Generates forked procedural lightning bolts descending toward the alpine ridgeline
 * and enforces a hard WCAG-safe cap of at most 3 flashes per rolling 1000 ms window.
 * Completely disabled under reduced motion.
 *
 * @module scenes/layers/lightning
 */

import { clamp } from '../sky-palettes.js';

export const MAX_FLASHES_PER_SECOND = 3;
export const MIN_FLASH_SPACING_MS = 350;

/**
 * Determine whether a new flash is allowed at `nowMs` given recent flash timestamps,
 * guaranteeing strictly at most 3 flashes in any rolling 1000 ms window.
 *
 * @param {number[]} recentFlashTimestampsMs
 * @param {number} nowMs
 * @returns {boolean}
 */
export function canTriggerFlash(recentFlashTimestampsMs, nowMs) {
  let countInWindow = 0;
  let latest = -Infinity;

  for (let i = 0; i < recentFlashTimestampsMs.length; i++) {
    const ts = recentFlashTimestampsMs[i];
    if (nowMs - ts < 1000) {
      countInWindow++;
      if (ts > latest) latest = ts;
    }
  }

  if (countInWindow >= MAX_FLASHES_PER_SECOND) return false;
  if (nowMs - latest < MIN_FLASH_SPACING_MS) return false;
  return true;
}

/**
 * Generate a forked lightning bolt polyline from cloud deck toward alpine ridges.
 *
 * @param {number} startX
 * @param {number} startY
 * @param {number} endY
 * @param {() => number} [rng=Math.random]
 * @returns {{trunk: Array<{x: number, y: number}>, branches: Array<Array<{x: number, y: number}>>}}
 */
export function generateLightningBolt(startX, startY, endY, rng = Math.random) {
  const segments = 11;
  const totalDy = Math.max(60, endY - startY);
  const stepY = totalDy / segments;
  const trunk = [{ x: startX, y: startY }];
  const branches = [];

  let cx = startX;
  let cy = startY;

  for (let i = 1; i <= segments; i++) {
    const jitter = (rng() - 0.5) * 44;
    cx += jitter;
    cy = startY + i * stepY;
    trunk.push({ x: cx, y: cy });

    // Fork 2-3 secondary jagged branches along mid trunk
    if (i >= 2 && i <= segments - 3 && rng() < 0.45 && branches.length < 3) {
      const dir = rng() < 0.5 ? -1 : 1;
      const branchPts = [{ x: cx, y: cy }];
      let bx = cx;
      let by = cy;
      const bSteps = 3 + Math.floor(rng() * 3);
      for (let b = 0; b < bSteps; b++) {
        bx += dir * (12 + rng() * 24) + (rng() - 0.5) * 10;
        by += stepY * (0.55 + rng() * 0.45);
        branchPts.push({ x: bx, y: by });
      }
      branches.push(branchPts);
    }
  }

  return { trunk, branches };
}

/**
 * Create the lightning storm controller and canvas renderer.
 *
 * @param {() => number} [rng=Math.random]
 * @returns {{configure: (descriptor: object, palette: object) => void, update: (dtSec: number, nowMs: number, width: number, height: number, reducedMotion: boolean) => number, render: (ctx: CanvasRenderingContext2D, width: number, height: number, reducedMotion: boolean) => void, getFlashHistory: () => number[], reset: () => void}}
 */
export function createLightningLayer(rng = Math.random) {
  let active = false;
  let intensity = 0.8;
  let boltColor = '#f5f8ff';
  let flashColor = '#9cb8ff';

  /** @type {number[]} */
  const flashTimestamps = [];
  let nextStrikeMs = 0;
  let pendingRestrikeMs = 0;
  let flashAlpha = 0;
  let boltAlpha = 0;
  /** @type {{trunk: Array<{x: number, y: number}>, branches: Array<Array<{x: number, y: number}>>}|null} */
  let currentBolt = null;

  /**
   * Prune timestamps older than 1000 ms to keep history bounded.
   *
   * @param {number} nowMs
   */
  function pruneHistory(nowMs) {
    let write = 0;
    for (let i = 0; i < flashTimestamps.length; i++) {
      if (nowMs - flashTimestamps[i] < 1000) {
        flashTimestamps[write++] = flashTimestamps[i];
      }
    }
    flashTimestamps.length = write;
  }

  /**
   * Attempt to fire a lightning bolt and atmospheric sky flash.
   *
   * @param {number} nowMs
   * @param {number} width
   * @param {number} height
   * @param {boolean} isRestrike
   * @returns {boolean}
   */
  function triggerStrike(nowMs, width, height, isRestrike) {
    pruneHistory(nowMs);
    if (!canTriggerFlash(flashTimestamps, nowMs)) {
      return false;
    }

    flashTimestamps.push(nowMs);
    flashAlpha = isRestrike ? 0.42 + intensity * 0.2 : 0.56 + intensity * 0.24;
    boltAlpha = isRestrike ? 0.85 : 1.0;

    if (!isRestrike || !currentBolt) {
      // Position bolt cleanly in the upper-right / center-right alpine sky
      const startX = width * (0.44 + rng() * 0.42);
      const startY = height * (0.04 + rng() * 0.08);
      const endY = height * (0.34 + rng() * 0.1);
      currentBolt = generateLightningBolt(startX, startY, endY, rng);
    }
    return true;
  }

  /**
   * Configure thunderstorm state and palette colors.
   *
   * @param {object} descriptor
   * @param {object} palette
   */
  function configure(descriptor, palette) {
    const isStorm = descriptor?.condition === 'thunderstorm';
    if (!isStorm) {
      active = false;
      flashAlpha = 0;
      boltAlpha = 0;
      currentBolt = null;
      pendingRestrikeMs = 0;
      nextStrikeMs = 0;
      return;
    }
    active = true;
    intensity = clamp(descriptor?.intensity ?? 0.85, 0.2, 1);
    boltColor = palette?.lightning?.boltColor ?? '#f5f8ff';
    flashColor = palette?.lightning?.flashColor ?? '#9cb8ff';
  }

  /**
   * Step lightning timers and return current sky flash intensity [0..1].
   *
   * @param {number} dtSec
   * @param {number} nowMs
   * @param {number} width
   * @param {number} height
   * @param {boolean} reducedMotion
   * @returns {number}
   */
  function update(dtSec, nowMs, width, height, reducedMotion) {
    if (!active || reducedMotion) {
      flashAlpha = 0;
      boltAlpha = 0;
      currentBolt = null;
      pendingRestrikeMs = 0;
      return 0;
    }

    const dt = clamp(dtSec, 0, 0.1);
    pruneHistory(nowMs);

    // Schedule initial strike shortly after entering thunderstorm
    if (nextStrikeMs === 0) {
      nextStrikeMs = nowMs + 1100 + rng() * 1800;
    }

    if (pendingRestrikeMs > 0 && nowMs >= pendingRestrikeMs) {
      pendingRestrikeMs = 0;
      triggerStrike(nowMs, width, height, true);
    } else if (nowMs >= nextStrikeMs) {
      const fired = triggerStrike(nowMs, width, height, false);
      const baseGap = 4600 - intensity * 1600;
      nextStrikeMs = nowMs + baseGap + rng() * 3400;
      if (fired && rng() < 0.45) {
        // Optional subtle secondary flicker well above MIN_FLASH_SPACING_MS
        pendingRestrikeMs = nowMs + MIN_FLASH_SPACING_MS + 60 + rng() * 140;
      }
    }

    // Smooth exponential decay of sky flash and bolt afterglow
    if (flashAlpha > 0.005) {
      flashAlpha *= Math.exp(-dt * 9.5);
    } else {
      flashAlpha = 0;
    }

    if (boltAlpha > 0.005) {
      boltAlpha *= Math.exp(-dt * 12.0);
    } else {
      boltAlpha = 0;
      currentBolt = null;
    }

    return flashAlpha;
  }

  /**
   * Draw active lightning bolt and subtle radial sky flash onto canvas.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {boolean} reducedMotion
   */
  function render(ctx, width, height, reducedMotion) {
    if (!active || reducedMotion || (flashAlpha <= 0.005 && boltAlpha <= 0.005)) return;

    ctx.save();

    // Soft atmospheric radial sky illumination centered near bolt origin
    if (flashAlpha > 0.005) {
      const originX = currentBolt ? currentBolt.trunk[0].x : width * 0.65;
      const originY = currentBolt ? currentBolt.trunk[0].y : height * 0.14;
      const radius = Math.max(width, height) * 0.72;
      const grad = ctx.createRadialGradient(originX, originY, 10, originX, originY, radius);
      grad.addColorStop(0, flashColor);
      grad.addColorStop(1, 'rgba(156, 184, 255, 0)');
      ctx.globalAlpha = clamp(flashAlpha * 0.46, 0, 0.42);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Forked bolt trunk and branches with luminous outer glow + white core
    if (currentBolt && boltAlpha > 0.01) {
      const drawPath = (pts) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      };

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer atmospheric violet-blue glow
      ctx.strokeStyle = flashColor;
      ctx.globalAlpha = boltAlpha * 0.42;
      ctx.lineWidth = 7;
      drawPath(currentBolt.trunk);
      ctx.lineWidth = 4;
      for (const br of currentBolt.branches) drawPath(br);

      // Crisp luminous core
      ctx.strokeStyle = boltColor;
      ctx.globalAlpha = boltAlpha * 0.96;
      ctx.lineWidth = 2.1;
      drawPath(currentBolt.trunk);
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = boltAlpha * 0.78;
      for (const br of currentBolt.branches) drawPath(br);
    }

    ctx.restore();
  }

  /**
   * Return a copy of recent flash timestamps (for diagnostics and tests).
   *
   * @returns {number[]}
   */
  function getFlashHistory() {
    return [...flashTimestamps];
  }

  /**
   * Clear storm timers and active visuals.
   */
  function reset() {
    active = false;
    flashTimestamps.length = 0;
    nextStrikeMs = 0;
    pendingRestrikeMs = 0;
    flashAlpha = 0;
    boltAlpha = 0;
    currentBolt = null;
  }

  return {
    configure,
    update,
    render,
    getFlashHistory,
    reset,
  };
}
