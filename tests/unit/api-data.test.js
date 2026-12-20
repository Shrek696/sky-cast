import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { requestJSON, SkyCastError } from '../../js/api/http.js';
import { fetchForecast, fetchFavoriteWeather } from '../../js/api/weather.js';
import { searchCities } from '../../js/api/geocoding.js';
import { getPosition } from '../../js/api/geolocation.js';
import { reverseGeocode } from '../../js/api/reverse-geocode.js';

const TEST_URL = 'https://weather.example/data';
const STOCKHOLM = { name: 'Stockholm', lat: 59.3293, lon: 18.0686 };
const KATHMANDU = { name: 'Kathmandu', lat: 27.7172, lon: 85.324 };
const REAL_FORECAST = JSON.parse(readFileSync(new URL('../fixtures/open-meteo-stockholm.json', import.meta.url), 'utf8'));

function setGlobal(t, key, value) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  });
}

function typed(code, details = {}) {
  return { name: SkyCastError.name, code, ...details };
}

function seconds(iso) {
  return Date.parse(iso) / 1000;
}

function syntheticForecast({ timezone, utcOffsetSeconds, dayStart, currentTime }) {
  const start = seconds(dayStart);
  const hours = Array.from({ length: 168 }, (_, index) => start + index * 3600);
  const days = Array.from({ length: 7 }, (_, index) => start + index * 86400);
  return {
    timezone, utc_offset_seconds: utcOffsetSeconds,
    current: { time: seconds(currentTime), weather_code: null, cloud_cover: 104 },
    hourly: {
      time: hours,
      temperature_2m: hours.map((_, index) => index),
      weather_code: hours.map(() => null)
    },
    daily: {
      time: days,
      temperature_2m_min: days.map(() => 4),
      temperature_2m_max: days.map(() => 12),
      weather_code: days.map(() => 3)
    }
  };
}

test('JSON transport retries network and server failures, then validates data', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    if (calls === 1) throw new TypeError('connection failed');
    if (calls === 2) return new Response('unavailable', { status: 503 });
    return Response.json({ ready: true });
  });

  assert.deepEqual(await requestJSON(TEST_URL, {
    retries: 2, validate: body => body.ready === true
  }), { ready: true });
  assert.equal(calls, 3);
});

test('429 preserves Retry-After and 4xx responses never retry', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 429, headers: { 'Retry-After': '60' }
  }));
  await assert.rejects(requestJSON(TEST_URL), typed('rate-limit', { status: 429, retryAfter: 60 }));
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 404 }));
  await assert.rejects(requestJSON(TEST_URL), typed('http', { status: 404 }));
  assert.equal(fetch.mock.callCount(), 2);
});

test('invalid JSON and failed shape validation do not retry', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('{'));
  await assert.rejects(requestJSON(TEST_URL), typed('invalid-data'));
  fetch.mock.mockImplementation(async () => Response.json({ malformed: true }));
  await assert.rejects(requestJSON(TEST_URL, { validate: value => !!value.expected }), typed('invalid-data'));
  assert.equal(fetch.mock.callCount(), 2);
});

test('timeout includes body consumption and does not retry', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_, { signal }) => ({
    ok: true,
    json: () => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    })
  }));
  await assert.rejects(requestJSON(TEST_URL, { timeoutMs: 10 }), typed('timeout'));
  assert.equal(fetch.mock.callCount(), 1);
});

test('abort skips initial fetch and cancels retry backoff', async t => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    setImmediate(() => controller.abort());
    throw new TypeError('no connection');
  });
  await assert.rejects(requestJSON(TEST_URL, { signal: controller.signal }), typed('aborted'));
  await assert.rejects(requestJSON(TEST_URL, { signal: controller.signal }), typed('aborted'));
  assert.equal(fetch.mock.callCount(), 1);
});

