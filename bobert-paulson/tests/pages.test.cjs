// Optional development test: node tests/pages.test.cjs (Playwright + Chrome).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server = http.createServer((req,res) => {
 let pathname = new URL(req.url,'http://localhost').pathname;
 if (pathname.startsWith('/bobert-paulson/')) pathname = pathname.slice('/bobert-paulson'.length);
 const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname+'index.html' : pathname));
 if (!file.startsWith(root+path.sep)) { res.writeHead(403).end(); return; }
 fs.readFile(file,(error,body) => { if(error) res.writeHead(404).end(); else { res.setHeader('Content-Type',types[path.extname(file)]||'text/plain'); res.end(body); } });
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 for (const prefix of ['/','/bobert-paulson/']) {
  const context=await browser.newContext(); const page=await context.newPage(); const errors=[]; const remote=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('request',r=>{if(!r.url().startsWith(origin))remote.push(r.url())});
  // Seed another project's cache before the worker activates.
  await page.addInitScript(()=>{window.foreignCacheReady=caches.open('bobert-shell:https://example.invalid/other/:v1').then(c=>c.put('/foreign-marker',new Response('preserve me')))});
  await page.goto(origin+prefix);
  await page.evaluate(()=>window.foreignCacheReady);
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller.scriptURL),origin+prefix+'sw.js');
  const manifest = await page.evaluate(async()=>(await fetch('manifest.webmanifest')).json());
  for(const prop of ['scope','start_url','id']) assert.equal(new URL(manifest[prop],origin+prefix+'manifest.webmanifest').href,origin+prefix);
  for(const icon of manifest.icons) {
   const dimensions=await page.evaluate(src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(`${i.naturalWidth}x${i.naturalHeight}`);i.onerror=reject;i.src=src}),icon.src);
   assert.equal(dimensions,icon.sizes);
  }
  assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'icons/apple-touch-icon.png');
  const cacheNames=await page.evaluate(()=>caches.keys());
  assert.ok(cacheNames.includes(`bobert-shell:${origin+prefix}:v3`));
  assert.ok(cacheNames.includes('bobert-shell:https://example.invalid/other/:v1'));
  await page.locator('#message-input').fill('James'); await page.locator('#send').click();
  await page.waitForFunction(()=>!busy && !data.outbox.length);
  const initial=await page.locator('.bobert').count();
  await page.locator('#message-input').fill('Goodbye'); await page.locator('#send').click();
  await page.waitForFunction(()=>!busy && !data.outbox.length && !data.pending.length);
  assert.ok(await page.evaluate(()=>data.messages.filter(m=>m.role==='bobert').some(m=>m.question)));
  await context.setOffline(true); await page.reload();
  assert.equal(await page.locator('.user').count(),2);
  assert.ok(await page.locator('.avatar').evaluate(i=>i.complete&&i.naturalWidth>0));
  // A query string on the entry URL must also have an offline navigation fallback.
  await page.goto(origin+prefix+'?source=homescreen');
  await page.locator('#message-input').fill('Still here'); await page.locator('#send').click();
  await page.waitForFunction(()=>!busy && !data.outbox.length && !data.pending.length);
  assert.deepEqual(errors,[]); assert.deepEqual(remote,[]);
  await context.close(); console.log(`PASS ${prefix}: scope, manifest, icon dimensions, unrelated cache preservation, persistence, offline reload/query navigation/chat, no external requests or JS errors.`);
 }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
