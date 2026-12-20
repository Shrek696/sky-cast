# Supplemental lead checks

These optional listings preserve the checks behind the [final report](../FINAL_REPORT.md). The regular test suite is under [tests](../../tests/). For the additional checks below, follow the [local tool setup](benchmark.md), copy each code block to the named file under the ignored .tools directory and run from the project root. Browser checks require installed Edge and the loopback test server. None of the checks open a visible browser window. Two scripts update evidence files, so use a separate checkout if you wish to keep the archived run.

| Command | Scope and recorded outcome |
| --- | --- |
| `node .tools/regression.mjs` | All five groups passed. The controller and time tests run in Node. Browser location and provider responses are simulated. |
| `node .tools/keyboard.cjs` | Both 39-key sequences passed. Writes [key traces](keyboard.json). |
| `node .tools/axe_follow.cjs` | Measured all 65 previously undecided text targets. This probe records measurements for inspection. A zero exit code alone is insufficient. Verify counts, unmatched targets, errors and each min against threshold in the [output](axe-followup.json). Two live queries go to Open-Meteo's search service. Weather is a fixture. |
| `node .tools/check-data.mjs` | Seven live calls plus local scene checks. The captured run passed. Forecast contents and service availability vary. |

## .tools/regression.mjs

```js
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {solarModelAt} from '../js/ui/solar.js';
import {deriveScene} from '../js/core/scene-model.js';
import {createController} from '../js/ui/controller.js';
import {createStore} from '../js/core/store.js';
import {locationKey} from '../js/core/storage.js';
const loc={name:'Stockholm',lat:59,lon:18,timezone:'Europe/Stockholm'};
const day={date:'2026-03-29',sunrise:'2026-03-29T05:30',sunset:'2026-03-29T19:00'};
const frozen={location:loc,current:{time:'2026-03-29T01:00',isDay:false,weatherCode:0},daily:[day],hourly:[]};
for(const [utc,when,phase,sun] of [
  ['00:20','01:20','night',false],['01:20','03:20','night',false],
  ['03:20','05:20','dawn',false],['03:45','05:45','dawn',true],
  ['05:30','07:30','day',true],['17:21','19:21','dusk',false],['21:00','23:00','night',false]
]){
  const m=solarModelAt(frozen,Date.parse('2026-03-29T'+utc+':00Z'));
  assert.equal(m.current.time.slice(11),when);
  assert.equal(m.current.isDay,sun);
  assert.equal(deriveScene(m).phase,phase);
}
assert.equal(frozen.current.time,'2026-03-29T01:00');
for(const isDay of [true,false]){
 const model={...frozen,current:{...frozen.current,isDay},daily:[{...day,sunrise:null,sunset:null}]};
 const m=solarModelAt(model,Date.parse('2026-03-29T12:00Z'));
 assert.equal(deriveScene(m).phase,isDay?'day':'night');
 assert.deepEqual(solarModelAt(model,Date.parse('2026-04-15T12:00Z')).daily,[]);
}
console.log('PASS frozen observation: seven Stockholm instants with DST, both polar flags, missing day and immutability');
const store=createStore({favorites:[],favoriteWeather:{},offline:false});
let release;
const orig=globalThis.fetch;
globalThis.fetch=()=>new Promise(resolve=>{release=resolve});
const controller=createController({store,feedback:{toast(msg,opts){if(opts?.tone==='error')throw Error(msg)}}});
const city={...loc,name:'London',lat:51.5,lon:0};
store.setState({favorites:[city]});
controller.toggleFavorite(loc);
controller.removeFavorite(loc);
release(Response.json([city,loc].map((c,i)=>({timezone:c.timezone,utc_offset_seconds:3600,current:{time:1797739200,temperature_2m:i+1,weather_code:0,is_day:1}}))));
await new Promise(r=>setImmediate(r));
assert.deepEqual(Object.keys(store.getState().favoriteWeather),[locationKey(city)]);
globalThis.fetch=orig;
console.log('PASS delayed favorite batch excludes removed key');
const b=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await b.newPage({permissions:['geolocation'],geolocation:{latitude:59.3,longitude:18.1},reducedMotion:'reduce'});
 await page.addInitScript(()=>{window.ResizeObserver=undefined});
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({path:'tests/fixtures/open-meteo-stockholm.json',contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.route('https://photon.komoot.io/**',r=>r.fulfill({json:{type:'FeatureCollection',features:[{properties:{city:'Mockholm'}}]}}));
 await page.goto('http://127.0.0.1:8765/sky-cast/');
 await page.locator('.sc-hourly__time').first().waitFor({timeout:8000});
 assert.equal(await page.locator('.sc-hourly__item').count(),24);
 assert.ok(await page.getByRole('button',{name:'Later hours'}).isEnabled());
 const c=page.locator('.sc-welcome__locate');
 await c.focus();await page.keyboard.press('Enter');
 await page.getByRole('heading',{name:'Mockholm'}).waitFor({timeout:5000});
 assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Mockholm');
 console.log('PASS no ResizeObserver, arrow state, simulated keyboard geolocation focus');
 const stable=await page.evaluate(async()=>{
  const {createFeedback}=await import('./js/ui/feedback.js');
  const banner=document.createElement('div');document.body.append(banner);
  const a=createFeedback({banner,status:document.createElement('div'),toast:document.createElement('div')});
  for(const [i,msg] of ['1 min','2 min'].entries()){
    a.setBanner({tone:'warning',actionLabel:'Retry',message:msg});
    if(!i)banner.querySelector('button').focus();
  }
  return document.activeElement===banner.querySelector('button')&&banner.textContent.includes('2 min');
 });
 assert.equal(stable,true);
 console.log('PASS same Retry button focused after age change');
 await page.route('https://geocoding-api.open-meteo.com/**',async route=>{
  await new Promise(r=>setTimeout(r,500));
  await route.fulfill({json:{results:[{name:'Toulouse',latitude:43,longitude:1}]}}).catch(()=>{});
 });
 const input=page.getByRole('combobox');
 await input.fill('Toulouse');await page.waitForTimeout(380);await input.press('Escape');
 await page.waitForTimeout(650);
 assert.equal(await input.getAttribute('aria-expanded'),'false');
 console.log('PASS Escape cancels delayed autocomplete');
}finally{await b.close()}
```

