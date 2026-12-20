/**
 * Nocturnal starfield layer with deterministic multi-magnitude stars,
 * subtle spectral tints, faint Milky Way haze, and gentle twinkle.
 *
 * @module scenes/layers/stars
 */

import { clamp } from '../sky-palettes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let starsUid = 0;

/**
 * Create an SVG element with attributes on a target document.
 *
 * @param {Document} doc
 * @param {string} tag
 * @param {Record<string, string|number>} [attrs]
 * @returns {SVGElement}
 */
function svgEl(doc, tag, attrs = {}) {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * Deterministic PRNG for star coordinates and spectral tint selection.
 *
 * @param {number} seed
 * @returns {() => number}
 */
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Create the twinkling starfield SVG layer.
 *
 * @param {HTMLElement} container
 * @returns {{applyPalette: (palette: object) => void, update: (elapsedSec: number, reducedMotion: boolean) => void, destroy: () => void}}
 */
export function createStarsLayer(container) {
  const doc = container.ownerDocument ?? document;
  const el = (tag, attrs) => svgEl(doc, tag, attrs);
  const uid = ++starsUid;
  const svg = el('svg', {
    class: 'sc-sky__stars',
    viewBox: '0 0 1600 520',
    preserveAspectRatio: 'xMidYMin slice',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const defs = el('defs');
  const milkyGrad = el('radialGradient', {
    id: `sc-stars-milky-${uid}`,
    cx: '50%',
    cy: '50%',
    r: '50%',
  });
  milkyGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#adc8ff', 'stop-opacity': '0.18' }));
  milkyGrad.appendChild(el('stop', { offset: '55%', 'stop-color': '#88a9eb', 'stop-opacity': '0.07' }));
  milkyGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#5575bd', 'stop-opacity': '0' }));
  defs.appendChild(milkyGrad);
  svg.appendChild(defs);

  // Faint diagonal Milky Way nebula veil across the upper sky
  const milkyWay = el('ellipse', {
    cx: '860',
    cy: '140',
    rx: '680',
    ry: '92',
    transform: 'rotate(-16 860 140)',
    fill: `url(#sc-stars-milky-${uid})`,
  });
  svg.appendChild(milkyWay);

  // 6 twinkle groups so animation updates only 6 opacity values per frame
  const TWINKLE_GROUPS = 6;
  const groups = [];
  for (let i = 0; i < TWINKLE_GROUPS; i++) {
    const g = el('g');
    svg.appendChild(g);
    groups.push({
      el: g,
      phase: i * 1.17,
      speed: 0.9 + (i % 3) * 0.42,
      depth: 0.22 + (i % 2) * 0.14,
    });
  }

  const rand = createRng(42071);
  const tints = ['#eef4ff', '#dce9ff', '#ffffff', '#fff3dc', '#cfe1ff'];
  const STAR_COUNT = 148;

  for (let i = 0; i < STAR_COUNT; i++) {
    const x = 14 + rand() * 1572;
    // Concentrate stars higher in the sky vault, tapering cleanly above mountains
    const y = 8 + (rand() ** 1.35) * 335;
    const tier = rand();
    const r = tier > 0.9 ? 1.55 + rand() * 0.75 : tier > 0.58 ? 0.95 + rand() * 0.45 : 0.55 + rand() * 0.35;
    const baseOpacity = tier > 0.9 ? 0.95 : tier > 0.58 ? 0.72 : 0.45;
    const fill = tints[Math.floor(rand() * tints.length)];
    const groupIdx = i % TWINKLE_GROUPS;

    const star = el('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: r.toFixed(2),
      fill,
      opacity: baseOpacity.toFixed(2),
    });
    groups[groupIdx].el.appendChild(star);

    // Subtle 4-point diamond glint on brightest hero stars
    if (tier > 0.93) {
      const arm = (r * 3.4).toFixed(1);
      const glint = el('path', {
        d: `M${(x - Number(arm)).toFixed(1)},${y.toFixed(1)} L${(x + Number(arm)).toFixed(1)},${y.toFixed(1)} M${x.toFixed(1)},${(y - Number(arm)).toFixed(1)} L${x.toFixed(1)},${(y + Number(arm)).toFixed(1)}`,
        stroke: fill,
        'stroke-width': '0.55',
        'stroke-linecap': 'round',
        opacity: '0.45',
      });
      groups[groupIdx].el.appendChild(glint);
    }
  }

  container.appendChild(svg);

  let currentOpacity = 0;

  /**
   * Apply palette star visibility.
   *
   * @param {object} palette
   */
  function applyPalette(palette) {
    currentOpacity = clamp(palette.stars?.opacity ?? 0, 0, 1);
    svg.style.setProperty('opacity', currentOpacity.toFixed(3));
    milkyWay.setAttribute('opacity', (currentOpacity > 0.4 ? (currentOpacity - 0.35) * 1.4 : 0).toFixed(3));
  }

  /**
   * Update subtle multi-phase star twinkle (static under reduced motion).
   *
   * @param {number} elapsedSec
   * @param {boolean} reducedMotion
   */
  function update(elapsedSec, reducedMotion) {
    if (currentOpacity <= 0.005) return;
    if (reducedMotion) {
      for (const g of groups) {
        g.el.style.setProperty('opacity', '1');
      }
      return;
    }
    for (const g of groups) {
      const wave = 0.5 + 0.5 * Math.sin(elapsedSec * g.speed + g.phase);
      const op = 1 - g.depth * (1 - wave);
      g.el.style.setProperty('opacity', op.toFixed(3));
    }
  }

  /**
   * Remove DOM nodes and release references.
   */
  function destroy() {
    svg.remove();
  }

  return {
    applyPalette,
    update,
    destroy,
  };
}
