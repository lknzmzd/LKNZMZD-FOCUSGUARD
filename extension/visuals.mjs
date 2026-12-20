import {icon,mark} from './icons.mjs';
import {MIN,dates,report} from './core.mjs';
export const labels={productive:'Productive',neutral:'Neutral',blocked:'Distracting'};
const colors={productive:'#7356eb',neutral:'#c9c1fa',blocked:'#ff9c6e'};
export const escape=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
export function lengthText(ms){
  const m=Math.floor(ms/MIN);
  if(!m) return ms>0?Math.max(1,Math.floor(ms/1000))+'s':'0m';
  return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m';
}
export const shortDate=(date,opts={month:'short',day:'numeric'})=>new Date(date+'T12:00:00').toLocaleDateString('en-US',opts);
export function selector(n,role='range'){
  return `<label class="picker"><select aria-label="${role==='chart'?'Chart period':'Report period'}" data-input="${role}">${[1,7,30].map(k=>`<option value="${k}" ${k===n?'selected':''}>${k===1?'Today':'Last '+k+' days'}</option>`).join('')}</select>${icon('down',15)}</label>`;
}
function spark(arr,key,color){
  const nums=arr.map(bin=>bin[key]);
  const min=Math.min(...nums), max=Math.max(...nums);
  if(!max) return '';
  const pts=nums.map((v,i)=>[i*92/(nums.length-1),33-(v-min)/(max-min||1)*28]);
  let d='M'+pts[0].join(',');
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i],prev=pts[i-1];
    d+=' C'+(x-4)+','+prev[1]+' '+(x-4)+','+y+' '+x+','+y;
  }
  return `<svg class="spark" viewBox="-2 0 96 41" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fill-${key}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity=".24"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs><path d="${d} L92 41 H0Z" fill="url(#fill-${key})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
export function stats(s,r,overview=false) {
  const trend=overview?report(s,dates(14,Date.now())).daily:r.daily;
  return `<div class="stats">${[
    ['clock','Active time','total',lengthText(r.total),'#8056ef','Time in the active Chrome tab while your device was in use.'],
    ['target','Focus time','focus',lengthText(r.focus),'#12b491','Time on the focus timer, including time away from Chrome. Pauses are excluded.'],
    ['shield','Blocked visits','blocks',r.blocks,'#ff8b56','How often FocusGuard showed its block screen in the active tab.'],
    ['trend','Productivity','score',r.score===null?'—':r.score+'%','#4f83ef','The percentage of active time spent on sites marked Productive. Edit categories in Website activity.']
  ].map(([ic,text,k,value,col,tip])=>`<button class="card stat" data-action="metric" data-description="${tip}" data-heading="${text}" style="--accent:${col}">
    <span class="stat-title"><i>${icon(ic,19)}</i>${text}</span>
    <span class="stat-main"><strong>${value}</strong>${k==='score'?`<svg viewBox="0 0 40 40" class="ring" aria-hidden="true"><circle cx="20" cy="20" r="16" stroke="#e9f0fe"/><circle cx="20" cy="20" r="16" transform="rotate(-90 20 20)" pathLength="100" stroke-dasharray="${r.score??0} 100" stroke="${col}" stroke-linecap="round"/></svg>`:trend.length>1?spark(trend,k,col):''}</span>
    </button>`).join('')}</div>`;
}
export const legend=()=>`<div class="legend">${Object.entries(labels).map(([k,l])=>`<span><b style="background:${colors[k]}"></b>${l}</span>`).join('')}</div>`;
export function empty(title,msg){ return `<div class="empty">${icon('activity',29)}<strong>${title}</strong><p>${msg}</p></div>`; }
function hourName(h){return ((h+11)%12+1)+(h<12?' AM':' PM');}
export function chart(r,control='') {
  const day=r.daily.length===1;
  let bins=r.daily,caption=day?'Hourly activity':'Daily activity';
  if(day){
    const first=r.hours.findIndex(b=>b.total),last=r.hours.findLastIndex(b=>b.total);
    const start=Math.min(11,Math.max(0,Math.min(first,Math.max(0,last-12))));
    bins=r.hours.slice(start,Math.max(last+1,start+13)).map((row,i)=>({...row,label:hourName(i+start)}));
  }
  const max=Math.max(...bins.map(b=>b.total))/MIN;
  const tick=day?15:Math.max(15,Math.ceil(max/240)*60), ceiling=tick*4;
  const y=v=>v<60 || day?v+'m':v/60+'h';
  const skip=bins.length<=8?1:bins.length<=14?2:bins.length<25?4:5;
  return `<section class="card chart">
  <div class="section-head"><h2>${caption}</h2>${control}</div>
  ${legend()}
  ${!r.total?empty('No activity yet','Active website time will appear here.'):`<div class="plot">
    ${[0,1,2,3,4].map(v=>`<div class="gridline" style="bottom:${v*25}%"><span>${y(v*tick)}</span></div>`).join('')}
    <div class="columns" style="--n:${bins.length}">${bins.map((bin,i)=>{
    const label=day?bin.label:shortDate(bin.date,bins.length===7?{weekday:'short'}:{month:'short',day:'numeric'});
    const tip=[day?label:shortDate(bin.date),...Object.keys(labels).map(k=>labels[k]+' · '+lengthText(bin[k]))];
    return `<div class="bar" tabindex="0" aria-label="${tip.join(', ')}">
      <div class="stack" style="height:${bin.total?Math.max(.7,Math.min(100,100*bin.total/(ceiling*MIN))):0}%">${Object.keys(labels).map(k=>`<i style="flex:${bin[k]};background:${colors[k]}"></i>`).join('')}</div>
      ${i%skip===0?`<span class="xlabel">${label}</span>`:''}
      <div class="tip ${i<3?'first':i>=bins.length-3?'last':''}"><strong>${tip[0]}</strong>${tip.slice(1).map(l=>`<span>${l}</span>`).join('')}</div>
      </div>`;
    }).join('')}</div>
    </div>`}
  </section>`;
}
export function topSites(r){
  return `<section class="card top"><div class="section-head"><h2>Top websites</h2><button class="link" data-action="goto" data-page="activity">View all ${icon('right',16)}</button></div>
    <div class="leaders">${r.sites.slice(0,5).map(({name,ms,group})=>`<button class="leader" data-action="edit-site" data-site="${escape(name)}" ${name==='(other)'?'disabled':''}>
      ${mark(name)}<span class="domain">${escape(name)}</span><i><b style="width:${100*ms/r.sites[0].ms}%;background:${colors[group]}"></b></i><strong>${lengthText(ms)}</strong></button>`).join('')||empty('No websites yet','Visit a website with tracking on to start.')}</div>
  </section>`;
}
