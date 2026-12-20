const { chromium, firefox, webkit } = require('../../.tools/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');

const base = 'http://127.0.0.1:8765/sky-cast/';
const fixturePath = path.resolve('tests/fixtures/open-meteo-stockholm.json');
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const axeSource = fs.readFileSync(require.resolve('../../.tools/node_modules/axe-core/axe.min.js'), 'utf8');
const sizes = [[320, 568], [360, 800], [375, 667], [390, 844], [414, 896], [768, 1024], [820, 1180], [1024, 768], [1280, 800], [1440, 900], [1920, 1080], [844, 390]];
const out = { method: { base, fixture: 'tests/fixtures/open-meteo-stockholm.json', frozenTime: new Date(fixture.current.time * 1000).toISOString(), cspBypass: false, note: 'External requests other than the fixture forecast are blocked and recorded.' }, matrix: [], browsers: {} };

async function setup(context, useAxe = false) {
  await context.addInitScript(({ now }) => {
    const NativeDate = Date;
    class FixtureDate extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    }
    window.Date = FixtureDate;
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.__cspViolations.push({ directive: event.violatedDirective, blockedURI: event.blockedURI }));
  }, { now: fixture.current.time * 1000 });
  if (useAxe) await context.addInitScript({ content: axeSource });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'api.open-meteo.com' && url.pathname === '/v1/forecast') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fixture) });
    }
    if (url.hostname !== '127.0.0.1') return route.abort('blockedbyclient');
    return route.continue();
  });
}

