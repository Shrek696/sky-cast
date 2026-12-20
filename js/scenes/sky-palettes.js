/**
 * Atmospheric color palettes for all 9 weather conditions across 4 diurnal phases.
 * Art-directed around cool cobalt, periwinkle, apricot highlights, and midnight blue,
 * with contrast-verified upper skies for crisp hero legibility.
 *
 * @module scenes/sky-palettes
 */

/** @typedef {'clear'|'partly-cloudy'|'overcast'|'fog'|'drizzle'|'rain'|'thunderstorm'|'snow'|'sleet'} Condition */
/** @typedef {'night'|'dawn'|'day'|'dusk'} Phase */

/** @type {readonly Condition[]} */
export const CONDITIONS = Object.freeze([
  'clear',
  'partly-cloudy',
  'overcast',
  'fog',
  'drizzle',
  'rain',
  'thunderstorm',
  'snow',
  'sleet',
]);

/** @type {readonly Phase[]} */
export const PHASES = Object.freeze(['night', 'dawn', 'day', 'dusk']);

/** @type {readonly number[]} */
export const SKY_STOP_POSITIONS = Object.freeze([0, 22, 42, 62, 100]);

/**
 * Clamp a numeric value to [min, max].
 *
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return value < min ? min : value > max ? max : value;
}

/**
 * Parse a 6-digit hex color string into RGB channels [0..255].
 *
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToRgb(hex) {
  const clean = typeof hex === 'string' && hex.startsWith('#') ? hex.slice(1) : '000000';
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Format RGB channels [0..255] as a lowercase 6-digit hex string.
 *
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {string}
 */
