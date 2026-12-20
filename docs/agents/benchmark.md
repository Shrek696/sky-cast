# Local measurement setup

The product requires only a static host. These optional test harnesses ran locally on Windows with Python 3.11.3, Node 22.24.0, Playwright Core 1.66.1, Chromium Headless Shell 161.0.8219.4 and Lighthouse 13.9.1. The QA suites also used axe-core 4.14.1, installed Edge and Playwright's Firefox and WebKit. All test packages, executables, caches and temporary harnesses were kept in the ignored .tools directory. No test dependency ships with the dashboard.

## Reproduction

Run from the root with Node and npm available. Use a disposable checkout if you want to preserve the recorded results. The QA scripts write to docs/qa. The Lighthouse harness writes its full report and summary to .tools. It uses a fresh browser with the live Stockholm forecast. See [measurements](performance.json) for all scores, including early failed targets, and the final network and blocking-resource inventories. Different machines, local server settings and upstream response times can change scores.

```powershell
New-Item -ItemType Directory -Force .tools
$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.tools\browsers"
$env:npm_config_cache="$PWD\.tools\npm-cache"
$env:TEMP="$PWD\.tools"
$env:TMP=$env:TEMP
npm.cmd install --prefix .tools --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.66.1 axe-core@4.14.1 lighthouse@13.9.1
node .tools/node_modules/playwright-core/cli.js install firefox webkit
node .tools/node_modules/playwright-core/cli.js install chromium --only-shell
```

Save the following listings using the filenames shown. Start `python .tools/serve.py` from the project root and run `node .tools/speed.mjs` in a second terminal with the same environment variables. The optional argument `edge` selects installed Edge. The loopback server supports both / and /sky-cast/ and deliberately excludes repository internals, tests and reports. The first eight runs used an earlier uncompressed version with no-store. To compare uncompressed delivery, omit the gzip negotiation block and change no-cache to no-store.

### .tools/serve.py

```python
"""Loopback-only static preview of the public tree, excluding QA, tools and Git."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import gzip
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml'}

class Site(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def do_GET(self):
        self.respond(True)

    def do_HEAD(self):
        self.respond(False)

    def respond(self, body):
        if self.headers.get('Host') not in ('127.0.0.1:8765', 'localhost:8765'):
            self.send_error(403)
            return
        path = unquote(urlsplit(self.path).path).lstrip('/')
        if path.startswith('sky-cast/'):
            path = path[9:]
        if not path:
            path = 'index.html'
        if any(c in path for c in ('\\', ':', '\x00')) or any(s.startswith('.') for s in path.split('/')):
            self.send_error(404)
            return
        file = (ROOT / path).resolve()
        if (not file.is_relative_to(ROOT) or file.suffix not in MIME
            or file.relative_to(ROOT).parts[0] not in ('index.html', 'js', 'css', 'assets')
            or not file.is_file()):
            self.send_error(404)
            return
        data = file.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', MIME[file.suffix])
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('Vary', 'Accept-Encoding')
        if 'gzip' in self.headers.get('Accept-Encoding', '').split(', '):
            data = gzip.compress(data, compresslevel=6)
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if body:
            self.wfile.write(data)

    def log_message(self, fmt, *args):
        pass

if __name__ == '__main__':
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer(('127.0.0.1', 8765), Site).serve_forever()
```

### .tools/speed.mjs

```js
import lighthouse from 'lighthouse';
import {chromium} from 'playwright-core';
import net from 'node:net';
import fs from 'node:fs';
const port=await new Promise((ok,fail)=>{
 const s=net.createServer();s.once('error',fail);
 s.listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>ok(port))});
});
const browser=await chromium.launch({channel:process.argv[2]==='edge'?'msedge':undefined,headless:true,args:['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port]});
const url='http://127.0.0.1:8765/sky-cast/';
try{
 const {lhr}=await lighthouse(url,{port,hostname:'127.0.0.1',output:'json',logLevel:'error',onlyCategories:['performance'],formFactor:'mobile'});
 const vals=['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index','total-byte-weight','network-requests','render-blocking-insight'];
 const audits=Object.fromEntries(vals.map(id=>[id,lhr.audits[id]?.displayValue]));
 const requests=lhr.audits['network-requests']?.details?.items?.map(r=>({url:r.url,status:r.statusCode,bytes:r.transferSize}));
 const summary={lighthouse:lhr.lighthouseVersion,version:browser.version(),url,form:lhr.configSettings.formFactor,throttling:lhr.configSettings.throttlingMethod,fetchTime:lhr.fetchTime,score:lhr.categories.performance.score*100,audits,errors:lhr.runtimeError,warnings:lhr.runWarnings,requestCount:requests?.length,errorsHttp:requests?.filter(r=>r.status>=400),forecast:requests?.filter(r=>r.url.includes('meteo')).map(r=>r.status)};
 console.log(JSON.stringify(summary,null,2));
 fs.writeFileSync('.tools/performance.json',JSON.stringify({summary,requests},null,2));
 fs.writeFileSync('.tools/lhr.json',JSON.stringify(lhr));
}finally{await browser.close()}
```

### .tools/contrast-final.cjs

Run `node .tools/contrast-final.cjs` for desktop and `node .tools/contrast-final.cjs --mobile` for the phone layout. This test uses the PNG decoder in the specified Playwright distribution. That internal import can change with Playwright releases. The script alters the test page to remove text while measuring its background. See the [method and limitations](contrast.md).

