/** Convert Celsius to the selected display unit. @returns {number|null} */
export function temperature(c, units) {
  if (!Number.isFinite(c)) return null;
  return units === 'imperial' ? c * 9 / 5 + 32 : c;
}

/** Convert kilometers per hour to the selected display unit. @returns {number|null} */
export function speed(kmh, units) {
  if (!Number.isFinite(kmh)) return null;
  return units === 'imperial' ? kmh / 1.609344 : kmh;
}

/** Convert hectopascals to the selected display unit. @returns {number|null} */
export function pressure(hpa, units) {
  if (!Number.isFinite(hpa)) return null;
  return units === 'imperial' ? hpa / 33.86389 : hpa;
}

/** Convert millimeters to the selected display unit. @returns {number|null} */
export function precipitation(mm, units) {
  if (!Number.isFinite(mm)) return null;
  return units === 'imperial' ? mm / 25.4 : mm;
}

/** Return the temperature, speed, pressure, and precipitation labels for a unit system. */
export function unitLabels(units) {
  if (units === 'imperial') {
    return { temperature: '°F', speed: 'mph', pressure: 'inHg', precipitation: 'in' };
  }
  return { temperature: '°C', speed: 'km/h', pressure: 'hPa', precipitation: 'mm' };
}

function shiftDecimal(value, places) {
  const [coefficient, exponent = '0'] = String(value).split('e');
  return Number(`${coefficient}e${Number(exponent) + places}`);
}

/**
 * Round to decimal places with ties away from zero and a positive zero result.
 * @param {number|null} value
 * @param {number} [digits]
 * @returns {number|null}
 */
export function round(value, digits = 0) {
  if (!Number.isFinite(value)) return null;
  const places = Number.isInteger(digits) ? Math.min(100, Math.max(0, digits)) : 0;
  const scaled = shiftDecimal(Math.abs(value), places);
  if (!Number.isFinite(scaled)) return value;
  const rounded = shiftDecimal(Math.round(scaled), -places) * Math.sign(value);
  return rounded || 0;
}
