/**
 * Original illustrated alpine landscape SVG layer:
 * Multi-plane faceted peaks visible in the upper 400px, glacial snow couloirs,
 * serene alpine lake with mirrored peak reflections and sun/moon shimmer column,
 * pine-clad headlands, alpine islet, and foreground conifer silhouettes.
 *
 * @module scenes/layers/landscape
 */

import { clamp, interpolateColor } from '../sky-palettes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let instanceCounter = 0;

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
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

/**
 * Deterministic PRNG for organic evergreen conifer shapes and shimmer placement.
 *
 * @param {number} seed
 * @returns {() => number}
 */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a single organic tiered alpine spruce/pine silhouette path.
 *
 * @param {number} cx - Center x of trunk base.
 * @param {number} baseY - Ground y of tree base.
 * @param {number} height - Tree height in viewBox units.
 * @param {number} width - Maximum bough spread width.
 * @param {() => number} rand
 * @returns {string}
 */
function buildConiferPath(cx, baseY, height, width, rand) {
  const tiers = Math.max(4, Math.min(7, Math.round(height / 11)));
  const topY = baseY - height;
  const lean = (rand() - 0.5) * width * 0.14;
  const tipX = cx + lean;

  /** @type {Array<[number, number]>} */
  const rightPts = [[tipX, topY]];
  /** @type {Array<[number, number]>} */
  const leftPts = [];

  for (let i = 1; i <= tiers; i++) {
    const frac = i / tiers;
    const yOut = topY + height * (frac * 0.94);
    const halfW = width * 0.5 * (0.24 + 0.78 * (frac ** 0.85));
    const jitterR = 0.86 + rand() * 0.28;
    const jitterL = 0.86 + rand() * 0.28;
    const midX = cx + lean * (1 - frac);

    rightPts.push([midX + halfW * jitterR, yOut]);
    leftPts.push([midX - halfW * jitterL, yOut]);

    if (i < tiers) {
      const notchIn = 0.44 + rand() * 0.18;
      const notchY = yOut - height * (0.032 + rand() * 0.018);
      rightPts.push([midX + halfW * notchIn, notchY]);
      leftPts.push([midX - halfW * notchIn, notchY]);
    }
  }

  const trunkHalf = Math.max(1.2, width * 0.075);
  rightPts.push([cx + trunkHalf, baseY + 4]);
  leftPts.push([cx - trunkHalf, baseY + 4]);

  const fmt = (n) => n.toFixed(1);
  let d = `M${fmt(rightPts[0][0])},${fmt(rightPts[0][1])}`;
  for (let i = 1; i < rightPts.length; i++) {
    d += `L${fmt(rightPts[i][0])},${fmt(rightPts[i][1])}`;
  }
  for (let i = leftPts.length - 1; i >= 0; i--) {
    d += `L${fmt(leftPts[i][0])},${fmt(leftPts[i][1])}`;
  }
  return `${d}Z`;
}

/**
 * Generate a clustered forest path along a shoreline polyline.
 *
 * @param {Array<{x: number, y: number}>} shorePoints
 * @param {number} densitySpacing
 * @param {number} minH
 * @param {number} maxH
 * @param {number} seed
 * @returns {string}
 */
function buildForestLine(shorePoints, densitySpacing, minH, maxH, seed) {
  const rand = createRng(seed);
  const segments = [];

  for (let i = 0; i < shorePoints.length - 1; i++) {
    const a = shorePoints[i];
    const b = shorePoints[i + 1];
    const dx = b.x - a.x;
    const steps = Math.max(1, Math.floor(Math.abs(dx) / densitySpacing));

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = a.x + dx * t + (rand() - 0.5) * densitySpacing * 0.65;
      const y = a.y + (b.y - a.y) * t + (rand() - 0.35) * 3;
      const cluster = 0.55 + 0.45 * Math.sin(x * 0.035 + seed);
      const height = minH + (maxH - minH) * (0.35 + 0.65 * rand()) * cluster;
      const width = height * (0.34 + rand() * 0.14);
      segments.push(buildConiferPath(x, y, height, width, rand));
    }
  }

  return segments.join(' ');
}

/**
 * Create a linear gradient definition with configurable stops.
 *
 * @param {Document} doc
 * @param {string} id
 * @param {Array<{offset: string, color: string, opacity?: number}>} stopsSpec
 * @param {{x1?: string, y1?: string, x2?: string, y2?: string}} [coords]
 * @returns {{el: SVGElement, stops: SVGElement[]}}
 */
