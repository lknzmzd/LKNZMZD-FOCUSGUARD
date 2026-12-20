import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keyFor,MIN} from '../extension/core.mjs';
function event() {
  const handlers=[];
  return {addListener:fn=>handlers.push(fn),fire:(...args)=>handlers.forEach(fn=>fn(...args))};
}
function storage(){
  const data={};
  return {data,get:async key=>structuredClone(key?{[key]:data[key]}:data),set:async obj=>Object.assign(data,structuredClone(obj)),remove:async keys=>keys.forEach(k=>delete data[k])};
}
function chromeMock(){
  const id='focusguard',origin='chrome-extension://'+id+'/',alarms=new Map();
  const tab={windowId:5,id:1,url:'https://github.com/proj?token=private',active:true};
  const win={focused:true,id:5,type:'normal',state:'normal'};
  const api={
    storage:{session:storage(),local:storage()},
    runtime:{id,getURL:path=>origin+path,onMessage:event(),onInstalled:event(),onStartup:event()},
    windows:{getLastFocused:async()=>win,onFocusChanged:event()},
    idle:{state:'active',setDetectionInterval:n=>assert.equal(n,60),queryState:async()=>api.idle.state,onStateChanged:event()},
    alarms:{get:async k=>alarms.get(k),clear:async k=>alarms.delete(k),create:async(k,v)=>alarms.set(k,v),onAlarm:event()},
    tabs:{query:async()=>[structuredClone(tab)],get:async()=>structuredClone(tab),update:async(id,o)=>Object.assign(tab,o),onActivated:event(),onRemoved:event(),onUpdated:event()},
    declarativeNetRequest:{rules:[],getSessionRules:async()=>api.declarativeNetRequest.rules,updateSessionRules:async r=>{assert.deepEqual(r.removeRuleIds,[1]);api.declarativeNetRequest.rules=structuredClone(r.addRules);}},
    action:{setBadgeText:async ({text})=>{api.badge=text;},setBadgeBackgroundColor:async()=>{}}
  };
  const msg=(type='read',extra={})=>new Promise(resolve=>api.runtime.onMessage.fire({type,...extra},{id,url:origin+'index.html'},r=>resolve(structuredClone(r))));
  return {api,tab,win,alarms,msg};
}
test('service worker integrates alarms, idle events, network rules and storage through mocked Chrome APIs',async t=>{
  const real=Date.now;
  let now=+new Date(2026,6,6,10,0);
  Date.now=()=>now;
  t.after(()=>{Date.now=real;delete globalThis.chrome;});
  let env=chromeMock();
  const load=async e=>{globalThis.chrome=e.api;await import('../extension/worker.mjs?now='+now);await e.msg();};
  await load(env);
  const {tab,win,msg,api,alarms}=env;
  const today=keyFor(now),dnr=api.declarativeNetRequest;
  assert.equal(alarms.get('pulse').periodInMinutes,.5);
  now+=20000;tab.url='https://www.figma.com/file/secret';api.tabs.onUpdated.fire(1,{url:tab.url},tab);
  await msg();now+=15000;win.focused=false;api.windows.onFocusChanged.fire(-1);await msg();
  now+=20000;win.focused=true;api.idle.state='idle';api.idle.onStateChanged.fire('idle');await msg();
  now+=20000;api.idle.state='active';api.idle.onStateChanged.fire('active');
  assert.deepEqual((await msg()).state.days[today].hours[10],{'github.com':20000,'figma.com':15000});
  now+=10000;await msg('tracking',{value:false});
  now+=20000;await msg('tracking',{value:true});
  assert.equal(api.storage.local.data['day:'+today].hours[10]['figma.com'],25000);
  assert.ok(!/private|secret|https:/.test(JSON.stringify([api.storage.session.data,api.storage.local.data])));
  await msg('duration',{minutes:1});
  await Promise.all([msg('start'),msg('classify',{site:'news.example',group:'blocked'})]);
  assert.equal(api.badge,'1');assert.equal(alarms.get('edge').when,now+MIN);
  assert.equal(dnr.rules[0].action.type,'block');
  assert.deepEqual(dnr.rules[0].condition.resourceTypes,['main_frame']);
  assert.ok(dnr.rules[0].condition.requestDomains.includes('news.example'));
  tab.url='https://sports.news.example/story?xyz';api.tabs.onActivated.fire({});
  assert.equal((await msg()).state.days[today].blocks,1);
  assert.equal(tab.url,'chrome-extension://focusguard/blocked.html#sports.news.example');
  await msg('pause');assert.deepEqual(dnr.rules,[]);
  await msg('resume');assert.equal(dnr.rules.length,1);
  now+=MIN;api.alarms.onAlarm.fire({name:'edge'});const finished=(await msg()).state;
  assert.equal(finished.timer,null);assert.equal(finished.days[today].completed,1);
  assert.equal(finished.days[today].focus,MIN);assert.deepEqual(dnr.rules,[]);
  await msg('work',{work:{enabled:true,days:[1],start:'10:00',end:'11:00'}});
  assert.equal(dnr.rules.length,1);
  const saved=api.storage.local;
  env=chromeMock();env.api.storage.local=saved;now+=MIN;
  await load(env);
  assert.equal(env.api.declarativeNetRequest.rules.length,1);
  now=+new Date(2026,6,6,11,0);env.api.alarms.onAlarm.fire({name:'edge'});
  assert.equal((await env.msg()).state.days[today].completed,1);
  assert.equal(env.api.declarativeNetRequest.rules.length,0);
  await env.msg('clear');
  assert.equal(saved.data['day:'+today],undefined);
  assert.equal(saved.data.prefs.work.enabled,true);
});