test('normalizes the captured Stockholm response to metric values and forecast-local windows', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.host, 'api.open-meteo.com');
    assert.equal(url.searchParams.get('timezone'), 'auto');
    assert.equal(url.searchParams.get('timeformat'), 'unixtime');
    assert.equal(url.searchParams.get('temperature_unit'), 'celsius');
    assert.match(url.searchParams.get('hourly'), /uv_index/);
    assert.match(url.searchParams.get('current'), /pressure_msl/);
    assert.match(url.searchParams.get('daily'), /precipitation_probability_max/);
    return Response.json(REAL_FORECAST);
  });

  const model = await fetchForecast(STOCKHOLM);
  assert.deepEqual(model.location, { ...STOCKHOLM, timezone: 'Europe/Stockholm', utcOffsetSeconds: 3600 });
  assert.equal(model.current.time, '2026-12-20T02:30');
  assert.equal(model.current.temperatureC, REAL_FORECAST.current.temperature_2m);
  assert.equal(model.current.pressureHpa, REAL_FORECAST.current.pressure_msl);
  assert.equal(model.current.uvIndex, 0);
  assert.equal(model.current.isDay, false);
  assert.equal(model.hourly.length, 24);
  assert.equal(model.hourly[0].time, '2026-12-20T02:00');
  assert.equal(model.hourly[23].time, '2026-12-21T01:00');
  assert.equal(model.daily.length, 7);
  assert.equal(model.daily[0].date, '2026-12-20');
  assert.equal(model.daily[0].sunrise, '2026-12-20T08:42');
  assert.equal(model.daily[0].precipitationProbability, REAL_FORECAST.daily.precipitation_probability_max[0]);
  assert.ok(Number.isSafeInteger(model.fetchedAt));
});

test('repeat DST hour is sliced by instant and daily labels keep their aggregation dates', async t => {
  const raw = syntheticForecast({
    timezone: 'Europe/Stockholm', utcOffsetSeconds: 7200,
    dayStart: '2026-10-24T22:00Z', currentTime: '2026-10-25T00:15Z'
  });
  raw.hourly.temperature_2m[4] = null;
  raw.daily.sunrise = raw.daily.time.map(day => day + 7.5 * 3600);
  raw.daily.sunrise[1] = seconds('2026-10-26T05:35Z');
  raw.daily.sunset = raw.daily.time.map(() => null);
  raw.daily.temperature_2m_min[1] = null;
  t.mock.method(globalThis, 'fetch', async () => Response.json(raw));

  const first = await fetchForecast(STOCKHOLM);
  assert.equal(first.hourly.length, 24);
  assert.deepEqual(first.hourly.slice(0, 3).map(row => row.time), [
    '2026-10-25T02:00', '2026-10-25T02:00', '2026-10-25T03:00'
  ]);
  assert.deepEqual(first.hourly.slice(0, 3).map(row => row.temperatureC), [2, 3, null]);
  assert.equal(first.hourly[0].weatherCode, null);

  raw.current.time = seconds('2026-10-25T01:15Z');
  const model = await fetchForecast(STOCKHOLM);
  assert.equal(model.current.time, '2026-10-25T02:15');
  assert.equal(model.current.cloudCover, 100);
  assert.equal(model.current.weatherCode, null);
  assert.equal(model.current.precipitationProbability, null);
  assert.equal(model.hourly.length, 24);
  assert.equal(model.hourly[0].time, '2026-10-25T02:00');
  assert.equal(model.hourly[0].temperatureC, 3);
  assert.equal(model.hourly[1].temperatureC, null);
  assert.equal(model.daily.length, 7);
  assert.equal(model.daily[1].date, '2026-10-26');
  assert.equal(model.daily[1].minC, null);
  assert.equal(model.daily[1].sunrise, '2026-10-26T06:35');
  assert.equal(model.daily[1].sunset, null);
});

test('spring DST preserves hourly instants when local labels skip by half an hour', async t => {
  const raw = syntheticForecast({
    timezone: 'Australia/Lord_Howe', utcOffsetSeconds: 37800,
    dayStart: '2026-10-03T13:30Z', currentTime: '2026-10-03T14:45Z'
  });
  t.mock.method(globalThis, 'fetch', async () => Response.json(raw));

  const model = await fetchForecast({ name: 'Lord Howe Island', lat: -31.55, lon: 159.08 });
  assert.equal(model.current.time, '2026-10-04T01:15');
  assert.equal(model.hourly.length, 24);
  assert.deepEqual(model.hourly.slice(0, 3).map(row => row.time), [
    '2026-10-04T01:00', '2026-10-04T02:30', '2026-10-04T03:30'
  ]);
  assert.deepEqual(model.daily.map(day => day.date), [
    '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10'
  ]);
  assert.equal(model.daily[0].sunrise, null);
});

