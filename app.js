 'use strict';
const $ = id => document.getElementById(id);
const STORAGE_KEY = 'bobert-paulson-v1';
const defaults = () => ({version:2,name:'',messages:[],brain:{},settings:{theme:'system',nudges:true,annoyance:'normal',typing:true},pending:[],outbox:[],stats:Bobert.emptyStats(),seenQuestions:[],nudgeCount:0});
let data=defaults(), storageFailed=false;
try {
  const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
  if(saved && Array.isArray(saved.messages)) {
    data.messages=saved.messages.filter(m=>m && ['user','bobert'].includes(m.role) && typeof m.text==='string' && Number.isFinite(m.time) && Math.abs(m.time)<8.64e15).slice(-500).map(m=>({...m,text:m.text.slice(0,2000)}));
    data.name=Bobert.extractName(saved.name||'');
    data.brain=saved.brain && typeof saved.brain==='object'?saved.brain:{};
    data.settings={theme:['system','light','dark'].includes(saved.settings?.theme)?saved.settings.theme:'system',nudges:saved.settings?.nudges!==false,annoyance:['low','normal','high'].includes(saved.settings?.annoyance)?saved.settings.annoyance:'normal',typing:saved.settings?.typing!==false};
    // Legacy pending user messages must not be mistaken for an onboarding name.
    data.pending=data.name && Array.isArray(saved.pending)?saved.pending.filter(x=>typeof x==='string').slice(0,20):[];
    data.outbox=saved.version===2 && Array.isArray(saved.outbox)?saved.outbox.filter(m=>m && typeof m.text==='string' && !m.unsolicited).slice(0,60):[];
    data.nudgeCount=Math.min(3,Math.max(0,Number(saved.nudgeCount)||0));
    if(saved.version===2 && saved.stats) {
      for(const key of Object.keys(data.stats)) data.stats[key]=Number.isSafeInteger(saved.stats[key])&&saved.stats[key]>=0?saved.stats[key]:0;
      data.stats.successfulExits=0;
      data.seenQuestions=Array.isArray(saved.seenQuestions)?saved.seenQuestions.filter(q=>typeof q==='string'):[];
    } else {
      for(const m of data.messages)if(m.role==='bobert')Bobert.countMessage(data.stats,{...m,question:Bobert.isQuestion(m.text)},data.seenQuestions);
      data.stats.exits=Number(data.brain.exitAttempts)||0;
    }
    data.onboardingStarted=saved.version===2 && saved.onboardingStarted===true;
  }
} catch { storageFailed=true; }
let replyTimer=null,nudgeTimer=null,toastTimer,typingNode,installPrompt;
let busy=false,activeUnsolicited=false,dateKey='';
const messages=$('messages'),input=$('message-input');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
function toast(text) { $('toast').textContent = text; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 5000); }
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch { if (!storageFailed) toast('Storage is unavailable. This conversation will last only until you close the page.'); storageFailed = true; }
}
function applyTheme() {
  const theme = data.settings.theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : data.settings.theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#202923' : '#fbfaf7';
}
systemTheme.addEventListener('change',applyTheme);
applyTheme();
$('theme').value = data.settings.theme;
syncSettings();
function nearBottom() { return messages.scrollHeight - messages.scrollTop - messages.clientHeight < 90; }
function scrollLatest(smooth = true) { messages.scrollTo({top:messages.scrollHeight,behavior:smooth && !reducedMotion.matches ? 'smooth' : 'instant'}); $('latest').hidden = true; }
function dateLabel(time) {
  const date = new Date(time);
  const key = date.toDateString();
  if (key === dateKey) return;
  dateKey = key;
  const node = document.createElement('div'); node.className = 'date-label';
  node.textContent = key === new Date().toDateString() ? 'TODAY' : date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}).toUpperCase();
  messages.append(node);
}
function renderMessage(message) {
  dateLabel(message.time);
  const row = document.createElement('div'); row.className = `message ${message.role}`;
  const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = message.text;
  const time = document.createElement('time'); time.dateTime = new Date(message.time).toISOString();
  time.textContent = new Date(message.time).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  row.setAttribute('aria-label',`${message.role === 'user' ? 'You' : 'Bobert'}: ${message.text}`);
  if (message.role === 'user') { const check = document.createElement('span'); check.className = 'read-check'; check.textContent = '✓✓'; check.setAttribute('aria-label','Delivered locally'); time.append(check); }
  row.append(bubble,time); messages.append(row);
}
function append(role,text,details={}) {
  const wasNear = nearBottom();
  const message = {role,text,time:Date.now(),...details}; data.messages.push(message);
  if(role==='bobert') Bobert.countMessage(data.stats,message,data.seenQuestions);
  renderMessage(message);
  if (data.messages.length > 500) { data.messages = data.messages.slice(-500); renderHistory(); }
  save();
  $('suggestions').hidden = !data.name || data.messages.some(m => m.role === 'user');
  if (role === 'user' || wasNear) scrollLatest(); else $('latest').hidden = false;
}
function renderHistory() {
  messages.replaceChildren(); dateKey = '';
  const welcome = document.createElement('div'); welcome.className = 'welcome';
  welcome.innerHTML = '<img src="icons/avatar.svg" alt=""><h3>This could go on a while.</h3><p>You’ve reached Bobert. Expectations optional.<br>Leaving is easier said than done.</p>';
  messages.append(welcome);
  data.messages.forEach(renderMessage);
  $('suggestions').hidden = !data.name || data.messages.some(m => m.role === 'user');
}
function typing(show) {
  typingNode?.remove(); typingNode = null;
  $('activity').textContent = show && data.settings.typing ? 'Bobert is finding his words. Both of them.' : 'Usually replies. Relentlessly.';
  if (!show || !data.settings.typing) return;
  const wasNear = nearBottom();
  typingNode = document.createElement('div'); typingNode.className = 'message'; typingNode.setAttribute('aria-label','Bobert is typing');
  typingNode.innerHTML = '<div class="bubble typing" aria-hidden="true"><i></i><i></i><i></i></div>';
  messages.append(typingNode); if (wasNear) scrollLatest();
}
function syncSettings() {
  $('theme').value=data.settings.theme;$('nudges').checked=data.settings.nudges;
  $('annoyance').value=data.settings.annoyance;$('typing-setting').checked=data.settings.typing;
  $('name-setting').value=data.name;
  $('name-help').textContent=data.name ? `Bobert knows you as ${data.name}${Bobert.nickname(data.name)?` · ${Bobert.nickname(data.name)}`:''}.` : 'Or just tell him your name in the chat.';
}
function cancelNudge() {
  clearTimeout(nudgeTimer);nudgeTimer=null;
  if(activeUnsolicited) {clearTimeout(replyTimer);replyTimer=null;busy=false;activeUnsolicited=false;typing(false);}
  data.outbox=data.outbox.filter(m=>!m.unsolicited);
}
function cancelAll() {
  cancelNudge();clearTimeout(replyTimer);replyTimer=null;busy=false;typing(false);
  data.pending=[];data.outbox=[];
}
function canNudge() {
  return data.settings.nudges && !!data.name && !data.brain.safetyPaused && data.nudgeCount<3 && !document.hidden && !input.value.trim() && !document.querySelector('dialog[open]');
}
function scheduleNudge() {
  clearTimeout(nudgeTimer);nudgeTimer=null;
  if(!canNudge() || busy || data.pending.length || data.outbox.length)return;
  nudgeTimer=setTimeout(()=>{
    nudgeTimer=null;if(!canNudge())return;
    data.outbox.push({...Bobert.followUp(data.name),unsolicited:true});processQueue();
  },Bobert.nudgeDelay(data.nudgeCount));
}
function processQueue() {
  if(busy)return;
  clearTimeout(nudgeTimer);nudgeTimer=null;
  if(!data.outbox.length && data.pending.length) {
    const result=Bobert.reply(data.pending.shift(),data.brain,Math.random,{name:data.name,annoyance:data.settings.annoyance});
    data.brain=result.state;data.outbox.push(...result.messages);save();
  }
  if(!data.outbox.length){scheduleNudge();return;}
  const entry=data.outbox[0];
  if(entry.unsolicited&&!canNudge()){data.outbox.shift();save();processQueue();return;}
  busy=true;activeUnsolicited=!!entry.unsolicited;typing(true);save();
  replyTimer=setTimeout(()=>{
    replyTimer=null;busy=false;activeUnsolicited=false;typing(false);
    data.outbox.shift();
    if(!entry.unsolicited||canNudge()) {
      if(entry.unsolicited)data.nudgeCount++;
      append('bobert',entry.text,{question:!!entry.question,unsolicited:!!entry.unsolicited});
    }
    save();processQueue();
  },Bobert.delay(entry.text));
}
function beginConversation() {
  if(!data.name) {
    if(!data.onboardingStarted) {
      data.onboardingStarted=true;
      data.outbox.push({text:'Howzit mate',question:false},{text:'Sorry whos this mate',question:true});
    }
  } else if(!data.messages.length && !data.outbox.length) data.outbox.push(Bobert.starter(data.name));
  save();processQueue();
}
function send(text) {
  const cleaned=text.trim().slice(0,2000);if(!cleaned)return;
  if(data.pending.length>=20){toast('Even Bobert needs a moment. Let him catch up.');return;}
  cancelNudge();data.nudgeCount=0;
  append('user',cleaned);input.value='';resizeInput();
  const kind=Bobert.classify(cleaned);
  if(kind==='exit')data.stats.exits++;
  // Emergency handling takes priority over both onboarding and queued comedy.
  if(kind==='emergency') {
    cancelAll();const result=Bobert.reply(cleaned,data.brain);data.brain=result.state;data.outbox=result.messages;
  } else if(!data.name) {
    const name=Bobert.extractName(cleaned);
    if(name){data.name=name;data.brain.safetyPaused=false;data.outbox.push(...Bobert.onboarding(name));syncSettings();}
    else data.outbox.push({text:'Whats your name mate',question:true});
  } else data.pending.push(cleaned);
  save();processQueue();
}
function resizeInput(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,116)+'px';$('send').disabled=!input.value.trim();}
$('composer').addEventListener('submit',event=>{event.preventDefault();send(input.value);input.focus();});
input.addEventListener('input',()=>{resizeInput();cancelNudge();if(!input.value.trim())scheduleNudge();});
input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();send(input.value);}});
$('suggestions').addEventListener('click',event=>{const button=event.target.closest('button');if(button){send(button.dataset.message);input.focus();}});
messages.addEventListener('scroll',()=>{if(nearBottom())$('latest').hidden=true;},{passive:true});
$('latest').addEventListener('click',()=>scrollLatest());
$('settings-button').addEventListener('click',()=>{cancelNudge();syncSettings();$('settings').showModal();});
document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',()=>scheduleNudge()));
$('theme').addEventListener('change',event=>{data.settings.theme=event.target.value;applyTheme();save();});
$('nudges').addEventListener('change',event=>{data.settings.nudges=event.target.checked;cancelNudge();save();processQueue();});
$('annoyance').addEventListener('change',event=>{data.settings.annoyance=event.target.value;save();});
$('typing-setting').addEventListener('change',event=>{data.settings.typing=event.target.checked;typing(busy);save();});
$('change-name').addEventListener('submit',event=>{
  event.preventDefault();const name=Bobert.extractName($('name-setting').value);
  if(!name){$('name-setting').setCustomValidity('Give Bobert a first name, mate.');$('name-setting').reportValidity();return;}
  cancelAll();data.name=name;data.brain={};data.nudgeCount=0;data.onboardingStarted=true;
  data.outbox=Bobert.onboarding(name);save();syncSettings();$('settings').close();processQueue();toast('Name changed. Same Bobert.');
});
$('name-setting').addEventListener('input',()=> $('name-setting').setCustomValidity(''));
$('clear').addEventListener('click',()=>{$('settings').close();$('clear-dialog').showModal();});
$('cancel-clear').addEventListener('click',()=> $('clear-dialog').close());
$('confirm-clear').addEventListener('click',()=>{
  cancelAll();data.messages=[];data.brain={};data.nudgeCount=0;data.onboardingStarted=false;
  input.value='';resizeInput();renderHistory();$('clear-dialog').close();beginConversation();input.focus();toast('Conversation cleared. Bobert remembers mate.');
});
$('reset').addEventListener('click',()=>{$('settings').close();$('reset-dialog').showModal();});
$('cancel-reset').addEventListener('click',()=> $('reset-dialog').close());
$('confirm-reset').addEventListener('click',()=>{
  cancelAll();clearTimeout(toastTimer);$('toast').hidden=true;
  try{localStorage.removeItem(STORAGE_KEY);}catch{storageFailed=true;}
  data=defaults();input.value='';resizeInput();syncSettings();applyTheme();renderHistory();
  $('reset-dialog').close();beginConversation();input.focus();
});
$('statistics').addEventListener('click',()=>{
  const labels={clist:'Times Bobert has said Clist',mate:'Times Bobert has said mate',sweet:'Times Bobert has said sweet liek',questions:'Questions asked',repeated:'Repeated questions',unsolicited:'Unsolicited messages sent',exits:'Attempts to end the conversation',successfulExits:'Attempts to end the conversation successfully'};
  $('stat-list').replaceChildren();
  for(const [key,label] of Object.entries(labels)) {const row=document.createElement('div');const term=document.createElement('dt');const value=document.createElement('dd');term.textContent=label;value.textContent=data.stats[key];row.append(term,value);$('stat-list').append(row);}
  $('settings').close();$('stats-dialog').showModal();
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
$('install').addEventListener('click',async()=>{
  if(installPrompt){await installPrompt.prompt();installPrompt=null;}
  else $('install-help').textContent=matchMedia('(display-mode: standalone)').matches?'Bobert is already installed. Clist.':'On iPhone: open this site over HTTPS in Safari, tap Share → Add to Home Screen, enable Open as Web App if shown, then tap Add. On Mac: use Safari’s File → Add to Dock, or Chrome’s install option. Offline installation requires HTTPS (or localhost).';
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelNudge();save();}else processQueue();});
window.addEventListener('pagehide',()=>{cancelNudge();clearTimeout(replyTimer);replyTimer=null;busy=false;typing(false);save();});
window.addEventListener('pageshow',event=>{if(event.persisted)processQueue();});
window.visualViewport?.addEventListener('resize',()=>{
  if(matchMedia('(max-width:760px)').matches)document.querySelector('.chat').style.height=window.visualViewport.height+'px';
  else document.querySelector('.chat').style.height='';
  if(document.activeElement===input)scrollLatest(false);
});
renderHistory();scrollLatest(false);beginConversation();
if(storageFailed)toast('Saved history could not be read. Storage may be unavailable in this browser.');
if('serviceWorker' in navigator && window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline setup failed. Bobert still works while this page is open.'));