## .tools/keyboard.cjs

```js
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs");
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const runs=[];
  try {
    for(const [width,height,colorScheme] of [[390,844,'light'],[1280,800,'dark']]){
      const page=await browser.newPage({viewport:{width,height},colorScheme,reducedMotion:'reduce'});
      const keys=[];
      const errors=[];
      page.on("pageerror",err=>errors.push(err.message));
      await page.route('https://api.open-meteo.com/**',r=>r.fulfill({path:'tests/fixtures/open-meteo-stockholm.json',contentType:'application/json'}));
      await page.goto('http://127.0.0.1:8765/sky-cast/');
      await page.locator('#sky canvas').waitFor({state:'attached'});
      async function press(key){keys.push(key);await page.keyboard.press(key)}
      async function active(selector){return page.evaluate(s=>document.activeElement?.matches(s),selector)}
      async function tabTo(selector){
        for(let i=0;i<36;i++){
          if(await active(selector)){assert(await active(':focus-visible'),selector);return;}
          await press('Tab');
        }
        throw Error('Tab did not reach '+selector);
      }
      await tabTo('.sc-skip');
      await press('Enter');
      assert(await active('#app'));
      await tabTo('#current button[aria-pressed]');
      await press('Space');
      assert(await active('[aria-pressed=true]'));
      await press('Space');
      assert(await active('[aria-pressed=false]'));
      await press('Shift+Tab');
      await tabTo('#open-settings');
      await press('Enter');
      await page.locator('#settings[open]').waitFor({timeout:2000});
      assert(await active('.sc-settings__close'));
      await tabTo('#settings [data-value=imperial]');
      await press('Space');
      assert.equal(await page.locator('html').getAttribute('data-units'),'imperial');
      const theme=colorScheme==='light'?'dark':'light';
      await tabTo('#settings [data-value='+theme+']');
      await press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      await tabTo('#settings [data-value=off]');
      await press('Space');
      assert.equal(await page.locator('html').getAttribute('data-motion'),'off');
      await press('Escape');
      await page.waitForFunction(()=>document.activeElement.id==='open-settings',null,{timeout:2000});
      await tabTo('#hourly button:not([disabled])');
      await press('Enter');
      await tabTo('#chart [data-value=wind]');
      await press('Enter');
      assert(await active('[aria-pressed=true]'));
      await tabTo('#chart svg[tabindex]');
      const text=()=>page.locator('#chart [aria-live]').first().textContent({timeout:2500});
      const first=await text();
      await press('End');const last=await text();assert.notEqual(first,last);
      await press('Home');assert.equal(await text(),first);
      await tabTo('.sc-footer a');
      assert.deepEqual(errors,[]);
      runs.push({width,height,colorScheme,keys,theme,first,last,errors});
      await page.close();
      console.log('PASS',width,keys.length,'keys',first,last);
    }
    fs.writeFileSync('docs/agents/keyboard.json',JSON.stringify(runs,null,2)+'\n');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
```

