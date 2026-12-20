const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs/promises');
const http=require('node:http');
const failures=[];
const args=['--disable-gpu'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args});
 const p=await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});
 const url=pathToFileURL(resolve('dist/LKNZMZD-FocusGuard-1.1.0-Demo.html')).href;
 const check=page=>{page.on('pageerror',err=>failures.push(err.message));page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith('http://127.0.0.1:')) failures.push('Network request to '+req.url());});page.setDefaultTimeout(4500);};
 check(p);
 const click=selector=>p.locator(selector).first().click();
 const action=name=>click('[data-action="'+name+'"]');
 const txt=selector=>p.locator(selector).first().textContent();
 const nav=name=>click('nav a[href="#'+name+'"]');
 const fit=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow '+page.url()+' width '+page.viewportSize().width);
 const shot=async(page,id)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,id+'.png'),fullPage:true});};
 let server;
 try{
  await p.goto(url);await p.waitForSelector('.time');
  assert.equal(await txt('.time'),'25:00');
  assert.equal(await p.locator('.leader').count(),5);
  await p.selectOption('[data-input=chart]','7');
  assert.equal(await p.locator('.bar').count(),7);
  await action('duration');await p.fill('#duration input','1');await click('#duration button');
  assert.equal(await txt('.time'),'01:00');
  await action('start');await p.waitForTimeout(1400);await action('pause');
  const held=await txt('.time');assert.notEqual(held,'01:00');
  await p.waitForTimeout(1100);assert.equal(await txt('.time'),held);
  await action('resume');await action('end');await action('stop');
  console.log('PASS  Timer length, countdown, pause, resume, stop, chart ranges');
  await nav('schedule');await p.waitForSelector('#schedule');await shot(p,'schedule');
  await p.fill('[name=start]','22:00');await p.fill('[name=end]','06:00');
  await p.locator('[name=enabled]').uncheck();await click('#schedule button');
  assert.match(await txt('.panel .row-title'),/Schedule off/);
  await nav('blocklist');await p.waitForSelector('#add');await shot(p,'sites');
  await p.fill('#add input','https://www.My.News.Example/news?q=Test');await click('#add button');
  await p.waitForSelector('[data-site="my.news.example"]');
  await action('test');await p.fill('#test input','example.my.news.example');await click('#test button');
  assert.match(await txt('#result'),/allowed now/);await action('close');
  await nav('overview');await action('start');await nav('blocklist');await action('test');
  await p.fill('#test input','example.my.news.example');await click('#test button');assert.match(await txt('#result'),/blocked now/);
  await action('close');await click('[data-site="my.news.example"]');
  assert.equal(await p.locator('[data-site="my.news.example"]').count(),0);
  await p.fill('#add input','<img src=x onerror=alert()>');await click('#add button');
  assert.match(await txt('#toast'),/Enter a website/);
  console.log('PASS  Overnight schedule, normalization, rule checks, removal and invalid input');
  await nav('activity');await p.waitForSelector('#rows');await shot(p,'activity');
  await p.fill('[data-input=query]','figma');assert.equal(await p.locator('#rows .row').count(),1);
  await action('edit-site');await click('[data-value=neutral]');assert.equal(await txt('#rows .tag'),'Neutral');
  await nav('reports');await p.waitForSelector('table');
  assert.equal(await p.locator('tbody tr').count(),7);await shot(p,'reports');
  await p.selectOption('[data-input=range]','30');assert.equal(await p.locator('tbody tr').count(),30);
  const event=p.waitForEvent('download');await action('export');const file=await event;
  assert.ok(file.suggestedFilename().endsWith('.csv'));assert.match(await fs.readFile(await file.path(),'utf8'),/"figma.com","neutral"/);
  await nav('settings');await action('productive');await p.fill('#productive input','test.local');await click('#productive button');
  await p.waitForSelector('[data-site="test.local"]');await action('close');
  await action('tracking');await action('toggle');assert.match(await txt('.track'),/paused/);
  await action('clear');await action('confirm-clear');await nav('overview');await p.waitForSelector('.empty');
  assert.equal(await txt('.stat-main strong'),'0m');
  await action('demo');await action('reset');assert.equal(await txt('.time'),'25:00');
  console.log('PASS  Category changes, report periods, CSV download, privacy controls, demo reset');
  for(const width of [1440,1120,900,740,390,320]){
   await p.setViewportSize({width,height:820});
   for(const name of ['overview','activity','schedule','reports','blocklist','settings']){
    await p.goto(url+'#'+name);await p.waitForFunction(page=>document.querySelector('nav a[aria-current]')?.hash==='#'+page,name);await fit(p);
   }
  }
  console.log('PASS  All six screens fit at 320, 390, 740, 900, 1120 and 1440 pixels');
  // Serve the production UI modules on loopback with an explicit Chrome messaging stub.
  server=http.createServer(async(req,res)=>{
    const f=req.url.slice(1);if(!/^(?:assets\/)?[a-zA-Z0-9._-]+$/.test(f)){res.writeHead(404).end();return;}
    const mime={mjs:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'}[f.split('.').at(-1)];
    try{res.writeHead(200,{'Content-Type':mime||'text/plain'});res.end(await fs.readFile(join('extension',f)));}catch{res.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const local='http://127.0.0.1:'+server.address().port+'/';
  const page=await browser.newPage({viewport:{width:380,height:440}});check(page);
  await page.addInitScript(()=>{
    window.chrome=window.chrome||{};
    window.chrome.storage={onChanged:{addListener(){}}};
    window.chrome.runtime={async sendMessage(m){
      const core=await import('./core.mjs');
      const s=window.state||=core.fresh();
      if(location.pathname.endsWith('blocked.html')&&!s.timer)core.act(s,{type:'start'},Date.now());
      core.act(s,m,Date.now());
      return {state:structuredClone(s),site:'new.example'};
    }};
  });
  await page.goto(local+'popup.html');await page.waitForSelector('.mini');await fit(page);await shot(page,'popup');
  await page.click('[data-action=quick]');await page.waitForSelector('text=On blocklist');
  await page.click('[data-action=start]');await page.click('[data-action=confirm-focus]');await page.waitForSelector('[data-action=pause]');
  await page.setViewportSize({width:980,height:680});await page.goto(local+'blocked.html#reddit.com');await page.waitForSelector('.wall');
  assert.match(await page.locator('h1').textContent(),/Stay in focus/);await shot(page,'blocked');
  await page.goto(local+'index.html');await page.waitForSelector('.stat');assert.equal(await page.locator('.leader').count(),0);await shot(page,'empty');
  console.log('PASS  Popup controls, block screen and empty dashboard with mock messaging');
  assert.deepEqual(failures,[]);
  console.log('PASS  No page errors or outside network calls');
 }catch(e){console.error(failures);await shot(p,'failure');throw e;}
 finally{if(server)server.close();await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
