/**
 * Multi-layer parallax volumetric clouds driven by cloudCover and windSpeedKmh.
 * Uses three depth planes (high cirrus behind peaks, mid sculpted cumulus,
 * low atmospheric stratus/storm bank) with seamless horizontal GPU translation.
 *
 * @module scenes/layers/clouds
 */

import { clamp, interpolateColor } from '../sky-palettes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let cloudsUid = 0;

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
 * Compute per-band target opacities from condition and cloud cover (0..100).
 * Exported for pure unit testing.
 *
 * @param {string} condition
 * @param {number} cloudCover
 * @param {number} paletteOpacity
 * @returns {{far: number, mid: number, low: number}}
 */
export function computeCloudBandOpacities(condition, cloudCover, paletteOpacity) {
  const cover = clamp(Number.isFinite(cloudCover) ? cloudCover : 40, 0, 100) / 100;
  const base = clamp(Number.isFinite(paletteOpacity) ? paletteOpacity : 0.6, 0, 1);

  if (condition === 'clear') {
    const wisp = cover > 0.08 ? clamp((cover - 0.05) * 1.1, 0, 0.34) : 0.08;
    return {
      far: wisp * base,
      mid: 0,
      low: 0,
    };
  }

  if (condition === 'partly-cloudy') {
    return {
      far: clamp(0.32 + cover * 0.42, 0.25, 0.78) * base,
      mid: clamp(0.45 + cover * 0.55, 0.38, 0.94) * base,
      low: clamp((cover - 0.35) * 0.65, 0, 0.42) * base,
    };
  }

  if (condition === 'fog') {
    return {
      far: 0.48 * base,
      mid: 0.58 * base,
      low: 0.44 * base,
    };
  }

  // Overcast, drizzle, rain, thunderstorm, snow, sleet
  const heavyBoost = condition === 'thunderstorm' ? 1.0 : condition === 'rain' ? 0.96 : 0.88;
  return {
    far: clamp(0.62 + cover * 0.35, 0.55, 0.95) * base,
    mid: clamp(0.72 + cover * 0.28, 0.68, 0.98) * base,
    low: clamp((0.52 + cover * 0.46) * heavyBoost, 0.45, 0.98) * base,
  };
}

/**
 * Compute horizontal drift velocity in viewport-percent per second for each parallax layer.
 * Exported for pure unit testing.
 *
 * @param {number} windSpeedKmh
 * @returns {{far: number, mid: number, low: number}}
 */
export function computeCloudSpeeds(windSpeedKmh) {
  const wind = clamp(Number.isFinite(windSpeedKmh) ? windSpeedKmh : 12, 0, 120);
  const scale = 0.35 + (wind / 45) * 1.45;
  return {
    far: 0.14 * scale,
    mid: 0.34 * scale,
    low: 0.58 * scale,
  };
}

/**
 * Build a volumetric sculpted cloud formation inside a <g> group.
 * Layered rim-lit crest + volumetric body + soft base shadow avoids flat blobs.
 *
 * @param {Document} doc
 * @param {Array<{d: string, hl?: string, sh?: string}>} formations
 * @param {string} bodyGradId
 * @param {string} hlGradId
 * @param {string} shColor
 * @returns {SVGElement}
 */
function buildCloudTile(doc, formations, bodyGradId, hlGradId, shColor) {
  const g = svgEl(doc, 'g');
  for (const f of formations) {
    g.appendChild(svgEl(doc, 'path', { d: f.d, fill: `url(#${bodyGradId})` }));
    if (f.hl) {
      g.appendChild(svgEl(doc, 'path', { d: f.hl, fill: `url(#${hlGradId})`, opacity: '0.68' }));
    }
    if (f.sh) {
      g.appendChild(svgEl(doc, 'path', { d: f.sh, fill: shColor, opacity: '0.28' }));
    }
  }
  return g;
}

// Art-directed panoramic cloud paths spanning 0..1600 seamlessly
const FAR_CIRRUS_FORMATIONS = [
  {
    d: 'M70,84 C128,62 204,58 278,72 C338,54 412,56 468,78 C516,74 562,84 592,98 C512,102 414,104 304,102 C202,100 124,96 70,84 Z',
    hl: 'M126,74 C188,60 264,62 328,74 C382,62 436,66 482,80 C414,82 322,82 224,80 Z',
  },
  {
    d: 'M690,62 C768,44 856,42 936,56 C1006,40 1094,46 1164,66 C1218,64 1264,74 1298,86 C1202,90 1084,90 960,88 C846,86 746,78 690,62 Z',
    hl: 'M756,54 C832,42 920,46 996,58 C1062,48 1126,52 1184,66 C1094,68 972,68 852,64 Z',
  },
  {
    d: 'M1310,104 C1368,88 1442,84 1506,96 C1552,86 1588,92 1618,108 C1548,116 1446,118 1310,104 Z',
    hl: 'M1354,96 C1416,86 1484,88 1542,98 C1488,102 1412,102 1354,96 Z',
  },
];

