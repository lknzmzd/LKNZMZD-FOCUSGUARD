import test from 'node:test';
import assert from 'node:assert/strict';
import {MIN,act,account,advance,category,dates,day,fresh,guarding,hostname,keyFor,matches,nextBoundary,remaining,rejects,report,csv,working} from '../extension/core.mjs';
const monday=+new Date(2026,5,8,9), midnight=+new Date(2026,5,9,0);
const w={days:[1,3],enabled:true,start:'09:00',end:'17:00'};
const message=(s,type,args={},now=monday)=>act(s,{type,...args},now);
test('domain extraction removes paths, ports, fragments, www and trailing dots',()=>{
  assert.equal(hostname('https://WWW.Example.com.:443/p?q=private#x',true),'example.com');
  assert.equal(hostname('www.Example.com/a'),'example.com');
  assert.equal(hostname('bücher.de'),'xn--bcher-kva.de');
  for(const raw of ['','chrome://extensions','file:///abc','data:text/html,test','..','//','https://user:pass@example.org','<svg>','chrome-extension://id/a','foo.com','https://=cmd.example.org']) assert.equal(hostname(raw,true),'');
  for(const input of ['javascript:evil.com','ftp://site.net','123 test.com','x','~x.io','','a..b','<img.com','-f.com',' foo@example.com'])assert.equal(hostname(input),'');
});
test('subdomain boundary applies only to actual descendants',()=>{
  assert.equal(matches('old.reddit.com',['reddit.com']),'reddit.com');
  assert.equal(matches('notreddit.com',['reddit.com']),undefined);
  assert.equal(matches('reddit.com.attacker.test',['reddit.com']),undefined);
});
test('work hours include the start and exclude the end',()=>{
  assert.ok(!working(w,monday-1));assert.ok(working(w,monday));
  assert.ok(!working(w,monday+480*MIN));
  assert.equal(nextBoundary(w,monday),monday+480*MIN);
  assert.equal(nextBoundary(w,monday+480*MIN),monday+2*1440*MIN);
  assert.equal(nextBoundary({...w,enabled:false},monday),null);
});
test('overnight shifts belong to the day they start, including on Sunday',()=>{
  const night={...w,start:'22:00',end:'06:00',days:[1,0]};
  assert.ok(working(night,midnight+2*60*MIN));
  assert.ok(working(night,monday-4*60*MIN));
  assert.ok(!working(night,midnight+6*60*MIN));
  assert.equal(nextBoundary(night,midnight),midnight+6*60*MIN);
});
test('invalid input preserves working rules and timer',()=>{
  const s=fresh();
  for(const work of [{...w,days:[]},{...w,start:'25:00'},{...w,start:'17:00'}])assert.throws(()=>message(s,'work',{work}));
  for(const minutes of [0,181,4.2,NaN])assert.throws(()=>message(s,'duration',{minutes}));
  assert.deepEqual(s,fresh());
});
test('manual focus blocks during unscheduled hours, pausing respects work schedule',()=>{
  const s=fresh();
  assert.ok(!guarding(s,monday));message(s,'start');assert.ok(rejects(s,'www.youtube.com',monday));
  message(s,'pause');assert.ok(!guarding(s,monday));
  message(s,'work',{work:w});assert.ok(guarding(s,monday));
  message(s,'stop');assert.ok(guarding(s,monday));
});
test('timers split across local midnight and finish exactly once after a long gap',()=>{
  const s=fresh(),start=midnight-5*MIN;
  message(s,'start',{},start);advance(s,start+2*MIN);
  assert.equal(remaining(s,start+3*MIN),22*MIN);
  advance(s,midnight+121*MIN);advance(s,midnight+122*MIN);
  assert.equal(s.timer,null);assert.equal(day(s,start).focus,5*MIN);
  assert.equal(day(s,midnight).focus,20*MIN);assert.equal(day(s,midnight).completed,1);
});
test('pause and resume exclude paused time, early stop saves elapsed time',()=>{
  const s=fresh();message(s,'start');message(s,'pause',{},monday+MIN);
  assert.equal(remaining(s,monday+12*MIN),24*MIN);
  message(s,'resume',{},monday+12*MIN);message(s,'stop',{},monday+13*MIN);
  assert.equal(day(s,monday).focus,2*MIN);assert.equal(day(s,monday).completed,0);
});
test('splits active tracking across dates and skips sleep gaps and paused tracking',()=>{
  const s=fresh();
  account(s,{site:'foo.org',at:midnight-15000},midnight+15000);
  account(s,{site:'hidden.example',at:midnight},midnight+240000);
  s.prefs.tracking=false;account(s,{site:'private.com',at:midnight},midnight+15000);
  assert.deepEqual(day(s,midnight-1).hours[23],{'foo.org':15000});
  assert.deepEqual(day(s,midnight).hours[0],{'foo.org':15000});
});
test('classification and CSV reflect user overrides without network activity',()=>{
  const s=fresh();account(s,{site:'github.com',at:monday},monday+30000);
  account(s,{site:'x.com',at:monday+30000},monday+45000);
  const keys=dates(1,monday);
  assert.equal(report(s,keys).score,67);
  message(s,'classify',{site:'https://WWW.GitHub.com/PATH',group:'blocked'});
  assert.equal(report(s,keys).score,0);assert.equal(category(s.prefs,'foo.github.com'),'blocked');
  assert.throws(()=>message(s,'classify',{site:'foo.github.com',group:'productive'}));
  const result=csv(s,keys);
  assert.match(result,/"github.com","distracting","30"/);assert.match(result,/"All sites","","45"/);
  assert.ok(!result.includes('PATH'));
});
test('changing categories, removing and clearing preserve schedule and active timer',()=>{
  const s=fresh();message(s,'classify',{site:'tips.site',group:'blocked'});message(s,'classify',{site:'tips.site',group:'remove'});
  assert.equal(category(s.prefs,'tips.site'),'neutral');message(s,'work',{work:w});message(s,'start');
  advance(s,monday+MIN);message(s,'clear',{},monday+MIN);
  assert.deepEqual(s.days,{});assert.deepEqual(s.prefs.work,w);assert.equal(s.timer.left,24*MIN);
});
test('reports cover local calendar days, with exactly 30 days of retention',()=>{
  const s=fresh();
  for(const key of dates(33,monday)) day(s,+new Date(key+'T12:00:00')).blocks++;
  advance(s,monday);
  assert.equal(Object.keys(s.days).length,30);
  assert.equal(report(s,dates(30,monday)).blocks,30);
  assert.equal(dates(1,monday)[0],keyFor(monday));
});
test('the most specific productive or neutral label wins and blocks take precedence',()=>{
  const s=fresh();
  message(s,'classify',{site:'example.org',group:'neutral'});
  message(s,'classify',{site:'work.example.org',group:'productive'});
  assert.equal(category(s.prefs,'code.work.example.org'),'productive');
  message(s,'classify',{site:'code.work.example.org',group:'neutral'});
  assert.equal(category(s.prefs,'code.work.example.org'),'neutral');
  message(s,'classify',{site:'example.org',group:'blocked'});
  assert.equal(category(s.prefs,'work.example.org'),'blocked');
});
