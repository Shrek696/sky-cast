const { chromium, firefox, webkit } = require('../../.tools/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const axe = require.resolve('../../.tools/node_modules/axe-core/axe.min.js');
(async () => {
 const out = {matrix:[], browsers:{}}; const dir='docs/qa'; fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const sizes=[[320,568],[360,800],[375,667],[390,844],[414,896],[768,1024],[820,1180],[1024,768],[1280,800],[1440,900],[1920,1080],[844,390]];
 for(const theme of ['light','dark']) for(const [w,h] of sizes){
  const context=await browser.newContext({viewport:{width:w,height:h},colorScheme:theme,bypassCSP:w===390&&theme==='light'}); const page=await context.newPage();
  let errors=[], requests=[]; page.on('pageerror', e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('request',r=>requests.push(r.url()));
  await page.goto('http://127.0.0.1:8765/sky-cast/?scene='+(theme==='dark'?'rain-night':'clear-day'),{waitUntil:'domcontentloaded'}); await page.waitForTimeout(1800);
  const data=await page.evaluate(()=>({width:document.documentElement.scrollWidth,inner:innerWidth,theme:document.documentElement.dataset.theme,body:document.body.innerText.slice(0,1200),small:[...document.querySelectorAll('button,a,input,select')].filter(e=>{let r=e.getBoundingClientRect();return r.width && r.height && (r.width<44||r.height<44)}).map(e=>({text:(e.innerText||e.getAttribute('aria-label')||e.tagName).slice(0,60),width:Math.round(e.getBoundingClientRect().width),height:Math.round(e.getBoundingClientRect().height)}))}));
  const shot=`${theme}-${w}x${h}.png`; await page.screenshot({path:path.join(dir,shot),fullPage:true}); out.matrix.push({w,h,requestedTheme:theme,...data,errors,hosts:[...new Set(requests.map(x=>new URL(x).host))],shot});
  if(w===390&&theme==='light') {await page.addScriptTag({path:axe}); let a=await page.evaluate(async()=>await axe.run()); out.axe=a.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})); out.requests=requests; out.keyboard=[]; for(let i=0;i<18;i++){await page.keyboard.press('Tab'); out.keyboard.push(await page.evaluate(()=>({tag:document.activeElement.tagName,text:(document.activeElement.innerText||document.activeElement.getAttribute('aria-label')||'').slice(0,80)})))} }
  await context.close();
 }
 await browser.close();
 for (const [name,engine] of [['firefox',firefox],['webkit',webkit]]) try {const b=await engine.launch({headless:true});const p=await b.newPage();await p.goto('http://127.0.0.1:8765/sky-cast/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(1000);out.browsers[name]={title:await p.title(),body:(await p.locator('body').innerText()).slice(0,400)};await b.close()}catch(e){out.browsers[name]={error:e.message}}
 fs.writeFileSync(path.join(dir,'browser-results.json'),JSON.stringify(out,null,2)); console.log(JSON.stringify({matrix:out.matrix.map(({w,h,requestedTheme,width,inner,theme,small,errors})=>({w,h,requestedTheme,width,inner,theme,small:small.length,errors})),axe:out.axe,browsers:out.browsers},null,2));
})().catch(e=>{console.error(e);process.exit(1)});