```js
const {chromium}=require('playwright-core');
const {PNG}=require('./node_modules/playwright-core/lib/utilsBundle.js');
const fs=require('node:fs');
const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
async function getText(page,scope) {
  return page.evaluate(container=>{
    const nodes=[];
    const walker=document.createTreeWalker(document.querySelector(container),NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode,e=node.parentElement;
      if(!node.textContent.trim() || e.closest('.sc-sr-only,script,style,noscript,[hidden],#sky') || !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
      const style=getComputedStyle(e);
      const color=e.closest('svg')?style.fill:style.color;
      const range=document.createRange(); range.selectNodeContents(node);
      for(const {left,top,right,bottom} of range.getClientRects()){
        const clip=e.closest('.sc-hourly__scroller')?.getBoundingClientRect();
        if(clip && (left>=clip.right || right<=clip.left))continue;
        if(left>=innerWidth || top>=innerHeight || bottom<0)continue;
        nodes.push({text:node.textContent.trim().slice(0,55),left,top,right,bottom,fg:color.match(/[\d.]+/g).map(Number),large:parseFloat(style.fontSize)>=24 || (parseFloat(style.fontSize)>=18.67 && parseFloat(style.fontWeight)>=700)});
      }
    }
    const input=document.querySelector('input');
    if(container==='body'){
      const {x,y,width,height}=input.getBoundingClientRect();
      nodes.push({text:'Search placeholder',left:x+45,right:x+width-45,top:y+12,bottom:y+height-12,fg:getComputedStyle(input,'::placeholder').color.match(/[\d.]+/g).map(Number)});
    }
    return nodes;
  },scope);
}
function measure(data,boxes){
  const pic=PNG.sync.read(data);
  const items=[];
  for(const item of boxes){
    const fg=lum(item.fg);
    let min=22;
    for(let x=Math.ceil(item.left+1);x<Math.min(item.right-1,pic.width);x+=2)
      for(let y=Math.max(0,Math.ceil(item.top+2));y<Math.min(item.bottom-2,pic.height);y+=2){
        const offset=(y*pic.width+x)*4;
        const bg=lum(Array.from(pic.data.subarray(offset,offset+3)));
        min=Math.min(min,ratio(fg,bg));
      }
    if(min<22)items.push({label:item.text,min:+min.toFixed(3),threshold:item.large?3:4.5});
  }
  items.sort((a,b)=>a.min-b.min);
  return {runs:items.length,worst:items[0],fail:items.filter(i=>i.min<i.threshold)};
}
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true});
  try {
    const mobile=process.argv.includes('--mobile');
    const page=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:1900},reducedMotion:'reduce'});
    await page.route('https://api.open-meteo.com/**',r=>r.fulfill({path:'tests/fixtures/open-meteo-stockholm.json',contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'}}));
    await page.goto('http://127.0.0.1:8765/sky-cast/');
    await page.locator('.sc-hourly__time').first().waitFor({timeout:8000});
    await page.waitForSelector('#sky canvas',{state:'attached'});
    console.log('Page',await page.evaluate(()=>[innerHeight,document.body.scrollHeight]));
    const keys=await page.evaluate(async()=>{
      const {createSceneManager}=await import('./js/scenes/scene-manager.js');
      const {PRESETS}=await import('./js/scenes/presets.js');
      const sky=document.createElement('div');sky.id='sky';document.getElementById('sky').replaceWith(sky);
      const manager=createSceneManager(sky);
      manager.pause();
      window.setTestPreset=key=>manager.setScene(PRESETS[key]);
      const sheet=new CSSStyleSheet();
      sheet.replaceSync('body *:not(#sky *){-webkit-text-fill-color:transparent!important;text-shadow:none!important}input::placeholder{-webkit-text-fill-color:transparent!important}.sc-chart__axis{visibility:hidden!important}');
      window.hideText=flag=>document.adoptedStyleSheets=flag?[sheet]:[];
      return Object.keys(PRESETS);
    });
    const output=[];
    for(const theme of ['light','dark']){
      await page.emulateMedia({colorScheme:theme});
      await page.evaluate(()=>window.hideText(false));
      const offsets=await page.evaluate(()=>{const bottom=Math.max(0,document.documentElement.scrollHeight-innerHeight);const result=[0];while(result.at(-1)<bottom)result.push(Math.min(bottom,result.at(-1)+innerHeight-100));return result});
      for(const y of offsets){
      await page.evaluate(y=>{window.hideText(false);scrollTo({top:y,behavior:'instant'})},y);
      const boxes=await getText(page,'body');
      if(!boxes.length) throw Error('Missing forecast text');
      await page.evaluate(()=>window.hideText(true));
      for(const key of keys){
        const tone=await page.evaluate(k=>{window.setTestPreset(k);return document.documentElement.dataset.sceneTone},key);
        const result=measure(await page.screenshot(),boxes);
        output.push({theme,tone,key,y,...result});
      }
      }
      await page.evaluate(()=>{window.hideText(false);scrollTo({top:0,behavior:'instant'})});
      await page.locator('#open-settings').click();
      const dlg=await getText(page,'#settings');
      await page.evaluate(()=>window.hideText(true));
      const check=measure(await page.screenshot(),dlg);
      output.push({theme,key:'settings',...check});
      await page.keyboard.press('Escape');
    }
    fs.writeFileSync(mobile?'.tools/contrast-mobile.json':'.tools/contrast-final.json',JSON.stringify(output,null,2));
    console.log('Samples',output.length,'text runs',output.reduce((s,r)=>s+r.runs,0),'failing samples',output.filter(x=>x.fail.length).length);
    for(const t of ['light','dark'])for(const tone of ['bright','dim',undefined]){
      const group=output.filter(v=>v.tone===tone && v.theme===t);
      console.log(t,tone||'dialog',group.length,group.sort((a,b)=>a.worst.min-b.worst.min)[0]);
    }
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
```