function observe(page) {
  const observations = { requests: [], failedResponses: [], failedRequests: [], consoleErrors: [], pageErrors: [] };
  page.on('request', request => observations.requests.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) observations.failedResponses.push({ url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => observations.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('pageerror', error => observations.pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') observations.consoleErrors.push(message.text()); });
  return observations;
}

async function ready(page, scene = 'clear-day') {
  await page.goto(`${base}?scene=${scene}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.sc-hourly__time').length === 24 && document.querySelectorAll('.sc-ranges__row').length === 7, null, { timeout: 15000 });
  await page.locator('#sky .sc-sky__landscape').waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.locator('.sc-hourly__time').count(), 24);
  assert.equal(await page.locator('.sc-ranges__row').count(), 7);
  assert.equal(await page.locator('.sc-hourly__item--loading').count(), 0);
  assert.equal(await page.locator('#banner:not([hidden])').count(), 0);
}

async function measure(page) {
  return page.evaluate(() => {
    const visible = element => { const r = element.getBoundingClientRect(); const s = getComputedStyle(element); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const desc = element => ({ tag: element.tagName.toLowerCase(), class: String(element.className || '').slice(0, 120), text: (element.innerText || element.getAttribute('aria-label') || '').trim().slice(0, 90) });
    const targets = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]')].filter(visible).map(element => {
      const r = element.getBoundingClientRect(); return { ...desc(element), width: +r.width.toFixed(2), height: +r.height.toFixed(2) };
    });
    const clippedText = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode, parent = node.parentElement;
      if (!node.textContent.trim() || !parent || !visible(parent) || parent.closest('.sc-hourly__scroller, .sc-sr-only, #sky')) continue;
      const range = document.createRange(); range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        let ancestor = parent;
        while (ancestor && ancestor !== document.body) {
          const style = getComputedStyle(ancestor), box = ancestor.getBoundingClientRect();
          const x = /hidden|clip/.test(style.overflowX) && (rect.left < box.left - 1 || rect.right > box.right + 1);
          const y = /hidden|clip/.test(style.overflowY) && (rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
          if (x || y) { clippedText.push({ ...desc(parent), clipAncestor: desc(ancestor), axis: `${x ? 'x' : ''}${y ? 'y' : ''}` }); break; }
          ancestor = ancestor.parentElement;
        }
      }
    }
    const overflow = [...document.querySelectorAll('body *')].filter(element => visible(element) && !element.closest('.sc-hourly__scroller, #sky') && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)).map(element => ({ ...desc(element), clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight, overflowX: getComputedStyle(element).overflowX, overflowY: getComputedStyle(element).overflowY }));
    return { width: document.documentElement.scrollWidth, innerWidth, theme: document.documentElement.dataset.theme, hourlyCount: document.querySelectorAll('.sc-hourly__time').length, dailyCount: document.querySelectorAll('.sc-ranges__row').length, targets, smallTargets: targets.filter(target => target.width < 44 || target.height < 44), clippedText, overflow, cspViolations: window.__cspViolations };
  });
}

async function main() {
  fs.mkdirSync('docs/qa', { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const theme of ['light', 'dark']) {
    for (const [w, h] of sizes) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme });
      await setup(context);
      const page = await context.newPage(), network = observe(page);
      await ready(page, theme === 'light' ? 'clear-day' : 'rain-night');
      const data = await measure(page);
      const shot = `${theme}-${w}x${h}.png`;
      await page.screenshot({ path: path.join('docs/qa', shot), fullPage: true });
      out.matrix.push({ w, h, requestedTheme: theme, ...data, ...network, hosts: [...new Set(network.requests.map(url => new URL(url).host))], shot });
      await context.close();
      console.log(`${theme} ${w}x${h}: width ${data.width}/${data.innerWidth}, small ${data.smallTargets.length}, clipped ${data.clippedText.length}, errors ${network.consoleErrors.length + network.pageErrors.length}`);
    }
  }
  const system = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  await setup(system);
  const systemPage = await system.newPage();
  await ready(systemPage);
  const light = await systemPage.evaluate(() => document.documentElement.dataset.theme);
  await systemPage.emulateMedia({ colorScheme: 'dark' });
  await systemPage.waitForFunction(() => document.documentElement.dataset.theme === 'dark', null, { timeout: 5000 }).catch(() => {});
  const dark = await systemPage.evaluate(() => document.documentElement.dataset.theme);
  await systemPage.emulateMedia({ colorScheme: 'light' });
  await systemPage.waitForFunction(() => document.documentElement.dataset.theme === 'light', null, { timeout: 5000 }).catch(() => {});
  out.systemTransition = { light, dark, lightAgain: await systemPage.evaluate(() => document.documentElement.dataset.theme) };
  await system.close();
  const a11y = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  await setup(a11y, true);
  const page = await a11y.newPage(), a11yNetwork = observe(page);
  await ready(page);
  out.axe = await page.evaluate(async () => { const result = await axe.run(); return { violations: result.violations.map(v => ({ id: v.id, impact: v.impact, description: v.description, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })), incomplete: result.incomplete.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })) }; });
  out.keyboard = [];
  for (let i = 0; i < 35; i++) {
    await page.keyboard.press('Tab');
    out.keyboard.push(await page.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { tag: e.tagName, text: (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || '').trim().slice(0, 80), focusVisible: e.matches(':focus-visible'), outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, boxShadow: s.boxShadow }; }));
  }
  out.a11yNetwork = { ...a11yNetwork, cspViolations: await page.evaluate(() => window.__cspViolations) };
  await a11y.close();
  await browser.close();
  for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]]) {
    let b;
    try {
      b = await engine.launch({ headless: true });
      const context = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
      await setup(context);
      const p = await context.newPage(), network = observe(p);
      await ready(p);
      out.browsers[name] = { title: await p.title(), ...await measure(p), ...network, hosts: [...new Set(network.requests.map(url => new URL(url).host))] };
      await context.close();
    } catch (error) { out.browsers[name] = { error: error.stack }; }
    finally { if (b) await b.close(); }
  }
  fs.writeFileSync('docs/qa/browser-results.json', `${JSON.stringify(out, null, 2)}\n`);
  console.log(JSON.stringify({ systemTransition: out.systemTransition, axe: out.axe, browsers: Object.fromEntries(Object.entries(out.browsers).map(([name, v]) => [name, { error: v.error, width: v.width, innerWidth: v.innerWidth, smallTargets: v.smallTargets?.length, clippedText: v.clippedText?.length, consoleErrors: v.consoleErrors, pageErrors: v.pageErrors, failedResponses: v.failedResponses, cspViolations: v.cspViolations }])) }, null, 2));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
