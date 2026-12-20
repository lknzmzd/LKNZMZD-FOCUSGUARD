const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const path=require('node:path');
const http=require('node:http');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--disable-gpu']});
 const errors=[],origin='https://focusguard.lknzmzd.com',csp=(await fs.readFile('dist/site/_headers','utf8')).match(/Content-Security-Policy: (.+)/)[1];
 const server=http.createServer(async(req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');
   const f='dist/site'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
   try{
    const data=await fs.readFile(f);
    const type={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.woff2':'font/woff2','.zip':'application/zip'}[path.extname(f)];
    res.writeHead(200,{'Content-Type':type||'application/octet-stream','Content-Security-Policy':csp});res.end(data);
   }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const local='http://127.0.0.1:'+server.address().port;
 const page=await b.newPage({acceptDownloads:true});
 page.setDefaultTimeout(6400);
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin===local)return r.continue();
  if(u.origin!==origin){errors.push(u.origin);return r.abort();}
  const f='dist/site'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');
  try{await r.fulfill({path:f,headers:{'Content-Security-Policy':csp}});}
  catch{errors.push(f);await r.abort();}
 });
 try{
  await page.goto(local);
  for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900});await page.waitForTimeout(140);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow '+width);
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'web'+width+'.png'),fullPage:true});
  }
  await page.setViewportSize({width:1280,height:840});
  await page.click('[data-min="15"]');await page.click('#toggle');await page.waitForTimeout(1300);
  assert.match(await page.textContent('#clock'),/^14:/);
  await page.click('#toggle');await page.reload();assert.equal(await page.textContent('#state'),'Paused');
  await page.click('#reset');assert.equal(await page.textContent('#clock'),'15:00');
  const pending=page.waitForEvent('download');await page.locator('a[download]').first().click();const dl=await pending;
  assert.deepEqual(await fs.readFile(await dl.path()),await fs.readFile('dist/'+dl.suggestedFilename()));
  await page.click('[data-open=reports]');await page.waitForSelector('dialog[open]');
  await page.click('#preview');await page.waitForSelector('table');
  assert.match(page.url(),/demo\/#reports/);
  console.log('PASS  Timer, pause persistence, ZIP bytes, demo fallback, 5 viewport sizes');
  for(const path of ['/guide/','/privacy/']){
   await page.goto(origin+path);await page.waitForSelector('h1');
   await page.setViewportSize({width:360,height:720});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+path);
  }
  await page.setViewportSize({width:1366,height:768});
  await page.goto(origin);
  // Only runtime messaging is simulated. DOM clicks go through the packaged script.
  await page.evaluate(()=>{window.sent=[];window.chrome=window.chrome||{};window.chrome.runtime={async sendMessage(m){window.sent.push(m);return {ok:true};}};});
  await page.evaluate(await fs.readFile('extension/website.js','utf8'));
  assert.equal(await page.textContent('#connect span'),'Extension connected');
  for(const dest of ['overview','activity','blocklist','schedule','reports']) await page.click('[data-open='+dest+']');
  assert.deepEqual(await page.evaluate(()=>window.sent),['overview','activity','blocklist','schedule','reports'].map(page=>({type:'launch',page})));
  await page.evaluate(()=>document.querySelector('[data-open=reports]').click());
  assert.equal(await page.evaluate(()=>window.sent.length),5);
  assert.deepEqual(errors,[]);
  console.log('PASS  Guide, privacy, five website shortcuts with mocked messaging, synthetic click rejection, no outside requests');
 }finally{server.close();await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
