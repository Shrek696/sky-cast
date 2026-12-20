/**
 * Debug and scene-lab preset descriptors covering all 36 Condition x Phase combinations.
 * Keyed as "<condition>-<phase>" for ?scene= query lookups using Object.hasOwn(PRESETS, key).
 *
 * @module scenes/presets
 */

import { CONDITIONS, PHASES } from './sky-palettes.js';

/**
 * Default meteorological profiles per condition.
 * @type {Record<string, {intensity: number, cloudCover: number, windSpeedKmh: number, baseTempC: number}>}
 */
const CONDITION_PROFILES = Object.freeze({
  clear: Object.freeze({ intensity: 0.1, cloudCover: 8, windSpeedKmh: 8, baseTempC: 18 }),
  'partly-cloudy': Object.freeze({ intensity: 0.35, cloudCover: 46, windSpeedKmh: 14, baseTempC: 15 }),
  overcast: Object.freeze({ intensity: 0.55, cloudCover: 92, windSpeedKmh: 18, baseTempC: 11 }),
  fog: Object.freeze({ intensity: 0.78, cloudCover: 84, windSpeedKmh: 5, baseTempC: 7 }),
  drizzle: Object.freeze({ intensity: 0.42, cloudCover: 88, windSpeedKmh: 15, baseTempC: 9 }),
  rain: Object.freeze({ intensity: 0.76, cloudCover: 95, windSpeedKmh: 28, baseTempC: 8 }),
  thunderstorm: Object.freeze({ intensity: 0.94, cloudCover: 100, windSpeedKmh: 44, baseTempC: 13 }),
  snow: Object.freeze({ intensity: 0.72, cloudCover: 90, windSpeedKmh: 16, baseTempC: -3 }),
  sleet: Object.freeze({ intensity: 0.68, cloudCover: 94, windSpeedKmh: 24, baseTempC: 0.5 }),
});

/**
 * Diurnal temperature adjustments and daylight flags per phase.
 * @type {Record<string, {isDay: boolean, tempDeltaC: number, windScale: number}>}
 */
const PHASE_PROFILES = Object.freeze({
  night: Object.freeze({ isDay: false, tempDeltaC: -5, windScale: 0.85 }),
  dawn: Object.freeze({ isDay: true, tempDeltaC: -3, windScale: 0.9 }),
  day: Object.freeze({ isDay: true, tempDeltaC: 2, windScale: 1.0 }),
  dusk: Object.freeze({ isDay: false, tempDeltaC: -1, windScale: 0.95 }),
});

/**
 * Build the complete 36-preset lookup table.
 *
 * @returns {Readonly<Record<string, {condition: string, intensity: number, phase: string, isDay: boolean, cloudCover: number, windSpeedKmh: number, temperatureC: number}>>}
 */
function buildPresets() {
  /** @type {Record<string, {condition: string, intensity: number, phase: string, isDay: boolean, cloudCover: number, windSpeedKmh: number, temperatureC: number}>} */
  const map = {};

  for (const condition of CONDITIONS) {
    const cond = CONDITION_PROFILES[condition];
    for (const phase of PHASES) {
      const ph = PHASE_PROFILES[phase];
      const key = `${condition}-${phase}`;
      const tempC = condition === 'snow'
        ? Math.min(-1, Math.round((cond.baseTempC + ph.tempDeltaC * 0.5) * 10) / 10)
        : condition === 'sleet'
          ? Math.round((cond.baseTempC + ph.tempDeltaC * 0.2) * 10) / 10
          : Math.round((cond.baseTempC + ph.tempDeltaC) * 10) / 10;

      map[key] = Object.freeze({
        condition,
        intensity: cond.intensity,
        phase,
        isDay: ph.isDay,
        cloudCover: cond.cloudCover,
        windSpeedKmh: Math.round(cond.windSpeedKmh * ph.windScale),
        temperatureC: tempC,
      });
    }
  }

  return Object.freeze(map);
}

/**
 * All 36 SceneDescriptor presets keyed by "<condition>-<phase>".
 */
export const PRESETS = buildPresets();

/**
 * Ordered list of all 36 preset keys.
 * @type {readonly string[]}
 */
export const PRESET_KEYS = Object.freeze(Object.keys(PRESETS));

/**
 * Safely retrieve a preset descriptor by key. Returns null for unknown keys.
 *
 * @param {string} key
 * @returns {typeof PRESETS[keyof typeof PRESETS] | null}
 */
export function getPreset(key) {
  if (typeof key !== 'string' || !Object.hasOwn(PRESETS, key)) {
    return null;
  }
  return PRESETS[key];
}
