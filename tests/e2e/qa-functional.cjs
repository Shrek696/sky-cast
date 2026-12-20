const { chromium } = require('../../.tools/node_modules/playwright-core');
const fs = require('fs');
const assert = require('assert/strict');
const BASE = 'http://127.0.0.1:8765/sky-cast/';
const fixture = JSON.parse(fs.readFileSync('tests/fixtures/open-meteo-stockholm.json', 'utf8'));
const report = { started: new Date().toISOString(), checks: [], live: { responses: [], failures: [], csp: [] } };
let browser;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function check(name, fn) {
  try { const evidence = await fn(); report.checks.push({ name, result: 'PASS', evidence }); console.log('PASS', name); }
  catch (error) { report.checks.push({ name, result: 'FAIL', error: String(error.stack || error) }); console.log('FAIL', name, error.message); }
}
async function setup(options = {}) {
  const context = await browser.newContext({ colorScheme: 'light', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  return { context, page };
}
async function mockWeather(page, behavior = () => ({ status: 200, json: fixture })) {
  await page.route('https://api.open-meteo.com/**', async route => {
    const response = await behavior(route.request());
    if (response.delay) await sleep(response.delay);
    try { await route.fulfill({ status: response.status || 200, headers: { 'access-control-allow-origin': '*', ...(response.headers || {}) }, contentType: 'application/json', body: JSON.stringify(response.json || {}) }); } catch { /* An intentionally cancelled request may already be gone. */ }
  });
}
async function ready(page) { await page.goto(BASE); await page.locator('.sc-hero__temp').waitFor({ state: 'visible' }); }
// Hero temperatures round half away from zero; detail widgets use fixed-decimal formatting.
function heroNumber(value) {
  const rounded = Math.floor(Math.abs(value) + 0.5);
  return String(value < 0 && rounded ? -rounded : rounded);
}
function detailNumber(value, digits = 0) {
  return String(Number(value.toFixed(digits)));
}
async function widgetText(page, heading, selector) {
  return page.locator('.sc-widget').filter({ has: page.getByRole('heading', { name: heading, exact: true }) }).locator(selector).innerText();
}
async function renderedValues(page) {
  const meta = page.locator('#current .sc-hero__meta-value');
  const windDetail = await widgetText(page, 'Wind', '.sc-widget__detail');
  const precipitationDetail = await widgetText(page, 'Precipitation', '.sc-widget__detail');
  return {
    temperature: await page.locator('.sc-hero__temp').innerText(),
    high: await meta.nth(0).innerText(), low: await meta.nth(1).innerText(), feels: await meta.nth(2).innerText(),
    sun: await widgetText(page, 'Sunrise & sunset', '.sc-widget__value'),
    humidity: await widgetText(page, 'Humidity', '.sc-widget__value'),
    pressure: await widgetText(page, 'Pressure', '.sc-widget__value'),
    wind: await widgetText(page, 'Wind', '.sc-widget__value'),
    gusts: windDetail.match(/Gusts (.+)$/)?.[1], direction: windDetail.match(/\((\d+\u00b0)\)/)?.[1],
    uv: await widgetText(page, 'UV index', '.sc-widget__value'),
    precipitation: await widgetText(page, 'Precipitation', '.sc-widget__value'),
    probability: precipitationDetail.match(/chance (.+)$/)?.[1]
  };
}
async function live() {
  const { context, page } = await setup();
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push({ directive: e.violatedDirective, blocked: e.blockedURI })); });
  page.on('response', r => { if (!r.url().startsWith(BASE)) report.live.responses.push({ url: r.url(), status: r.status() }); });
  page.on('requestfailed', r => report.live.failures.push({ url: r.url(), error: r.failure()?.errorText }));
  let tokyo;
  page.on('response', async r => { if (r.url().includes('api.open-meteo.com/v1/forecast') && r.url().includes('35.6895') && r.status() === 200) { try { tokyo = await r.json(); } catch {} } });
  try {
    await page.goto(BASE);
    await page.locator('#welcome').getByRole('button', { name: 'Tokyo' }).click();
    await page.waitForFunction(() => document.querySelector('.sc-hero__city')?.textContent === 'Tokyo' && !document.querySelector('.sc-hero__body')?.hidden, null, { timeout: 20000 });
    await page.waitForTimeout(1000);
    report.live.csp = await page.evaluate(() => window.__csp);
    report.live.ui = { current: await page.locator('#current').innerText(), details: await page.locator('#details').innerText(), hourly: await page.locator('#hourly').innerText(), daily: await page.locator('#daily').innerText() };
    report.live.cspMeta = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    if (!tokyo) throw Error('Tokyo live forecast did not return HTTP 200');
    const localTime = sec => new Intl.DateTimeFormat('en-GB', { timeZone: tokyo.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(sec * 1000));
    const offset = tokyo.utc_offset_seconds;
    const day = Math.floor((tokyo.current.time + offset) / 86400) * 86400 - offset;
    const index = tokyo.daily.time.indexOf(day);
    assert.ok(index >= 0, 'Tokyo current day exists in daily response');
    const expected = {
      temperature: `${heroNumber(tokyo.current.temperature_2m)}\u00b0`, feels: `${heroNumber(tokyo.current.apparent_temperature)}\u00b0`,
      high: `${heroNumber(tokyo.daily.temperature_2m_max[index])}\u00b0`, low: `${heroNumber(tokyo.daily.temperature_2m_min[index])}\u00b0`,
      sun: `${localTime(tokyo.daily.sunrise[index])} - ${localTime(tokyo.daily.sunset[index])}`,
      humidity: `${detailNumber(tokyo.current.relative_humidity_2m)} %`, pressure: `${detailNumber(tokyo.current.pressure_msl)} hPa`,
      wind: `${detailNumber(tokyo.current.wind_speed_10m)} km/h`, gusts: `${detailNumber(tokyo.current.wind_gusts_10m)} km/h`,
      direction: `${Math.round(tokyo.current.wind_direction_10m)}\u00b0`, uv: detailNumber(tokyo.current.uv_index, 1),
      precipitation: `${detailNumber(tokyo.daily.precipitation_sum[index], 1)} mm`, probability: `${detailNumber(tokyo.daily.precipitation_probability_max[index])} %`
    };
    report.live.raw = { timezone: tokyo.timezone, utc_offset_seconds: offset, current: tokyo.current, dailyIndex: index, daily: Object.fromEntries(Object.entries(tokyo.daily).map(([k,v]) => [k, v[index]])), expected };
    report.live.rendered = await renderedValues(page);
    for (const [field, value] of Object.entries(expected)) assert.equal(report.live.rendered[field], value, field);
    assert.equal(tokyo.timezone, 'Asia/Tokyo');
    assert.ok(report.live.ui.current.includes(localTime(Date.now()/1000)), 'Tokyo current local clock');
    assert.deepEqual(report.live.csp, []);
    report.live.result = 'PASS';
  } catch (error) { report.live.result = 'FAIL or unavailable'; report.live.error = String(error); report.live.csp = await page.evaluate(() => window.__csp || []).catch(() => []); }
  await context.close();
}
async function main() {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  report.environment = { node: process.version, browser: browser.version(), mode: 'Edge headless', base: BASE, fixture: 'tests/fixtures/open-meteo-stockholm.json' };
  if (process.env.QA_REUSE_LIVE) report.live = JSON.parse(fs.readFileSync("docs/qa/functional-results.json", "utf8")).live;
  else await live();
  await check('F1 F4 F5 F6 F7 F8: fixture forecast and details', async () => {
    const { context, page } = await setup(); await mockWeather(page); await ready(page);
    const current = await page.locator('#current').innerText(); const details = await page.locator('#details').innerText();
    assert.match(current, /Stockholm/); assert.match(current, /4°/); assert.match(current, /Overcast/); assert.match(current, /Feels like\s*2°/);
    assert.equal(await page.locator('.sc-hourly__item').count(), 24); assert.equal(await page.locator('#daily .sc-ranges__row').count(), 7);
    for (const part of ['Sunrise', 'Wind', 'Gusts', 'UV index', 'Humidity', 'Pressure', 'Precipitation', 'chance']) assert.ok(details.includes(part), part);
    await context.close(); return { current, details, hourlyCount: 24, dailyCount: 7, source: 'intercepted Stockholm raw fixture' };
  });
  await check('Rounding: UV 0.25, precipitation and negative temperature ties', async () => {
    const { context, page } = await setup();
    const roundedFixture = structuredClone(fixture);
    roundedFixture.current.temperature_2m = -2.5;
    roundedFixture.current.apparent_temperature = -0.5;
    roundedFixture.current.uv_index = 0.25;
    roundedFixture.daily.temperature_2m_min[0] = -1.5;
    roundedFixture.daily.precipitation_sum[0] = 1.25;
    await mockWeather(page, () => ({ status: 200, json: roundedFixture }));
    await ready(page);
    const actual = await renderedValues(page);
    const expected = { temperature: `${heroNumber(-2.5)}\u00b0`, feels: `${heroNumber(-0.5)}\u00b0`, low: `${heroNumber(-1.5)}\u00b0`, uv: detailNumber(0.25, 1), precipitation: `${detailNumber(1.25, 1)} mm` };
    assert.deepEqual(expected, { temperature: '-3\u00b0', feels: '-1\u00b0', low: '-2\u00b0', uv: '0.3', precipitation: '1.3 mm' });
    for (const [field, value] of Object.entries(expected)) assert.equal(actual[field], value, field);
    await context.close();
    return { raw: { temperature: -2.5, feels: -0.5, low: -1.5, uv: 0.25, precipitation: 1.25 }, expected, actual };
  });
  await check('F2: empty, short, literal, no results and keyboard selection', async () => {
    const { context, page } = await setup(); await mockWeather(page);
    const queries = []; await page.route('https://geocoding-api.open-meteo.com/**', async route => { const q = new URL(route.request().url()).searchParams.get('name'); queries.push(q); await route.fulfill({ json: q === 'Tokyo' ? { results: [{ id: 1, name: 'Tokyo', latitude: 35.6895, longitude: 139.6917, country: 'Japan', timezone: 'Asia/Tokyo' }] } : { results: [] }, headers: { 'access-control-allow-origin': '*' } }); });
    await ready(page); const input = page.locator('#sc-search-input'); await input.fill(''); await page.waitForTimeout(400); assert.equal(queries.length, 0);
    await input.fill('x'); await page.getByText('Type at least 2 characters.').waitFor(); await input.fill('<script>'); await page.getByText('No cities found for “<script>”.').waitFor(); assert.equal(await page.locator('#search script').count(), 0);
    await input.fill('Tokyo'); await page.getByRole('option', { name: /Tokyo/ }).waitFor(); await input.press('ArrowDown'); assert.ok(await input.getAttribute('aria-activedescendant')); await input.press('Enter'); await page.locator('.sc-hero__city').getByText('Tokyo').waitFor();
    await context.close(); return { queries, keyboard: 'ArrowDown, Enter' };
  });
  await check('Search delayed cancellation ignores obsolete response', async () => {
    const { context, page } = await setup(); await mockWeather(page); const requests=[];
    await page.route('https://geocoding-api.open-meteo.com/**', async route => { const q = new URL(route.request().url()).searchParams.get('name'); requests.push(q); if (q === 'Old') await sleep(1300); try { await route.fulfill({ json: { results: [{ name: q, latitude: 1, longitude: 2 }] }, headers: { 'access-control-allow-origin': '*' } }); } catch {} });
    await ready(page); const input=page.locator('#sc-search-input'); await input.fill('Old'); await page.waitForTimeout(450); await input.fill('New'); await page.getByRole('option', { name: 'New' }).waitFor(); await page.waitForTimeout(1200); assert.equal(await page.getByRole('option', { name: 'Old' }).count(),0); await context.close(); return { requests };
  });
  for (const status of [429,503]) await check(`Search HTTP ${status}, retry`, async () => {
    const {context,page}=await setup(); await mockWeather(page); let count=0;
    await page.route('https://geocoding-api.open-meteo.com/**', async route => { count++; await route.fulfill({ status, headers: { 'access-control-allow-origin': '*', 'retry-after': '5' }, body: '{}' }); });
    await ready(page); await page.locator('#sc-search-input').fill('Failure'); await page.getByText(status===429 ? /Too many requests/ : /service had a problem/).waitFor(); const before=count; await page.getByRole('option', {name:/try again/i}).click(); await page.waitForTimeout(1200); assert.ok(count>before); assert.equal(before, status===429 ? 1 : 2); const text=await page.locator('#search').innerText(); await context.close(); return { requestsBeforeRetry: before, requestsAfterRetry: count, text };
  });
  await check('F9 favorites and F10 units persist, unit changes do not fetch', async () => {
    const {context,page}=await setup(); let count=0; await mockWeather(page, () => { count++; return {status:200,json:fixture}; }); await ready(page);
    await page.locator('#welcome').getByRole('button',{name:'Stockholm'}).click(); await page.locator('#current button[aria-pressed]').click(); await page.locator('.sc-favorites__name').waitFor(); await page.reload(); await page.locator('.sc-favorites__name').waitFor(); await page.waitForTimeout(500); const before=count;
    await page.locator('#units button').last().click(); await page.waitForTimeout(500); assert.equal(count,before); assert.equal(await page.locator('html').getAttribute('data-units'),'imperial'); assert.match(await page.locator('#current').innerText(),/39°/); await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.units === 'imperial'); assert.equal(await page.locator('html').getAttribute('data-units'),'imperial'); await page.locator('.sc-favorites__name').waitFor(); await page.getByRole('button',{name:'Remove Stockholm from favorites'}).click(); await page.reload(); await page.locator('#units button').last().waitFor(); assert.equal(await page.locator('.sc-favorites__name').count(),0); await context.close(); return { requestCountBeforeUnitChange:before, requestCountAfterUnitChange:before, favorite:'added, reloaded, removed, reloaded' };
  });
  await check('Settings system, dynamic light/dark, override and persistence', async () => {
    const {context,page}=await setup(); await mockWeather(page); await ready(page); await page.locator('#open-settings').click(); await page.getByRole('button',{name:'Dark',exact:true}).click(); assert.equal(await page.locator('html').getAttribute('data-theme'),'dark'); await page.getByRole('button',{name:'Light',exact:true}).click(); assert.equal(await page.locator('html').getAttribute('data-theme'),'light'); await page.getByRole('button',{name:'System',exact:true}).click(); await page.emulateMedia({colorScheme:'dark'}); await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); assert.equal(await page.locator('html').getAttribute('data-theme'),'dark'); await page.emulateMedia({colorScheme:'light'}); await page.waitForFunction(() => document.documentElement.dataset.theme === 'light'); assert.equal(await page.locator('html').getAttribute('data-theme'),'light'); await page.getByRole('button',{name:'Dark',exact:true}).click(); await page.keyboard.press('Escape'); await page.reload(); assert.equal(await page.locator('html').getAttribute('data-theme'),'dark'); await context.close(); return 'System follows dynamic emulation; Dark persists';
  });
  await check('F11 chart metric, keyboard, mouse and touch pointer', async () => {
    const {context,page}=await setup({hasTouch:true}); await mockWeather(page); await ready(page); const svg=page.locator('#chart svg[tabindex]'); const tip=page.locator('.sc-chart__tooltip'); await svg.focus(); const initial=await tip.innerText(); await page.keyboard.press('ArrowRight'); const right=await tip.innerText(); assert.notEqual(right,initial); await page.keyboard.press('End'); const end=await tip.innerText(); assert.notEqual(end,right); const box=await svg.boundingBox(); await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5); const mouse=await tip.innerText(); assert.notEqual(mouse,end); await svg.dispatchEvent('pointerdown',{pointerType:'touch',clientX:box.x+box.width*.8,clientY:box.y+box.height*.5}); const touch=await tip.innerText(); assert.notEqual(touch,mouse); for (const metric of ['Rain','Wind','Humidity','Temp']) { await page.getByRole('button',{name:metric,exact:true}).click(); assert.equal(await page.getByRole('button',{name:metric,exact:true}).getAttribute('aria-pressed'),'true'); } await context.close(); return {initial,right,end,mouse,touch, touchMethod:'synthetic pointerdown'};
  });
  await check('Reduced motion follows media and settings', async () => {
    const {context,page}=await setup({reducedMotion:'reduce'}); await mockWeather(page); await ready(page); const stage=page.locator('#sky [data-reduced-motion]'); assert.equal(await stage.getAttribute('data-reduced-motion'),'true'); await page.emulateMedia({reducedMotion:'no-preference'}); await page.waitForFunction(() => document.querySelector('#sky [data-reduced-motion]')?.getAttribute('data-reduced-motion') === 'false'); assert.equal(await stage.getAttribute('data-reduced-motion'),'false'); await page.locator('#open-settings').click(); await page.getByRole('button',{name:'Off',exact:true}).click(); assert.equal(await stage.getAttribute('data-reduced-motion'),'true'); await context.close(); return 'Emulated reduce, no-preference, then animations off';
  });
  for (const mode of ['granted','denied','unavailable']) await check(`F3 geolocation ${mode}, welcome gesture`, async () => {
    const {context,page}=await setup(); await mockWeather(page); await page.addInitScript(mode => { window.__geoCalls=0; Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,fail){ window.__geoCalls++; setTimeout(() => mode==='granted' ? ok({coords:{latitude:35.6895,longitude:139.6917}}) : fail({code:mode==='denied'?1:2}),20); }}}); },mode);
    await page.route('https://photon.komoot.io/**', route => route.fulfill({json:{type:'FeatureCollection',features:[{properties:{name:'Tokyo',country:'Japan'}}]},headers:{'access-control-allow-origin':'*'}})); await ready(page); assert.equal(await page.evaluate(()=>window.__geoCalls),0); await page.locator('#welcome').getByRole('button',{name:'Use my location'}).click();
    if(mode==='granted') { await page.locator('.sc-hero__city').getByText('Tokyo').waitFor(); await page.waitForTimeout(200); assert.equal(await page.evaluate(()=>document.activeElement?.className),'sc-hero__city'); } else await page.getByText(mode==='denied' ? /Location access is blocked/ : /position could not be determined/).first().waitFor();
    const focus=await page.evaluate(()=>({tag:document.activeElement?.tagName, class:document.activeElement?.className,text:document.activeElement?.textContent})); assert.equal(await page.evaluate(()=>window.__geoCalls),1); await context.close(); return { mock:mode, focus };
  });
  await check('Forecast 429 without cache and successful retry', async () => {
    const {context,page}=await setup(); let failing=true; let calls=0;
    await mockWeather(page,()=>{ calls++; return failing ? {status:429,headers:{'retry-after':'5'}} : {status:200,json:fixture}; });
    await page.goto(BASE); await page.locator('#current').getByText(/Too many requests/).waitFor(); assert.equal(calls,1);
    failing=false; await page.locator('#current').getByRole('button',{name:'Try again'}).click(); await page.locator('.sc-hero__temp').waitFor({state:'visible'}); assert.equal(calls,2); await context.close(); return {calls, recovery:'429 then fixture 200'};
  });
  await check('Forecast delayed request cancellation preserves latest city', async () => {
    const {context,page}=await setup(); const requests=[]; await mockWeather(page, request => { const latitude=new URL(request.url()).searchParams.get('latitude'); requests.push(latitude); return {status:200,json:fixture,delay:latitude==='51.5085'?1600:0}; });
    await ready(page); await page.locator('#welcome').getByRole('button',{name:'London'}).click(); await page.locator('#sc-search-input').fill('Tokyo');
    await page.route('https://geocoding-api.open-meteo.com/**', route => route.fulfill({json:{results:[{name:'Tokyo',latitude:35.6895,longitude:139.6917}]},headers:{'access-control-allow-origin':'*'}}));
    await page.getByRole('option',{name:'Tokyo'}).click(); await page.locator('.sc-hero__city').getByText('Tokyo').waitFor(); await page.waitForTimeout(1800); assert.equal(await page.locator('.sc-hero__city').innerText(),'Tokyo'); await context.close(); return {requests};
  });
  await check('Forecast HTTP 503 with retained cache, offline stale and retry', async () => {
    const {context,page}=await setup(); let fail=false; let calls=0; await mockWeather(page,()=>{ calls++; return fail ? {status:503} : {status:200,json:fixture}; }); await ready(page); await page.locator('#welcome').getByRole('button',{name:'Stockholm'}).click(); await page.waitForTimeout(300);
    await page.evaluate(()=>{ const key='skycast:forecasts:v1'; const data=JSON.parse(localStorage.getItem(key)); Object.values(data.entries).forEach(entry=>entry.fetchedAt=Date.now()-3600000); localStorage.setItem(key,JSON.stringify(data)); });
    await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false })); await page.reload(); await page.getByText(/offline.*forecast saved/i).waitFor(); const offline=await page.locator('#banner').innerText(); assert.match(await page.locator('#current').innerText(),/4°/);
    fail=true; await page.evaluate(() => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true }); window.dispatchEvent(new Event('online')); }); await page.getByText(/Could not refresh. Showing the forecast/).waitFor({timeout:10000}); const failed=await page.locator('#banner').innerText(); const before=calls; fail=false; await page.locator('#banner').getByRole('button',{name:'Try again'}).click(); await page.waitForFunction(()=>document.querySelector('#banner').hidden); assert.ok(calls>before); await context.close(); return {offline,failed,calls};
  });
  report.finished = new Date().toISOString(); report.counts = { pass: report.checks.filter(x=>x.result==='PASS').length, fail: report.checks.filter(x=>x.result==='FAIL').length };
  fs.writeFileSync('docs/qa/functional-results.json', JSON.stringify(report,null,2)); await browser.close(); console.log(JSON.stringify({counts:report.counts,live:report.live.result,liveError:report.live.error},null,2));
  if (report.counts.fail || report.live.result !== 'PASS') process.exitCode = 1;
}
main().catch(async error => { console.error(error); report.fatal=String(error.stack||error); fs.writeFileSync('docs/qa/functional-results.json',JSON.stringify(report,null,2)); if(browser) await browser.close(); process.exitCode=1; });
