const MISSING = '—';
const COMPASS_POINTS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
];
const WALL_TIME = /^(\d{4}-\d{2}-\d{2})(?:T((?:[01]\d|2[0-3]):[0-5]\d))?$/;

function formatter(locale, options) {
  try {
    return new Intl.DateTimeFormat(locale, options);
  } catch {
    return new Intl.DateTimeFormat('en-GB', options);
  }
}

function wallDate(localIso) {
  if (typeof localIso !== 'string') return null;
  const match = WALL_TIME.exec(localIso);
  if (!match) return null;
  // UTC is a display container for wall-clock fields that are already local.
  const date = new Date(`${match[1]}T${match[2] ?? '00:00'}:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) return null;
  return date;
}

/** Format an already-local ISO time using the locale's clock conventions. */
export function formatTime(localIso, locale = 'en-GB') {
  if (typeof localIso !== 'string' || !localIso.includes('T')) return MISSING;
  const date = wallDate(localIso);
  if (!date) return MISSING;
  return formatter(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(date);
}

/** Format an already-local ISO date with weekday, month, and day. */
export function formatDate(localIso, locale = 'en-GB') {
  const date = wallDate(localIso);
  if (!date) return MISSING;
  return formatter(locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
}

/** Return the nearest of sixteen compass points for a bearing in degrees. */
export function compass(degrees) {
  if (!Number.isFinite(degrees)) return MISSING;
  const bearing = ((degrees % 360) + 360) % 360;
  return COMPASS_POINTS[Math.round(bearing / 22.5) % COMPASS_POINTS.length];
}

/** Return the risk category for a non-negative UV index. */
export function uvCategory(uv) {
  if (!Number.isFinite(uv) || uv < 0) return MISSING;
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very high';
  return 'Extreme';
}

const zoneFormatters = new Map();

function zoneFormatter(timeZone) {
  if (!zoneFormatters.has(timeZone)) {
    if (zoneFormatters.size >= 24) zoneFormatters.delete(zoneFormatters.keys().next().value);
    let dateFormatter = null;
    try {
      dateFormatter = new Intl.DateTimeFormat('en-GB', {
        timeZone, calendar: 'iso8601', numberingSystem: 'latn', hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
      });
    } catch {
      // The forecast's numeric offset remains usable if Intl lacks the zone.
    }
    zoneFormatters.set(timeZone, dateFormatter);
  }
  return zoneFormatters.get(timeZone);
}

/**
 * Convert an epoch timestamp to YYYY-MM-DDTHH:mm at the location.
 * An available IANA zone handles DST. Its numeric UTC offset is the fallback.
 * @param {number} epochMs
 * @param {{timezone?: string, utcOffsetSeconds?: number}} location
 * @returns {string}
 */
export function localIsoAt(epochMs, location) {
  if (!Number.isFinite(epochMs) || !Number.isFinite(new Date(epochMs).getTime())) return '';
  const timeZone = location?.timezone;
  const dateFormatter = typeof timeZone === 'string' && timeZone ? zoneFormatter(timeZone) : null;
  if (dateFormatter) {
    const fields = {};
    for (const { type, value } of dateFormatter.formatToParts(epochMs)) fields[type] = value;
    return `${fields.year.padStart(4, '0')}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}`;
  }
  const offset = Number.isFinite(location?.utcOffsetSeconds) ? location.utcOffsetSeconds : 0;
  const date = new Date(epochMs + offset * 1000);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 16) : '';
}
