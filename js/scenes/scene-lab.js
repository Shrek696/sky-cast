/**
 * Standalone Scene Lab harness controller for tests/scene-lab.html.
 * Allows switching across all 36 presets, toggling reduced motion and pause,
 * running a 36-preset switch stress pass, and inspecting live frame-time telemetry.
 *
 * @module scenes/scene-lab
 */

import { createSceneManager } from './scene-manager.js';
import { PRESETS, PRESET_KEYS, getPreset } from './presets.js';

/**
 * Format a preset key like "partly-cloudy-dawn" into a readable label.
 *
 * @param {string} key
 * @returns {string}
 */
function formatPresetLabel(key) {
  const parts = key.split('-');
  const phase = parts.pop() ?? '';
  const condition = parts.join(' ');
  const cap = (s) => s.replace(/\b\w/g, (ch) => ch.toUpperCase());
  return `${cap(condition)} · ${cap(phase)}`;
}

/**
 * Mount the interactive Scene Lab harness.
 */
function initSceneLab() {
  const skyEl = document.getElementById('sky');
  const selectEl = /** @type {HTMLSelectElement|null} */ (document.getElementById('lab-select'));
  const gridEl = document.getElementById('lab-preset-grid');
  const reducedBtn = document.getElementById('lab-reduced');
  const pauseBtn = document.getElementById('lab-pause');
  const stressBtn = document.getElementById('lab-stress');
  const titleEl = document.getElementById('lab-scene-name');
  const metaEl = document.getElementById('lab-scene-meta');
  const frameMsEl = document.getElementById('lab-frame-ms');
  const peakMsEl = document.getElementById('lab-peak-ms');
  const fpsEl = document.getElementById('lab-fps');
  const toneEl = document.getElementById('lab-tone');
  const nodesEl = document.getElementById('lab-nodes');

  if (!skyEl || !selectEl || !gridEl || !reducedBtn || !pauseBtn || !stressBtn) {
    return;
  }

  const manager = createSceneManager(skyEl);
  let activeKey = 'partly-cloudy-day';
  let reducedMotion = false;
  let paused = false;
  let stressTimer = 0;

  /** @type {Map<string, HTMLButtonElement>} */
  const presetButtons = new Map();

  // Populate dropdown and preset button grid using safe DOM APIs
  for (const key of PRESET_KEYS) {
    const label = formatPresetLabel(key);

    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = label;
    selectEl.appendChild(opt);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sc-lab__preset';
    btn.textContent = label;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => applyPreset(key));
    gridEl.appendChild(btn);
    presetButtons.set(key, btn);
  }

  /**
   * Switch to a preset by key and update controls and hero readout.
   *
   * @param {string} key
   */
  function applyPreset(key) {
    const preset = getPreset(key);
    if (!preset) return;
    activeKey = key;
    manager.setScene(preset);
    selectEl.value = key;

    for (const [btnKey, btn] of presetButtons.entries()) {
      btn.setAttribute('aria-pressed', btnKey === key ? 'true' : 'false');
    }

    if (titleEl) {
      titleEl.textContent = formatPresetLabel(key);
    }
    if (metaEl) {
      metaEl.textContent = `${preset.temperatureC}°C · Cloud cover ${preset.cloudCover}% · Wind ${preset.windSpeedKmh} km/h · Intensity ${preset.intensity}`;
    }
    if (toneEl) {
      toneEl.textContent = document.documentElement.getAttribute('data-scene-tone') ?? 'bright';
    }
    if (nodesEl) {
      nodesEl.textContent = String(skyEl.querySelectorAll('*').length);
    }
  }

  selectEl.addEventListener('change', () => {
    applyPreset(selectEl.value);
  });

  reducedBtn.addEventListener('click', () => {
    reducedMotion = !reducedMotion;
    manager.setReducedMotion(reducedMotion);
    reducedBtn.setAttribute('aria-pressed', reducedMotion ? 'true' : 'false');
    reducedBtn.textContent = reducedMotion ? 'Reduced motion: On' : 'Reduced motion: Off';
  });

  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    if (paused) {
      manager.pause();
    } else {
      manager.resume();
    }
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  });

  stressBtn.addEventListener('click', () => {
    if (stressTimer) {
      window.clearInterval(stressTimer);
      stressTimer = 0;
      stressBtn.textContent = 'Cycle all 36';
      return;
    }
    let idx = 0;
    stressBtn.textContent = 'Stop cycle';
    applyPreset(PRESET_KEYS[idx++]);
    stressTimer = window.setInterval(() => {
      if (idx >= PRESET_KEYS.length) {
        window.clearInterval(stressTimer);
        stressTimer = 0;
        stressBtn.textContent = 'Cycle all 36';
        return;
      }
      applyPreset(PRESET_KEYS[idx++]);
    }, 850);
  });

  // Read initial ?scene=<key> if provided and valid
  const params = new URLSearchParams(window.location.search);
  const queryKey = params.get('scene');
  const initialKey = queryKey && Object.hasOwn(PRESETS, queryKey) ? queryKey : activeKey;
  applyPreset(initialKey);

  // Lightweight frame-time observer for telemetry display
  let lastTs = 0;
  let emaMs = 16.6;
  let peakMs = 0;
  let sampleCount = 0;

  function measureFrame(now) {
    if (lastTs > 0) {
      const dt = now - lastTs;
      if (dt > 0 && dt < 500) {
        emaMs = emaMs * 0.88 + dt * 0.12;
        if (dt > peakMs) peakMs = dt;
        sampleCount++;
      }
    }
    lastTs = now;

    if (sampleCount >= 18) {
      sampleCount = 0;
      if (frameMsEl) frameMsEl.textContent = `${emaMs.toFixed(1)} ms`;
      if (peakMsEl) peakMsEl.textContent = `${peakMs.toFixed(1)} ms`;
      if (fpsEl) fpsEl.textContent = `${Math.round(1000 / Math.max(1, emaMs))}`;
      if (nodesEl) nodesEl.textContent = String(skyEl.querySelectorAll('*').length);
      peakMs *= 0.85;
    }
    window.requestAnimationFrame(measureFrame);
  }
  window.requestAnimationFrame(measureFrame);

  window.addEventListener('pagehide', () => {
    if (stressTimer) window.clearInterval(stressTimer);
    manager.destroy();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSceneLab, { once: true });
} else {
  initSceneLab();
}