function makeLinearGradient(doc, id, stopsSpec, coords = {}) {
  const el = svgEl(doc, 'linearGradient', {
    id,
    x1: coords.x1 ?? '0%',
    y1: coords.y1 ?? '0%',
    x2: coords.x2 ?? '0%',
    y2: coords.y2 ?? '100%',
  });
  const stops = stopsSpec.map((s) => {
    const stop = svgEl(doc, 'stop', {
      offset: s.offset,
      'stop-color': s.color,
      'stop-opacity': s.opacity ?? 1,
    });
    el.appendChild(stop);
    return stop;
  });
  return { el, stops };
}

/**
 * Create the original illustrated alpine lake, peak, and pine SVG landscape layer.
 *
 * @param {HTMLElement} container
 * @returns {{applyPalette: (palette: object, flash?: number) => void, updateShimmer: (elapsedSec: number, reducedMotion: boolean) => void, destroy: () => void}}
 */
export function createLandscapeLayer(container) {
  const doc = container.ownerDocument ?? document;
  const el = (tag, attrs) => svgEl(doc, tag, attrs);
  const grad = (id, stopsSpec, coords) => makeLinearGradient(doc, id, stopsSpec, coords);
  const uid = ++instanceCounter;
  const gid = (name) => `sc-land-${uid}-${name}`;

  const svg = el('svg', {
    class: 'sc-sky__landscape',
    viewBox: '0 0 1600 900',
    preserveAspectRatio: 'xMidYMin slice',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const defs = el('defs');
  svg.appendChild(defs);

  // Gradients
  const farShadowGrad = grad(gid('far-shadow'), [
    { offset: '0%', color: '#6d90c7', opacity: 0.96 },
    { offset: '72%', color: '#8ca9d6', opacity: 0.94 },
    { offset: '100%', color: '#dbe9fa', opacity: 0.85 },
  ]);
  const farLitGrad = grad(gid('far-lit'), [
    { offset: '0%', color: '#f7fbff', opacity: 0.94 },
    { offset: '55%', color: '#e3effc', opacity: 0.78 },
    { offset: '100%', color: '#dbe9fa', opacity: 0.16 },
  ]);
  const midShadowGrad = grad(gid('mid-shadow'), [
    { offset: '0%', color: '#496ca3', opacity: 1 },
    { offset: '78%', color: '#5f81b5', opacity: 0.98 },
    { offset: '100%', color: '#8eaad4', opacity: 0.95 },
  ]);
  const midLitGrad = grad(gid('mid-lit'), [
    { offset: '0%', color: '#d7e8fa', opacity: 0.92 },
    { offset: '60%', color: '#b4cde8', opacity: 0.62 },
    { offset: '100%', color: '#8eaad4', opacity: 0.12 },
  ]);
  const valleyMistGrad = grad(gid('valley-mist'), [
    { offset: '0%', color: '#dbe9fa', opacity: 0 },
    { offset: '58%', color: '#dbe9fa', opacity: 0.65 },
    { offset: '100%', color: '#dbe9fa', opacity: 0 },
  ]);
  const lakeGrad = grad(gid('lake'), [
    { offset: '0%', color: '#c3dcf5', opacity: 1 },
    { offset: '26%', color: '#7ea6d6', opacity: 1 },
    { offset: '62%', color: '#4c79b0', opacity: 1 },
    { offset: '100%', color: '#244775', opacity: 1 },
  ]);
  const reflectionGrad = grad(gid('reflect'), [
    { offset: '0%', color: '#527eb8', opacity: 0.56 },
    { offset: '60%', color: '#527eb8', opacity: 0.24 },
    { offset: '100%', color: '#527eb8', opacity: 0 },
  ]);
  const shimmerConeGrad = grad(gid('shimmer-cone'), [
    { offset: '0%', color: '#fff6e3', opacity: 0.55 },
    { offset: '45%', color: '#fff6e3', opacity: 0.28 },
    { offset: '100%', color: '#fff6e3', opacity: 0 },
  ]);
  const nearHeadlandGrad = grad(gid('near-headland'), [
    { offset: '0%', color: '#2d4b78', opacity: 1 },
    { offset: '100%', color: '#1b3457', opacity: 1 },
  ]);

  const lakeClip = el('clipPath', { id: gid('lake-clip') });
  lakeClip.appendChild(el('rect', { x: 0, y: 358, width: 1600, height: 542 }));

  for (const g of [
    farShadowGrad,
    farLitGrad,
    midShadowGrad,
    midLitGrad,
    valleyMistGrad,
    lakeGrad,
    reflectionGrad,
    shimmerConeGrad,
    nearHeadlandGrad,
  ]) {
    defs.appendChild(g.el);
  }
  defs.appendChild(lakeClip);

  // ===========================================================================
  // 1. FAR ALPINE MASSIF (Peaks rise to y=166..224 — clearly visible in upper 400px)
  // ===========================================================================
  const farGroup = el('g', { class: 'sc-land__far' });

  const farSilhouettePath = [
    'M-20,368 L-20,278',
    'L58,256 L124,234 L182,244 L244,210 L312,232 L368,248 L428,236',
    'L492,262 L554,218 L592,194 L636,214 L684,166 L732,192 L774,178',
    'L828,228 L884,258 L954,292 L1018,266 L1076,226 L1128,242 L1188,176',
    'L1246,204 L1296,192 L1356,228 L1418,214 L1484,236 L1548,224 L1620,264',
    'L1620,368 Z',
  ].join(' ');

  const farSilhouette = el('path', {
    d: farSilhouettePath,
    fill: `url(#${gid('far-shadow')})`,
  });

  // Sunlit right-facing rock/snow facets aligned to upper-right celestial light
  const farLitFacetsPath = [
    // Left gentle peak facet
    'M244,210 L276,238 L312,232 L338,268 L286,284 L252,254 Z',
    'M428,236 L464,264 L492,262 L462,298 L434,274 Z',
    // Central twin-horn cathedral massif sunlit right flanks
    'M592,194 L622,226 L636,214 L652,266 L614,290 L586,246 Z',
    'M684,166 L732,192 L764,234 L792,278 L738,312 L712,262 L696,214 Z',
    'M774,178 L828,228 L874,278 L836,304 L798,254 L782,216 Z',
    // Eastern guardian massif sunlit faces
    'M1076,226 L1106,256 L1128,242 L1118,296 L1082,278 Z',
    'M1188,176 L1246,204 L1278,256 L1248,304 L1212,260 L1198,218 Z',
    'M1296,192 L1356,228 L1388,274 L1342,296 L1312,248 Z',
    'M1418,214 L1484,236 L1512,282 L1458,294 L1432,252 Z',
    'M1548,224 L1620,264 L1620,308 L1568,288 Z',
  ].join(' ');

  const farLitFacets = el('path', {
    d: farLitFacetsPath,
    fill: `url(#${gid('far-lit')})`,
  });

  // High alpine snow ridge couloirs
  const farSnowPath = [
    'M244,210 L264,228 L250,236 L236,224 Z',
    'M592,194 L612,216 L598,228 L582,212 Z',
    'M684,166 L716,194 L702,222 L688,202 L674,218 L668,188 Z',
    'M774,178 L808,214 L790,224 L772,202 Z',
    'M1188,176 L1228,206 L1210,232 L1194,208 L1178,222 L1174,196 Z',
    'M1296,192 L1334,220 L1316,234 L1296,214 Z',
    'M1418,214 L1458,234 L1440,248 L1418,232 Z',
  ].join(' ');

  const farSnow = el('path', {
    d: farSnowPath,
    fill: '#f7fbff',
    opacity: '0.68',
  });

  farGroup.appendChild(farSilhouette);
  farGroup.appendChild(farLitFacets);
  farGroup.appendChild(farSnow);

  // Subtle haze separating far massif from mid range
  const upperValleyMist = el('rect', {
    x: 0,
    y: 256,
    width: 1600,
    height: 118,
    fill: `url(#${gid('valley-mist')})`,
  });

  // ===========================================================================
  // 2. MID-GROUND ALPINE RANGE (Framing the alpine lake valley pass)
  // ===========================================================================
  const midGroup = el('g', { class: 'sc-land__mid' });

  const midSilhouettePath = [
    // Left serrated mountain slope
    'M-20,366 L-20,274 L48,262 L118,274 L192,242 L258,268 L314,256',
    'L388,296 L456,312 L528,338 L618,364 Z',
    // Right dramatic headland mountain
    'M872,364 L962,334 L1038,292 L1106,306 L1178,268 L1248,242',
    'L1318,264 L1388,236 L1444,224 L1522,256 L1620,248 L1620,366 Z',
  ].join(' ');

  const midSilhouette = el('path', {
    d: midSilhouettePath,
    fill: `url(#${gid('mid-shadow')})`,
  });

  const midLitFacetsPath = [
    // Left massif sunlit right-facing ridges
    'M48,262 L92,286 L118,274 L88,314 L56,294 Z',
    'M192,242 L258,268 L286,308 L242,336 L212,296 L202,268 Z',
    'M314,256 L388,296 L422,338 L368,348 L334,306 Z',
    'M456,312 L528,338 L576,360 L504,360 L476,336 Z',
    // Right massif sunlit faces
    'M1038,292 L1082,318 L1106,306 L1076,348 L1042,326 Z',
    'M1178,268 L1224,296 L1206,342 L1176,310 Z',
    'M1248,242 L1318,264 L1346,318 L1292,344 L1264,294 Z',
    'M1388,236 L1418,264 L1402,302 L1382,272 Z',
    'M1444,224 L1522,256 L1548,312 L1494,338 L1462,284 Z',
  ].join(' ');

  const midLitFacets = el('path', {
    d: midLitFacetsPath,
    fill: `url(#${gid('mid-lit')})`,
  });

  const midSnowPath = [
    'M192,242 L230,262 L212,278 L194,264 L180,274 L178,256 Z',
    'M314,256 L354,282 L334,292 L316,274 Z',
    'M1248,242 L1292,262 L1272,282 L1250,264 L1234,274 Z',
    'M1444,224 L1492,248 L1472,272 L1448,250 L1432,260 Z',
  ].join(' ');

  const midSnow = el('path', {
    d: midSnowPath,
    fill: '#f7fbff',
    opacity: '0.6',
  });

  midGroup.appendChild(midSilhouette);
  midGroup.appendChild(midLitFacets);
  midGroup.appendChild(midSnow);

  // Horizon shoreline mist
  const shoreMist = el('rect', {
    x: 0,
    y: 326,
    width: 1600,
    height: 62,
    fill: `url(#${gid('valley-mist')})`,
    opacity: '0.78',
  });

  // ===========================================================================
  // 3. LUMINOUS ALPINE LAKE & MIRRORED REFLECTIONS (y=358..900)
  // ===========================================================================
  const lakeGroup = el('g', {
    class: 'sc-land__lake',
    'clip-path': `url(#${gid('lake-clip')})`,
  });

  const lakeSurface = el('rect', {
    x: 0,
    y: 358,
    width: 1600,
    height: 542,
    fill: `url(#${gid('lake')})`,
  });

  // Inverted mountain reflections (scaled 0.56 vertically around y=358 for realistic water depth)
  const reflectionGroup = el('g', {
    transform: 'translate(0, 560) scale(1, -0.56)',
    opacity: '0.46',
  });
  const farReflect = el('path', {
    d: farSilhouettePath,
    fill: `url(#${gid('reflect')})`,
  });
  const midReflect = el('path', {
    d: midSilhouettePath,
    fill: `url(#${gid('reflect')})`,
    opacity: '0.82',
  });
  reflectionGroup.appendChild(farReflect);
  reflectionGroup.appendChild(midReflect);

  // Subtle horizontal lake-band water ripples breaking up the reflection cleanly
  const rippleMaskGroup = el('g', { opacity: '0.26' });
  const rippleRng = createRng(90421);
  for (let i = 0; i < 18; i++) {
    const y = 368 + i * 11 + rippleRng() * 4;
    const h = 1.4 + (i / 18) * 2.2;
    const x = 60 + rippleRng() * 240;
    const w = 900 + rippleRng() * 520;
    rippleMaskGroup.appendChild(el('rect', {
      x: x.toFixed(1),
      y: y.toFixed(1),
      width: w.toFixed(1),
      height: h.toFixed(1),
      rx: '1',
      fill: `url(#${gid('lake')})`,
    }));
  }

  // Luminous sun/moon reflection column on the right-center lake surface
  const shimmerGroup = el('g', { class: 'sc-land__shimmer' });
  const shimmerCone = el('polygon', {
    points: '1150,360 1280,360 1430,740 1010,740',
    fill: `url(#${gid('shimmer-cone')})`,
    opacity: '0.52',
  });
  shimmerGroup.appendChild(shimmerCone);

  /** @type {Array<{el: SVGElement, baseX: number, baseW: number, phase: number, amp: number}>} */
  const shimmerBars = [];
  const shimRng = createRng(51234);
  for (let i = 0; i < 24; i++) {
    const frac = i / 23;
    const y = 364 + (frac ** 1.45) * 320;
    const spread = 28 + frac * 135;
    const barW = 24 + frac * 110 + shimRng() * 34;
    const centerX = 1215 + (shimRng() - 0.5) * spread * 0.9;
    const barH = 1.3 + frac * 2.6;
    const opacity = (0.76 - frac * 0.56) * (0.65 + shimRng() * 0.35);

    const rect = el('rect', {
      x: (centerX - barW * 0.5).toFixed(1),
      y: y.toFixed(1),
      width: barW.toFixed(1),
      height: barH.toFixed(1),
      rx: (barH * 0.5).toFixed(1),
      fill: '#fff6e3',
      opacity: opacity.toFixed(3),
    });
    shimmerGroup.appendChild(rect);
    shimmerBars.push({
      el: rect,
      baseX: centerX - barW * 0.5,
      baseW: barW,
      phase: shimRng() * Math.PI * 2,
      amp: 4 + frac * 10,
    });
  }

  // Subtle shoreline glint line
  const shoreGlint = el('line', {
    x1: 0,
    y1: 359,
    x2: 1600,
    y2: 359,
    stroke: '#ffffff',
    'stroke-width': '1.2',
    opacity: '0.32',
  });

  lakeGroup.appendChild(lakeSurface);
  lakeGroup.appendChild(reflectionGroup);
  lakeGroup.appendChild(rippleMaskGroup);
  lakeGroup.appendChild(shimmerGroup);
  lakeGroup.appendChild(shoreGlint);

  // ===========================================================================
  // 4. WOODED HEADLANDS, ALPINE ISLET & PINE SILHOUETTES
  // ===========================================================================
  const nearGroup = el('g', { class: 'sc-land__near' });

  // Far-shore wooded promontories jutting into the calm lake
  const farLeftHeadland = el('path', {
    d: 'M-20,378 L-20,350 L92,354 L235,358 L385,361 L512,366 L565,371 L465,375 L240,378 Z',
    fill: `url(#${gid('near-headland')})`,
  });
  const farRightHeadland = el('path', {
    d: 'M985,368 L1076,362 L1235,356 L1420,350 L1620,344 L1620,376 L1320,375 L1065,373 Z',
    fill: `url(#${gid('near-headland')})`,
  });

  // Tiny serene pine-tufted islet in mid-lake + its faint reflection
  const isletLand = el('path', {
    d: 'M682,374 Q730,367 784,374 Q734,378 682,374 Z',
    fill: `url(#${gid('near-headland')})`,
  });
  const isletPinesPath = buildForestLine(
    [{ x: 694, y: 372 }, { x: 770, y: 372 }],
    9,
    12,
    24,
    31415,
  );
  const isletPines = el('path', {
    d: isletPinesPath,
    fill: '#2d4b78',
  });
  const isletReflect = el('path', {
    d: isletPinesPath,
    fill: '#2d4b78',
    transform: 'translate(0, 748) scale(1, -0.52)',
    opacity: '0.24',
  });

  // Procedural far-shore conifer tree lines
  const farLeftPines = el('path', {
    d: buildForestLine(
      [
        { x: -10, y: 353 },
        { x: 140, y: 357 },
        { x: 310, y: 361 },
        { x: 475, y: 366 },
      ],
      11,
      15,
      36,
      104729,
    ),
    fill: '#2d4b78',
  });

  const farRightPines = el('path', {
    d: buildForestLine(
      [
        { x: 1030, y: 364 },
        { x: 1210, y: 358 },
        { x: 1410, y: 352 },
        { x: 1610, y: 347 },
      ],
      11,
      16,
      38,
      204731,
    ),
    fill: '#2d4b78',
  });

  // Foreground framing slopes & darker tall conifers at far lower-left and lower-right
  // Kept below y=395 so they frame the panoramic vista without obscuring left-aligned hero text
  const fgLeftSlope = el('path', {
    d: 'M-20,620 L-20,442 L78,468 L178,504 L264,548 L195,585 L-20,620 Z',
    fill: '#1b3457',
  });
  const fgRightSlope = el('path', {
    d: 'M1620,620 L1620,428 L1510,456 L1405,496 L1315,542 L1395,584 L1620,620 Z',
    fill: '#1b3457',
  });

  const fgLeftPines = el('path', {
    d: buildForestLine(
      [
        { x: -8, y: 452 },
        { x: 64, y: 472 },
        { x: 146, y: 500 },
        { x: 215, y: 530 },
      ],
      16,
      40,
      92,
      77123,
    ),
    fill: '#1b3457',
  });

  const fgRightPines = el('path', {
    d: buildForestLine(
      [
        { x: 1365, y: 522 },
        { x: 1455, y: 486 },
        { x: 1538, y: 458 },
        { x: 1612, y: 438 },
      ],
      16,
      44,
      98,
      88451,
    ),
    fill: '#1b3457',
  });

  // Subtle frost highlight over upper conifer tips in winter/snow scenes
  const snowPinesOverlay = el('path', {
    d: `${farLeftPines.getAttribute('d')} ${farRightPines.getAttribute('d')}`,
    fill: '#f5faff',
    opacity: '0',
    transform: 'translate(0, -1.6)',
  });

  nearGroup.appendChild(farLeftHeadland);
  nearGroup.appendChild(farRightHeadland);
  nearGroup.appendChild(isletReflect);
  nearGroup.appendChild(isletLand);
  nearGroup.appendChild(isletPines);
  nearGroup.appendChild(farLeftPines);
  nearGroup.appendChild(farRightPines);
  nearGroup.appendChild(snowPinesOverlay);
  nearGroup.appendChild(fgLeftSlope);
  nearGroup.appendChild(fgRightSlope);
  nearGroup.appendChild(fgLeftPines);
  nearGroup.appendChild(fgRightPines);

  // Assemble full scene depth order
  svg.appendChild(farGroup);
  svg.appendChild(upperValleyMist);
  svg.appendChild(midGroup);
  svg.appendChild(shoreMist);
  svg.appendChild(lakeGroup);
  svg.appendChild(nearGroup);

  container.appendChild(svg);

  /**
   * Apply palette colors (and optional lightning flash rim illumination) to all landscape layers.
   *
   * @param {object} palette
   * @param {number} [flash=0] - Lightning flash illumination [0..1].
   */
  function applyPalette(palette, flash = 0) {
    const f = clamp(flash, 0, 1);
    const m = palette.mountains;
    const l = palette.lake;
    const flashTint = palette.lightning?.flashColor ?? '#b5ceff';

    const litFar = f > 0.01 ? interpolateColor(m.farLit, flashTint, f * 0.72) : m.farLit;
    const litMid = f > 0.01 ? interpolateColor(m.midLit, flashTint, f * 0.6) : m.midLit;
    const shFar = f > 0.01 ? interpolateColor(m.farShadow, flashTint, f * 0.25) : m.farShadow;
    const shMid = f > 0.01 ? interpolateColor(m.midShadow, flashTint, f * 0.18) : m.midShadow;

    // Far mountain gradients
    farShadowGrad.stops[0].setAttribute('stop-color', shFar);
    farShadowGrad.stops[1].setAttribute('stop-color', interpolateColor(shFar, m.mistColor, 0.35));
    farShadowGrad.stops[2].setAttribute('stop-color', m.mistColor);

    farLitGrad.stops[0].setAttribute('stop-color', litFar);
    farLitGrad.stops[1].setAttribute('stop-color', interpolateColor(litFar, m.mistColor, 0.28));
    farLitGrad.stops[2].setAttribute('stop-color', m.mistColor);

    // Mid mountain gradients
    midShadowGrad.stops[0].setAttribute('stop-color', shMid);
    midShadowGrad.stops[1].setAttribute('stop-color', interpolateColor(shMid, m.mistColor, 0.22));
    midShadowGrad.stops[2].setAttribute('stop-color', interpolateColor(shMid, m.mistColor, 0.45));

    midLitGrad.stops[0].setAttribute('stop-color', litMid);
    midLitGrad.stops[1].setAttribute('stop-color', interpolateColor(litMid, shMid, 0.3));
    midLitGrad.stops[2].setAttribute('stop-color', m.mistColor);

    // Snow ridge couloirs
    farSnow.setAttribute('fill', m.snowTint);
    farSnow.setAttribute('opacity', (m.snowOpacity * 0.92).toFixed(3));
    midSnow.setAttribute('fill', m.snowTint);
    midSnow.setAttribute('opacity', (m.snowOpacity * 0.78).toFixed(3));

    // Valley & shoreline mist
    valleyMistGrad.stops[0].setAttribute('stop-color', m.mistColor);
    valleyMistGrad.stops[1].setAttribute('stop-color', m.mistColor);
    valleyMistGrad.stops[1].setAttribute('stop-opacity', clamp(m.mistOpacity, 0.12, 0.95).toFixed(3));
    valleyMistGrad.stops[2].setAttribute('stop-color', m.mistColor);
    shoreMist.setAttribute('opacity', clamp(m.mistOpacity * 1.05, 0.15, 0.96).toFixed(3));

    // Alpine lake & reflections
    const lakeTop = f > 0.01 ? interpolateColor(l.topColor, flashTint, f * 0.35) : l.topColor;
    lakeGrad.stops[0].setAttribute('stop-color', lakeTop);
    lakeGrad.stops[1].setAttribute('stop-color', interpolateColor(lakeTop, l.midColor, 0.55));
    lakeGrad.stops[2].setAttribute('stop-color', l.midColor);
    lakeGrad.stops[3].setAttribute('stop-color', l.deepColor);

    reflectionGrad.stops[0].setAttribute('stop-color', l.reflectionColor);
    reflectionGrad.stops[1].setAttribute('stop-color', l.reflectionColor);
    reflectionGrad.stops[2].setAttribute('stop-color', l.deepColor);

    // Shimmer column
    const shimColor = f > 0.01 ? interpolateColor(l.shimmerColor, '#ffffff', f * 0.5) : l.shimmerColor;
    shimmerConeGrad.stops[0].setAttribute('stop-color', shimColor);
    shimmerConeGrad.stops[1].setAttribute('stop-color', shimColor);
    shimmerConeGrad.stops[2].setAttribute('stop-color', shimColor);
    shimmerGroup.setAttribute('opacity', clamp(l.shimmerOpacity + f * 0.25, 0.08, 0.96).toFixed(3));
    for (const bar of shimmerBars) {
      bar.el.setAttribute('fill', shimColor);
    }
    shoreGlint.setAttribute('stroke', shimColor);
    shoreGlint.setAttribute('opacity', clamp(0.14 + l.shimmerOpacity * 0.42, 0.1, 0.65).toFixed(3));

    // Near headlands and evergreen pines
    nearHeadlandGrad.stops[0].setAttribute('stop-color', m.nearColor);
    nearHeadlandGrad.stops[1].setAttribute('stop-color', m.pineColor);

    isletPines.setAttribute('fill', m.nearColor);
    isletReflect.setAttribute('fill', m.nearColor);
    farLeftPines.setAttribute('fill', m.nearColor);
    farRightPines.setAttribute('fill', m.nearColor);

    fgLeftSlope.setAttribute('fill', m.pineColor);
    fgRightSlope.setAttribute('fill', m.pineColor);
    fgLeftPines.setAttribute('fill', m.pineColor);
    fgRightPines.setAttribute('fill', m.pineColor);

    // Subtle snow dusting on pine silhouettes in snowy/icy scenes
    const pineFrost = m.snowOpacity > 0.72 ? (m.snowOpacity - 0.72) * 1.1 : 0;
    snowPinesOverlay.setAttribute('fill', m.snowTint);
    snowPinesOverlay.setAttribute('opacity', clamp(pineFrost, 0, 0.34).toFixed(3));
  }

  /**
   * Gently animate horizontal specular shimmer bars across the alpine lake.
   *
   * @param {number} elapsedSec
   * @param {boolean} reducedMotion
   */
  function updateShimmer(elapsedSec, reducedMotion) {
    if (reducedMotion) return;
    for (let i = 0; i < shimmerBars.length; i++) {
      const bar = shimmerBars[i];
      const wave = Math.sin(elapsedSec * 1.15 + bar.phase);
      const x = bar.baseX + wave * bar.amp;
      const w = bar.baseW * (0.9 + 0.16 * Math.cos(elapsedSec * 0.85 + bar.phase * 1.3));
      bar.el.setAttribute('x', x.toFixed(1));
      bar.el.setAttribute('width', w.toFixed(1));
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
    updateShimmer,
    destroy,
  };
}
