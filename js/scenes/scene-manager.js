/**
 * SkyCast Atmosphere & Scene Manager.
 * Orchestrates the full-bleed alpine sky, stars, sun/moon, parallax volumetric clouds,
 * original SVG alpine lake & peak landscape, drifting valley fog, and DPR-capped
 * weather particle/lightning canvas within a single rAF loop.
 *
 * @module scenes/scene-manager
 */

import {
  buildSkyGradient,
  clamp,
  interpolatePalette,
  normalizeCondition,
  normalizePhase,
  resolveScenePalette,
} from './sky-palettes.js';
import { createLandscapeLayer } from './layers/landscape.js';
import { createStarsLayer } from './layers/stars.js';
import { createSunLayer } from './layers/sun.js';
import { createCloudsLayer } from './layers/clouds.js';
import { createFogLayer } from './layers/fog.js';
import { createRainLayer } from './layers/rain.js';
import { createSnowLayer } from './layers/snow.js';
import { createLightningLayer } from './layers/lightning.js';

export const TRANSITION_DURATION_MS = 750;
export const MAX_DPR = 2;

/** @type {Readonly<{condition: string, intensity: number, phase: string, isDay: boolean, cloudCover: number, windSpeedKmh: number, temperatureC: number}>} */
const DEFAULT_DESCRIPTOR = Object.freeze({
  condition: 'partly-cloudy',
  intensity: 0.35,
  phase: 'day',
  isDay: true,
  cloudCover: 44,
  windSpeedKmh: 12,
  temperatureC: 14,
});

/**
 * Cubic ease-in-out curve for smooth, flash-free scene crossfades.
 *
 * @param {number} t - Progress in [0, 1].
 * @returns {number}
 */
export function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
}

/**
 * Normalize an incoming SceneDescriptor with safe defaults.
 *
 * @param {object} [raw]
 * @returns {{condition: string, intensity: number, phase: string, isDay: boolean, cloudCover: number, windSpeedKmh: number, temperatureC: number}}
 */
export function normalizeDescriptor(raw) {
  const src = raw && typeof raw === 'object' ? raw : DEFAULT_DESCRIPTOR;
  const condition = normalizeCondition(src.condition ?? DEFAULT_DESCRIPTOR.condition);
  const phase = normalizePhase(src.phase ?? DEFAULT_DESCRIPTOR.phase);
  const isDay = typeof src.isDay === 'boolean' ? src.isDay : phase === 'day' || phase === 'dawn';

  return {
    condition,
    intensity: clamp(typeof src.intensity === 'number' ? src.intensity : DEFAULT_DESCRIPTOR.intensity, 0, 1),
    phase,
    isDay,
    cloudCover: clamp(typeof src.cloudCover === 'number' ? src.cloudCover : DEFAULT_DESCRIPTOR.cloudCover, 0, 100),
    windSpeedKmh: clamp(typeof src.windSpeedKmh === 'number' ? src.windSpeedKmh : DEFAULT_DESCRIPTOR.windSpeedKmh, 0, 150),
    temperatureC: typeof src.temperatureC === 'number' && Number.isFinite(src.temperatureC)
      ? src.temperatureC
      : DEFAULT_DESCRIPTOR.temperatureC,
  };
}

/**
 * Compute adaptive particle quality multiplier from smoothed frame duration (ms).
 * Scales down smoothly if frame times exceed 22 ms and recovers when comfortably under 15.5 ms.
 *
 * @param {number} currentQuality - Current multiplier [0.35..1].
 * @param {number} emaFrameMs - Exponential moving average frame time in ms.
 * @returns {number}
 */
export function computeAdaptiveQuality(currentQuality, emaFrameMs) {
  const q = clamp(currentQuality, 0.35, 1);
  if (!Number.isFinite(emaFrameMs) || emaFrameMs <= 0) return q;
  if (emaFrameMs > 28) return clamp(q - 0.14, 0.35, 1);
  if (emaFrameMs > 22) return clamp(q - 0.06, 0.35, 1);
  if (emaFrameMs < 15.5 && q < 1) return clamp(q + 0.03, 0.35, 1);
  return q;
}

/**
 * Compute DPR-capped canvas pixel dimensions.
 *
 * @param {number} cssWidth
 * @param {number} cssHeight
 * @param {number} [devicePixelRatio=1]
 * @returns {{width: number, height: number, dpr: number, pixelWidth: number, pixelHeight: number}}
 */
export function computeCanvasMetrics(cssWidth, cssHeight, devicePixelRatio = 1) {
  const width = Math.max(1, Math.round(Number.isFinite(cssWidth) ? cssWidth : 1));
  const height = Math.max(1, Math.round(Number.isFinite(cssHeight) ? cssHeight : 1));
  const dpr = clamp(Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1, 1, MAX_DPR);
  return {
    width,
    height,
    dpr,
    pixelWidth: Math.max(1, Math.round(width * dpr)),
    pixelHeight: Math.max(1, Math.round(height * dpr)),
  };
}

