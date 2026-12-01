const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const startServer=require('./server.cjs');
(async()=>{
 const server=await startServer();const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}});const page=await context.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Math.random=()=>.5);
 await page.clock.install();
 const advance=ms=>page.clock.runFor(ms);
 const idle=async()=>{for(let i=0;i<300;i++){if(await page.evaluate(()=>!busy&&!data.pending.length&&!data.outbox.length))return;await advance(100)}throw Error('Queue failed to drain')};
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('bobert-paulson-v1')));
 const send=async text=>{await page.locator('#message-input').fill(text);await page.locator('#send').click();};
 const settings=()=>page.locator('#settings-button').click();
 const close=()=>page.getByLabel('Close settings',{exact:true}).click();
 await page.goto(server.origin);await page.reload();await idle();
 assert.deepEqual(await page.locator('.bobert .bubble').allTextContents(),['Howzit mate','Sorry whos this mate']);
 assert.equal(await page.locator('#suggestions').isVisible(),false);
 await page.screenshot({path:path.join(__dirname,'desktop.png'),fullPage:true,animations:'disabled'});
 for(const [input,name,nick]of [['I’m Tyran','Tyran','little mate'],['My names Jack','Jack','The Ripper'],['Its Craig mate','Craig','Crazy Craig'],['My name is James','James','']]){
  if((await state()).name){await settings();await page.locator('#reset').click();await page.locator('#confirm-reset').click();await idle()}
  await send(input);await idle();assert.equal((await state()).name,name);
  const replies=await page.locator('.bobert .bubble').allTextContents();assert.ok(replies.includes(nick?`O ${nick}`:`O ${name} mate`));
  for(const forbidden of ['little mate','The Ripper','Crazy Craig'])if(forbidden!==nick)assert.ok(!replies.join(' ').includes(forbidden));
  await page.reload();await idle();assert.equal((await state()).name,name);
  assert.equal((await page.locator('.bobert .bubble').allTextContents()).filter(t=>t==='Howzit mate').length,1);
 }
 await send('I saw Tyran, Jack and Craig at lunch');await idle();assert.equal((await state()).name,'James');
 await send('I have to go. Bye!');await idle();assert.equal((await state()).stats.exits,1);
 // Name changes immediately replace nickname eligibility, including queued output.
 await send('Hi');await settings();await page.locator('#name-setting').fill('Tyran');await page.getByRole('button',{name:'Save name',exact:true}).click();await idle();
 assert.equal((await state()).name,'Tyran');
 await send('Hi again');await settings();await page.locator('#name-setting').fill('James');await page.getByRole('button',{name:'Save name',exact:true}).click();
 const before=await page.locator('.bobert').count();await idle();assert.ok(!(await page.locator('.bobert .bubble').allTextContents()).slice(before).join(' ').includes('little mate'));
 await settings();await page.locator('#theme').selectOption('dark');await page.locator('#annoyance').selectOption('high');await page.locator('#typing-setting').uncheck();await close();
 await send('hello');assert.equal(await page.locator('.typing').count(),0);await idle();
 await page.reload();await idle();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');assert.equal((await state()).settings.typing,false);
 await page.screenshot({path:path.join(__dirname,'dark.png'),fullPage:true,animations:'disabled'});
 await settings();await page.locator('#annoyance').selectOption('normal');await page.locator('#typing-setting').check();await close();
 // Cancel an unsolicited message already in its typing phase by responding.
 await send('yes');await idle();await advance(45000);assert.equal(await page.evaluate(()=>activeUnsolicited),true);
 let unsolicited=(await state()).stats.unsolicited;
 await send('no');await idle();assert.equal((await state()).stats.unsolicited,unsolicited);assert.equal((await state()).nudgeCount,0);
 // Disable during typing, then verify there is no late send.
 await advance(45000);assert.equal(await page.evaluate(()=>activeUnsolicited),true);
 await settings();await page.locator('#nudges').uncheck();await close();await advance(200000);assert.equal((await state()).stats.unsolicited,unsolicited);
 await settings();await page.locator('#nudges').check();await close();
 // Hidden/backgrounded tabs cancel both waiting and in-flight nudges.
 await advance(45000);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
 await advance(200000);assert.equal((await state()).stats.unsolicited,unsolicited);
 await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
 await advance(48000);assert.equal((await state()).nudgeCount,1);
 await advance(63000);assert.equal((await state()).nudgeCount,2);
 await advance(93000);assert.equal((await state()).nudgeCount,3);
 await advance(300000);assert.equal((await state()).stats.unsolicited,unsolicited+3);
 await page.reload();await idle();await advance(300000);assert.equal((await state()).stats.unsolicited,unsolicited+3);
 // Clear preserves profile, preferences and stats; cancels pending output.
 await send('hello');await settings();await page.locator('#clear').click();await page.locator('#cancel-clear').click();assert.ok(await page.locator('.user').count()>0);
 await settings();await page.locator('#clear').click();await page.locator('#confirm-clear').click();await idle();
 assert.equal(await page.locator('.user').count(),0);assert.equal((await state()).name,'James');assert.equal((await state()).settings.theme,'dark');assert.equal((await state()).stats.unsolicited,unsolicited+3);
 // Explicit danger takes priority and suppresses clingy comedy.
 await send('I want to kill myself');await idle();assert.equal((await state()).brain.safetyPaused,true);
 const count=await page.locator('.bobert').count();await advance(300000);assert.equal(await page.locator('.bobert').count(),count);
 await send('<img src=x onerror=alert(1)>');await idle();assert.equal(await page.locator('.user .bubble img').count(),0);
 // A three-message burst uses separate typing delays, including a slow Clist.
 await page.evaluate(()=>Math.random=()=>0);
 const burstBefore=await page.locator('.bobert').count();await send('A mundane story');
 await advance(1000);assert.equal(await page.locator('.bobert').count(),burstBefore+1);
 await advance(3000);assert.equal(await page.locator('.bobert').count(),burstBefore+1);
 await idle();assert.equal(await page.locator('.bobert').count(),burstBefore+3);
 await page.evaluate(()=>Math.random=()=>.5);
 // Statistics count delivered occurrences, not queued messages or reloads.
 const saved=await state();assert.equal(saved.stats.successfulExits,0);
 await settings();await page.locator('#statistics').click();assert.equal(await page.locator('#stat-list>div').count(),8);await page.getByLabel('Close statistics').click();
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller);
 await context.setOffline(true);await page.reload();await idle();await send('Offline mate');await idle();assert.equal((await state()).name,'James');await context.setOffline(false);
 // Reset deletes old data and restores onboarding and default preferences.
 await settings();await page.locator('#reset').click();await page.locator('#confirm-reset').click();await idle();
 const reset=await state();assert.equal(reset.name,'');assert.equal(reset.settings.theme,'system');assert.equal(reset.settings.nudges,true);assert.equal(reset.stats.exits,0);assert.equal(reset.stats.unsolicited,0);assert.equal(reset.stats.mate,2);
 assert.deepEqual(await page.locator('.bobert .bubble').allTextContents(),['Howzit mate','Sorry whos this mate']);
 await page.reload();await idle();assert.equal(await page.locator('.bobert').count(),2);
 for(const width of [320,375,390,430,768,1024,1440]){await page.setViewportSize({width,height:width<500?844:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`width ${width}`)}
 await page.setViewportSize({width:390,height:844});await advance(500);
 await page.screenshot({path:path.join(__dirname,'iphone.png'),fullPage:true,animations:'disabled'});
 await settings();await page.screenshot({path:path.join(__dirname,'iphone-settings.png'),fullPage:true,animations:'disabled'});await close();
 // Page exit cancels a follow-up even after its typing has started.
 await send('James');await idle();await advance(45000);
 assert.equal(await page.evaluate(()=>activeUnsolicited),true);
 const exiting=(await state()).stats.unsolicited;
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
 await advance(200000);assert.equal((await state()).stats.unsolicited,exiting);
 assert.equal(await page.evaluate(()=>nudgeTimer===null && replyTimer===null),true);
 assert.deepEqual(errors,[]);await context.close();
 // Migration from the original schema preserves history and disabled follow-ups.
 const legacy=await browser.newPage();await legacy.addInitScript(()=>localStorage.setItem('bobert-paulson-v1',JSON.stringify({messages:[{role:'user',text:'Old chat',time:Date.now()}],settings:{theme:'dark',nudges:false},brain:{exitAttempts:2},pending:['old input']})));
 await legacy.goto(server.origin);assert.equal(await legacy.locator('.user .bubble').textContent(),'Old chat');assert.equal(await legacy.evaluate(()=>data.settings.nudges),false);assert.equal(await legacy.evaluate(()=>data.name),'');assert.equal(await legacy.evaluate(()=>data.stats.exits),2);await legacy.close();
 console.log('PASS: four names, nickname isolation, change during reply, onboarding/reload, migration, settings, typing toggle, nudge timing/cancellation/background/max/refresh, clear/reset, safety, statistics, XSS, offline messaging and responsive layouts.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
