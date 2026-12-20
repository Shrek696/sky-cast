/**
 * Drifting atmospheric fog and alpine valley mist ribbons.
 * Renders three layered soft mist bands hovering above the lake and lower ridges,
 * drifting slowly in gentle currents (static under reduced motion).
 *
 * @module scenes/layers/fog
 */

import { clamp } from '../sky-palettes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let fogUid = 0;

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
 * Create a seamlessly-tiling fog mist ribbon.
 *
 * @param {Document} doc
 * @param {string} modifier
 * @param {string} idPrefix
 * @param {string} ribbonPath
 * @returns {{el: HTMLDivElement, track: HTMLDivElement, setColors: (color: string, highlight: string) => void, setOffsetPct: (pct: number) => void, setOpacity: (op: number) => void}}
 */
function createFogRibbon(doc, modifier, idPrefix, ribbonPath) {
  const el = doc.createElement('div');
  el.className = `sc-sky__fog-band sc-sky__fog-band--${modifier}`;
  el.setAttribute('aria-hidden', 'true');

  const track = doc.createElement('div');
  track.className = 'sc-sky__fog-track';

  const svg = svgEl(doc, 'svg', {
    class: 'sc-sky__fog-svg',
    viewBox: '0 0 3200 240',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const defs = svgEl(doc, 'defs');
  const grad = svgEl(doc, 'linearGradient', { id: `${idPrefix}-grad`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  const s0 = svgEl(doc, 'stop', { offset: '0%', 'stop-color': '#f5f9fc', 'stop-opacity': '0' });
  const s1 = svgEl(doc, 'stop', { offset: '38%', 'stop-color': '#f5f9fc', 'stop-opacity': '0.78' });
  const s2 = svgEl(doc, 'stop', { offset: '70%', 'stop-color': '#dce7f2', 'stop-opacity': '0.58' });
  const s3 = svgEl(doc, 'stop', { offset: '100%', 'stop-color': '#dce7f2', 'stop-opacity': '0' });
  grad.appendChild(s0);
  grad.appendChild(s1);
  grad.appendChild(s2);
  grad.appendChild(s3);
  defs.appendChild(grad);
  svg.appendChild(defs);

  const p1 = svgEl(doc, 'path', { d: ribbonPath, fill: `url(#${idPrefix}-grad)` });
  const p2 = svgEl(doc, 'path', { d: ribbonPath, fill: `url(#${idPrefix}-grad)`, transform: 'translate(1600, 0)' });

  svg.appendChild(p1);
  svg.appendChild(p2);
  track.appendChild(svg);
  el.appendChild(track);

  return {
    el,
    track,
    setColors(color, highlight) {
      s0.setAttribute('stop-color', highlight);
      s1.setAttribute('stop-color', highlight);
      s2.setAttribute('stop-color', color);
      s3.setAttribute('stop-color', color);
    },
    setOpacity(op) {
      el.style.setProperty('opacity', clamp(op, 0, 1).toFixed(3));
    },
    setOffsetPct(pct) {
      const wrapped = ((pct % 50) + 50) % 50;
      track.style.setProperty('transform', `translate3d(-${wrapped.toFixed(3)}%, 0, 0)`);
    },
  };
}

const UPPER_MIST_PATH = 'M0,120 C180,68 380,64 580,104 C780,144 980,72 1200,88 C1380,102 1500,136 1600,120 L1600,220 C1380,234 1140,210 860,226 C580,240 280,210 0,220 Z';
const MID_MIST_PATH = 'M0,110 C220,148 440,64 700,98 C940,130 1160,68 1400,102 C1490,114 1550,118 1600,110 L1600,230 C1340,216 1080,236 800,220 C520,206 260,238 0,230 Z';
const LOW_MIST_PATH = 'M0,98 C260,62 520,138 820,96 C1080,60 1340,128 1600,98 L1600,235 L0,235 Z';

/**
 * Create the drifting fog / valley mist layer.
 *
 * @param {HTMLElement} container
 * @returns {{applyScene: (descriptor: object, palette: object) => void, update: (dtSec: number, reducedMotion: boolean) => void, destroy: () => void}}
 */
export function createFogLayer(container) {
  const doc = container.ownerDocument ?? document;
  const uid = ++fogUid;
  const wrapper = doc.createElement('div');
  wrapper.className = 'sc-sky__fog';
  wrapper.setAttribute('aria-hidden', 'true');

  const upper = createFogRibbon(doc, 'upper', `sc-fog-${uid}-u`, UPPER_MIST_PATH);
  const mid = createFogRibbon(doc, 'mid', `sc-fog-${uid}-m`, MID_MIST_PATH);
  const low = createFogRibbon(doc, 'low', `sc-fog-${uid}-l`, LOW_MIST_PATH);

  wrapper.appendChild(upper.el);
  wrapper.appendChild(mid.el);
  wrapper.appendChild(low.el);
  container.appendChild(wrapper);

  let offsets = { upper: 5, mid: 26, low: 14 };
  let baseSpeed = 0.25;
  let visibleOpacity = 0.2;

  upper.setOffsetPct(offsets.upper);
  mid.setOffsetPct(offsets.mid);
  low.setOffsetPct(offsets.low);

  /**
   * Apply scene condition, wind, and fog palette.
   *
   * @param {object} descriptor
   * @param {object} palette
   */
  function applyScene(descriptor, palette) {
    const fog = palette.fog;
    const isFogCondition = descriptor?.condition === 'fog';
    const intensity = clamp(descriptor?.intensity ?? 0.5, 0, 1);
    const wind = clamp(descriptor?.windSpeedKmh ?? 8, 0, 80);

    visibleOpacity = clamp(fog.opacity, 0, 0.96);
    baseSpeed = 0.16 + (wind / 50) * 0.48;

    upper.setColors(fog.color, fog.highlightColor);
    mid.setColors(fog.color, fog.highlightColor);
    low.setColors(fog.color, fog.highlightColor);

    const upperScale = isFogCondition ? 0.85 + intensity * 0.15 : 0.42;
    const midScale = isFogCondition ? 0.92 : 0.65;
    const lowScale = isFogCondition ? 0.96 : 0.55;

    upper.setOpacity(visibleOpacity * upperScale);
    mid.setOpacity(visibleOpacity * midScale);
    low.setOpacity(visibleOpacity * lowScale);
  }

  /**
   * Advance fog band drift (static under reduced motion).
   *
   * @param {number} dtSec
   * @param {boolean} reducedMotion
   */
  function update(dtSec, reducedMotion) {
    if (reducedMotion || visibleOpacity <= 0.01) return;
    const dt = clamp(dtSec, 0, 0.1);
    offsets.upper = (offsets.upper + baseSpeed * 0.55 * dt) % 50;
    offsets.mid = (offsets.mid - baseSpeed * 0.38 * dt + 50) % 50;
    offsets.low = (offsets.low + baseSpeed * 0.82 * dt) % 50;

    upper.setOffsetPct(offsets.upper);
    mid.setOffsetPct(offsets.mid);
    low.setOffsetPct(offsets.low);
  }

  /**
   * Remove DOM nodes and release references.
   */
  function destroy() {
    wrapper.remove();
  }

  return {
    applyScene,
    update,
    destroy,
  };
}