export function rgbToHex(r, g, b) {
  const toByte = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/**
 * Linearly interpolate between two numbers.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
export function lerp(a, b, t) {
  const k = clamp(t, 0, 1);
  return a + (b - a) * k;
}

/**
 * Interpolate smoothly between two hex colors.
 *
 * @param {string} hexA
 * @param {string} hexB
 * @param {number} t
 * @returns {string}
 */
export function interpolateColor(hexA, hexB, t) {
  const k = clamp(t, 0, 1);
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(
    r1 + (r2 - r1) * k,
    g1 + (g2 - g1) * k,
    b1 + (b2 - b1) * k,
  );
}

/**
 * Compute WCAG 2.2 relative luminance for a hex color.
 *
 * @param {string} hex
 * @returns {number}
 */
export function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Compute WCAG 2.2 contrast ratio between two hex colors.
 *
 * @param {string} hexA
 * @param {string} hexB
 * @returns {number}
 */
export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Create a normalized palette definition.
 *
 * @param {object} spec
 * @returns {object}
 */
function makePalette(spec) {
  return Object.freeze({
    tone: spec.tone,
    skyStops: Object.freeze([...spec.skyStops]),
    sun: Object.freeze({
      color: spec.sun.color,
      coreColor: spec.sun.coreColor,
      glowColor: spec.sun.glowColor,
      rayColor: spec.sun.rayColor,
      opacity: spec.sun.opacity,
      rayOpacity: spec.sun.rayOpacity,
      scale: spec.sun.scale,
      yPct: spec.sun.yPct,
      isMoon: Boolean(spec.sun.isMoon),
    }),
    clouds: Object.freeze({
      litColor: spec.clouds.litColor,
      midColor: spec.clouds.midColor,
      shadowColor: spec.clouds.shadowColor,
      opacity: spec.clouds.opacity,
    }),
    mountains: Object.freeze({
      farLit: spec.mountains.farLit,
      farShadow: spec.mountains.farShadow,
      midLit: spec.mountains.midLit,
      midShadow: spec.mountains.midShadow,
      nearColor: spec.mountains.nearColor,
      pineColor: spec.mountains.pineColor,
      snowTint: spec.mountains.snowTint,
      snowOpacity: spec.mountains.snowOpacity,
      mistColor: spec.mountains.mistColor,
      mistOpacity: spec.mountains.mistOpacity,
    }),
    lake: Object.freeze({
      topColor: spec.lake.topColor,
      midColor: spec.lake.midColor,
      deepColor: spec.lake.deepColor,
      reflectionColor: spec.lake.reflectionColor,
      shimmerColor: spec.lake.shimmerColor,
      shimmerOpacity: spec.lake.shimmerOpacity,
    }),
    fog: Object.freeze({
      color: spec.fog.color,
      highlightColor: spec.fog.highlightColor,
      opacity: spec.fog.opacity,
    }),
    precipitation: Object.freeze({
      rainColor: spec.precipitation?.rainColor ?? '#bfd9f8',
      rainSplashColor: spec.precipitation?.rainSplashColor ?? '#d9ecff',
      snowColor: spec.precipitation?.snowColor ?? '#f5f9ff',
      sleetColor: spec.precipitation?.sleetColor ?? '#d2e4f8',
    }),
    stars: Object.freeze({
      opacity: spec.stars?.opacity ?? 0,
      tint: spec.stars?.tint ?? '#e4ecff',
    }),
    lightning: Object.freeze({
      boltColor: spec.lightning?.boltColor ?? '#f2f6ff',
      flashColor: spec.lightning?.flashColor ?? '#9eb8ff',
    }),
  });
}

/** @type {Record<Condition, Record<Phase, ReturnType<typeof makePalette>>>} */
const PALETTE_TABLE = Object.freeze({
  clear: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#070e21', '#0d1a3a', '#182b57', '#263e70', '#162749'],
      sun: { color: '#eef4ff', coreColor: '#ffffff', glowColor: '#8eb1f5', rayColor: '#7ca2ea', opacity: 0.96, rayOpacity: 0.24, scale: 0.94, yPct: 16, isMoon: true },
      clouds: { litColor: '#486291', midColor: '#253960', shadowColor: '#13203d', opacity: 0.14 },
      mountains: { farLit: '#5b7ab3', farShadow: '#1b2d54', midLit: '#3c5788', midShadow: '#12203f', nearColor: '#0c162e', pineColor: '#070e1f', snowTint: '#b7cefa', snowOpacity: 0.42, mistColor: '#365285', mistOpacity: 0.42 },
      lake: { topColor: '#274273', midColor: '#13264a', deepColor: '#081226', reflectionColor: '#182c54', shimmerColor: '#cfe0ff', shimmerOpacity: 0.72 },
      fog: { color: '#2b4372', highlightColor: '#5e7cb5', opacity: 0.16 },
      stars: { opacity: 0.96, tint: '#e8f0ff' },
    }),
    dawn: makePalette({
      tone: 'bright',
      skyStops: ['#8ea8db', '#afc1e8', '#d9cfe8', '#f5c7a9', '#e5b19c'],
      sun: { color: '#fff2de', coreColor: '#fffdf8', glowColor: '#ffbe8a', rayColor: '#ffd7ad', opacity: 0.96, rayOpacity: 0.62, scale: 1.08, yPct: 24, isMoon: false },
      clouds: { litColor: '#fff0e2', midColor: '#e4cfe3', shadowColor: '#98a6cf', opacity: 0.24 },
      mountains: { farLit: '#f6d6c3', farShadow: '#7385b8', midLit: '#d8b6ba', midShadow: '#4d6094', nearColor: '#31426e', pineColor: '#1d2b4e', snowTint: '#ffefe3', snowOpacity: 0.65, mistColor: '#f2d8d0', mistOpacity: 0.56 },
      lake: { topColor: '#dfbfd1', midColor: '#7c94c6', deepColor: '#3c5385', reflectionColor: '#667db3', shimmerColor: '#ffe3c4', shimmerOpacity: 0.82 },
      fog: { color: '#ecd5d4', highlightColor: '#ffebd9', opacity: 0.28 },
      stars: { opacity: 0.12, tint: '#f2f5ff' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#79aee8', '#98c4f1', '#bddbf7', '#e6ecfa', '#f3e5d7'],
      sun: { color: '#fff8e8', coreColor: '#ffffff', glowColor: '#ffe2b8', rayColor: '#fff0d4', opacity: 0.98, rayOpacity: 0.55, scale: 1.02, yPct: 14, isMoon: false },
      clouds: { litColor: '#ffffff', midColor: '#e7f0fb', shadowColor: '#acc2e0', opacity: 0.22 },
      mountains: { farLit: '#e3effc', farShadow: '#6d90c7', midLit: '#c3d9f2', midShadow: '#496ca3', nearColor: '#2d4b78', pineColor: '#1b3457', snowTint: '#f7fbff', snowOpacity: 0.72, mistColor: '#dbe9fa', mistOpacity: 0.48 },
      lake: { topColor: '#c3dcf5', midColor: '#5c8bc4', deepColor: '#2a5082', reflectionColor: '#527eb8', shimmerColor: '#fff6e3', shimmerOpacity: 0.78 },
      fog: { color: '#dceafa', highlightColor: '#f6faff', opacity: 0.16 },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#16244f', '#26396e', '#4b4c7a', '#d98a6c', '#efae7d'],
      sun: { color: '#ffd9b0', coreColor: '#fff3df', glowColor: '#f79563', rayColor: '#ffba84', opacity: 0.94, rayOpacity: 0.68, scale: 1.12, yPct: 26, isMoon: false },
      clouds: { litColor: '#ffc69c', midColor: '#9b6c87', shadowColor: '#373b66', opacity: 0.28 },
      mountains: { farLit: '#f0ab86', farShadow: '#3f4875', midLit: '#c47d78', midShadow: '#263059', nearColor: '#182140', pineColor: '#0e1429', snowTint: '#ffd8ba', snowOpacity: 0.58, mistColor: '#cf8b7d', mistOpacity: 0.54 },
      lake: { topColor: '#c98878', midColor: '#485280', deepColor: '#182245', reflectionColor: '#373f6b', shimmerColor: '#ffc796', shimmerOpacity: 0.86 },
      fog: { color: '#8f697d', highlightColor: '#f0b18f', opacity: 0.24 },
      stars: { opacity: 0.34, tint: '#f2e8ff' },
    }),
  }),

  'partly-cloudy': Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#091229', '#122145', '#1d3260', '#2b4475', '#192a4d'],
      sun: { color: '#e6effe', coreColor: '#fbfdff', glowColor: '#80a2e3', rayColor: '#7294d6', opacity: 0.86, rayOpacity: 0.18, scale: 0.92, yPct: 17, isMoon: true },
      clouds: { litColor: '#5c77ab', midColor: '#304775', shadowColor: '#18284a', opacity: 0.68 },
      mountains: { farLit: '#5470a6', farShadow: '#1e3057', midLit: '#3a5382', midShadow: '#142342', nearColor: '#0d1830', pineColor: '#081021', snowTint: '#adc4f0', snowOpacity: 0.38, mistColor: '#334d7d', mistOpacity: 0.44 },
      lake: { topColor: '#294270', midColor: '#16294d', deepColor: '#091429', reflectionColor: '#1a2f57', shimmerColor: '#c3d7fc', shimmerOpacity: 0.56 },
      fog: { color: '#2b426e', highlightColor: '#5672a6', opacity: 0.2 },
      stars: { opacity: 0.76, tint: '#e4eeff' },
    }),
    dawn: makePalette({
      tone: 'bright',
      skyStops: ['#93addb', '#b2c5e8', '#d7d1e8', '#f2c8b1', '#e0b3a4'],
      sun: { color: '#fff0dc', coreColor: '#fffbf4', glowColor: '#fcbd90', rayColor: '#ffd4b0', opacity: 0.88, rayOpacity: 0.48, scale: 1.05, yPct: 24, isMoon: false },
      clouds: { litColor: '#ffefe3', midColor: '#ddd1e6', shadowColor: '#91a1c9', opacity: 0.72 },
      mountains: { farLit: '#edd1c4', farShadow: '#7386b5', midLit: '#cfb2bc', midShadow: '#4e6191', nearColor: '#32436e', pineColor: '#1f2d50', snowTint: '#fceddf', snowOpacity: 0.6, mistColor: '#ebd4d2', mistOpacity: 0.56 },
      lake: { topColor: '#d7becf', midColor: '#7a92c2', deepColor: '#3d5382', reflectionColor: '#667db0', shimmerColor: '#ffe0c4', shimmerOpacity: 0.68 },
      fog: { color: '#e6d3d6', highlightColor: '#fce9dc', opacity: 0.3 },
      stars: { opacity: 0.08, tint: '#eef2ff' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#82b2e6', '#a0c8f0', '#c4ddf5', '#e4ecf7', '#ede4dc'],
      sun: { color: '#fff7e8', coreColor: '#ffffff', glowColor: '#ffe3bd', rayColor: '#ffefcf', opacity: 0.9, rayOpacity: 0.42, scale: 1.0, yPct: 15, isMoon: false },
      clouds: { litColor: '#ffffff', midColor: '#e4eef9', shadowColor: '#a2bad8', opacity: 0.78 },
      mountains: { farLit: '#dfebf7', farShadow: '#7091c2', midLit: '#bed4ec', midShadow: '#4c6da1', nearColor: '#2f4c78', pineColor: '#1c3557', snowTint: '#f5faff', snowOpacity: 0.66, mistColor: '#d9e7f7', mistOpacity: 0.5 },
      lake: { topColor: '#c0d8f0', midColor: '#608bc0', deepColor: '#2d5180', reflectionColor: '#567eb3', shimmerColor: '#fff4e0', shimmerOpacity: 0.64 },
      fog: { color: '#d8e6f5', highlightColor: '#f2f7fc', opacity: 0.2 },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#1a2952', '#2b3e70', '#50517d', '#d18a73', '#e3aa86'],
      sun: { color: '#ffd4ac', coreColor: '#ffefd9', glowColor: '#f09469', rayColor: '#f7b68b', opacity: 0.84, rayOpacity: 0.52, scale: 1.08, yPct: 25, isMoon: false },
      clouds: { litColor: '#ffc49e', midColor: '#98728c', shadowColor: '#3a416b', opacity: 0.78 },
      mountains: { farLit: '#e3a78b', farShadow: '#424c78', midLit: '#b87d7d', midShadow: '#29335c', nearColor: '#1a2342', pineColor: '#0f162c', snowTint: '#f7d2ba', snowOpacity: 0.52, mistColor: '#c48c84', mistOpacity: 0.54 },
      lake: { topColor: '#bd887f', midColor: '#4b5682', deepColor: '#1a2447', reflectionColor: '#3b446e', shimmerColor: '#ffc296', shimmerOpacity: 0.68 },
      fog: { color: '#876b7f', highlightColor: '#e6ae93', opacity: 0.26 },
      stars: { opacity: 0.24, tint: '#f0e6ff' },
    }),
  }),

  overcast: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#111a2e', '#19253f', '#253452', '#314261', '#212e47'],
      sun: { color: '#c4d2eb', coreColor: '#dce6f7', glowColor: '#5e7399', rayColor: '#556a8f', opacity: 0.28, rayOpacity: 0.04, scale: 0.88, yPct: 18, isMoon: true },
      clouds: { litColor: '#4b5d80', midColor: '#2d3b59', shadowColor: '#192338', opacity: 0.94 },
      mountains: { farLit: '#425578', farShadow: '#202e4a', midLit: '#324363', midShadow: '#162138', nearColor: '#0f1829', pineColor: '#09101c', snowTint: '#8da1c4', snowOpacity: 0.25, mistColor: '#324261', mistOpacity: 0.56 },
      lake: { topColor: '#2b3b59', midColor: '#1a2740', deepColor: '#0d1626', reflectionColor: '#1f2e4a', shimmerColor: '#98aecf', shimmerOpacity: 0.24 },
      fog: { color: '#2d3c57', highlightColor: '#4a5c7d', opacity: 0.34 },
      stars: { opacity: 0.08, tint: '#cfdcf5' },
    }),
    dawn: makePalette({
      tone: 'dim',
      skyStops: ['#28344f', '#384663', '#4e5c78', '#7e7d91', '#8f848c'],
      sun: { color: '#f0d8cb', coreColor: '#faece3', glowColor: '#b59ba6', rayColor: '#ccaeb0', opacity: 0.36, rayOpacity: 0.1, scale: 0.96, yPct: 24, isMoon: false },
      clouds: { litColor: '#b5b2c2', midColor: '#6f7991', shadowColor: '#3f4b66', opacity: 0.94 },
      mountains: { farLit: '#868da6', farShadow: '#45516e', midLit: '#6b748f', midShadow: '#303b57', nearColor: '#212b42', pineColor: '#141c2e', snowTint: '#cfd4e3', snowOpacity: 0.34, mistColor: '#7f869e', mistOpacity: 0.6 },
      lake: { topColor: '#6a748f', midColor: '#414f6e', deepColor: '#232f47', reflectionColor: '#495675', shimmerColor: '#d9c5be', shimmerOpacity: 0.3 },
      fog: { color: '#6b748c', highlightColor: '#9da3b8', opacity: 0.4 },
      stars: { opacity: 0, tint: '#dfe6f5' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#a1b4cc', '#b4c5db', '#c8d6e6', '#d9e3ee', '#cdd8e6'],
      sun: { color: '#f4f7fc', coreColor: '#ffffff', glowColor: '#d8e3f2', rayColor: '#e2ebf7', opacity: 0.34, rayOpacity: 0.08, scale: 0.96, yPct: 16, isMoon: false },
      clouds: { litColor: '#eef3f9', midColor: '#c9d5e4', shadowColor: '#8ea2bc', opacity: 0.95 },
      mountains: { farLit: '#cbd7e6', farShadow: '#7b90ad', midLit: '#aebfd4', midShadow: '#5a708f', nearColor: '#3b506e', pineColor: '#253752', snowTint: '#edf3fa', snowOpacity: 0.45, mistColor: '#ccd8e6', mistOpacity: 0.58 },
      lake: { topColor: '#bccbe0', midColor: '#768fae', deepColor: '#445b7a', reflectionColor: '#6a82a1', shimmerColor: '#e9f0f8', shimmerOpacity: 0.32 },
      fog: { color: '#c4d2e3', highlightColor: '#e3ebf5', opacity: 0.34 },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#202b47', '#2e3b5c', '#454e6e', '#78697a', '#8c757d'],
      sun: { color: '#e6c2b0', coreColor: '#f5dfd3', glowColor: '#a88385', rayColor: '#c49b95', opacity: 0.32, rayOpacity: 0.09, scale: 0.98, yPct: 26, isMoon: false },
      clouds: { litColor: '#a696a6', midColor: '#626882', shadowColor: '#353e59', opacity: 0.94 },
      mountains: { farLit: '#7d7f99', farShadow: '#3c4563', midLit: '#616682', midShadow: '#28314d', nearColor: '#1b2338', pineColor: '#101626', snowTint: '#c2c2d4', snowOpacity: 0.3, mistColor: '#75758f', mistOpacity: 0.58 },
      lake: { topColor: '#666b85', midColor: '#3b4663', deepColor: '#1e273d', reflectionColor: '#424d6b', shimmerColor: '#cfaea6', shimmerOpacity: 0.28 },
      fog: { color: '#616780', highlightColor: '#918e9e', opacity: 0.38 },
      stars: { opacity: 0.04, tint: '#dce2f5' },
    }),
  }),

  fog: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#141f33', '#1e2c45', '#2a3b57', '#394c69', '#2b3c57'],
      sun: { color: '#d4e0f2', coreColor: '#eaf1fc', glowColor: '#6e86ab', rayColor: '#637a9e', opacity: 0.36, rayOpacity: 0.05, scale: 0.95, yPct: 18, isMoon: true },
      clouds: { litColor: '#576b8c', midColor: '#3a4c6b', shadowColor: '#25344d', opacity: 0.78 },
      mountains: { farLit: '#4c6080', farShadow: '#2d3e5c', midLit: '#3d4f6e', midShadow: '#202f47', nearColor: '#162338', pineColor: '#0e1829', snowTint: '#9cb0cf', snowOpacity: 0.28, mistColor: '#415575', mistOpacity: 0.86 },
      lake: { topColor: '#354866', midColor: '#24354f', deepColor: '#152236', reflectionColor: '#2b3d59', shimmerColor: '#a6bad9', shimmerOpacity: 0.22 },
      fog: { color: '#3b4f6e', highlightColor: '#687fa3', opacity: 0.88 },
      stars: { opacity: 0.14, tint: '#dbe7fa' },
    }),
    dawn: makePalette({
      tone: 'bright',
      skyStops: ['#b1c2db', '#c5d2e6', '#dadde8', '#edd9d1', '#dfcfc9'],
      sun: { color: '#fff3e6', coreColor: '#fffbf7', glowColor: '#f5d4be', rayColor: '#fce4d2', opacity: 0.56, rayOpacity: 0.22, scale: 1.12, yPct: 23, isMoon: false },
      clouds: { litColor: '#f7f1f0', midColor: '#dde0eb', shadowColor: '#b4bfd4', opacity: 0.76 },
      mountains: { farLit: '#e3dee6', farShadow: '#9ba9c4', midLit: '#cfd1de', midShadow: '#7b8ba8', nearColor: '#566785', pineColor: '#394966', snowTint: '#f7f4f5', snowOpacity: 0.45, mistColor: '#e8e2e6', mistOpacity: 0.88 },
      lake: { topColor: '#d9d8e3', midColor: '#9eb0cc', deepColor: '#697d9c', reflectionColor: '#8fa1bd', shimmerColor: '#fce8dc', shimmerOpacity: 0.34 },
      fog: { color: '#e2dfe6', highlightColor: '#f7f2f0', opacity: 0.88 },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#b5c7db', '#c8d7e8', '#dae5f0', '#e8eff7', '#dce6f0'],
      sun: { color: '#fcfdff', coreColor: '#ffffff', glowColor: '#e8eff7', rayColor: '#f0f5fa', opacity: 0.52, rayOpacity: 0.16, scale: 1.1, yPct: 16, isMoon: false },
      clouds: { litColor: '#f7fafe', midColor: '#dde7f2', shadowColor: '#b5c5d9', opacity: 0.76 },
      mountains: { farLit: '#dfe9f2', farShadow: '#9db1c9', midLit: '#cad8e6', midShadow: '#7c92ad', nearColor: '#586f8c', pineColor: '#3a4f6b', snowTint: '#f5f9fc', snowOpacity: 0.48, mistColor: '#e4edf5', mistOpacity: 0.9 },
      lake: { topColor: '#d2dfed', midColor: '#9bb1c9', deepColor: '#667f9c', reflectionColor: '#8ba2bd', shimmerColor: '#f5f9fc', shimmerOpacity: 0.3 },
      fog: { color: '#dce7f2', highlightColor: '#f5f9fc', opacity: 0.9 },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#24304a', '#33415e', '#4b5570', '#877885', '#968287'],
      sun: { color: '#ebd0c3', coreColor: '#f7e6de', glowColor: '#b8989c', rayColor: '#cfaea8', opacity: 0.42, rayOpacity: 0.14, scale: 1.08, yPct: 25, isMoon: false },
      clouds: { litColor: '#b3a7b5', midColor: '#737b94', shadowColor: '#48526e', opacity: 0.8 },
      mountains: { farLit: '#8f8fa6', farShadow: '#515b75', midLit: '#737991', midShadow: '#3a445e', nearColor: '#28324a', pineColor: '#1a2338', snowTint: '#cccdd9', snowOpacity: 0.32, mistColor: '#868499', mistOpacity: 0.88 },
      lake: { topColor: '#757991', midColor: '#4e5975', deepColor: '#2d3852', reflectionColor: '#56607d', shimmerColor: '#d9bfb8', shimmerOpacity: 0.26 },
      fog: { color: '#787d94', highlightColor: '#ada6b3', opacity: 0.88 },
      stars: { opacity: 0.05, tint: '#e4e8f5' },
    }),
  }),

  drizzle: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#0d182b', '#15243d', '#203352', '#2c4266', '#1c2c47'],
      sun: { color: '#bacbe6', coreColor: '#d4e1f5', glowColor: '#536c94', rayColor: '#4a6287', opacity: 0.22, rayOpacity: 0.03, scale: 0.86, yPct: 18, isMoon: true },
      clouds: { litColor: '#465c80', midColor: '#2a3c5c', shadowColor: '#17233b', opacity: 0.9 },
      mountains: { farLit: '#3f567a', farShadow: '#1e2e4d', midLit: '#2e4263', midShadow: '#14223b', nearColor: '#0e182b', pineColor: '#08101f', snowTint: '#8ba4cc', snowOpacity: 0.24, mistColor: '#2e4263', mistOpacity: 0.62 },
      lake: { topColor: '#263a5c', midColor: '#162742', deepColor: '#0a1426', reflectionColor: '#1c2e4d', shimmerColor: '#91acd4', shimmerOpacity: 0.2 },
      fog: { color: '#2b3e5e', highlightColor: '#4a6185', opacity: 0.42 },
      precipitation: { rainColor: '#a8c6eb', rainSplashColor: '#cfe3fa' },
      stars: { opacity: 0.04, tint: '#cedcf2' },
    }),
    dawn: makePalette({
      tone: 'dim',
      skyStops: ['#24334d', '#334563', '#485b7a', '#737c94', '#7d7f91'],
      sun: { color: '#e6d8d1', coreColor: '#f5ede9', glowColor: '#a3a0b3', rayColor: '#b8b2bd', opacity: 0.28, rayOpacity: 0.07, scale: 0.92, yPct: 24, isMoon: false },
      clouds: { litColor: '#a7b2c7', midColor: '#677894', shadowColor: '#3b4b69', opacity: 0.9 },
      mountains: { farLit: '#7e8da8', farShadow: '#425270', midLit: '#61728f', midShadow: '#2d3d59', nearColor: '#1f2c45', pineColor: '#131d30', snowTint: '#c8d3e6', snowOpacity: 0.3, mistColor: '#75859e', mistOpacity: 0.66 },
      lake: { topColor: '#627391', midColor: '#3d4f6e', deepColor: '#212f47', reflectionColor: '#455778', shimmerColor: '#ced2de', shimmerOpacity: 0.24 },
      fog: { color: '#64748f', highlightColor: '#95a3ba', opacity: 0.48 },
      precipitation: { rainColor: '#c3d6ed', rainSplashColor: '#e0ecfa' },
      stars: { opacity: 0, tint: '#dfe8f5' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#97afc9', '#abc1d9', '#bfd1e6', '#d1dfed', '#c3d3e3'],
      sun: { color: '#eef4fa', coreColor: '#ffffff', glowColor: '#cddbec', rayColor: '#d9e5f2', opacity: 0.28, rayOpacity: 0.06, scale: 0.92, yPct: 16, isMoon: false },
      clouds: { litColor: '#e6eef7', midColor: '#becddf', shadowColor: '#849bb8', opacity: 0.92 },
      mountains: { farLit: '#c1d1e3', farShadow: '#7289a8', midLit: '#a1b5cc', midShadow: '#516987', nearColor: '#364d6b', pineColor: '#22354f', snowTint: '#e6eff7', snowOpacity: 0.4, mistColor: '#c4d4e6', mistOpacity: 0.64 },
      lake: { topColor: '#b1c5db', midColor: '#6d88a8', deepColor: '#3e5778', reflectionColor: '#617c9c', shimmerColor: '#e1ebf5', shimmerOpacity: 0.26 },
      fog: { color: '#bccde0', highlightColor: '#dce6f2', opacity: 0.44 },
      precipitation: { rainColor: '#5c7ea6', rainSplashColor: '#8eb0d6' },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#1c2842', '#293857', '#3f4f70', '#696c85', '#787385'],
      sun: { color: '#dec3ba', coreColor: '#f0dfd9', glowColor: '#998794', rayColor: '#b09aa0', opacity: 0.24, rayOpacity: 0.06, scale: 0.94, yPct: 26, isMoon: false },
      clouds: { litColor: '#9795ab', midColor: '#596785', shadowColor: '#313d59', opacity: 0.92 },
      mountains: { farLit: '#717b96', farShadow: '#374461', midLit: '#56627d', midShadow: '#24304a', nearColor: '#182238', pineColor: '#0e1626', snowTint: '#b8c0d4', snowOpacity: 0.28, mistColor: '#69748f', mistOpacity: 0.64 },
      lake: { topColor: '#5b6782', midColor: '#364461', deepColor: '#1b263d', reflectionColor: '#3d4c6b', shimmerColor: '#c2b5bd', shimmerOpacity: 0.22 },
      fog: { color: '#596680', highlightColor: '#8890a6', opacity: 0.46 },
      precipitation: { rainColor: '#b5cae6', rainSplashColor: '#d4e4f7' },
      stars: { opacity: 0.02, tint: '#d4def2' },
    }),
  }),

  rain: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#081121', '#0f1d36', '#192b4a', '#243a5e', '#152540'],
      sun: { color: '#9fb4d4', coreColor: '#bdd0eb', glowColor: '#3f567a', rayColor: '#384e70', opacity: 0.14, rayOpacity: 0.02, scale: 0.84, yPct: 18, isMoon: true },
      clouds: { litColor: '#3a4e70', midColor: '#21314f', shadowColor: '#111b30', opacity: 0.96 },
      mountains: { farLit: '#32486b', farShadow: '#162540', midLit: '#253754', midShadow: '#0f1b30', nearColor: '#0a1221', pineColor: '#060c17', snowTint: '#7892ba', snowOpacity: 0.2, mistColor: '#263a59', mistOpacity: 0.68 },
      lake: { topColor: '#203352', midColor: '#112038', deepColor: '#07101f', reflectionColor: '#162742', shimmerColor: '#7e9ac4', shimmerOpacity: 0.16 },
      fog: { color: '#213352', highlightColor: '#3d5378', opacity: 0.48 },
      precipitation: { rainColor: '#9fc0eb', rainSplashColor: '#cce0fa' },
      stars: { opacity: 0, tint: '#c5d6f0' },
    }),
    dawn: makePalette({
      tone: 'dim',
      skyStops: ['#1c2b45', '#2a3c59', '#3d5273', '#61718c', '#6b758a'],
      sun: { color: '#d9cec9', coreColor: '#ebe3df', glowColor: '#8e93a8', rayColor: '#a3a4b5', opacity: 0.2, rayOpacity: 0.04, scale: 0.9, yPct: 24, isMoon: false },
      clouds: { litColor: '#91a1ba', midColor: '#566885', shadowColor: '#2e3e5c', opacity: 0.96 },
      mountains: { farLit: '#6a7c99', farShadow: '#354663', midLit: '#4f6280', midShadow: '#23334f', nearColor: '#17233b', pineColor: '#0e1729', snowTint: '#b4c2d9', snowOpacity: 0.26, mistColor: '#61738f', mistOpacity: 0.7 },
      lake: { topColor: '#516482', midColor: '#314461', deepColor: '#192740', reflectionColor: '#394c6b', shimmerColor: '#b8c3d4', shimmerOpacity: 0.18 },
      fog: { color: '#526480', highlightColor: '#8192ad', opacity: 0.52 },
      precipitation: { rainColor: '#bed4f0', rainSplashColor: '#dceafa' },
      stars: { opacity: 0, tint: '#d4dff0' },
    }),
    day: makePalette({
      tone: 'dim',
      skyStops: ['#2b3f5e', '#3b5275', '#51698c', '#768ca8', '#68809e'],
      sun: { color: '#dbe6f2', coreColor: '#eff5fc', glowColor: '#9cb2cc', rayColor: '#b0c3db', opacity: 0.2, rayOpacity: 0.04, scale: 0.9, yPct: 16, isMoon: false },
      clouds: { litColor: '#a3b6cf', midColor: '#697f9e', shadowColor: '#3b4f6e', opacity: 0.96 },
      mountains: { farLit: '#7990ad', farShadow: '#425978', midLit: '#5d7494', midShadow: '#2c415e', nearColor: '#1d2f47', pineColor: '#111f33', snowTint: '#c4d5e8', snowOpacity: 0.32, mistColor: '#6f85a3', mistOpacity: 0.72 },
      lake: { topColor: '#607899', midColor: '#3b5273', deepColor: '#20334d', reflectionColor: '#455e80', shimmerColor: '#bfd2e8', shimmerOpacity: 0.2 },
      fog: { color: '#617896', highlightColor: '#92a8c4', opacity: 0.54 },
      precipitation: { rainColor: '#c4daf2', rainSplashColor: '#e3f0fc' },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#16223b', '#22314f', '#354666', '#5c627d', '#69687d'],
      sun: { color: '#cfb8b2', coreColor: '#e3d3cf', glowColor: '#877a8a', rayColor: '#9c8d99', opacity: 0.18, rayOpacity: 0.04, scale: 0.92, yPct: 26, isMoon: false },
      clouds: { litColor: '#83879e', midColor: '#4c5978', shadowColor: '#28344f', opacity: 0.96 },
      mountains: { farLit: '#5f6b87', farShadow: '#2e3b57', midLit: '#475470', midShadow: '#1e2a42', nearColor: '#131c30', pineColor: '#0a1121', snowTint: '#a6b1c7', snowOpacity: 0.24, mistColor: '#586580', mistOpacity: 0.68 },
      lake: { topColor: '#4d5b78', midColor: '#2d3b57', deepColor: '#162136', reflectionColor: '#344361', shimmerColor: '#b0aebd', shimmerOpacity: 0.18 },
      fog: { color: '#4b5873', highlightColor: '#78829c', opacity: 0.5 },
      precipitation: { rainColor: '#b0c8e8', rainSplashColor: '#d2e2f7' },
      stars: { opacity: 0, tint: '#cbd6ed' },
    }),
  }),

  thunderstorm: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#050914', '#0b1226', '#141e3b', '#1e2c52', '#111a33'],
      sun: { color: '#8498bd', coreColor: '#a2b5d9', glowColor: '#2d3f66', rayColor: '#28385c', opacity: 0.08, rayOpacity: 0, scale: 0.8, yPct: 18, isMoon: true },
      clouds: { litColor: '#2e3c61', midColor: '#192340', shadowColor: '#0b1021', opacity: 0.98 },
      mountains: { farLit: '#263659', farShadow: '#101930', midLit: '#1b2845', midShadow: '#0a1124', nearColor: '#060b17', pineColor: '#03060f', snowTint: '#6278a3', snowOpacity: 0.18, mistColor: '#1d2b4a', mistOpacity: 0.64 },
      lake: { topColor: '#182542', midColor: '#0d162b', deepColor: '#050a17', reflectionColor: '#111c36', shimmerColor: '#6c85b8', shimmerOpacity: 0.14 },
      fog: { color: '#17233d', highlightColor: '#304166', opacity: 0.44 },
      precipitation: { rainColor: '#9ab6e6', rainSplashColor: '#c9dcff' },
      stars: { opacity: 0, tint: '#b8caf0' },
      lightning: { boltColor: '#f5f8ff', flashColor: '#9cb8ff' },
    }),
    dawn: makePalette({
      tone: 'dim',
      skyStops: ['#121b33', '#1c2847', '#2c3b61', '#4d5475', '#575873'],
      sun: { color: '#c4b8bd', coreColor: '#dbd0d4', glowColor: '#6f718c', rayColor: '#82829c', opacity: 0.12, rayOpacity: 0.02, scale: 0.86, yPct: 24, isMoon: false },
      clouds: { litColor: '#6d7896', midColor: '#3e4b6b', shadowColor: '#1e2842', opacity: 0.98 },
      mountains: { farLit: '#4c5b7d', farShadow: '#232f4d', midLit: '#384666', midShadow: '#172138', nearColor: '#0f1629', pineColor: '#080d1a', snowTint: '#94a2bf', snowOpacity: 0.22, mistColor: '#455373', mistOpacity: 0.66 },
      lake: { topColor: '#3a4869', midColor: '#222f4a', deepColor: '#10192e', reflectionColor: '#293754', shimmerColor: '#9ca8c2', shimmerOpacity: 0.16 },
      fog: { color: '#3b4866', highlightColor: '#66728f', opacity: 0.48 },
      precipitation: { rainColor: '#b3c9eb', rainSplashColor: '#d9e7fa' },
      stars: { opacity: 0, tint: '#c5d1eb' },
      lightning: { boltColor: '#f7f9ff', flashColor: '#adc2ff' },
    }),
    day: makePalette({
      tone: 'dim',
      skyStops: ['#1a2740', '#263757', '#384c70', '#586c8f', '#4b5f80'],
      sun: { color: '#c4d2e3', coreColor: '#dce6f2', glowColor: '#7b8fa8', rayColor: '#8fa3bd', opacity: 0.12, rayOpacity: 0.02, scale: 0.86, yPct: 16, isMoon: false },
      clouds: { litColor: '#7b8eab', midColor: '#4a5d7d', shadowColor: '#24324a', opacity: 0.98 },
      mountains: { farLit: '#586c8c', farShadow: '#2c3c59', midLit: '#415575', midShadow: '#1d2b45', nearColor: '#121d33', pineColor: '#0a1221', snowTint: '#a3b6cf', snowOpacity: 0.26, mistColor: '#4f6382', mistOpacity: 0.68 },
      lake: { topColor: '#445878', midColor: '#283a57', deepColor: '#142136', reflectionColor: '#314463', shimmerColor: '#a4b9d4', shimmerOpacity: 0.16 },
      fog: { color: '#455875', highlightColor: '#7387a6', opacity: 0.5 },
      precipitation: { rainColor: '#bbd3f0', rainSplashColor: '#e0eeff' },
      stars: { opacity: 0, tint: '#ffffff' },
      lightning: { boltColor: '#ffffff', flashColor: '#b5ceff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#0f172e', '#192342', '#293459', '#4f4e6e', '#5e556e'],
      sun: { color: '#bfa6a6', coreColor: '#d6c2c2', glowColor: '#736578', rayColor: '#877685', opacity: 0.1, rayOpacity: 0.02, scale: 0.88, yPct: 26, isMoon: false },
      clouds: { litColor: '#696c87', midColor: '#3b4463', shadowColor: '#1c233b', opacity: 0.98 },
      mountains: { farLit: '#495270', farShadow: '#212a45', midLit: '#353e59', midShadow: '#151d33', nearColor: '#0d1324', pineColor: '#070b17', snowTint: '#8e97b3', snowOpacity: 0.2, mistColor: '#424b69', mistOpacity: 0.66 },
      lake: { topColor: '#38425e', midColor: '#202b45', deepColor: '#0f1629', reflectionColor: '#26314d', shimmerColor: '#999ab3', shimmerOpacity: 0.14 },
      fog: { color: '#37405c', highlightColor: '#616985', opacity: 0.48 },
      precipitation: { rainColor: '#a8bfe3', rainSplashColor: '#d1e0f7' },
      stars: { opacity: 0, tint: '#c4cce6' },
      lightning: { boltColor: '#f5f7ff', flashColor: '#a9bdff' },
    }),
  }),

  snow: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#101c33', '#192a4a', '#263d66', '#385280', '#25395e'],
      sun: { color: '#e6f0ff', coreColor: '#ffffff', glowColor: '#8ba8db', rayColor: '#7d9bd1', opacity: 0.44, rayOpacity: 0.08, scale: 0.92, yPct: 17, isMoon: true },
      clouds: { litColor: '#657fa8', midColor: '#3f567d', shadowColor: '#233554', opacity: 0.86 },
      mountains: { farLit: '#7b97c2', farShadow: '#2e4369', midLit: '#607da8', midShadow: '#203252', nearColor: '#16243d', pineColor: '#0d172b', snowTint: '#dce9ff', snowOpacity: 0.88, mistColor: '#425b85', mistOpacity: 0.68 },
      lake: { topColor: '#354e78', midColor: '#203559', deepColor: '#11203b', reflectionColor: '#284069', shimmerColor: '#d1e3ff', shimmerOpacity: 0.34 },
      fog: { color: '#3b537a', highlightColor: '#6f8bb8', opacity: 0.46 },
      precipitation: { snowColor: '#f5f9ff' },
      stars: { opacity: 0.18, tint: '#e6f0ff' },
    }),
    dawn: makePalette({
      tone: 'bright',
      skyStops: ['#a9bede', '#c0d1eb', '#d9deef', '#f2dcd6', '#e6d0cf'],
      sun: { color: '#fff5eb', coreColor: '#ffffff', glowColor: '#f7d8c8', rayColor: '#fce6da', opacity: 0.62, rayOpacity: 0.24, scale: 1.04, yPct: 24, isMoon: false },
      clouds: { litColor: '#faf6f7', midColor: '#dfe5f2', shadowColor: '#adbed9', opacity: 0.84 },
      mountains: { farLit: '#f2edf2', farShadow: '#8ea3c7', midLit: '#e3e2ed', midShadow: '#6b82ab', nearColor: '#485f87', pineColor: '#2c4063', snowTint: '#ffffff', snowOpacity: 0.94, mistColor: '#ebe7f0', mistOpacity: 0.68 },
      lake: { topColor: '#d9dceb', midColor: '#94accf', deepColor: '#5c769e', reflectionColor: '#849dc2', shimmerColor: '#fff0e8', shimmerOpacity: 0.42 },
      fog: { color: '#e4e5f0', highlightColor: '#faf7fa', opacity: 0.5 },
      precipitation: { snowColor: '#ffffff' },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#a8c3e0', '#bdd4ec', '#d4e4f5', '#e8f1fa', '#dce8f5'],
      sun: { color: '#ffffff', coreColor: '#ffffff', glowColor: '#e6f0fa', rayColor: '#f0f6fc', opacity: 0.58, rayOpacity: 0.18, scale: 1.0, yPct: 15, isMoon: false },
      clouds: { litColor: '#ffffff', midColor: '#e1ecf7', shadowColor: '#b0c5de', opacity: 0.86 },
      mountains: { farLit: '#f2f7fc', farShadow: '#8ca8c9', midLit: '#e1ecf7', midShadow: '#6987ad', nearColor: '#456387', pineColor: '#294363', snowTint: '#ffffff', snowOpacity: 0.96, mistColor: '#e6eff7', mistOpacity: 0.68 },
      lake: { topColor: '#d2e2f2', midColor: '#8eaac9', deepColor: '#567599', reflectionColor: '#7e9bbd', shimmerColor: '#ffffff', shimmerOpacity: 0.4 },
      fog: { color: '#dfebf5', highlightColor: '#f7fbff', opacity: 0.48 },
      precipitation: { snowColor: '#ffffff' },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#1e2b4a', '#2c3d63', '#46547a', '#877d96', '#9e8b96'],
      sun: { color: '#f0d6cf', coreColor: '#faece8', glowColor: '#bd9ea8', rayColor: '#d4b3b8', opacity: 0.48, rayOpacity: 0.16, scale: 1.02, yPct: 25, isMoon: false },
      clouds: { litColor: '#c2b8cc', midColor: '#7682a3', shadowColor: '#445175', opacity: 0.88 },
      mountains: { farLit: '#b3b5cc', farShadow: '#4d5b80', midLit: '#939bb8', midShadow: '#354366', nearColor: '#222f4d', pineColor: '#141e36', snowTint: '#e8ebf7', snowOpacity: 0.86, mistColor: '#878ca8', mistOpacity: 0.68 },
      lake: { topColor: '#7982a1', midColor: '#4b5b80', deepColor: '#283759', reflectionColor: '#55658a', shimmerColor: '#e6d3d6', shimmerOpacity: 0.34 },
      fog: { color: '#78829e', highlightColor: '#b8b6c9', opacity: 0.5 },
      precipitation: { snowColor: '#f5f8ff' },
      stars: { opacity: 0.08, tint: '#ebf0ff' },
    }),
  }),

  sleet: Object.freeze({
    night: makePalette({
      tone: 'dim',
      skyStops: ['#0d1729', '#15233d', '#213454', '#2f466b', '#1e304d'],
      sun: { color: '#c4d4ed', coreColor: '#dce7fa', glowColor: '#5c759e', rayColor: '#526a91', opacity: 0.24, rayOpacity: 0.03, scale: 0.88, yPct: 18, isMoon: true },
      clouds: { litColor: '#4d6387', midColor: '#2f4263', shadowColor: '#1a2740', opacity: 0.94 },
      mountains: { farLit: '#546d94', farShadow: '#233454', midLit: '#40577d', midShadow: '#182742', nearColor: '#101c30', pineColor: '#091121', snowTint: '#bfd3f2', snowOpacity: 0.62, mistColor: '#34496e', mistOpacity: 0.66 },
      lake: { topColor: '#293e61', midColor: '#192b47', deepColor: '#0c172b', reflectionColor: '#1f3354', shimmerColor: '#a6bee3', shimmerOpacity: 0.22 },
      fog: { color: '#2f4363', highlightColor: '#526a8f', opacity: 0.48 },
      precipitation: { rainColor: '#a8c6eb', rainSplashColor: '#d4e6fc', snowColor: '#edf4ff', sleetColor: '#cfe2fa' },
      stars: { opacity: 0.04, tint: '#d4e2f7' },
    }),
    dawn: makePalette({
      tone: 'dim',
      skyStops: ['#22314a', '#314461', '#465a78', '#707d96', '#7b8296'],
      sun: { color: '#e3dcd9', coreColor: '#f2eeec', glowColor: '#9ea4b8', rayColor: '#b3b5c4', opacity: 0.28, rayOpacity: 0.07, scale: 0.92, yPct: 24, isMoon: false },
      clouds: { litColor: '#a6b5cc', midColor: '#677a96', shadowColor: '#3a4c69', opacity: 0.94 },
      mountains: { farLit: '#8d9eb8', farShadow: '#455775', midLit: '#7183a1', midShadow: '#2f415e', nearColor: '#202f47', pineColor: '#131e33', snowTint: '#dbe4f2', snowOpacity: 0.68, mistColor: '#7889a3', mistOpacity: 0.68 },
      lake: { topColor: '#637694', midColor: '#3f5373', deepColor: '#22324d', reflectionColor: '#485c7d', shimmerColor: '#d1dae6', shimmerOpacity: 0.24 },
      fog: { color: '#657791', highlightColor: '#97a7bf', opacity: 0.5 },
      precipitation: { rainColor: '#c0d6f0', rainSplashColor: '#e0eeff', snowColor: '#f2f7ff', sleetColor: '#d6e7fa' },
      stars: { opacity: 0, tint: '#dce6f5' },
    }),
    day: makePalette({
      tone: 'bright',
      skyStops: ['#9cb3cc', '#b0c5dc', '#c5d6e8', '#d8e5f2', '#cad9e8'],
      sun: { color: '#f2f7fc', coreColor: '#ffffff', glowColor: '#d2e0f0', rayColor: '#dee9f5', opacity: 0.34, rayOpacity: 0.08, scale: 0.94, yPct: 16, isMoon: false },
      clouds: { litColor: '#edf3fa', midColor: '#c5d4e6', shadowColor: '#8ba2bf', opacity: 0.94 },
      mountains: { farLit: '#d8e4f0', farShadow: '#7a93b3', midLit: '#bdd0e3', midShadow: '#597494', nearColor: '#3b5473', pineColor: '#243a54', snowTint: '#f5f9ff', snowOpacity: 0.74, mistColor: '#cedce8', mistOpacity: 0.68 },
      lake: { topColor: '#b9cce0', midColor: '#7692b3', deepColor: '#446082', reflectionColor: '#6885a6', shimmerColor: '#e8f1fa', shimmerOpacity: 0.28 },
      fog: { color: '#c4d4e6', highlightColor: '#e3edf7', opacity: 0.48 },
      precipitation: { rainColor: '#6283ab', rainSplashColor: '#95b5db', snowColor: '#ffffff', sleetColor: '#7a9bc2' },
      stars: { opacity: 0, tint: '#ffffff' },
    }),
    dusk: makePalette({
      tone: 'dim',
      skyStops: ['#1b2740', '#283857', '#3f5070', '#6d728a', '#7c7b8f'],
      sun: { color: '#dbd0cc', coreColor: '#ede6e4', glowColor: '#948f9e', rayColor: '#aba3ad', opacity: 0.24, rayOpacity: 0.06, scale: 0.94, yPct: 26, isMoon: false },
      clouds: { litColor: '#989eb3', midColor: '#5c6b8a', shadowColor: '#33415e', opacity: 0.94 },
      mountains: { farLit: '#828da8', farShadow: '#3c4b69', midLit: '#677491', midShadow: '#283652', nearColor: '#1a263d', pineColor: '#10182b', snowTint: '#cfd9eb', snowOpacity: 0.66, mistColor: '#6d7a96', mistOpacity: 0.68 },
      lake: { topColor: '#5f6e8a', midColor: '#394969', deepColor: '#1d2a42', reflectionColor: '#425373', shimmerColor: '#c9cedc', shimmerOpacity: 0.22 },
      fog: { color: '#5d6c87', highlightColor: '#8e99b0', opacity: 0.5 },
      precipitation: { rainColor: '#b4cae8', rainSplashColor: '#d9e8fa', snowColor: '#f0f6ff', sleetColor: '#cfe2fa' },
      stars: { opacity: 0.03, tint: '#d4dff2' },
    }),
  }),
});