## .tools/axe_follow.cjs

```js
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {PNG}=require('./node_modules/playwright-core/lib/utilsBundle.js');
const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',colorScheme:'light'});
    page.setDefaultTimeout(14000);
    const out={responses:[],errors:[],csp:[],samples:[]};
    await page.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    await page.addInitScript(()=>{window.cspErrors=[];document.addEventListener('securitypolicyviolation',e=>window.cspErrors.push(e.blockedURI))});
    page.on('pageerror',e=>out.errors.push(e.message));
    page.on('response',res=>{if(res.url().startsWith('https://'))out.responses.push([res.url(),res.status()])});
    await page.route('https://api.open-meteo.com/**',r=>r.fulfill({path:'tests/fixtures/open-meteo-stockholm.json',contentType:'application/json'}));
    await page.goto('http://127.0.0.1:8765/sky-cast/?scene=clear-day');
    await page.waitForSelector('#sky canvas',{state:'attached'});
    await page.waitForTimeout(1000);
    const targets=await page.evaluate(async()=>{
      const results=await axe.run();
      const incomplete=results.incomplete.find(r=>r.id==='color-contrast')?.nodes||[];
      const hidden=new CSSStyleSheet();
      hidden.replaceSync('body *:not(#sky *){-webkit-text-fill-color:transparent!important;text-shadow:none!important}input::placeholder{-webkit-text-fill-color:transparent!important}.sc-chart__axis{visibility:hidden!important}');
      window.hideText=flag=>document.adoptedStyleSheets=flag?[hidden]:[];
      return {violations:results.violations.map(r=>r.id),selectors:incomplete.map(n=>n.target[0]),axes:document.querySelectorAll('.sc-chart__axis').length};
    });
    console.log('axe',targets.selectors.length,targets.violations,'axes',targets.axes);
    const seen=new Set();
    async function sample(selectors,scope){
      const rectangles=await page.evaluate(sel=>{
        window.hideText(false);
        const rects=[];
        for(const target of sel){
          const el=document.querySelector(target);
          if(!el)continue;
          let walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
          while(walker.nextNode()){
            const n=walker.currentNode,e=n.parentElement;
            if(!n.textContent.trim() || !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
            const r=document.createRange();r.selectNodeContents(n);
            const style=getComputedStyle(e);
            const color=e.closest('svg')?style.fill:style.color;
            for(const b of r.getClientRects()){
              if(b.left<0 || b.right>innerWidth || b.top<0 || b.bottom>innerHeight) continue;
              const clip=e.closest('.sc-hourly__scroller,.sc-search__list')?.getBoundingClientRect();
              if(clip && (b.left<clip.left || b.right>clip.right || b.top<clip.top || b.bottom>clip.bottom)) continue;
              rects.push({target,left:b.left,right:b.right,top:b.top,bottom:b.bottom,fg:color.match(/[\d.]+/g).map(Number),large:parseFloat(style.fontSize)>=24 || (parseFloat(style.fontSize)>=18.67 && parseFloat(style.fontWeight)>=700)});
            }
          }
        }
        window.hideText(true);
        return rects;
      },selectors);
      const pic=PNG.sync.read(await page.screenshot());
      for(const {target,left,right,top,bottom,fg,large} of rectangles){
        let min=22;
        for(let x=Math.ceil(left+1);x<right-1;x++)
          for(let y=Math.ceil(top+1);y<bottom-1;y++){
            const offset=(y*pic.width+x)*4;
            min=Math.min(min,ratio(lum(fg),lum([...pic.data.subarray(offset,offset+3)])));
          }
        if(min===22)continue;
        if(scope==='axe')seen.add(target);
        out.samples.push({scope,target,min:+min.toFixed(3),threshold:large?3:4.5});
      }
      await page.evaluate(()=>window.hideText(false));
    }
    const last=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
    for(let y=0;y<last+680;y+=680){
      await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
      await sample(targets.selectors,'axe');
      await sample(['#chart svg'],'chart');
    }
    for(let i=4;i<24;i+=3){
      await page.evaluate(i=>document.querySelectorAll('.sc-hourly__item')[i].scrollIntoView({block:'center',inline:'start',behavior:'instant'}),i);
      await sample(targets.selectors.filter(s=>!seen.has(s)),'axe');
    }
    out.axe={violations:targets.violations,count:targets.selectors.length,matched:seen.size,unmatched:targets.selectors.filter(s=>!seen.has(s))};
    console.log(out.axe.count,out.axe.matched,out.axe.unmatched.slice(0,2));
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    const input=page.getByRole('combobox');
    await input.fill('qxztrvplmnbzx');
    await page.getByText('No cities found',{exact:false}).first().waitFor();
    out.empty=await page.locator('.sc-search__message').textContent();
    await sample(['.sc-search__list'],'empty');
    await input.fill('Stockholm');
    await page.locator('#search [role=option]').first().waitFor();
    await page.keyboard.press('ArrowDown');
    out.selected=await page.locator('#search [aria-selected=true]').textContent();
    await sample(['.sc-search__list'],'results');
    await page.keyboard.press('Escape');
    assert.equal(await input.getAttribute('aria-expanded'),'false');
    out.csp=await page.evaluate(()=>window.cspErrors);
    const fail=out.samples.filter(s=>s.min<s.threshold);
    console.log(out.empty,out.selected,out.responses.map(r=>r[1]),out.errors,out.csp,'checks',out.samples.length,'failed',fail.length,fail.slice(0,4));
    fs.writeFileSync('docs/agents/axe-followup.json',JSON.stringify(out,null,2)+'\n');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
```

