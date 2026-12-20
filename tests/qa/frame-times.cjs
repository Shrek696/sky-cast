const { chromium } = require('../../.tools/node_modules/playwright-core');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  await page.route('https://api.open-meteo.com/**', r => r.fulfill({ contentType: 'application/json', body: fs.readFileSync('tests/fixtures/open-meteo-stockholm.json', 'utf8') }));
  await page.goto('http://127.0.0.1:8765/sky-cast/?scene=rain-night');
  await page.locator('#sky .sc-sky__landscape').waitFor({ state: 'attached' });
  const result = await page.evaluate(() => new Promise(resolve => {
    const stamps = []; function frame(t) { stamps.push(t); if (stamps.length < 181) requestAnimationFrame(frame); else { const deltas = stamps.slice(1).map((v,i) => v - stamps[i]).sort((a,b) => a-b); resolve({ count: deltas.length, meanMs: deltas.reduce((a,b) => a+b,0)/deltas.length, medianMs: deltas[90], p95Ms: deltas[171], maxMs: deltas.at(-1), scene: 'rain-night', viewport: '1280x800' }); } } requestAnimationFrame(frame);
  }));
  fs.writeFileSync('docs/qa/frame-times.json', JSON.stringify(result, null, 2)); console.log(result); await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
