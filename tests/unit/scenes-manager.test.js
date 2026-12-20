import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DPR,
  TRANSITION_DURATION_MS,
  computeAdaptiveQuality,
  computeCanvasMetrics,
  createSceneManager,
  easeInOutCubic,
  normalizeDescriptor,
} from '../../js/scenes/scene-manager.js';
import { PRESETS, PRESET_KEYS } from '../../js/scenes/presets.js';

/**
 * Create a lightweight dependency-free DOM/Canvas/rAF mock for testing scene-manager lifecycle in Node.
 */
function createMockEnvironment({ osReducedMotion = false, dpr = 2 } = {}) {
  const listeners = new Map();
  let nextRafId = 1;
  const rafQueue = new Map();

  class MockStyle {
    constructor() {
      this.props = new Map();
    }
    setProperty(k, v) {
      this.props.set(k, String(v));
    }
    getPropertyValue(k) {
      return this.props.get(k) ?? '';
    }
  }

  class MockElement {
    constructor(tagName, ownerDocument) {
      this.tagName = tagName;
      this.ownerDocument = ownerDocument;
      this.className = '';
      this.attributes = new Map();
      this.children = [];
      this.parentNode = null;
      this.style = new MockStyle();
      this.clientWidth = 1440;
      this.clientHeight = 900;
      this.width = 0;
      this.height = 0;
    }
    setAttribute(k, v) {
      this.attributes.set(k, String(v));
    }
    getAttribute(k) {
      return this.attributes.get(k) ?? null;
    }
    appendChild(child) {
      if (child.parentNode) child.remove();
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    getBoundingClientRect() {
      return { width: this.clientWidth, height: this.clientHeight };
    }
    querySelectorAll(selector) {
      const results = [];
      const walk = (node) => {
        for (const c of node.children) {
          if (selector === '*' || (selector === 'path[opacity="0.28"]' && c.tagName === 'path' && c.getAttribute('opacity') === '0.28')) {
            results.push(c);
          }
          walk(c);
        }
      };
      walk(this);
      return results;
    }
    getContext() {
      return {
        setTransform() {},
        clearRect() {},
        save() {},
        restore() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        fill() {},
        arc() {},
        ellipse() {},
        fillRect() {},
        createRadialGradient() {
          return { addColorStop() {} };
        },
      };
    }
  }

  const mqlListeners = new Set();
  const mql = {
    matches: osReducedMotion,
    addEventListener(type, fn) {
      if (type === 'change') mqlListeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'change') mqlListeners.delete(fn);
    },
  };

  const docListeners = new Map();
  const win = {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: dpr,
    matchMedia() {
      return mql;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    requestAnimationFrame(cb) {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id) {
      rafQueue.delete(id);
    },
  };

  const doc = {
    defaultView: win,
    visibilityState: 'visible',
    documentElement: null,
    createElement(tag) {
      return new MockElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new MockElement(tag, doc);
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
  };
  doc.documentElement = new MockElement('html', doc);
  const rootEl = new MockElement('div', doc);

  return {
    doc,
    win,
    rootEl,
    rafQueue,
    listeners,
    docListeners,
    mqlListeners,
    stepFrame(nowMs) {
      const pending = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of pending) cb(nowMs);
    },
    setVisibility(state) {
      doc.visibilityState = state;
      for (const fn of docListeners.get('visibilitychange') ?? []) fn();
    },
    setOsReducedMotion(flag) {
      mql.matches = flag;
      for (const fn of mqlListeners) fn({ matches: flag });
    },
  };
}

test('pure helpers validate DPR cap, transition timing, easing, and adaptive quality', () => {
  assert.ok(TRANSITION_DURATION_MS >= 600);
  assert.equal(MAX_DPR, 2);

  const highDpr = computeCanvasMetrics(1440, 900, 3.5);
  assert.equal(highDpr.dpr, 2);
  assert.equal(highDpr.pixelWidth, 2880);
  assert.equal(highDpr.pixelHeight, 1800);

  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);

  assert.ok(computeAdaptiveQuality(1, 30) < 1);
  assert.ok(computeAdaptiveQuality(0.5, 12) > 0.5);
  assert.equal(computeAdaptiveQuality(0.35, 45), 0.35);

  const fallback = normalizeDescriptor({ condition: 'bogus', phase: 'noon', cloudCover: 250, intensity: -3 });
  assert.equal(fallback.condition, 'partly-cloudy');
  assert.equal(fallback.phase, 'day');
  assert.equal(fallback.cloudCover, 100);
  assert.equal(fallback.intensity, 0);
});

test('createSceneManager switches all 36 presets with constant DOM count, handles visibility & reduced motion, and cleans up on destroy', () => {
  const env = createMockEnvironment({ osReducedMotion: false, dpr: 3 });
  const manager = createSceneManager(env.rootEl);

  const initialNodeCount = env.rootEl.querySelectorAll('*').length;
  assert.ok(initialNodeCount > 40, 'mounted scene layers inside #sky');
  assert.equal(env.rafQueue.size, 1, 'single rAF loop active');

  // Switch repeatedly across all 36 presets twice (72 switches) to verify zero DOM/listener leak
  let now = 100;
  for (let pass = 0; pass < 2; pass++) {
    for (const key of PRESET_KEYS) {
      manager.setScene(PRESETS[key]);
      env.stepFrame(now);
      now += 200;
      env.stepFrame(now);
      now += 600;
      env.stepFrame(now);
      const tone = env.doc.documentElement.getAttribute('data-scene-tone');
      assert.ok(tone === 'bright' || tone === 'dim');
    }
  }
  assert.equal(env.rootEl.querySelectorAll('*').length, initialNodeCount, 'DOM node count stays constant across 72 preset switches');
  assert.equal(env.rafQueue.size, 1, 'still strictly a single rAF loop');

  // Tab hidden pauses loop; visible resumes loop
  env.setVisibility('hidden');
  assert.equal(env.rafQueue.size, 0);
  env.setVisibility('visible');
  assert.equal(env.rafQueue.size, 1);

  // Reduced motion stops continuous loop once transition settles
  manager.setReducedMotion(true);
  assert.equal(env.rafQueue.size, 0);

  // Transition in reduced motion runs until complete, then halts rAF automatically
  manager.setScene(PRESETS['clear-night']);
  assert.equal(env.rafQueue.size, 1);
  env.stepFrame(now + 100);
  env.stepFrame(now + 950);
  assert.equal(env.rafQueue.size, 0, 'rAF stops once reduced-motion crossfade finishes');
  assert.equal(env.doc.documentElement.getAttribute('data-scene-tone'), 'dim');

  // OS prefers-reduced-motion overrides explicit false (matches reduced motion even in auto)
  env.setOsReducedMotion(true);
  manager.setReducedMotion(false);
  assert.equal(env.rafQueue.size, 0);
  env.setOsReducedMotion(false);
  assert.equal(env.rafQueue.size, 1);

  // Pause & resume
  manager.pause();
  assert.equal(env.rafQueue.size, 0);
  manager.resume();
  assert.equal(env.rafQueue.size, 1);

  // Full cleanup in destroy()
  manager.destroy();
  assert.equal(env.rafQueue.size, 0);
  assert.equal(env.rootEl.children.length, 0);
  assert.equal(env.listeners.get('resize')?.size ?? 0, 0);
  assert.equal(env.docListeners.get('visibilitychange')?.size ?? 0, 0);
  assert.equal(env.mqlListeners.size, 0);

  // Post-destroy calls are safe no-ops
  manager.setScene(PRESETS['rain-day']);
  manager.resume();
  assert.equal(env.rafQueue.size, 0);
});
