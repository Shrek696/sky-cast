import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { compass, formatDate, formatTime, localIsoAt, uvCategory } from '../../js/core/format.js';
import { deriveScene } from '../../js/core/scene-model.js';
import { loadPreferences, locationKey, readForecast, saveForecast, savePreferences } from '../../js/core/storage.js';
import { createStore } from '../../js/core/store.js';
import { precipitation, pressure, round, speed, temperature, unitLabels } from '../../js/core/units.js';
import { describeWeather } from '../../js/core/wmo.js';

const STOCKHOLM = { name: 'Stockholm', lat: 59.3293, lon: 18.0686, timezone: 'Europe/Stockholm', utcOffsetSeconds: 3600 };
const PREFERENCES_KEY = 'skycast:preferences:v1';
const FORECASTS_KEY = 'skycast:forecasts:v1';
const DEFAULT_PREFERENCES = {
  settings: { units: 'metric', theme: 'system', animations: 'auto' },
  favorites: [], lastLocation: null, recent: []
};

function mockStorage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, value)
    }
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return data;
}

function modelAt(time, isDay = true) {
  const current = {
    time, isDay, weatherCode: 0, temperatureC: null, feelsLikeC: null,
    windSpeedKmh: null, windGustsKmh: null, windDirectionDeg: null,
    humidity: null, pressureHpa: null, precipitationMm: null,
    precipitationProbability: null, uvIndex: null, cloudCover: null
  };
  return {
    location: STOCKHOLM, fetchedAt: 1800000000000, current, hourly: [current],
    daily: [{
      date: time.slice(0, 10), sunrise: '2026-03-20T05:50', sunset: '2026-03-20T18:05',
      minC: null, maxC: null, weatherCode: 0, precipitationMm: null,
      precipitationProbability: null, uvIndexMax: null
    }]
  };
}

function cachedForecastAt(currentIso, firstHourIso = currentIso, location = STOCKHOLM) {
  const firstHour = Date.parse(firstHourIso);
  const model = modelAt(localIsoAt(Date.parse(currentIso), location));
  const firstDay = Date.parse(`${model.daily[0].date}T00:00:00Z`);
  model.location = location;
  model.hourly = Array.from({ length: 24 }, (_, index) => ({
    ...model.current, time: localIsoAt(firstHour + index * 3600000, location)
  }));
  model.daily = Array.from({ length: 7 }, (_, index) => ({
    ...model.daily[0], date: new Date(firstDay + index * 86400000).toISOString().slice(0, 10),
    sunrise: null, sunset: null
  }));
  return model;
}

test('conversions preserve metric data, handle missing values, and round-trip from imperial', () => {
  for (const convert of [temperature, speed, pressure, precipitation]) {
    assert.equal(convert(12.5, 'metric'), 12.5);
    assert.equal(convert(null, 'imperial'), null);
    assert.equal(convert(Infinity, 'metric'), null);
  }
  assert.equal(temperature(-40, 'imperial'), -40);
  assert.equal(temperature(100, 'imperial'), 212);
  assert.ok(Math.abs((temperature(21.3, 'imperial') - 32) * 5 / 9 - 21.3) < 1e-10);
  assert.ok(Math.abs(speed(123, 'imperial') * 1.609344 - 123) < 1e-10);
  assert.ok(Math.abs(pressure(1013.25, 'imperial') * 33.86389 - 1013.25) < 1e-10);
  assert.ok(Math.abs(precipitation(22, 'imperial') * 25.4 - 22) < 1e-10);
  assert.deepEqual(unitLabels('metric'), { temperature: '°C', speed: 'km/h', pressure: 'hPa', precipitation: 'mm' });
  assert.deepEqual(unitLabels('imperial'), { temperature: '°F', speed: 'mph', pressure: 'inHg', precipitation: 'in' });
});

test('rounding treats decimal ties consistently and removes negative zero', () => {
  assert.equal(round(1.005, 2), 1.01);
  assert.equal(round(-1.005, 2), -1.01);
  assert.equal(round(-0.2), 0);
  assert.equal(round(-0), 0);
  assert.equal(round(null), null);
  assert.equal(round(NaN), null);
});

test('local time jumps forward and repeats the fall hour in the location timezone', () => {
  assert.equal(localIsoAt(Date.parse('2026-03-29T00:59Z'), STOCKHOLM), '2026-03-29T01:59');
  assert.equal(localIsoAt(Date.parse('2026-03-29T01:00Z'), STOCKHOLM), '2026-03-29T03:00');
  assert.equal(localIsoAt(Date.parse('2026-10-25T00:00Z'), STOCKHOLM), '2026-10-25T02:00');
  assert.equal(localIsoAt(Date.parse('2026-10-25T01:00Z'), STOCKHOLM), '2026-10-25T02:00');
});

