const WEATHER = {
  0: ['Clear sky', 'clear', 'sun', 0],
  1: ['Mainly clear', 'partly-cloudy', 'partly-cloudy', 0.2],
  2: ['Partly cloudy', 'partly-cloudy', 'partly-cloudy', 0.5],
  3: ['Overcast', 'overcast', 'cloud', 0.85],
  45: ['Fog', 'fog', 'fog', 0.5],
  48: ['Rime fog', 'fog', 'fog', 0.75],
  51: ['Light drizzle', 'drizzle', 'drizzle', 0.25],
  53: ['Moderate drizzle', 'drizzle', 'drizzle', 0.5],
  55: ['Dense drizzle', 'drizzle', 'drizzle', 0.75],
  56: ['Light freezing drizzle', 'sleet', 'sleet', 0.3],
  57: ['Dense freezing drizzle', 'sleet', 'sleet', 0.75],
  61: ['Light rain', 'rain', 'rain', 0.3],
  63: ['Moderate rain', 'rain', 'rain', 0.6],
  65: ['Heavy rain', 'rain', 'rain', 0.9],
  66: ['Light freezing rain', 'sleet', 'sleet', 0.35],
  67: ['Heavy freezing rain', 'sleet', 'sleet', 0.9],
  71: ['Light snowfall', 'snow', 'snow', 0.3],
  73: ['Moderate snowfall', 'snow', 'snow', 0.6],
  75: ['Heavy snowfall', 'snow', 'snow', 0.9],
  77: ['Snow grains', 'snow', 'snow', 0.25],
  80: ['Light rain showers', 'rain', 'rain', 0.35],
  81: ['Moderate rain showers', 'rain', 'rain', 0.65],
  82: ['Violent rain showers', 'rain', 'rain', 1],
  85: ['Light snow showers', 'snow', 'snow', 0.35],
  86: ['Heavy snow showers', 'snow', 'snow', 0.85],
  95: ['Thunderstorm', 'thunderstorm', 'thunder', 0.65],
  96: ['Thunderstorm with light hail', 'thunderstorm', 'thunder', 0.8],
  97: ['Heavy thunderstorm', 'thunderstorm', 'thunder', 0.9],
  99: ['Thunderstorm with heavy hail', 'thunderstorm', 'thunder', 1]
};
const UNKNOWN = ['Unknown conditions', 'partly-cloudy', 'partly-cloudy', 0];

/**
 * Describe an Open-Meteo weather code with its scene group, sprite icon, and intensity.
 * @param {number|null} code
 * @param {boolean} [isDay]
 */
export function describeWeather(code, isDay = true) {
  const [label, group, dayIcon, intensity] = Number.isInteger(code) && Object.hasOwn(WEATHER, code)
    ? WEATHER[code] : UNKNOWN;
  let icon = dayIcon;
  if (!isDay && dayIcon === 'sun') icon = 'moon';
  if (!isDay && dayIcon === 'partly-cloudy') icon = 'partly-cloudy-night';
  return { label, group, icon, intensity };
}