test('both polar no-event patterns become null, with daylight status preserved', async t => {
  const polarNight = syntheticForecast({
    timezone: 'Arctic/Longyearbyen', utcOffsetSeconds: 3600,
    dayStart: '2026-12-19T23:00Z', currentTime: '2026-12-20T01:30Z'
  });
  polarNight.current.is_day = 0;
  polarNight.hourly.is_day = polarNight.hourly.time.map(() => 0);
  polarNight.daily.sunrise = polarNight.daily.time;
  polarNight.daily.sunset = polarNight.daily.time;
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(polarNight));
  const night = await fetchForecast({ name: 'Longyearbyen', lat: 78.22, lon: 15.65 });
  assert.equal(night.hourly.length, 24);
  assert.equal(night.daily.length, 7);
  assert.equal(night.daily[0].sunrise, null);
  assert.equal(night.daily[0].sunset, null);
  assert.equal(night.current.isDay, false);
  assert.equal(night.hourly[0].isDay, false);

  const polarDay = syntheticForecast({
    timezone: 'Antarctica/McMurdo', utcOffsetSeconds: 46800,
    dayStart: '2026-12-19T11:00Z', currentTime: '2026-12-20T01:30Z'
  });
  polarDay.current.is_day = 1;
  polarDay.hourly.is_day = polarDay.hourly.time.map(() => 1);
  polarDay.daily.sunrise = polarDay.daily.time;
  polarDay.daily.sunset = polarDay.daily.time.map(day => day + 86400);
  fetch.mock.mockImplementation(async () => Response.json(polarDay));
  const day = await fetchForecast({ name: 'McMurdo Station', lat: -77.85, lon: 166.67 });
  assert.equal(day.hourly.length, 24);
  assert.equal(day.daily.length, 7);
  assert.equal(day.daily[0].sunrise, null);
  assert.equal(day.daily[0].sunset, null);
  assert.equal(day.current.isDay, true);
  assert.equal(day.hourly[0].isDay, true);
});

test('rejects incomplete or misaligned forecast coverage with complete measurement arrays', async t => {
  let raw;
  t.mock.method(globalThis, 'fetch', async () => Response.json(raw));
  const cases = [
    ['less than 24 samples after the observation', data => {
      for (const series of Object.values(data.hourly)) series.length = 24;
    }],
    ['series starts after the current hour', data => {
      for (const series of Object.values(data.hourly)) series.splice(0, 3);
    }],
    ['an hour is missing inside the window', data => {
      for (const series of Object.values(data.hourly)) series.splice(8, 1);
    }],
    ['hourly timestamps use the wrong minute', data => {
      data.hourly.time = data.hourly.time.map(time => time + 900);
    }],
    ['only six days', data => {
      for (const series of Object.values(data.daily)) series.pop();
    }],
    ['daily series starts tomorrow', data => {
      data.daily.time = data.daily.time.map(time => time + 86400);
    }],
    ['a day is missing inside the window', data => {
      data.daily.time = data.daily.time.map((time, index) => index < 3 ? time : time + 86400);
    }]
  ];
  for (const [description, change] of cases) {
    raw = structuredClone(REAL_FORECAST);
    change(raw);
    await assert.rejects(fetchForecast(STOCKHOLM), typed('invalid-data'), description);
  }
});

test('rejects absent essential measurements and malformed measurement arrays', async t => {
  let raw;
  t.mock.method(globalThis, 'fetch', async () => Response.json(raw));
  const cases = [
    ['missing hourly temperature', data => { delete data.hourly.temperature_2m; }],
    ['null hourly weather codes', data => { data.hourly.weather_code = null; }],
    ['short hourly temperatures', data => { data.hourly.temperature_2m = [2]; }],
    ['invalid hourly temperature', data => { data.hourly.temperature_2m[2] = '2'; }],
    ['missing daily temperature minimum', data => { delete data.daily.temperature_2m_min; }],
    ['missing daily temperature maximum', data => { delete data.daily.temperature_2m_max; }],
    ['missing daily weather codes', data => { delete data.daily.weather_code; }],
    ['invalid daily UV array', data => { data.daily.uv_index_max = {}; }]
  ];
  for (const [description, change] of cases) {
    raw = structuredClone(REAL_FORECAST);
    change(raw);
    await assert.rejects(fetchForecast(STOCKHOLM), typed('invalid-data'), description);
  }
  await assert.rejects(fetchForecast({ lat: 91, lon: 10 }), typed('invalid-data'));
});

