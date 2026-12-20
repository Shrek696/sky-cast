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
  const seconds = iso => Date.parse(iso) / 1000;
  const raw = {
    timezone: 'Europe/Stockholm',
    utc_offset_seconds: 7200,
    current: { time: seconds('2026-10-25T01:15Z'), weather_code: null, cloud_cover: 104 },
    hourly: {
      time: ['2026-10-25T00:00Z', '2026-10-25T01:00Z', '2026-10-25T02:00Z'].map(seconds),
      temperature_2m: [10, 11, null]
    },
    daily: {
      time: ['2026-10-24T22:00Z', '2026-10-25T22:00Z'].map(seconds),
      sunrise: ['2026-10-25T05:30Z', '2026-10-26T05:35Z'].map(seconds),
      sunset: [seconds('2026-10-25T15:15Z'), null]
    }
  };
  t.mock.method(globalThis, 'fetch', async () => Response.json(raw));

  const model = await fetchForecast(STOCKHOLM);
  assert.equal(model.current.time, '2026-10-25T02:15');
  assert.equal(model.current.cloudCover, 100);
  assert.equal(model.current.weatherCode, null);
  assert.equal(model.current.precipitationProbability, null);
  assert.equal(model.hourly[0].time, '2026-10-25T02:00');
  assert.equal(model.hourly[0].temperatureC, 11);
  assert.equal(model.hourly[1].temperatureC, null);
  assert.equal(model.daily[1].date, '2026-10-26');
  assert.equal(model.daily[1].sunrise, '2026-10-26T06:35');
  assert.equal(model.daily[1].sunset, null);
});

test('both polar no-event patterns become null, with daylight status preserved', async t => {
  const midnight = REAL_FORECAST.daily.time[0];
  const raw = {
    ...REAL_FORECAST, timezone: 'Arctic/Longyearbyen',
    daily: { time: [midnight], sunrise: [midnight], sunset: [midnight] }
  };
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(raw));
  const night = await fetchForecast({ name: 'Longyearbyen', lat: 78.22, lon: 15.65 });
  assert.equal(night.daily[0].sunrise, null);
  assert.equal(night.daily[0].sunset, null);
  assert.equal(night.current.isDay, false);

  fetch.mock.mockImplementation(async () => Response.json({
    ...raw,
    current: { ...raw.current, is_day: 1 },
    daily: { ...raw.daily, sunset: [midnight + 86400] }
  }));
  const day = await fetchForecast({ name: 'McMurdo Station', lat: -77.85, lon: 166.67 });
  assert.equal(day.daily[0].sunrise, null);
  assert.equal(day.daily[0].sunset, null);
  assert.equal(day.current.isDay, true);
});

test('rejects malformed or misaligned forecast series', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    ...REAL_FORECAST, hourly: { ...REAL_FORECAST.hourly, temperature_2m: [2] }
  }));
  await assert.rejects(fetchForecast(STOCKHOLM), typed('invalid-data'));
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