/**
 * Normalize an arbitrary condition string to a valid Condition.
 *
 * @param {string} condition
 * @returns {Condition}
 */
export function normalizeCondition(condition) {
  return Object.hasOwn(PALETTE_TABLE, condition) ? /** @type {Condition} */ (condition) : 'partly-cloudy';
}

/**
 * Normalize an arbitrary phase string to a valid Phase.
 *
 * @param {string} phase
 * @returns {Phase}
 */
export function normalizePhase(phase) {
  return PHASES.includes(/** @type {Phase} */ (phase)) ? /** @type {Phase} */ (phase) : 'day';
}

/**
 * Get the base palette for a condition and phase.
 *
 * @param {Condition|string} condition
 * @param {Phase|string} phase
 * @returns {ReturnType<typeof makePalette>}
 */
export function getPalette(condition, phase) {
  const c = normalizeCondition(condition);
  const p = normalizePhase(phase);
  return PALETTE_TABLE[c][p];
}

/**
 * Interpolate smoothly between two scene palettes.
 *
 * @param {ReturnType<typeof makePalette>} a
 * @param {ReturnType<typeof makePalette>} b
 * @param {number} t - Blend factor in [0, 1].
 * @returns {ReturnType<typeof makePalette>}
 */
export function interpolatePalette(a, b, t) {
  const k = clamp(t, 0, 1);
  if (k <= 0) return a;
  if (k >= 1) return b;

  const skyStops = a.skyStops.map((stop, idx) => interpolateColor(stop, b.skyStops[idx], k));
  const upperLum = (relativeLuminance(skyStops[0]) + relativeLuminance(skyStops[1])) * 0.5;
  const tone = a.tone === b.tone
    ? a.tone
    : upperLum >= 0.24 ? 'bright' : 'dim';

  return makePalette({
    tone,
    skyStops,
    sun: {
      color: interpolateColor(a.sun.color, b.sun.color, k),
      coreColor: interpolateColor(a.sun.coreColor, b.sun.coreColor, k),
      glowColor: interpolateColor(a.sun.glowColor, b.sun.glowColor, k),
      rayColor: interpolateColor(a.sun.rayColor, b.sun.rayColor, k),
      opacity: lerp(a.sun.opacity, b.sun.opacity, k),
      rayOpacity: lerp(a.sun.rayOpacity, b.sun.rayOpacity, k),
      scale: lerp(a.sun.scale, b.sun.scale, k),
      yPct: lerp(a.sun.yPct, b.sun.yPct, k),
      isMoon: k < 0.5 ? a.sun.isMoon : b.sun.isMoon,
    },
    clouds: {
      litColor: interpolateColor(a.clouds.litColor, b.clouds.litColor, k),
      midColor: interpolateColor(a.clouds.midColor, b.clouds.midColor, k),
      shadowColor: interpolateColor(a.clouds.shadowColor, b.clouds.shadowColor, k),
      opacity: lerp(a.clouds.opacity, b.clouds.opacity, k),
    },
    mountains: {
      farLit: interpolateColor(a.mountains.farLit, b.mountains.farLit, k),
      farShadow: interpolateColor(a.mountains.farShadow, b.mountains.farShadow, k),
      midLit: interpolateColor(a.mountains.midLit, b.mountains.midLit, k),
      midShadow: interpolateColor(a.mountains.midShadow, b.mountains.midShadow, k),
      nearColor: interpolateColor(a.mountains.nearColor, b.mountains.nearColor, k),
      pineColor: interpolateColor(a.mountains.pineColor, b.mountains.pineColor, k),
      snowTint: interpolateColor(a.mountains.snowTint, b.mountains.snowTint, k),
      snowOpacity: lerp(a.mountains.snowOpacity, b.mountains.snowOpacity, k),
      mistColor: interpolateColor(a.mountains.mistColor, b.mountains.mistColor, k),
      mistOpacity: lerp(a.mountains.mistOpacity, b.mountains.mistOpacity, k),
    },
    lake: {
      topColor: interpolateColor(a.lake.topColor, b.lake.topColor, k),
      midColor: interpolateColor(a.lake.midColor, b.lake.midColor, k),
      deepColor: interpolateColor(a.lake.deepColor, b.lake.deepColor, k),
      reflectionColor: interpolateColor(a.lake.reflectionColor, b.lake.reflectionColor, k),
      shimmerColor: interpolateColor(a.lake.shimmerColor, b.lake.shimmerColor, k),
      shimmerOpacity: lerp(a.lake.shimmerOpacity, b.lake.shimmerOpacity, k),
    },
    fog: {
      color: interpolateColor(a.fog.color, b.fog.color, k),
      highlightColor: interpolateColor(a.fog.highlightColor, b.fog.highlightColor, k),
      opacity: lerp(a.fog.opacity, b.fog.opacity, k),
    },
    precipitation: {
      rainColor: interpolateColor(a.precipitation.rainColor, b.precipitation.rainColor, k),
      rainSplashColor: interpolateColor(a.precipitation.rainSplashColor, b.precipitation.rainSplashColor, k),
      snowColor: interpolateColor(a.precipitation.snowColor, b.precipitation.snowColor, k),
      sleetColor: interpolateColor(a.precipitation.sleetColor, b.precipitation.sleetColor, k),
    },
    stars: {
      opacity: lerp(a.stars.opacity, b.stars.opacity, k),
      tint: interpolateColor(a.stars.tint, b.stars.tint, k),
    },
    lightning: {
      boltColor: interpolateColor(a.lightning.boltColor, b.lightning.boltColor, k),
      flashColor: interpolateColor(a.lightning.flashColor, b.lightning.flashColor, k),
    },
  });
}