## .tools/check-data.mjs

```js
import assert from 'node:assert/strict';
import { fetchForecast, fetchFavoriteWeather } from '../js/api/weather.js';
import { searchCities } from '../js/api/geocoding.js';
import { deriveScene } from '../js/core/scene-model.js';
import { localIsoAt } from '../js/core/format.js';
import { PRESETS } from '../js/scenes/presets.js';
import { describeWeather } from '../js/core/wmo.js';

const hosts = new Set(['api.open-meteo.com','geocoding-api.open-meteo.com']);
const fetchReal = globalThis.fetch;
const raw = [];
globalThis.fetch = async (input, options) => {
  const url = new URL(input.url ?? input);
  assert.ok(hosts.has(url.hostname));
  const result = await fetchReal(input, options);
  assert.ok(result.ok, String(result.status));
  raw.push(await result.clone().json());
  return result;
};
let count = 0;
for (const name of ['Stockholm','Kathmandu','Honolulu']) {
  const [city] = await searchCities(name, { language: 'en' });
  assert.equal(city.name,name);
  const model = await fetchForecast(city);
  const source = raw.at(-1), now = model.current;
  assert.equal(model.location.timezone,source.timezone);
  assert.equal(model.location.utcOffsetSeconds,source.utc_offset_seconds);
  assert.equal(model.daily.length,7);
  assert.equal(model.hourly.length,24);
  assert.equal(now.temperatureC,source.current.temperature_2m);
  assert.equal(now.humidity,source.current.relative_humidity_2m);
  assert.equal(now.windSpeedKmh,source.current.wind_speed_10m);
  assert.equal(now.windGustsKmh,source.current.wind_gusts_10m);
  assert.equal(now.windDirectionDeg,source.current.wind_direction_10m);
  assert.equal(now.feelsLikeC,source.current.apparent_temperature);
  assert.equal(now.pressureHpa,source.current.pressure_msl);
  assert.equal(model.hourly[0].time.slice(0,13),now.time.slice(0,13));
  assert.equal(model.daily[0].date,now.time.slice(0,10));
  for (const [i,day] of model.daily.entries()) {
    assert.equal(day.minC,source.daily.temperature_2m_min[i]);
    assert.equal(day.maxC,source.daily.temperature_2m_max[i]);
    assert.equal(day.precipitationMm,source.daily.precipitation_sum[i]);
    assert.equal(day.precipitationProbability,source.daily.precipitation_probability_max[i]);
  }
  const scene = deriveScene(model);
  assert.ok(Object.hasOwn(PRESETS,scene.condition+'-'+scene.phase));
  assert.equal(scene.condition,describeWeather(now.weatherCode,now.isDay).group);
  console.log(name, model.location.timezone, model.location.utcOffsetSeconds,now.time,now.temperatureC,scene.condition,scene.phase,'24h/7d OK');
  count++;
}
const batch = await fetchFavoriteWeather([{name:'Stockholm',lat:59.33,lon:18.07},{name:'Honolulu',lat:21.31,lon:-157.86}]);
assert.equal(batch.length,2);
assert.ok(batch.every((item,i)=>item.temperatureC===raw.at(-1)[i].current.temperature_2m));
console.log('Cities',count,'paired forecast OK, requests',raw.length);
assert.equal(Object.keys(PRESETS).length,36);
for (const [key,scene] of Object.entries(PRESETS)) {
  assert.equal(key, scene.condition+'-'+scene.phase);
  assert.ok([true,false].includes(scene.isDay));
  assert.ok(scene.intensity>=0 && scene.intensity<=1);
  assert.ok(scene.cloudCover>=0 && scene.cloudCover<=100);
}
console.log('36 preset descriptors OK');
```