test('uses fractional offsets across midnight with or without a supported IANA zone', () => {
  const instant = Date.parse('2026-06-01T18:15Z');
  assert.equal(localIsoAt(instant, { timezone: 'Asia/Kathmandu' }), '2026-06-02T00:00');
  assert.equal(localIsoAt(instant, { timezone: 'Unknown/Zone', utcOffsetSeconds: 20700 }), '2026-06-02T00:00');
  assert.equal(localIsoAt(instant, { utcOffsetSeconds: -12600 }), '2026-06-01T14:45');
  assert.equal(localIsoAt(NaN, STOCKHOLM), '');
});

test('formatting preserves wall time, validates dates, and respects locale conventions', () => {
  assert.equal(formatTime('2026-03-29T02:15'), '02:15');
  assert.match(formatTime('2026-03-29T17:05', 'en-US'), /05:05\s*PM/i);
  assert.equal(formatDate('2026-03-29T02:15'), formatDate('2026-03-29'));
  assert.match(formatDate('2026-03-29'), /Sun.*29.*Mar/);
  assert.equal(formatDate('2026-02-30'), '—');
  assert.equal(formatTime('2026-02-01'), '—');
  assert.equal(formatTime('2026-03-29T24:15'), '—');
});

test('compass and UV labels cover wrapped bearings and threshold boundaries', () => {
  assert.equal(compass(360), 'N');
  assert.equal(compass(-90), 'W');
  assert.equal(compass(22.5), 'NNE');
  assert.equal(compass(null), '—');
  for (const [value, label] of [[0, 'Low'], [3, 'Moderate'], [6, 'High'], [8, 'Very high'], [11, 'Extreme'], [null, '—']]) {
    assert.equal(uvCategory(value), label);
  }
});

test('maps every documented WMO code and provides day and night icons', () => {
  const documented = [
    0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77,
    80, 81, 82, 85, 86, 95, 96, 97, 99
  ];
  for (const code of documented) {
    const weather = describeWeather(code);
    assert.notEqual(weather.label, 'Unknown conditions');
    assert.ok(weather.intensity >= 0 && weather.intensity <= 1);
  }
  assert.equal(describeWeather(0).icon, 'sun');
  assert.equal(describeWeather(0, false).icon, 'moon');
  assert.equal(describeWeather(2, false).icon, 'partly-cloudy-night');
  assert.equal(describeWeather(56).group, 'sleet');
  assert.equal(describeWeather(97).icon, 'thunder');
  assert.equal(describeWeather(null).label, 'Unknown conditions');
  assert.equal(describeWeather(999).label, 'Unknown conditions');
});

test('scene phases follow location-local sunrise and sunset, including missing events and polar conditions', () => {
  assert.equal(deriveScene(modelAt('2026-03-20T05:33', false)).phase, 'dawn');
  assert.equal(deriveScene(modelAt('2026-03-20T17:45', true)).phase, 'dusk');
  assert.equal(deriveScene(modelAt('2026-03-20T11:00', true)).phase, 'day');
  assert.equal(deriveScene(modelAt('2026-03-20T02:00', false)).phase, 'night');

  const model = modelAt('2026-03-20T00:00', false);
  model.daily[0].sunrise = null;
  model.daily[0].sunset = null;
  assert.deepEqual(deriveScene(model), {
    condition: 'clear', intensity: 0, phase: 'night', isDay: false,
    cloudCover: 5, windSpeedKmh: 0, temperatureC: 0
  });
  model.current.isDay = true;
  assert.equal(deriveScene(model).phase, 'day');
  model.daily[0].sunrise = model.daily[0].sunset = model.current.time;
  assert.equal(deriveScene(model).phase, 'day');
});

test('store shallow-merges state and supplies both snapshots through unsubscribe', () => {
  const store = createStore({ status: 'idle', settings: { theme: 'system' } });
  const updates = [];
  const unsubscribe = store.subscribe((...values) => updates.push(values));
  const initial = store.getState();
  store.setState({ status: 'ready' });
  const ready = store.getState();
  unsubscribe();
  store.setState({ status: 'loading' });
  assert.deepEqual(updates, [[ready, initial]]);
  assert.equal(initial.settings, ready.settings);
  assert.equal(initial.status, 'idle');
  assert.equal(store.getState().status, 'loading');
});

test('preferences recover from corrupt or unknown versions and sanitize, deduplicate, and cap lists', t => {
  const data = mockStorage(t);
  data.set(PREFERENCES_KEY, '{ corrupt');
  assert.deepEqual(loadPreferences(), DEFAULT_PREFERENCES);
  data.set(PREFERENCES_KEY, JSON.stringify({ version: 2, settings: { theme: 'dark' } }));
  assert.deepEqual(loadPreferences(), DEFAULT_PREFERENCES);

  const places = Array.from({ length: 14 }, (_, index) => ({ name: `Place ${index}`, lat: index, lon: index }));
  const closeStockholm = { ...STOCKHOLM, lat: 59.328, lon: 18.069 };
  assert.equal(locationKey(STOCKHOLM), locationKey(closeStockholm));
  assert.equal(locationKey({ lat: -0.001, lon: 0 }), '0.00,0.00');
  assert.ok(savePreferences({
    settings: { units: 'imperial', theme: 'invalid', animations: 'off' },
    favorites: [null, STOCKHOLM, closeStockholm, ...places],
    lastLocation: { name: 'Invalid', lat: '59', lon: 18 },
    recent: places
  }));
  const preferences = loadPreferences();
  assert.deepEqual(preferences.settings, { units: 'imperial', theme: 'system', animations: 'off' });
  assert.equal(preferences.lastLocation, null);
  assert.equal(preferences.favorites.length, 12);
  assert.deepEqual(preferences.favorites[0], STOCKHOLM);
  assert.equal(preferences.recent.length, 5);
  assert.equal(JSON.parse(data.get(PREFERENCES_KEY)).version, 1);
});