/**
 * Interpolate smoothly across diurnal phase boundaries for a given condition.
 * phaseProgress maps continuously on [0, 4): 0=night, 1=dawn, 2=day, 3=dusk, wrapping to 0.
 *
 * @param {Condition|string} condition
 * @param {number} phaseProgress
 * @returns {ReturnType<typeof makePalette>}
 */
export function getPhaseBlendedPalette(condition, phaseProgress) {
  const c = normalizeCondition(condition);
  const wrapped = ((Number.isFinite(phaseProgress) ? phaseProgress : 2) % 4 + 4) % 4;
  const idxA = Math.floor(wrapped);
  const idxB = (idxA + 1) % 4;
  const frac = wrapped - idxA;
  return interpolatePalette(
    PALETTE_TABLE[c][PHASES[idxA]],
    PALETTE_TABLE[c][PHASES[idxB]],
    frac,
  );
}

/**
 * Resolve a palette tuned to a full SceneDescriptor (cloud cover, intensity, temperature).
 *
 * @param {{condition?: string, phase?: string, intensity?: number, cloudCover?: number, temperatureC?: number}} descriptor
 * @returns {ReturnType<typeof makePalette>}
 */
export function resolveScenePalette(descriptor) {
  const d = descriptor && typeof descriptor === 'object' ? descriptor : {};
  const condition = normalizeCondition(d.condition ?? 'partly-cloudy');
  const phase = normalizePhase(d.phase ?? 'day');
  const base = getPalette(condition, phase);

  const cloudCover = clamp(typeof d.cloudCover === 'number' ? d.cloudCover : 40, 0, 100) / 100;
  const intensity = clamp(typeof d.intensity === 'number' ? d.intensity : 0.4, 0, 1);
  const tempC = typeof d.temperatureC === 'number' && Number.isFinite(d.temperatureC) ? d.temperatureC : 12;

  const coldFactor = clamp((2 - tempC) / 12, 0, 1);
  const snowBoost = condition === 'snow' || condition === 'sleet'
    ? 0
    : coldFactor * 0.28;

  const sunCloudAtten = condition === 'clear'
    ? 1 - cloudCover * 0.25
    : 1 - cloudCover * 0.42;

  const mistBoost = condition === 'fog'
    ? intensity * 0.08
    : condition === 'rain' || condition === 'drizzle' || condition === 'snow'
      ? intensity * 0.1
      : 0;

  return makePalette({
    tone: base.tone,
    skyStops: base.skyStops,
    sun: {
      ...base.sun,
      opacity: clamp(base.sun.opacity * sunCloudAtten, 0.05, 1),
      rayOpacity: clamp(base.sun.rayOpacity * sunCloudAtten, 0, 0.9),
    },
    clouds: {
      ...base.clouds,
      opacity: clamp(lerp(base.clouds.opacity * 0.72, Math.min(1, base.clouds.opacity * 1.08), cloudCover), 0, 1),
    },
    mountains: {
      ...base.mountains,
      snowOpacity: clamp(base.mountains.snowOpacity + snowBoost, 0, 0.98),
      mistOpacity: clamp(base.mountains.mistOpacity + mistBoost, 0.1, 0.95),
    },
    lake: {
      ...base.lake,
      shimmerOpacity: clamp(base.lake.shimmerOpacity * (1 - cloudCover * 0.3), 0.08, 0.92),
    },
    fog: {
      ...base.fog,
      opacity: clamp(base.fog.opacity + mistBoost, 0.05, 0.96),
    },
    precipitation: base.precipitation,
    stars: {
      ...base.stars,
      opacity: clamp(base.stars.opacity * (1 - cloudCover * 0.65), 0, 1),
    },
    lightning: base.lightning,
  });
}

/**
 * Format a CSS linear-gradient string for a palette's sky stops.
 *
 * @param {ReturnType<typeof makePalette>} palette
 * @returns {string}
 */
export function buildSkyGradient(palette) {
  const stops = palette.skyStops.map((color, i) => `${color} ${SKY_STOP_POSITIONS[i]}%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}