test('favorites use a single ordered multi-coordinate request and accept the single-city shape', async t => {
  const stock = { timezone: 'Europe/Stockholm', utc_offset_seconds: 3600, current: REAL_FORECAST.current };
  const kath = {
    timezone: 'Asia/Kathmandu', utc_offset_seconds: 20700,
    current: { time: stock.current.time, temperature_2m: null, weather_code: 0, is_day: 1 }
  };
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('latitude'), '59.3293,27.7172');
    assert.equal(url.searchParams.get('longitude'), '18.0686,85.324');
    assert.equal(url.searchParams.get('current'), 'temperature_2m,weather_code,is_day');
    assert.equal(url.searchParams.has('hourly'), false);
    return Response.json([stock, kath]);
  });

  assert.deepEqual(await fetchFavoriteWeather([]), []);
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await fetchFavoriteWeather([STOCKHOLM, KATHMANDU]), [
    { location: STOCKHOLM, temperatureC: stock.current.temperature_2m, weatherCode: 3, isDay: false },
    { location: KATHMANDU, temperatureC: null, weatherCode: 0, isDay: true }
  ]);
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => Response.json(stock));
  assert.equal((await fetchFavoriteWeather([STOCKHOLM])).length, 1);
  await assert.rejects(fetchFavoriteWeather([STOCKHOLM, KATHMANDU]), typed('invalid-data'));
});

test('search skips short queries, encodes special characters, and normalizes results', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('name'), 'São Paulo & Região');
    assert.equal(url.searchParams.get('language'), 'pt');
    return Response.json({ results: [
      {
        name: 'São Paulo', latitude: -23.5475, longitude: -46.63611,
        admin1: 'São Paulo', country: 'Brasil', country_code: 'BR',
        timezone: 'America/Sao_Paulo', population: 12400232
      },
      { name: 'Invalid', latitude: '23', longitude: 30 }
    ] });
  });
  assert.deepEqual(await searchCities(' '), []);
  assert.deepEqual(await searchCities('Å'), []);
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(await searchCities(' São Paulo & Região ', { language: 'pt' }), [{
    name: 'São Paulo', lat: -23.5475, lon: -46.63611, admin: 'São Paulo', country: 'Brasil',
    countryCode: 'BR', timezone: 'America/Sao_Paulo', population: 12400232
  }]);
  fetch.mock.mockImplementation(async () => Response.json({ generationtime_ms: 0.1 }));
  assert.deepEqual(await searchCities('Bo'), []);
});

test('geolocation resolves device coordinates and translates platform error codes', async t => {
  setGlobal(t, 'isSecureContext', true);
  let onRequest = success => success({ coords: { latitude: 59.3, longitude: 18 } });
  setGlobal(t, 'navigator', { geolocation: {
    getCurrentPosition(success, failure, options) {
      assert.equal(options.timeout, 10000);
      onRequest(success, failure);
    }
  } });

  assert.deepEqual(await getPosition(), { lat: 59.3, lon: 18 });
  for (const [code, name] of [[1, 'denied'], [2, 'unavailable'], [3, 'timeout']]) {
    onRequest = (_, failure) => failure({ code });
    await assert.rejects(getPosition(), typed(name));
  }
});

test('geolocation distinguishes insecure and unsupported contexts', async t => {
  setGlobal(t, 'isSecureContext', false);
  setGlobal(t, 'navigator', {});
  await assert.rejects(getPosition(), typed('insecure'));
  Object.defineProperty(globalThis, 'isSecureContext', { configurable: true, value: true });
  await assert.rejects(getPosition(), typed('unsupported'));
});

test('reverse lookup requests an approximate city and falls back on missing data or failure', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.host, 'photon.komoot.io');
    assert.equal(url.searchParams.get('lat'), '59.33');
    assert.equal(url.searchParams.get('lon'), '18.07');
    assert.deepEqual(url.searchParams.getAll('layer'), ['city', 'locality']);
    return Response.json({ type: 'FeatureCollection', features: [
      { properties: { city: 'Stockholm', name: 'Jakob Mindre', county: 'Stockholm County', country: 'Sweden', countrycode: 'SE' } }
    ] });
  });
  assert.deepEqual(await reverseGeocode(STOCKHOLM), {
    ...STOCKHOLM, admin: 'Stockholm County', country: 'Sweden', countryCode: 'SE'
  });
  fetch.mock.mockImplementation(async () => Response.json({ type: 'FeatureCollection', features: [] }));
  const fallback = { ...STOCKHOLM, name: '59.33, 18.07' };
  assert.deepEqual(await reverseGeocode(STOCKHOLM), fallback);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.deepEqual(await reverseGeocode(STOCKHOLM), fallback);
  assert.equal(fetch.mock.callCount(), 3);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(reverseGeocode(STOCKHOLM, { signal: controller.signal }), typed('aborted'));
});