const MID_CUMULUS_FORMATIONS = [
  {
    // Left-center airy sunlit alpine cumulus bank
    d: 'M140,178 C164,154 202,146 238,154 C264,124 316,112 364,124 C402,104 462,106 498,132 C536,124 582,138 606,164 C638,164 668,176 686,192 C586,198 446,200 318,198 C236,196 178,190 140,178 Z',
    hl: 'M242,148 C272,122 322,114 366,126 C404,108 458,112 492,136 C528,130 568,142 590,162 C514,162 414,158 320,158 Z',
    sh: 'M162,182 C256,178 394,176 538,178 C606,179 652,184 678,192 C580,198 438,200 316,198 C240,196 188,191 162,182 Z',
  },
  {
    // Right-center luminous sculpted bank near celestial body
    d: 'M820,152 C854,128 906,122 948,134 C984,102 1048,92 1104,108 C1148,90 1216,96 1256,124 C1298,118 1344,132 1372,158 C1408,158 1438,170 1456,184 C1344,190 1190,192 1038,190 C938,188 864,174 820,152 Z',
    hl: 'M950,128 C988,100 1052,94 1104,110 C1148,94 1212,100 1248,126 C1288,122 1330,134 1352,154 C1268,154 1152,150 1036,148 Z',
    sh: 'M842,160 C954,162 1126,164 1304,166 C1376,168 1422,174 1448,184 C1338,190 1184,192 1036,190 C940,188 874,176 842,160 Z',
  },
];

const LOW_STRATUS_FORMATIONS = [
  {
    // Sweeping low atmospheric deck drifting across the upper mountain passes
    d: 'M-20,224 C44,198 118,192 186,204 C244,178 332,174 402,194 C468,176 554,182 618,206 C684,196 760,206 818,228 C896,206 992,202 1068,220 C1142,196 1244,192 1326,214 C1404,198 1496,202 1564,222 L1620,226 L1620,262 C1420,268 1180,264 930,266 C660,268 380,262 120,264 L-20,260 Z',
    hl: 'M46,206 C116,194 186,204 248,186 C318,178 394,194 468,184 C544,184 612,206 686,202 C758,206 822,226 902,210 C988,204 1068,220 1146,202 C1238,196 1326,214 1412,204 C1488,204 1554,220 1606,226 C1380,236 1060,234 740,236 C440,234 210,232 46,206 Z',
    sh: 'M-20,242 C240,236 520,240 820,242 C1120,240 1390,238 1620,244 L1620,262 C1380,268 1060,266 740,268 C440,266 190,264 -20,260 Z',
  },
];

/**
 * Create a single seamlessly-tiling parallax cloud band element.
 *
 * @param {Document} doc
 * @param {string} className
 * @param {Array<{d: string, hl?: string, sh?: string}>} formations
 * @param {string} idPrefix
 * @returns {{wrapper: HTMLDivElement, track: HTMLDivElement, updateColors: (lit: string, mid: string, shadow: string) => void, setOpacity: (op: number) => void, setOffsetPct: (pct: number) => void}}
 */