/**
 * Create the SkyCast scene manager mounted inside `#sky` (rootEl).
 *
 * @param {HTMLElement} rootEl
 * @returns {{setScene: (descriptor: object) => void, setReducedMotion: (bool: boolean) => void, pause: () => void, resume: () => void, destroy: () => void}}
 */
export function createSceneManager(rootEl) {
  if (!rootEl || typeof rootEl.appendChild !== 'function') {
    throw new TypeError('createSceneManager requires a valid DOM container element.');
  }

  const doc = rootEl.ownerDocument ?? document;
  const win = doc.defaultView ?? window;

  // Root layer container (single removable host for clean destroy)
  const stage = doc.createElement('div');
  stage.className = 'sc-sky__stage';
  stage.setAttribute('aria-hidden', 'true');

  // 1. Sky backdrop
  const backdrop = doc.createElement('div');
  backdrop.className = 'sc-sky__backdrop';

  // 2. Far sky sub-layers (behind mountains: stars, celestial sun/moon, high cirrus clouds)
  const farSkyHost = doc.createElement('div');
  farSkyHost.className = 'sc-sky__far-sky';

  // 3. Landscape host (alpine peaks, pine headlands, alpine lake + reflections)
  const landscapeHost = doc.createElement('div');
  landscapeHost.className = 'sc-sky__landscape-host';

  // 4. Mid/near atmospheric layers (cumulus/stratus clouds, valley fog)
  const nearSkyHost = doc.createElement('div');
  nearSkyHost.className = 'sc-sky__near-sky';

  // 5. Single DPR-capped weather particle & lightning canvas
  const canvas = doc.createElement('canvas');
  canvas.className = 'sc-sky__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', { alpha: true });

  stage.appendChild(backdrop);
  stage.appendChild(farSkyHost);
  stage.appendChild(landscapeHost);
  stage.appendChild(nearSkyHost);
  stage.appendChild(canvas);
  rootEl.appendChild(stage);

  // Instantiate visual layers in back-to-front depth order
  const starsLayer = createStarsLayer(farSkyHost);
  const sunLayer = createSunLayer(farSkyHost);
  const landscapeLayer = createLandscapeLayer(landscapeHost);
  const cloudsLayer = createCloudsLayer(farSkyHost, nearSkyHost);
  const fogLayer = createFogLayer(nearSkyHost);
  const rainLayer = createRainLayer();
  const snowLayer = createSnowLayer();
  const lightningLayer = createLightningLayer();

  // State
  let destroyed = false;
  let manuallyPaused = false;
  let hiddenPaused = doc.visibilityState === 'hidden';
  let explicitReducedMotion = false;
  let osReducedMotion = false;
  let rafId = 0;

  let currentDescriptor = normalizeDescriptor(DEFAULT_DESCRIPTOR);
  let fromPalette = resolveScenePalette(currentDescriptor);
  let targetPalette = fromPalette;
  let activePalette = fromPalette;
  let transitionStartMs = 0;
  let transitionProgress = 1;

  let viewport = computeCanvasMetrics(
    rootEl.clientWidth || win.innerWidth || 1280,
    rootEl.clientHeight || win.innerHeight || 800,
    win.devicePixelRatio || 1,
  );

  let lastFrameMs = 0;
  let elapsedSec = 0;
  let emaFrameMs = 16.6;
  let qualityScale = 1;
  let framesSinceAdapt = 0;
  let lastAppliedFlash = 0;

  // Match OS prefers-reduced-motion even when user setting is 'auto'
  const motionQuery = typeof win.matchMedia === 'function'
    ? win.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  if (motionQuery) {
    osReducedMotion = Boolean(motionQuery.matches);
  }

  /**
   * Effective reduced-motion flag combining explicit setting and OS preference.
   *
   * @returns {boolean}
   */
  function isReducedMotion() {
    return explicitReducedMotion || osReducedMotion;
  }

  /**
   * Update document root `data-scene-tone` attribute for hero text contrast.
   *
   * @param {'bright'|'dim'} tone
   */
  function syncSceneTone(tone) {
    if (doc.documentElement) {
      doc.documentElement.setAttribute('data-scene-tone', tone);
    }
  }

  /**
   * Apply a palette snapshot across all visual layers.
   *
   * @param {object} palette
   * @param {number} [flash=0]
   */
  function applyVisualPalette(palette, flash = 0) {
    backdrop.style.setProperty('background-image', buildSkyGradient(palette));
    starsLayer.applyPalette(palette);
    sunLayer.applyPalette(palette);
    landscapeLayer.applyPalette(palette, flash);
    cloudsLayer.applyScene(currentDescriptor, palette, flash);
    fogLayer.applyScene(currentDescriptor, palette);
  }

  /**
   * Reconfigure canvas weather particle layers for current descriptor, palette, viewport, and quality.
   */
  function configureParticles() {
    rainLayer.configure(currentDescriptor, activePalette, viewport.width, viewport.height, qualityScale);
    snowLayer.configure(currentDescriptor, activePalette, viewport.width, viewport.height, qualityScale);
    lightningLayer.configure(currentDescriptor, activePalette);
  }

  /**
   * Clear canvas completely (used when entering reduced motion or switching to dry scenes).
   */
  function clearCanvas() {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  }

  /**
   * Resize the single DPR-capped canvas to match rootEl cleanly.
   */
  function resizeCanvas() {
    if (destroyed) return;
    const rect = rootEl.getBoundingClientRect ? rootEl.getBoundingClientRect() : null;
    const w = (rect && rect.width > 0) ? rect.width : (rootEl.clientWidth || win.innerWidth || 1280);
    const h = (rect && rect.height > 0) ? rect.height : (rootEl.clientHeight || win.innerHeight || 800);
    const next = computeCanvasMetrics(w, h, win.devicePixelRatio || 1);

    if (
      next.pixelWidth !== canvas.width
      || next.pixelHeight !== canvas.height
      || next.dpr !== viewport.dpr
    ) {
      viewport = next;
      canvas.width = viewport.pixelWidth;
      canvas.height = viewport.pixelHeight;
      if (ctx) {
        ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
      }
      configureParticles();
      if (isReducedMotion()) {
        clearCanvas();
      }
    }
  }

  /**
   * Whether the single rAF loop should stay scheduled.
   * Stops completely when paused, hidden, or settled in reduced motion.
   *
   * @returns {boolean}
   */
  function shouldRunLoop() {
    if (destroyed || manuallyPaused || hiddenPaused) return false;
    if (isReducedMotion() && transitionProgress >= 1) return false;
    return true;
  }

  /**
   * Stop any scheduled animation frame.
   */
  function stopLoop() {
    if (rafId !== 0) {
      win.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  /**
   * Start the single rAF loop if needed.
   */
  function ensureLoop() {
    if (rafId !== 0 || !shouldRunLoop()) return;
    lastFrameMs = 0;
    rafId = win.requestAnimationFrame(tick);
  }

  /**
   * Single rAF frame callback driving scene transitions, sky animation, particles, and lightning.
   *
   * @param {number} nowMs
   */
  function tick(nowMs) {
    rafId = 0;
    if (destroyed || manuallyPaused || hiddenPaused) return;

    const reduced = isReducedMotion();
    const rawDtMs = lastFrameMs > 0 ? nowMs - lastFrameMs : 16.6;
    lastFrameMs = nowMs;
    const dtMs = clamp(rawDtMs, 1, 100);
    const dtSec = dtMs / 1000;

    if (!reduced) {
      elapsedSec += dtSec;
      emaFrameMs = emaFrameMs * 0.9 + dtMs * 0.1;
      framesSinceAdapt++;
      if (framesSinceAdapt >= 30) {
        framesSinceAdapt = 0;
        const nextQuality = computeAdaptiveQuality(qualityScale, emaFrameMs);
        if (Math.abs(nextQuality - qualityScale) >= 0.02) {
          qualityScale = nextQuality;
          configureParticles();
        }
      }
    }

    // 1. Advance smooth >= 600 ms scene crossfade
    let paletteUpdated = false;
    if (transitionProgress < 1) {
      if (transitionStartMs === 0) {
        transitionStartMs = nowMs;
      }
      transitionProgress = clamp((nowMs - transitionStartMs) / TRANSITION_DURATION_MS, 0, 1);
      const eased = easeInOutCubic(transitionProgress);
      activePalette = interpolatePalette(fromPalette, targetPalette, eased);
      paletteUpdated = true;
    }

    // 2. Update lightning (always 0 under reduced motion)
    const flash = lightningLayer.update(dtSec, nowMs, viewport.width, viewport.height, reduced);
    const flashChanged = Math.abs(flash - lastAppliedFlash) > 0.008;

    if (paletteUpdated || flashChanged) {
      lastAppliedFlash = flash;
      applyVisualPalette(activePalette, flash);
    }

    // 3. Update animated atmospheric layers (static under reduced motion)
    starsLayer.update(elapsedSec, reduced);
    sunLayer.update(elapsedSec, reduced);
    cloudsLayer.update(dtSec, reduced);
    fogLayer.update(dtSec, reduced);
    landscapeLayer.updateShimmer(elapsedSec, reduced);

    // 4. Update & render DPR-capped weather canvas (cleared & idle under reduced motion)
    if (ctx) {
      ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
      ctx.clearRect(0, 0, viewport.width, viewport.height);

      if (!reduced) {
        rainLayer.update(dtSec, viewport.width, viewport.height, false);
        snowLayer.update(dtSec, elapsedSec, viewport.width, viewport.height, false);

        rainLayer.render(ctx, false);
        snowLayer.render(ctx, false);
        lightningLayer.render(ctx, viewport.width, viewport.height, false);
      }
    }

    if (shouldRunLoop()) {
      rafId = win.requestAnimationFrame(tick);
    }
  }

  /**
   * Handle OS prefers-reduced-motion media query updates.
   *
   * @param {MediaQueryListEvent} evt
   */
  function onMotionChange(evt) {
    osReducedMotion = Boolean(evt.matches);
    applyMotionMode();
  }

  /**
   * Pause automatically when tab is hidden, resume seamlessly when visible.
   */
  function onVisibilityChange() {
    hiddenPaused = doc.visibilityState === 'hidden';
    if (hiddenPaused) {
      stopLoop();
    } else {
      ensureLoop();
    }
  }

  /**
   * Apply reduced-motion state to all layers and loop scheduling.
   */
  function applyMotionMode() {
    const reduced = isReducedMotion();
    stage.setAttribute('data-reduced-motion', reduced ? 'true' : 'false');
    if (reduced) {
      lightningLayer.reset();
      lastAppliedFlash = 0;
      clearCanvas();
      starsLayer.update(0, true);
      sunLayer.update(0, true);
      applyVisualPalette(activePalette, 0);
      if (transitionProgress >= 1) {
        stopLoop();
      } else {
        ensureLoop();
      }
    } else {
      configureParticles();
      ensureLoop();
    }
  }

  // Event & Resize bindings
  let resizeObserver = null;
  if (typeof win.ResizeObserver === 'function') {
    resizeObserver = new win.ResizeObserver(resizeCanvas);
    resizeObserver.observe(rootEl);
  }
  win.addEventListener('resize', resizeCanvas, { passive: true });
  doc.addEventListener('visibilitychange', onVisibilityChange);
  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionChange);
  }

  // Initial render
  resizeCanvas();
  syncSceneTone(activePalette.tone);
  applyVisualPalette(activePalette, 0);
  configureParticles();
  applyMotionMode();

  /**
   * Transition smoothly (750 ms crossfade, no flash) to a new SceneDescriptor.
   *
   * @param {object} descriptor
   */
  function setScene(descriptor) {
    if (destroyed) return;
    const next = normalizeDescriptor(descriptor);
    const nextPalette = resolveScenePalette(next);

    currentDescriptor = next;
    fromPalette = activePalette;
    targetPalette = nextPalette;
    transitionStartMs = 0;
    transitionProgress = 0;

    syncSceneTone(nextPalette.tone);
    configureParticles();

    if (manuallyPaused || hiddenPaused) {
      // Snap cleanly if currently paused so UI stays coherent
      activePalette = nextPalette;
      transitionProgress = 1;
      applyVisualPalette(activePalette, 0);
      return;
    }

    ensureLoop();
  }

  /**
   * Explicitly enable or disable reduced-motion mode (OR'd with OS prefers-reduced-motion).
   *
   * @param {boolean} bool
   */
  function setReducedMotion(bool) {
    if (destroyed) return;
    explicitReducedMotion = Boolean(bool);
    applyMotionMode();
  }

  /**
   * Pause the animation loop.
   */
  function pause() {
    if (destroyed) return;
    manuallyPaused = true;
    stopLoop();
  }

  /**
   * Resume the animation loop.
   */
  function resume() {
    if (destroyed) return;
    manuallyPaused = false;
    ensureLoop();
  }

  /**
   * Stop animation, detach all listeners/observers, release canvas memory, and remove mounted DOM.
   */
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stopLoop();

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    win.removeEventListener('resize', resizeCanvas);
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    if (motionQuery && typeof motionQuery.removeEventListener === 'function') {
      motionQuery.removeEventListener('change', onMotionChange);
    }

    rainLayer.reset();
    snowLayer.reset();
    lightningLayer.reset();
    starsLayer.destroy();
    sunLayer.destroy();
    landscapeLayer.destroy();
    cloudsLayer.destroy();
    fogLayer.destroy();

    canvas.width = 0;
    canvas.height = 0;
    stage.remove();
  }

  return {
    setScene,
    setReducedMotion,
    pause,
    resume,
    destroy,
  };
}
