// Isolated smoke test for extension-capable Playwright Chromium.
// No existing profile or external test website is used.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');

(async()=>{
  const server=http.createServer((req,res)=>{
    res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});
    res.end('<!doctype html><title>Local test</title><p>FocusGuard local page</p>');
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const site='http://127.0.0.1:'+server.address().port+'/private?test=hidden';
  const dir=resolve('extension');
  let context;
  try {
    context=await chromium.launchPersistentContext('',{
      ...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {channel:'chromium'}),
      headless:true,ignoreDefaultArgs:['--disable-extensions'],
      args:['--disable-extensions-except='+dir,'--load-extension='+dir]
    });
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:10000});
    const id=new URL(worker.url()).hostname,root='chrome-extension://'+id+'/';
    const ui=await context.newPage();
    await ui.goto(root+'index.html#blocklist');
    await ui.fill('#add input','127.0.0.1');
    await ui.click('#add button');
    await ui.waitForSelector('[data-site="127.0.0.1"]');
    const page=await context.newPage();
    await page.goto(site);await page.bringToFront();
    await page.waitForSelector('text=FocusGuard local page');
    await page.waitForTimeout(1400);await ui.bringToFront();
    const stored=await ui.evaluate(()=>chrome.runtime.sendMessage({type:'read'}));
    assert(!JSON.stringify(stored).includes('test=hidden'));
    await ui.click('a[href="#overview"]');
    await ui.click('[data-action=start]');await ui.waitForSelector('[data-action=pause]');
    const rules=await ui.evaluate(()=>chrome.declarativeNetRequest.getSessionRules());
    assert(rules.some(r=>r.action.type==='block' && r.condition.requestDomains.includes('127.0.0.1')));
    await page.bringToFront();
    await page.waitForURL(root+'blocked.html#127.0.0.1',{timeout:7000});
    await page.waitForSelector('text=Stay in focus');
    const attempt=await context.newPage();await attempt.bringToFront();
    const response=await attempt.goto(site,{timeout:6000}).catch(()=>null);
    assert(!response?.ok(),'The blocked navigation reached the server');
    await ui.bringToFront();await ui.click('[data-action=pause]');await ui.waitForSelector('[data-action=resume]');
    assert.equal((await ui.evaluate(()=>chrome.declarativeNetRequest.getSessionRules())).length,0);
    await attempt.goto(site);await attempt.waitForSelector('text=FocusGuard local page');
    const panel=await context.newPage();await panel.goto(root+'popup.html');
    await panel.waitForSelector('[data-action=resume]');
    console.log('PASS  Loaded extension, domain rules, existing tab, new navigation, resume state and unblock');

    // Serve only the checked-in site build under its allowed test origin.
    // Extension injection, trusted clicks, messaging and tab creation are native.
    const host='https://focusguard.lknzmzd.com';
    const web=await context.newPage();
    await web.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin!==host)return route.abort();
      const p=resolve('dist/site','.'+(url.pathname==='/'?'/index.html':url.pathname));
      if(!p.startsWith(resolve('dist/site')+'/'))return route.abort();
      return route.fulfill({path:p});
    });
    await web.goto(host+'/');
    await web.waitForSelector('html[data-focusguard=ready]',{timeout:8000});
    for(const screen of ['overview','activity','blocklist','schedule','reports']){
      await web.bringToFront();
      const opened=context.waitForEvent('page',{timeout:8000});
      await web.click('button[data-open='+screen+']');
      const target=await opened;
      await target.waitForURL(root+'index.html#'+screen,{timeout:8000});
      await target.waitForSelector('nav a[aria-current][href="#'+screen+'"]',{state:'attached'});
      await target.close();
    }
    console.log('PASS  All five website shortcuts opened the correct extension views in Chromium');
  } finally {if(context) await context.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
