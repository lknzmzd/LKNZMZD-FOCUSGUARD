import {isWebsiteLaunch} from './launch.mjs';
import {fresh,hostname,running,remaining,guarding,rejects,account,act,day,nextBoundary} from './core.mjs';

const api=chrome;
const dnr=api.declarativeNetRequest;
const blockedPage=api.runtime.getURL('blocked.html');
const dashboard=api.runtime.getURL('index.html');
let state, previous, installed, badge, edge;
let queue=Promise.resolve();

// One writer, including simultaneous messages from the popup and the dashboard.
function enqueue(msg={type:'read'}) {
  const result=queue.then(()=>sync(msg));
  queue=result.catch(error=>{console.error('FocusGuard update failed',error.message);state=undefined;});
  return result;
}
async function initialize() {
  const [stored,session,rules,heartbeat]=await Promise.all([
    api.storage.local.get(null), api.storage.session.get('sample'), dnr.getSessionRules(), api.alarms.get('pulse')
  ]);
  if(!heartbeat) await api.alarms.create('pulse',{periodInMinutes:0.5});
  api.idle.setDetectionInterval(60);
  state=fresh();
  if(stored.prefs) state.prefs=stored.prefs;
  if(stored.timer) state.timer=stored.timer;
  for(const [k,v] of Object.entries(stored)) if(k.startsWith('day:')) state.days[k.slice(4)]=v;
  previous=session.sample;
  installed=rules.find(r=>r.id===1)?.condition.requestDomains || [];
  edge=undefined;
}
async function rulesAndAlarms(now) {
  const on=guarding(state,now);
  const desired=on?state.prefs.blocked:[];
  if(JSON.stringify(desired)!==JSON.stringify(installed)){
    await dnr.updateSessionRules({removeRuleIds:[1],addRules:desired.length?[{
      id:1,priority:1,action:{type:'block'},
      condition:{requestDomains:desired,resourceTypes:['main_frame']}
    }]:[]});
    installed=desired;
  }
  const schedule=nextBoundary(state.prefs.work,now);
  const next=running(state)?Math.min(now+remaining(state,now),schedule??Infinity):schedule;
  if(edge!==next){
    if(next) await api.alarms.create('edge',{when:next});
    else await api.alarms.clear('edge');
    edge=next;
  }
  const text=running(state)?String(Math.ceil(remaining(state,now)/60000)):(on?'ON':state.timer?'II':'');
  if(badge!==text){
    await api.action.setBadgeBackgroundColor({color:'#6145DC'});
    await api.action.setBadgeText({text});
    badge=text;
  }
}
async function currentTab(){
  try {
    const win=await api.windows.getLastFocused();
    if(!win.focused || win.incognito || win.state==='minimized' || !['normal','popup'].includes(win.type)) return;
    const [tab]=await api.tabs.query({windowId:win.id,active:true});
    if(tab && !tab.incognito && !tab.discarded) return tab;
  } catch { /* No active window during shutdown. */ }
}
async function sync(msg) {
  if(!state) await initialize();
  const now=Date.now();
  // Only the two most recent local days can receive new intervals.
  const before=Object.keys(state.days);
  const tail=before.slice().sort().slice(-2);
  const old=Object.fromEntries(tail.map(k=>[k,JSON.stringify(state.days[k])]));
  const timer=JSON.stringify(state.timer);
  account(state,previous,now);
  let error;
  try { act(state,msg,now); } catch(e) { error=e.message; }
  await rulesAndAlarms(now);
  const [tab,idle]=await Promise.all([currentTab(),api.idle.queryState(60)]);
  let site=hostname(tab?.url,true);
  // Network rules stop new main-frame requests. Also cover an open tab on
  // activation or when a work period begins. Never navigate inactive tabs.
  if(site && rejects(state,site,now) && !tab.pendingUrl) {
    try {
      const current=await api.tabs.get(tab.id);
      if(current.active && current.url===tab.url && !current.pendingUrl){
        await api.tabs.update(tab.id,{url:blockedPage+'#'+encodeURIComponent(site)});
        day(state,now).blocks++;
      }
    } catch { /* A rapid navigation or close can remove the tab. */ }
    site='';
  }
  previous={at:now,site:state.prefs.tracking && idle==='active' && !tab?.pendingUrl ? site:''};
  const changes={};
  if(['duration','classify','work','tracking'].includes(msg.type)) changes.prefs=state.prefs;
  if(timer!==JSON.stringify(state.timer)) changes.timer=state.timer;
  for(const k of Object.keys(state.days)){
    if((!before.includes(k) || k in old) && old[k]!==JSON.stringify(state.days[k])) changes['day:'+k]=state.days[k];
  }
  const removed=before.filter(k=>!(k in state.days)).map(k=>'day:'+k);
  if(removed.length) await api.storage.local.remove(removed);
  if(Object.keys(changes).length) await api.storage.local.set(changes);
  await api.storage.session.set({sample:previous});
  return error?{error}:{state,site};
}
api.runtime.onMessage.addListener((msg,sender,send)=>{
  if(isWebsiteLaunch(msg,sender,api)){
    api.tabs.create({url:dashboard+'#'+msg.page}).then(()=>send({ok:true}),()=>send({ok:false}));
    return true;
  }
  if(sender.id!==api.runtime.id || !sender.url?.startsWith(api.runtime.getURL(''))) return;
  if(msg.type==='open'){
    const hash=['overview','activity','blocklist','schedule','reports','settings'].includes(msg.page)?msg.page:'overview';
    api.tabs.create({url:dashboard+'#'+hash}).then(()=>send({ok:true}),()=>send({error:'Could not open the dashboard.'}));
  } else enqueue(msg).then(send,()=>send({error:'Could not update FocusGuard. Reopen the extension and retry.'}));
  return true;
});
api.alarms.onAlarm.addListener(a=>{if(a.name==='edge') edge=undefined; enqueue();});
api.tabs.onActivated.addListener(()=>enqueue());
api.tabs.onUpdated.addListener((id,change,tab)=>{if(tab.active && (change.url || change.status)) enqueue();});
api.tabs.onRemoved.addListener(()=>enqueue());
api.windows.onFocusChanged.addListener(()=>enqueue());
api.idle.onStateChanged.addListener(()=>enqueue());
api.runtime.onStartup.addListener(()=>enqueue());
api.runtime.onInstalled.addListener(()=>enqueue());
enqueue();
