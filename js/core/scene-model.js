import { describeWeather } from './wmo.js';

const TWILIGHT_MINUTES = 30;
const LOCAL_TIME = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):([0-5]\d)$/;
const TYPICAL_CLOUD_COVER = { clear: 5, 'partly-cloudy': 45 };

function minutesOfDay(localIso) {
  const match = typeof localIso === 'string' ? LOCAL_TIME.exec(localIso) : null;
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function solarDistance(now, solarTime) {
  const event = minutesOfDay(solarTime);
  if (event === null) return Infinity;
  const distance = Math.abs(now - event);
  return Math.min(distance, 1440 - distance);
}

function phaseFor(current, day) {
  const phase = current.isDay ? 'day' : 'night';
  const now = minutesOfDay(current.time);
  if (now === null || !day || day.sunrise === day.sunset) return phase;

  const dawn = solarDistance(now, day.sunrise);
  const dusk = solarDistance(now, day.sunset);
  if (dawn > TWILIGHT_MINUTES && dusk > TWILIGHT_MINUTES) return phase;
  return dawn <= dusk ? 'dawn' : 'dusk';
}

/** Derive a scene from current forecast conditions and the location's solar times. */
export function deriveScene(model) {
  const current = model?.current ?? {};
  const isDay = current.isDay !== false;
  const date = current.time?.slice(0, 10);
  const today = model?.daily?.find(day => day.date === date);
  const { group: condition, intensity } = describeWeather(current.weatherCode, isDay);

  return {
    condition,
    intensity,
    phase: phaseFor({ time: current.time, isDay }, today),
    isDay,
    cloudCover: Number.isFinite(current.cloudCover)
      ? Math.min(100, Math.max(0, current.cloudCover))
      : TYPICAL_CLOUD_COVER[condition] ?? 85,
    windSpeedKmh: Number.isFinite(current.windSpeedKmh) ? Math.max(0, current.windSpeedKmh) : 0,
    temperatureC: Number.isFinite(current.temperatureC) ? current.temperatureC : 0
  };
}