## .tools/connectivity.cjs

A6 identified a gap while the dashboard was loading. The lead used `node .tools/connectivity.cjs before` on e59d025 and `node .tools/connectivity.cjs after` on b44f565. The browser test holds the real dashboard module at the end of its evaluation, changes the reported connection and dispatches the corresponding event. After release it checks forecast requests, rendered hours, the offline banner and page errors. Both directions failed on the original code and passed after the two listeners were moved ahead of startup. [Before and after](connectivity.json). The weather request is fulfilled by a fixture even when the simulated browser reports offline. The test isolates event delivery from the physical network.

```js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const result = [];
  try {
    for (const online of [false, true]) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      let forecasts = 0;
      await page.addInitScript(value => {
        Object.defineProperty(navigator, 'onLine', { get: () => value, configurable: true });
      }, online);
      await page.route('**/js/ui/dashboard.js', route => {
        const original = fs.readFileSync('js/ui/dashboard.js', 'utf8');
        return route.fulfill({
          contentType: 'text/javascript',
          body: original + '\nawait new Promise(resolve => { window.releaseViews = resolve; });'
        });
      });
      await page.route('https://api.open-meteo.com/**', route => {
        forecasts++;
        return route.fulfill({ path: 'tests/fixtures/open-meteo-stockholm.json', contentType: 'application/json' });
      });
      await page.goto('http://127.0.0.1:8765/sky-cast/', { waitUntil: 'commit' });
      await page.waitForFunction(() => window.releaseViews !== undefined, null, { timeout: 5000 });
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'onLine', { value: !navigator.onLine, configurable: true });
        window.dispatchEvent(new Event(navigator.onLine ? 'online' : 'offline'));
        window.releaseViews();
      });
      await page.getByRole('combobox').waitFor({ timeout: 5000 });
      await page.waitForFunction(() => document.querySelectorAll('.sc-hourly__time').length === 24, null, { timeout: 2500 }).catch(() => {});
      const offlineMessage = await page.locator('#banner').isVisible();
      const hours = await page.locator('.sc-hourly__time').count();
      const pass = forecasts === 1 && offlineMessage === online && hours === 24 && errors.length === 0;
      result.push({ initiallyOnline: online, nowOnline: !online, forecasts, offlineMessage, hours, errors, pass });
      await page.close();
    }
  } finally { await browser.close(); }
  console.log(result);
  fs.writeFileSync('.tools/connectivity-' + (process.argv[2] || 'check') + '.json',JSON.stringify(result,null,2));
  assert(result.every(item => item.pass), 'A connection change was lost during startup');
})().catch(err => { console.error(err.message); process.exitCode = 1; });
```