test('forecast cache transitions at TTL, rejects malformed models, and bounds retained entries', t => {
  const data = mockStorage(t);
  const model = cachedForecastAt('2026-03-20T11:00Z');
  assert.ok(saveForecast(model));
  assert.deepEqual(readForecast(STOCKHOLM, model.fetchedAt + 599999), { model, stale: false });
  assert.deepEqual(readForecast(STOCKHOLM, model.fetchedAt + 600000), { model, stale: true });
  assert.equal(saveForecast({ ...model, current: { ...model.current, precipitationProbability: 101 } }), false);
  assert.ok(saveForecast({ ...model, fetchedAt: model.fetchedAt - 1 }));
  assert.equal(readForecast(STOCKHOLM, model.fetchedAt).model.fetchedAt, model.fetchedAt);

  for (let index = 1; index <= 12; index += 1) {
    assert.ok(saveForecast({ ...model, location: { ...STOCKHOLM, lat: index }, fetchedAt: model.fetchedAt + index }));
  }
  assert.equal(Object.keys(JSON.parse(data.get(FORECASTS_KEY)).entries).length, 12);
  assert.equal(readForecast(STOCKHOLM), null);
  const record = JSON.parse(data.get(FORECASTS_KEY));
  const place = { lat: 12, lon: STOCKHOLM.lon };
  record.entries[locationKey(place)].hourly[0].time = '2026-02-30T12:00';
  data.set(FORECASTS_KEY, JSON.stringify(record));
  assert.equal(readForecast(place), null);
});

test('forecast cache rejects legacy partial or gapped windows on read and write', t => {
  const data = mockStorage(t);
  const key = locationKey(STOCKHOLM);
  const cases = [
    ['truncated hours', model => { model.hourly.pop(); }],
    ['empty days', model => { model.daily = []; }],
    ['truncated days', model => { model.daily.pop(); }],
    ['missing current hour', model => {
      model.hourly.shift();
      model.hourly.push({ ...model.current, time: '2026-03-21T12:00' });
    }],
    ['gap in hours', model => {
      model.hourly.splice(2, 1);
      model.hourly.push({ ...model.current, time: '2026-03-21T12:00' });
    }],
    ['gap in dates', model => {
      model.daily.splice(2, 1);
      model.daily.push({ ...model.daily.at(-1), date: '2026-03-27' });
    }]
  ];
  for (const [description, change] of cases) {
    const model = cachedForecastAt('2026-03-20T11:00Z');
    change(model);
    data.set(FORECASTS_KEY, JSON.stringify({ version: 1, entries: { [key]: model } }));
    assert.equal(readForecast(STOCKHOLM), null, description);
    assert.equal(saveForecast(model), false, description);
  }
});

test('forecast cache preserves both DST folds, skipped labels and fractional offsets', t => {
  mockStorage(t);
  const lordHowe = {
    name: 'Lord Howe Island', lat: -31.55, lon: 159.08, timezone: 'Australia/Lord_Howe', utcOffsetSeconds: 37800
  };
  const kathmandu = {
    name: 'Kathmandu', lat: 27.72, lon: 85.32, timezone: 'Asia/Kathmandu', utcOffsetSeconds: 20700
  };
  const summerStockholm = { ...STOCKHOLM, utcOffsetSeconds: 7200 };
  const models = [
    cachedForecastAt('2026-10-25T00:15Z', '2026-10-25T00:00Z', summerStockholm),
    cachedForecastAt('2026-10-25T01:15Z', '2026-10-25T01:00Z', summerStockholm),
    cachedForecastAt('2026-10-03T14:45Z', '2026-10-03T14:30Z', lordHowe),
    cachedForecastAt('2026-06-01T18:30Z', '2026-06-01T18:15Z', kathmandu)
  ];
  for (const model of models) {
    assert.ok(saveForecast(model));
    assert.deepEqual(readForecast(model.location, model.fetchedAt), { model, stale: false });
  }
});

test('unavailable browser storage degrades to defaults and false writes', t => {
  mockStorage(t);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('Storage disabled'); }
  });
  assert.deepEqual(loadPreferences(), DEFAULT_PREFERENCES);
  assert.equal(savePreferences(DEFAULT_PREFERENCES), false);
  assert.equal(readForecast(STOCKHOLM), null);
  assert.equal(saveForecast(cachedForecastAt('2026-03-20T11:00Z')), false);
});
