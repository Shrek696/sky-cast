/**
 * Celestial sun and moon layer positioned in the upper-right sky.
 * Renders luminous sun glow + volumetric crepuscular rays by day/dawn/dusk,
 * and an illustrated cratered moon with silver-periwinkle halo at night.
 *
 * @module scenes/layers/sun
 */

import { clamp } from '../sky-palettes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let sunUid = 0;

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
 * Create the celestial sun/moon layer.
 *
 * @param {HTMLElement} container
 * @returns {{applyPalette: (palette: object) => void, update: (elapsedSec: number, reducedMotion: boolean) => void, destroy: () => void}}
 */
export function createSunLayer(container) {
  const doc = container.ownerDocument ?? document;
  const el = (tag, attrs) => svgEl(doc, tag, attrs);
  const uid = ++sunUid;
  const gid = (name) => `sc-sun-${uid}-${name}`;

  const wrapper = doc.createElement('div');
  wrapper.className = 'sc-sky__celestial';
  wrapper.setAttribute('aria-hidden', 'true');

  const svg = el('svg', {
    class: 'sc-sky__celestial-svg',
    viewBox: '0 0 420 420',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const defs = el('defs');

  // Outer atmospheric bloom radial gradient
  const bloomGrad = el('radialGradient', { id: gid('bloom'), cx: '50%', cy: '50%', r: '50%' });
  const bloomStop0 = el('stop', { offset: '0%', 'stop-color': '#ffe2b8', 'stop-opacity': '0.58' });
  const bloomStop1 = el('stop', { offset: '34%', 'stop-color': '#ffe2b8', 'stop-opacity': '0.26' });
  const bloomStop2 = el('stop', { offset: '68%', 'stop-color': '#ffe2b8', 'stop-opacity': '0.07' });
  const bloomStop3 = el('stop', { offset: '100%', 'stop-color': '#ffe2b8', 'stop-opacity': '0' });
  bloomGrad.appendChild(bloomStop0);
  bloomGrad.appendChild(bloomStop1);
  bloomGrad.appendChild(bloomStop2);
  bloomGrad.appendChild(bloomStop3);

  // Inner corona gradient
  const coronaGrad = el('radialGradient', { id: gid('corona'), cx: '50%', cy: '50%', r: '50%' });
  const coronaStop0 = el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.96' });
  const coronaStop1 = el('stop', { offset: '42%', 'stop-color': '#fff8e8', 'stop-opacity': '0.68' });
  const coronaStop2 = el('stop', { offset: '100%', 'stop-color': '#ffe2b8', 'stop-opacity': '0' });
  coronaGrad.appendChild(coronaStop0);
  coronaGrad.appendChild(coronaStop1);
  coronaGrad.appendChild(coronaStop2);

  // Sun disc gradient
  const discGrad = el('radialGradient', { id: gid('disc'), cx: '42%', cy: '38%', r: '62%' });
  const discStop0 = el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '1' });
  const discStop1 = el('stop', { offset: '75%', 'stop-color': '#fff8e8', 'stop-opacity': '1' });
  const discStop2 = el('stop', { offset: '100%', 'stop-color': '#ffe2b8', 'stop-opacity': '0.95' });
  discGrad.appendChild(discStop0);
  discGrad.appendChild(discStop1);
  discGrad.appendChild(discStop2);

  // Ray gradient
  const rayGrad = el('linearGradient', { id: gid('ray'), x1: '50%', y1: '50%', x2: '50%', y2: '0%' });
  const rayStop0 = el('stop', { offset: '0%', 'stop-color': '#fff0d4', 'stop-opacity': '0.42' });
  const rayStop1 = el('stop', { offset: '55%', 'stop-color': '#fff0d4', 'stop-opacity': '0.14' });
  const rayStop2 = el('stop', { offset: '100%', 'stop-color': '#fff0d4', 'stop-opacity': '0' });
  rayGrad.appendChild(rayStop0);
  rayGrad.appendChild(rayStop1);
  rayGrad.appendChild(rayStop2);

  // Moon disc gradient & clip
  const moonGrad = el('radialGradient', { id: gid('moon'), cx: '38%', cy: '36%', r: '68%' });
  moonGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '1' }));
  moonGrad.appendChild(el('stop', { offset: '68%', 'stop-color': '#e7f0ff', 'stop-opacity': '1' }));
  moonGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#b8cdf2', 'stop-opacity': '1' }));

  const moonClip = el('clipPath', { id: gid('moon-clip') });
  moonClip.appendChild(el('circle', { cx: '210', cy: '210', r: '31' }));

  defs.appendChild(bloomGrad);
  defs.appendChild(coronaGrad);
  defs.appendChild(discGrad);
  defs.appendChild(rayGrad);
  defs.appendChild(moonGrad);
  defs.appendChild(moonClip);
  svg.appendChild(defs);

  // 1. Wide atmospheric halo bloom
  const bloomCircle = el('circle', {
    cx: '210',
    cy: '210',
    r: '200',
    fill: `url(#${gid('bloom')})`,
  });

  // 2. Volumetric crepuscular sun rays (subtle rotating fan)
  const raysGroup = el('g', {
    class: 'sc-sky__sun-rays',
    transform: 'rotate(0 210 210)',
  });
  const rayAngles = [0, 28, 62, 96, 134, 172, 212, 248, 286, 324];
  for (let i = 0; i < rayAngles.length; i++) {
    const angle = rayAngles[i];
    const width = i % 2 === 0 ? 22 : 14;
    const len = i % 2 === 0 ? 196 : 162;
    const ray = el('polygon', {
      points: `210,210 ${(210 - width).toFixed(1)},${(210 - len).toFixed(1)} ${(210 + width).toFixed(1)},${(210 - len).toFixed(1)}`,
      fill: `url(#${gid('ray')})`,
      transform: `rotate(${angle} 210 210)`,
      opacity: i % 2 === 0 ? '0.68' : '0.42',
    });
    raysGroup.appendChild(ray);
  }

  // 3. Soft inner corona
  const coronaCircle = el('circle', {
    cx: '210',
    cy: '210',
    r: '86',
    fill: `url(#${gid('corona')})`,
  });

  // 4. Sun disc
  const sunDisc = el('circle', {
    cx: '210',
    cy: '210',
    r: '34',
    fill: `url(#${gid('disc')})`,
  });

  // 5. Illustrated moon group (luminous disc + subtle shaded maria + soft crescent terminator)
  const moonGroup = el('g', {
    class: 'sc-sky__moon',
    opacity: '0',
  });
  const moonBase = el('circle', {
    cx: '210',
    cy: '210',
    r: '31',
    fill: `url(#${gid('moon')})`,
  });
  const moonDetails = el('g', { 'clip-path': `url(#${gid('moon-clip')})` });
  // Subtle lunar maria craters
  const craters = [
    { cx: 199, cy: 201, r: 7.5, op: 0.14 },
    { cx: 215, cy: 194, r: 5.2, op: 0.12 },
    { cx: 219, cy: 212, r: 8.8, op: 0.13 },
    { cx: 203, cy: 221, r: 6.0, op: 0.11 },
    { cx: 226, cy: 203, r: 3.6, op: 0.1 },
  ];
  for (const c of craters) {
    moonDetails.appendChild(el('circle', {
      cx: c.cx,
      cy: c.cy,
      r: c.r,
      fill: '#7e9bc9',
      opacity: c.op,
    }));
  }
  // Subtle waxing-gibbous shadow arc on the lower-left limb for sculptural volume
  moonDetails.appendChild(el('path', {
    d: 'M174,176 C198,186 202,232 178,246 L172,246 L172,176 Z',
    fill: '#233863',
    opacity: '0.26',
  }));
  moonGroup.appendChild(moonBase);
  moonGroup.appendChild(moonDetails);

  svg.appendChild(bloomCircle);
  svg.appendChild(raysGroup);
  svg.appendChild(coronaCircle);
  svg.appendChild(sunDisc);
  svg.appendChild(moonGroup);

  wrapper.appendChild(svg);
  container.appendChild(wrapper);

  let rayBaseOpacity = 0.5;
  let isMoonMode = false;

  /**
   * Apply palette celestial colors, altitude, scale, and sun/moon mode.
   *
   * @param {object} palette
   */
  function applyPalette(palette) {
    const s = palette.sun;
    isMoonMode = Boolean(s.isMoon);
    rayBaseOpacity = clamp(s.rayOpacity ?? 0, 0, 1);

    wrapper.style.setProperty('opacity', clamp(s.opacity, 0, 1).toFixed(3));
    wrapper.style.setProperty('--sc-celestial-y', `${clamp(s.yPct, 8, 34).toFixed(2)}%`);
    wrapper.style.setProperty('--sc-celestial-scale', clamp(s.scale, 0.7, 1.3).toFixed(3));

    bloomStop0.setAttribute('stop-color', s.glowColor);
    bloomStop1.setAttribute('stop-color', s.glowColor);
    bloomStop2.setAttribute('stop-color', s.glowColor);
    bloomStop3.setAttribute('stop-color', s.glowColor);

    coronaStop0.setAttribute('stop-color', s.coreColor);
    coronaStop1.setAttribute('stop-color', s.color);
    coronaStop2.setAttribute('stop-color', s.glowColor);

    discStop0.setAttribute('stop-color', s.coreColor);
    discStop1.setAttribute('stop-color', s.color);
    discStop2.setAttribute('stop-color', s.glowColor);

    rayStop0.setAttribute('stop-color', s.rayColor);
    rayStop1.setAttribute('stop-color', s.rayColor);
    rayStop2.setAttribute('stop-color', s.rayColor);

    raysGroup.setAttribute('opacity', rayBaseOpacity.toFixed(3));
    sunDisc.setAttribute('opacity', isMoonMode ? '0' : '1');
    moonGroup.setAttribute('opacity', isMoonMode ? '1' : '0');
  }

  /**
   * Gently rotate crepuscular rays and pulse atmospheric halo (static under reduced motion).
   *
   * @param {number} elapsedSec
   * @param {boolean} reducedMotion
   */
  function update(elapsedSec, reducedMotion) {
    if (reducedMotion) {
      raysGroup.setAttribute('transform', 'rotate(0 210 210)');
      raysGroup.setAttribute('opacity', rayBaseOpacity.toFixed(3));
      return;
    }
    const angle = (elapsedSec * (isMoonMode ? 0.55 : 1.45)) % 360;
    raysGroup.setAttribute('transform', `rotate(${angle.toFixed(2)} 210 210)`);
    const breath = 0.88 + 0.12 * Math.sin(elapsedSec * 0.75);
    raysGroup.setAttribute('opacity', (rayBaseOpacity * breath).toFixed(3));
  }

  /**
   * Remove DOM nodes and release references.
   */
  function destroy() {
    wrapper.remove();
  }

  return {
    applyPalette,
    update,
    destroy,
  };
}
