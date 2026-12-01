/* Local rules only. Bobert has no model, network connection, or useful qualifications. */
(function (root) {
  'use strict';
  const nicknames = Object.freeze({tyran:'little mate',jack:'The Ripper',craig:'Crazy Craig'});
  const vocabulary = ['Clist','Clist mate','Clist liek','Oh mate','O mate','O really?','O really mate?','O how come?','O how come mate','How come mate','sweet liek','Cheers liek','Sweet mate','Okay liek','Ahh okay','Ahh okay mate','O right','Yeah','Yeah mate','Yeah fair','O is it','Fucks liek','What you mean','Wym','O','Really?','Why mate','How so mate','And then mate','O okay sweet','Thats insane mate','Mashallah','Mate','Mate mate'];
  const starters = ['Howzit mate','Howzit liek','O morning mate','Wheres mate','Whats mate doing','Whats mate doing today mate','Hows mate today','Whats mate doing for lunch mate','What times mate in mate','Coffee mate?','Did mate go gym','Whats mate doing tonight','What times mate back','Did mate bring lunch','Whats mate having for dinner','Hows things mate','O there he is','Mate had coffee yet?','Whats mate up to liek','Did mate sleep well mate','What time did mate wake up','Hows my mate doing','Whats mate saying','Mate busy mate?','Is mate hungry mate','Whats mate eating','Mate coming for coffee?','What times mate going home','Did mate have breakfast','What times mate going gym','Is mate working today mate','Mate got plans tonight?','Whats mate doing this weekend','O wheres mate gone','Mate finished yet?','Is mate still there mate','What did mate have for lunch','Mate having another coffee?'];
  const timeBanks = [
    ['Why is mate still awake mate','What time is mate going to bed','Still awake?'],
    ['Did mate have breakfast','Mate had coffee yet?','Did mate sleep well mate','What time did mate wake up','What times mate in mate'],
    ['Whats mate doing for lunch mate','Did mate bring lunch','Coffee mate?','Whats mate doing'],
    ['What times mate going home','Mate finished yet?','What times mate going gym','Whats mate having for dinner'],
    ['Whats mate having for dinner','Mate got plans tomorrow?','What time is mate going to bed mate','Whats mate doing tonight']
  ];
  const pick = (items, random) => items[Math.min(items.length-1,Math.floor(random()*items.length))];
  const mateCount = text => (text.match(/\bmate\b/gi)||[]).length;
  const isQuestion = text => /\?|^(?:o )?(?:whats|what |what times|wheres|whos|hows|how |why|did |is |and then|really|wym|coffee|still awake)|^mate (?:had|busy|coming|got|finished|having|alive)|^sorry whos/i.test(text);
  const message = (text, question = isQuestion(text)) => ({text,question});
  function extractName(text) {
    let value = String(text || '').trim().replace(/[’‘]/g,"'");
    value = value.replace(/^(?:i\s*(?:am|'?m)|my\s+name\s*(?:is|'?s)|it\s*(?:is|'?s)|call me)\s+/i,'');
    const match = value.match(/^([\p{L}][\p{L}'-]{0,39})(?=\s|[,.!?]|$)/u);
    if (!match) return '';
    const name = match[1];
    return name[0].toUpperCase()+name.slice(1).toLowerCase();
  }
  function nickname(name) { return nicknames[String(name).toLowerCase()] || ''; }
  function personal(text,name,random) {
    if (!name || !/\bmate\b/i.test(text) || random() >= .12) return text;
    return text.replace(/\bmate\b/i, nickname(name) && random()<.6 ? nickname(name) : name);
  }
  function starter(name='',random=Math.random,hour=new Date().getHours()) {
    const band = hour<5 || hour>=23 ? 0 : hour<11 ? 1 : hour<14 ? 2 : hour<18 ? 3 : 4;
    // A quarter of the time, lunch remains an option at any hour.
    const text = pick(random()<.75 ? timeBanks[band] : starters,random);
    return message(personal(text,name,random));
  }
  const questionPools = [
    ['O really?','O really?','O how come?','O how come?','How so?','What you mean','And then?'],
    ['O really mate?','O how come mate','How come mate','Why mate','How so mate','And then mate','What you mean mate','Whats mate saying','Coffee mate?'],
    ['Whats mate doing mate','Hows mate today mate','What times mate in mate','Is mate having lunch mate','What times mate back mate','Whats mate saying mate','Mate having coffee mate?']
  ];
  function question(name,random,hour=new Date().getHours()) {
    const roll=random();
    // Balance the different time banks so doubles stay near 30% overall.
    const doubleWeight=hour<11 || hour>=23 ? .34 : hour>=14 && hour<18 ? .43 : .39;
    return message(personal(pick(questionPools[roll<.2?0:roll<1-doubleWeight?1:2],random),name,random),true);
  }
  function classify(text) {
    if (/\b(?:kill myself|end my life|suicide|overdose|hurt myself|kill someone)\b|\b(?:can't|cannot) breathe\b|\b(?:immediate danger|having a heart attack)\b/i.test(text)) return 'emergency';
    if (/\b(bye|goodbye|goodnight|farewell|cya|ttyl)\b|\b(gotta|have to|need to|must) (go|leave|sleep)\b|\b(see you|talk later|going to bed|off to bed|stop (talking|replying)|leave me alone|fuck off|dont want to talk|don't want to talk|end (this|the) (chat|conversation))\b/i.test(text)) return 'exit';
    if (/\b(already told you|annoying|stupid|idiot|useless|boring|shut up|hate you|repeating|repeat)\b/i.test(text)) return 'annoyed';
    if (/\b(sad|tired|exhausted|bad|awful|lost|fired|long day|broke|failed|upset)\b/i.test(text)) return 'trouble';
    if (/\b(happy|great|won|amazing|excited|promotion|love|good news)\b/i.test(text)) return 'news';
    if (/\b(hello|hi|hey|morning|bobert)\b/i.test(text)) return 'greeting';
    if (/^(yes|no|okay|ok|fine|sure|thanks)[.! ]*$/i.test(text.trim())) return 'short';
    if (isQuestion(text)) return 'question';
    return 'default';
  }
  function onboarding(name,random=Math.random,hour) {
    return [message(nickname(name) ? `O ${nickname(name)}` : `O ${name} mate`,false),message('sweet liek',false),starter(name,random,hour)];
  }
  function reply(text,state={},random=Math.random,options={}) {
    const name=options.name||'', level=options.annoyance||'normal';
    const kind=classify(text);
    const next={...state,turns:(state.turns||0)+1,lastInput:text.trim().toLowerCase(),lastKind:kind,exitAttempts:(state.exitAttempts||0)+(kind==='exit'?1:0),safetyPaused:kind==='emergency'};
    if (kind==='emergency') return {messages:[message("If you're in immediate danger, contact local emergency services now. Please reach out to someone you trust nearby.",false)],state:next};
    const ignored = random() < (level==='high'?.26:level==='low'?.07:.15);
    let response;
    if (kind==='exit') response = /goodnight/i.test(text) ? message('Coffee tomorrow mate?',true) : question(name,random,options.hour);
    else if (/already told you/i.test(text)) response=message('O what you mean mate',true);
    else if (ignored || kind==='greeting') response=starter(name,random,options.hour);
    else if (text.trim().toLowerCase()===state.lastInput && state.lastQuestion && random()<.5) response=message(state.lastQuestion,true);
    else if (random()<.58) response=question(name,random,options.hour);
    else {
      const weighted=['Clist','Clist','Clist','Clist','sweet liek','sweet liek','sweet liek',...vocabulary.filter(v=>!isQuestion(v))];
      if(kind==='trouble') weighted.push('Clist mate','Clist mate');
      if(kind==='news') weighted.push('Thats insane mate','Mashallah');
      response=message(pick(weighted,random),false);
    }
    const messages=[response];
    if(random()<(level==='high'?.5:level==='low'?.12:.28)) {
      messages.push(random()<.5?message('Clist',false):question(name,random,options.hour));
      if(random()<.3) messages.push(starter(name,random,options.hour));
    }
    const lastQuestion=messages.filter(m=>m.question).at(-1);
    if(lastQuestion) next.lastQuestion=lastQuestion.text;
    next.lastReply=messages.at(-1).text;
    return {text:messages[0].text,messages,state:next};
  }
  function followUp(name='',random=Math.random) {
    const nick=nickname(name);
    const bank=['Wheres mate gone','Mate?','O mate','Mate mate','Is mate there mate','Whats mate doing','O really?','Clist','Coffee?','Mate busy?','Whats mate saying mate','O wheres mate','Mate gone quiet','O okay mate','Sweet liek','Mate alive?'];
    return message(nick && random()<.25 ? pick([`Wheres ${nick}`,`${nick}?`,`Whats ${nick} doing mate`],random) : pick(bank,random));
  }
  function delay(text,random=Math.random) { return /^(O|Yeah|Clist|Mate)$/i.test(text) && random()<.15 ? 5000+random()*3000 : 800+random()*2200; }
  function nudgeDelay(count,random=Math.random) { const ranges=[[30000,60000],[30000,90000],[60000,120000]];const [min,max]=ranges[Math.min(count,2)];return min+random()*(max-min); }
  function emptyStats() { return {clist:0,mate:0,sweet:0,questions:0,repeated:0,unsolicited:0,exits:0,successfulExits:0}; }
  function countMessage(stats,entry,seen) {
    stats.clist+=(entry.text.match(/\bclist\b/gi)||[]).length;
    stats.mate+=mateCount(entry.text);
    stats.sweet+=(entry.text.match(/\bsweet liek\b/gi)||[]).length;
    if(entry.question) { const key=entry.text.toLowerCase().replace(/[?!.]/g,'').trim();stats.questions++;if(seen.includes(key))stats.repeated++;else seen.push(key); }
    if(entry.unsolicited)stats.unsolicited++;
    stats.successfulExits=0;
  }
  const api={vocabulary,starters,extractName,nickname,mateCount,isQuestion,starter,onboarding,classify,reply,followUp,delay,nudgeDelay,emptyStats,countMessage};
  root.Bobert=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
