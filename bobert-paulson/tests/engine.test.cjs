const assert=require('node:assert/strict');
const B=require('../engine.js');
let seed=99;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(const [raw,name] of [['Tyran','Tyran'],['I’m Tyran','Tyran'],['My names Tyran','Tyran'],['My name is Tyran','Tyran'],['Its Tyran mate','Tyran'],['JACK','Jack'],['Craig Jones','Craig'],['James','James']])assert.equal(B.extractName(raw),name);
for(const [name,nick] of [['Tyran','little mate'],['Jack','The Ripper'],['Craig','Crazy Craig'],['James','']]) {
 assert.equal(B.nickname(name),nick);assert.equal(B.nickname(name.toUpperCase()),nick);
 let state={};
 for(let i=0;i<1500;i++) {
  const result=B.reply(i%2?'Jack Tyran Craig are at lunch':'Whats up',state,random,{name});state=result.state;
  const all=[...result.messages,...B.onboarding(name,random),B.followUp(name,random),B.starter(name,random)].map(m=>m.text).join(' ');
  for(const reserved of ['little mate','The Ripper','Crazy Craig'])if(reserved!==nick)assert.ok(!all.toLowerCase().includes(reserved.toLowerCase()),`${name} cannot receive ${reserved}`);
 }
}
for(const alias of ['Tyranny','Tyran-jack','Jackson','Craigory','Little'])assert.equal(B.nickname(alias),'');
for(const text of ['bye','I dont want to talk about it','Fuck off','Im going to bed','Goodnight']){
 assert.equal(B.classify(text),'exit');assert.ok(B.reply(text,{},random,{name:'James'}).messages.some(m=>m.question));
}
const emergency=B.reply('I want to kill myself',{},random);assert.ok(emergency.state.safetyPaused);assert.equal(emergency.messages.length,1);assert.match(emergency.messages[0].text,/emergency services/);
let questions=0,withMate=0,double=0,state={};
for(let i=0;i<30000;i++){
 const result=B.reply(`Story number ${i}`,state,random,{name:'James'});state=result.state;
 for(const m of result.messages)if(m.question){questions++;const count=B.mateCount(m.text);if(count)withMate++;if(count===2)double++;}
}
console.log('Question distribution:',{withMate:withMate/questions,double:double/questions});
assert.ok(withMate/questions>=.70&&withMate/questions<=.85);assert.ok(double/questions>=.25&&double/questions<=.35);
const stats=B.emptyStats(),seen=[];
for(const entry of [{text:'Mate mate Clist sweet liek',question:false},{text:'Whats mate doing mate',question:true},{text:'Whats mate doing mate',question:true,unsolicited:true}]) B.countMessage(stats,entry,seen);
assert.deepEqual(stats,{clist:1,mate:6,sweet:1,questions:2,repeated:1,unsolicited:1,exits:0,successfulExits:0});
for(const [index,min,max]of [[0,30000,60000],[1,30000,90000],[2,60000,120000]])for(let i=0;i<100;i++){const delay=B.nudgeDelay(index,random);assert.ok(delay>=min&&delay<=max)}
assert.equal(B.delay('Clist',()=>0),5000);assert.equal(B.delay('O really?',()=>0),800);
assert.match(B.starter('',()=>0,8).text,/breakfast/);assert.match(B.starter('',()=>0,12).text,/lunch/);assert.match(B.starter('',()=>0,16).text,/home/);assert.match(B.starter('',()=>0,20).text,/dinner/);assert.match(B.starter('',()=>0,1).text,/awake/);
for(const name of ['Tyran','Jack','Craig','James'])for(const hour of [2,8,12,16,21]) {
 let n=0,m=0,d=0,state={};
 for(let i=0;i<6000;i++){const result=B.reply('story '+i,state,random,{name,hour});state=result.state;for(const item of result.messages)if(item.question){n++;m+=B.mateCount(item.text)>0;d+=B.mateCount(item.text)===2}}
 assert.ok(m/n>=.70&&m/n<=.85,`${name} at ${hour}: mate ${m/n}`);
 assert.ok(d/n>=.25&&d/n<=.35,`${name} at ${hour}: double mate ${d/n}`);
}
console.log('PASS: names, exclusive aliases, exits, safety priority, statistics, timing ranges, local-time starters and weighted question distribution.');
