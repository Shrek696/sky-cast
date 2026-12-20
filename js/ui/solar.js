import { localIsoAt } from '../core/format.js';

/**
 * Project the location's live clock onto the scene and sun arc without altering observations.
 * Use the matching day's solar events or the forecast's day flag in polar regions.
 * @param {WeatherModel} model
 * @param {number} now Epoch milliseconds.
 * @returns {WeatherModel} View-only model for the two time-dependent renderers.
 */
export function solarModelAt(model, now) {
  const time = localIsoAt(now, model.location);
  const day = model.daily.find(entry => entry.date === time.slice(0, 10));
  const hour = model.hourly.find(entry => entry.time.slice(0, 13) === time.slice(0, 13));
  let isDay = hour?.isDay ?? model.current.isDay;
  if (day?.sunrise && day.sunset && day.sunrise < day.sunset) {
    isDay = time >= day.sunrise && time < day.sunset;
  }
  return {
    ...model,
    current: { ...model.current, time, isDay },
    daily: day ? [day] : []
  };
}