function createCloudBand(doc, className, formations, idPrefix) {
  const wrapper = doc.createElement('div');
  wrapper.className = `sc-sky__cloud-band ${className}`;
  wrapper.setAttribute('aria-hidden', 'true');

  const track = doc.createElement('div');
  track.className = 'sc-sky__cloud-track';

  const svg = svgEl(doc, 'svg', {
    class: 'sc-sky__cloud-svg',
    viewBox: '0 0 3200 320',
    preserveAspectRatio: 'xMidYMin slice',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const defs = svgEl(doc, 'defs');
  const bodyGrad = svgEl(doc, 'linearGradient', { id: `${idPrefix}-body`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  const bodyStop0 = svgEl(doc, 'stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.96' });
  const bodyStop1 = svgEl(doc, 'stop', { offset: '58%', 'stop-color': '#e4eef9', 'stop-opacity': '0.88' });
  const bodyStop2 = svgEl(doc, 'stop', { offset: '100%', 'stop-color': '#a2bad8', 'stop-opacity': '0.68' });
  bodyGrad.appendChild(bodyStop0);
  bodyGrad.appendChild(bodyStop1);
  bodyGrad.appendChild(bodyStop2);

  const hlGrad = svgEl(doc, 'linearGradient', { id: `${idPrefix}-hl`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  const hlStop0 = svgEl(doc, 'stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.92' });
  const hlStop1 = svgEl(doc, 'stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' });
  hlGrad.appendChild(hlStop0);
  hlGrad.appendChild(hlStop1);

  defs.appendChild(bodyGrad);
  defs.appendChild(hlGrad);
  svg.appendChild(defs);

  // Seamless twin tile: [0..1600] + [1600..3200]
  const tileA = buildCloudTile(doc, formations, `${idPrefix}-body`, `${idPrefix}-hl`, '#a2bad8');
  const tileB = buildCloudTile(doc, formations, `${idPrefix}-body`, `${idPrefix}-hl`, '#a2bad8');
  tileB.setAttribute('transform', 'translate(1600, 0)');

  svg.appendChild(tileA);
  svg.appendChild(tileB);
  track.appendChild(svg);
  wrapper.appendChild(track);

  const shadowPaths = svg.querySelectorAll('path[opacity="0.28"]');

  return {
    wrapper,
    track,
    updateColors(lit, mid, shadow) {
      bodyStop0.setAttribute('stop-color', lit);
      bodyStop1.setAttribute('stop-color', mid);
      bodyStop2.setAttribute('stop-color', shadow);
      hlStop0.setAttribute('stop-color', lit);
      hlStop1.setAttribute('stop-color', mid);
      for (const p of shadowPaths) {
        p.setAttribute('fill', shadow);
      }
    },
    setOpacity(op) {
      wrapper.style.setProperty('opacity', clamp(op, 0, 1).toFixed(3));
    },
    setOffsetPct(pct) {
      const wrapped = ((pct % 50) + 50) % 50;
      track.style.setProperty('transform', `translate3d(-${wrapped.toFixed(3)}%, 0, 0)`);
    },
  };
}

/**
 * Create the multi-layer parallax clouds system.
 * Mounts far cirrus in `farContainer` (behind mountains) and mid/low clouds in `nearContainer`.
 *
 * @param {HTMLElement} farContainer
 * @param {HTMLElement} nearContainer
 * @returns {{applyScene: (descriptor: object, palette: object, flash?: number) => void, update: (dtSec: number, reducedMotion: boolean) => void, destroy: () => void}}
 */
export function createCloudsLayer(farContainer, nearContainer) {
  const doc = farContainer.ownerDocument ?? document;
  const uid = ++cloudsUid;

  const farBand = createCloudBand(doc, 'sc-sky__cloud-band--far', FAR_CIRRUS_FORMATIONS, `sc-cld-${uid}-far`);
  const midBand = createCloudBand(doc, 'sc-sky__cloud-band--mid', MID_CUMULUS_FORMATIONS, `sc-cld-${uid}-mid`);
  const lowBand = createCloudBand(doc, 'sc-sky__cloud-band--low', LOW_STRATUS_FORMATIONS, `sc-cld-${uid}-low`);

  farContainer.appendChild(farBand.wrapper);
  nearContainer.appendChild(midBand.wrapper);
  nearContainer.appendChild(lowBand.wrapper);

  let speeds = computeCloudSpeeds(12);
  let offsets = { far: 4, mid: 10, low: 18 };

  // Set balanced initial composition offsets (used statically in reduced motion too)
  farBand.setOffsetPct(offsets.far);
  midBand.setOffsetPct(offsets.mid);
  lowBand.setOffsetPct(offsets.low);

  /**
   * Apply scene descriptor and palette colors (plus optional lightning flash highlight).
   *
   * @param {object} descriptor
   * @param {object} palette
   * @param {number} [flash=0]
   */
  function applyScene(descriptor, palette, flash = 0) {
    const f = clamp(flash, 0, 1);
    const c = palette.clouds;
    const flashColor = palette.lightning?.flashColor ?? '#b5ceff';

    const lit = f > 0.01 ? interpolateColor(c.litColor, '#ffffff', f * 0.65) : c.litColor;
    const mid = f > 0.01 ? interpolateColor(c.midColor, flashColor, f * 0.45) : c.midColor;
    const sh = f > 0.01 ? interpolateColor(c.shadowColor, flashColor, f * 0.25) : c.shadowColor;

    farBand.updateColors(lit, interpolateColor(lit, mid, 0.5), mid);
    midBand.updateColors(lit, mid, sh);
    lowBand.updateColors(interpolateColor(lit, mid, 0.35), mid, sh);

    const opacities = computeCloudBandOpacities(
      descriptor?.condition ?? 'partly-cloudy',
      descriptor?.cloudCover ?? 40,
      c.opacity,
    );
    farBand.setOpacity(opacities.far);
    midBand.setOpacity(opacities.mid);
    lowBand.setOpacity(opacities.low);

    speeds = computeCloudSpeeds(descriptor?.windSpeedKmh ?? 12);
  }

  /**
   * Advance cloud parallax drift (static under reduced motion).
   *
   * @param {number} dtSec
   * @param {boolean} reducedMotion
   */
  function update(dtSec, reducedMotion) {
    if (reducedMotion) return;
    const dt = clamp(dtSec, 0, 0.1);
    offsets.far = (offsets.far + speeds.far * dt) % 50;
    offsets.mid = (offsets.mid + speeds.mid * dt) % 50;
    offsets.low = (offsets.low + speeds.low * dt) % 50;

    farBand.setOffsetPct(offsets.far);
    midBand.setOffsetPct(offsets.mid);
    lowBand.setOffsetPct(offsets.low);
  }

  /**
   * Remove DOM nodes and release references.
   */
  function destroy() {
    farBand.wrapper.remove();
    midBand.wrapper.remove();
    lowBand.wrapper.remove();
  }

  return {
    applyScene,
    update,
    destroy,
  };
}
