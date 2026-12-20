// FocusGuard's clock, schedule, classification and reports. All dates are local.
export const MIN = 60000;
export const pad = n => String(n).padStart(2, '0');
export const keyFor = t => {
  const d = new Date(t);
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
};
export function dates(count, now) {
  const d = new Date(now);
  return Array.from({length:count}, (_,i) => keyFor(new Date(d.getFullYear(),d.getMonth(),d.getDate()+1-count+i,12)));
}
export function fresh() {
  return {
    prefs:{tracking:true,minutes:25,
      work:{enabled:false,start:'09:00',end:'17:00',days:[1,2,3,4,5]},
      blocked:['instagram.com','reddit.com','tiktok.com','x.com','youtube.com'],
      productive:['docs.google.com','figma.com','github.com','notion.so','stackoverflow.com'],
      neutral:[]},
    timer:null,days:{}
  };
}
export function hostname(input, requireURL=false) {
  if(typeof input !== 'string') return '';
  const raw = input.trim();
  if(!raw || /[\s\\]/.test(raw)) return '';
  try {
    if(!requireURL && /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) return '';
    const url = new URL(requireURL || /^https?:\/\//i.test(raw) ? raw : 'https://'+raw);
    if(!['http:','https:'].includes(url.protocol) || url.username || url.password) return '';
    const name=url.hostname.replace(/\.$/,'').replace(/^www\./,'');
    if(name.length>253 || (!name.includes('.') && name!=='localhost')) return '';
    return name.split('.').every(p=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p)) ? name : '';
  } catch { return ''; }
}
export const matches = (site,list) => list.find(d=>site===d || site.endsWith('.'+d));
export function category(prefs,site) {
  if(matches(site,prefs.blocked)) return 'blocked';
  // A narrower work-site label overrides a broader neutral label and vice versa.
  const longest=list=>list.reduce((n,d)=>site===d || site.endsWith('.'+d)?Math.max(n,d.length):n,0);
  return longest(prefs.productive)>longest(prefs.neutral)?'productive':'neutral';
}
function timeOfDay(t) { return Number(t.slice(0,2))*60 + Number(t.slice(3)); }
export function working(w,now) {
  if(!w.enabled) return false;
  const d = new Date(now), day=d.getDay(), minute=d.getHours()*60+d.getMinutes();
  const start=timeOfDay(w.start), end=timeOfDay(w.end);
  if(start<end) return w.days.includes(day) && minute>=start && minute<end;
  return (w.days.includes(day) && minute>=start) || (w.days.includes((day+6)%7) && minute<end);
}
export function nextBoundary(w, now) {
  if(!w.enabled) return null;
  const d = new Date(now);
  const a=timeOfDay(w.start), b=timeOfDay(w.end);
  let upcoming=Infinity;
  for(let offset=-1;offset<=7;offset++){
    if(!w.days.includes((d.getDay()+offset+7)%7)) continue;
    for(const minute of [a,b+(b<a?1440:0)]){
      const t=+new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset,0,minute);
      if(t>now) upcoming=Math.min(upcoming,t);
    }
  }
  return Number.isFinite(upcoming)?upcoming:null;
}
export const running = s => s.timer?.since != null;
export const remaining = (s,now) => s.timer ? Math.max(0,s.timer.left - (running(s)?Math.max(0,now-s.timer.since):0)) : s.prefs.minutes*MIN;
export const guarding = (s,now) => (running(s) && remaining(s,now)>0) || working(s.prefs.work,now);
export const rejects = (s,site,now) => guarding(s,now) && !!matches(site,s.prefs.blocked);
export function day(s,t) {
  return s.days[keyFor(t)] ??= {hours:{},focus:0,completed:0,blocks:0};
}
// Split at clock boundaries, including repeated or missing hours on DST days.
function split(s,start,end,credit) {
  while(start<end){
    const d = new Date(start);
    const stop=Math.min(end,start+3600000-(d.getMinutes()*60000+d.getSeconds()*1000+d.getMilliseconds()));
    credit(day(s,start),d.getHours(),stop-start);
    start=stop;
  }
}
export function account(s,previous,now) {
  // A missed heartbeat is more likely to be sleep than active browsing.
  if(!previous?.site || !s.prefs.tracking || now-previous.at>90000 || previous.at>=now) return;
  split(s,previous.at,now,(d,h,ms)=>{
    const row=d.hours[h]??={};
    const name=Object.keys(row).length>=50 && !row[previous.site] ? '(other)' : previous.site;
    row[name]=(row[name]||0)+ms;
  });
}
export function advance(s,now) {
  if(running(s)){
    const start=s.timer.since, end=Math.min(now,start+s.timer.left);
    if(end>start){
      split(s,start,end,(d,h,ms)=>d.focus+=ms);
      s.timer.left-=end-start;
      s.timer.since=end;
      if(s.timer.left===0){
        day(s,end-1).completed++;
        s.timer=null;
      }
    } else if(now<start) s.timer.since=now;
  }
  const first=dates(30,now)[0],today=keyFor(now);
  for(const k of Object.keys(s.days)) if(k<first || k>today) delete s.days[k];
}
function ensure(ok,message) { if(!ok) throw new Error(message); }
export function act(s,msg,now) {
  advance(s,now);
  const p=s.prefs;
  switch(msg.type) {
    case 'read': break;
    case 'duration':
      ensure(!s.timer,'Finish the current session first.');
      ensure(Number.isInteger(msg.minutes) && msg.minutes>=1 && msg.minutes<=180,'Choose 1 to 180 minutes.');
      p.minutes=msg.minutes; break;
    case 'start':
      ensure(!s.timer,'A session is already open.');
      s.timer={left:p.minutes*MIN,since:now}; break;
    case 'pause':
      if(running(s)) s.timer.since=null; break;
    case 'resume':
      if(s.timer && !running(s)) s.timer.since=now; break;
    case 'stop': s.timer=null; break;
    case 'tracking': p.tracking=!!msg.value; break;
    case 'work': {
      const w=msg.work;
      ensure(w && [w.start,w.end].every(v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) && w.start!==w.end,'Choose different start and end times.');
      ensure(Array.isArray(w.days) && w.days.length && w.days.every(x=>Number.isInteger(x)&&x>=0&&x<7),'Select at least one day.');
      p.work={enabled:!!w.enabled,start:w.start,end:w.end,days:[...new Set(w.days)]};
      break;
    }
    case 'classify': {
      const name=hostname(msg.site),group=msg.group;
      ensure(name,'Enter a domain such as example.com.');
      const groups=['blocked','productive','neutral'];
      ensure(groups.includes(group) || group==='remove','Unknown category.');
      const parent=p.blocked.find(d=>d!==name && name.endsWith('.'+d));
      ensure(!parent || group==='remove','Already covered by '+parent+'. Remove that block first.');
      if(group!=='remove') ensure(p[group].includes(name)||p[group].length<250,'Each list can hold up to 250 sites.');
      for(const k of groups) p[k]=p[k].filter(x=>x!==name);
      if(group==='blocked') p.blocked=p.blocked.filter(d=>!d.endsWith('.'+name));
      if(group!=='remove') p[group]=[...p[group],name].sort();
      break;
    }
    case 'clear': s.days={}; break;
    default: throw new Error('Unsupported request.');
  }
}
export const emptyBin=()=>({productive:0,neutral:0,blocked:0,total:0});
export function report(s,keys) {
  const categories=new Map();
  const totals={...emptyBin(),blocks:0,completed:0,focus:0}, sites=new Map();
  const hours=Array.from({length:24},emptyBin), daily=[];
  for(const date of keys){
    const d=s.days[date] || {hours:{},blocks:0,completed:0,focus:0};
    const bin={...emptyBin(),date,blocks:d.blocks,completed:d.completed,focus:d.focus};
    for(const k of ['blocks','completed','focus']) totals[k]+=bin[k];
    for(const [h,row] of Object.entries(d.hours)) for(const [name,ms] of Object.entries(row)){
      if(!categories.has(name)) categories.set(name,category(s.prefs,name));
      const group=categories.get(name);
      for(const r of [bin,hours[h],totals]) {r[group]+=ms;r.total+=ms;}
      sites.set(name,(sites.get(name)||0)+ms);
    }
    daily.push(bin);
  }
  return {...totals,score:totals.total?Math.round(totals.productive/totals.total*100):null,
    daily,hours,sites:[...sites].sort((a,b)=>b[1]-a[1]).map(([name,ms])=>({name,ms,group:categories.get(name)}))};
}
export function csv(s,keys) {
  const lines=[['Date','Website','Category','Active seconds','Daily focus seconds','Completed sessions','Blocked visits']];
  for(const date of keys){
    const r=report(s,[date]);
    lines.push([date,'All sites','',Math.round(r.total/1000),Math.round(r.focus/1000),r.completed,r.blocks]);
    for(const site of r.sites) lines.push([date,site.name,site.group==='blocked'?'distracting':site.group,Math.round(site.ms/1000),'','','']);
  }
  return lines.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
