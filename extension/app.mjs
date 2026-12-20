import {pad,MIN,dates,hostname,category,report,running,remaining,guarding,working,nextBoundary,csv,matches} from './core.mjs';
import {send,demo} from './transport.mjs';
import {icon,mark} from './icons.mjs';
import {mountScene} from './scene.mjs';
import {labels,escape as esc,lengthText,shortDate,selector,stats,chart,topSites,empty} from './visuals.mjs';

const $=q=>document.querySelector(q);
const app=$('#app'),modal=$('#dialog');
const popup=document.body.classList.contains('popup'),wall=document.body.classList.contains('blocked');
const pages={overview:'Overview',activity:'Website activity',blocklist:'Blocklist',schedule:'Schedule',reports:'Reports',settings:'Settings'};
const path=()=>Object.hasOwn(pages,location.hash.slice(1))?location.hash.slice(1):'overview';
const logo=`<div class="brand"><img width="40" height="40" src="assets/logo.svg" alt=""><div>FocusGuard<small>LKNZMZD</small></div></div>`;
const landscape='<canvas class="landscape" aria-hidden="true"></canvas>';
const field=(key,value)=>`data-${key}="${esc(value)}"`;
let state,current='',range=1,period=1,query='',toastTimer,showCount=50,request=0,stale=false,workEdited=false;
function notice(message){
  const el=$('#toast');el.textContent=message;el.classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3200);
}
function warn(msg) {
  if(modal.open) $('#err').textContent=msg;
  else if(state) notice(msg);
  else app.innerHTML=`<div class="empty"><p>${esc(msg)}</p><button class="btn" data-action="reload">Retry</button></div>`;
}
async function update(msg={type:'read'},feedback=''){
  const id=++request;
  try {
    const result=await send(msg);
    if(id!==request) return;
    if(!result || result.error) return warn(result?.error||'Could not open FocusGuard.');
    state=result.state;current=result.site;stale=false;
    if(modal.open) modal.close();
    if(msg.type==='work') workEdited=false;
    render();if(feedback) notice(feedback);
  } catch(e){warn(demo?e.message:'Could not connect. Reload the extension and try again.');}
}
function dialog(title,body) {
  modal.innerHTML=`<div class="section-head"><h2 id="modal-heading">${title}</h2><button class="plain" data-action="close" aria-label="Close">${icon('close')}</button></div>${body}<div role="alert" id="err"></div>`;
  modal.showModal();
  modal.querySelector('[autofocus]')?.focus();
}
function go(page) {
  if(popup||wall) return send({type:'open',page}).then(()=>{if(popup) window.close();});
  if(page===path()) render(); else location.hash=page;
}
function nav(k){
  return `<a href="#${k}" ${path()===k?'aria-current="page"':''}>${icon(k)}${pages[k]}${k==='blocklist'?`<span class="count">${state.prefs.blocked.length}</span>`:''}</a>`;
}
function sidebar(){
  return `<button class="scrim" data-action="menu" aria-label="Close navigation"></button>
  <aside>${logo}<nav>${Object.keys(pages).slice(0,5).map(nav).join('')}</nav>
  <div class="bottom">
  ${demo?`<button class="preview" data-action="demo">${icon('info',17)} Demo mode</button>`:''}
  <nav>${nav('settings')}</nav>
  <button data-action="privacy" class="privacy">${icon('lock',16)} Stored locally</button>
  </div></aside>`;
}
function tracking(){
  return `<button class="track ${state.prefs.tracking?'':'off'}" data-action="tracking" title="${state.prefs.tracking?'Pause':'Resume'} website tracking"><i></i>${state.prefs.tracking?'Tracking on':'Tracking paused'}${icon('down',15)}</button>`;
}
function header(){
  const today=new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',year:'numeric'});
  return `<header><button class="mobile plain" data-action="menu" aria-label="Navigation">${icon('menu',24)}</button><h1>${pages[path()]}</h1>
   <div class="date">${icon('schedule',17)}${today}</div>${tracking()}</header>`;
}
function clock(){
  const n=Math.ceil(remaining(state,Date.now())/1000);
  return pad(Math.floor(n/60))+':'+pad(n%60);
}
function hero(){
  const run=running(state),paused=state.timer&&!run;
  const label=run?'Pause':paused?'Resume':'Start focus';
  return `<section class="hero">${landscape}<div class="hero-content">
    <h2>${icon('timer',22)} ${run?'In focus':paused?'Session paused':'Focus session'}</h2>
    <div class="time" data-clock>${clock()}</div>
    <div class="actions"><button class="btn start" data-action="${run?'pause':paused?'resume':'start'}">${icon(run?'pause':'play',16)}${label}</button>
    ${state.timer?`<button class="btn secondary" data-action="end">${icon('stop',14)} End</button>`:`<button class="btn secondary" data-action="duration">${state.prefs.minutes} min ${icon('down',17)}</button>`}</div>
    </div>${state.timer?`<div class="progress"><b style="width:${100*(1-remaining(state,Date.now())/(state.prefs.minutes*MIN))}%"></b></div>`:''}</section>`;
}
function overview(){
  const r=report(state,dates(1,Date.now()));
  return hero()+stats(state,r,true)+`<div class="charts">${chart(period===1?r:report(state,dates(period,Date.now())),selector(period,'chart'))}${topSites(r)}</div>`;
}
function activityRows(){
  const r=report(state,dates(range,Date.now())),list=r.sites.filter(x=>x.name.includes(query.toLowerCase().trim()));
  return list.slice(0,showCount).map(({name,ms,group})=>`<div class="row sites"><div class="row-title">${mark(name)}<span class="domain">${esc(name)}</span></div>
    <span class="tag ${group}">${labels[group]}</span><strong>${lengthText(ms)}</strong>
    <button class="link" data-action="edit-site" ${field('site',name)} ${name==='(other)'?'disabled':''} aria-label="Edit ${esc(name)}">Edit</button></div>`).join('')+(showCount<list.length?'<button class="link more" data-action="more">Show more</button>':'') || empty(query?'No matches':'No activity yet',query?'Try another domain.':'Website time appears here when tracking is on.');
}
function activity(){
  return `<section class="card panel"><div class="section-head"><h2>Time by website</h2>${selector(range)}</div>
  <p>Mark your work sites as productive. Distracting sites go on your blocklist. Changes apply to past reports too.</p>
  <label class="search">${icon('search',18)}<input type="search" data-input="query" placeholder="Search websites" aria-label="Search websites" value="${esc(query)}"></label>
  <div class="row sites columns-title"><span>Website</span><span>Category</span><span>Time</span></div>
  <div id="rows">${activityRows()}</div></section>`;
}
function list(){
  const a=state.prefs.blocked;
  return `<section class="card panel"><div class="section-head"><h2>Distracting websites</h2><span class="tag ${guarding(state,Date.now())?'productive':'neutral'}" data-guard>${guarding(state,Date.now())?'Blocking now':'Standby'}</span></div>
   <p>These sites and their subdomains are blocked during focus sessions and scheduled work hours. Adding a site during a block can replace its active tab.</p>
   <form id="add" class="inline"><input name="site" placeholder="example.com" aria-label="Website to block" required maxlength="500" autocomplete="off"><button class="btn">${icon('plus',17)} Add site</button></form>
   ${a.map(name=>`<div class="row"><div class="row-title">${mark(name)}<span class="domain">${esc(name)}</span></div><button class="plain" aria-label="Remove ${esc(name)}" title="Remove site" data-action="remove" ${field('site',name)}>${icon('trash',18)}</button></div>`).join('')||empty('Blocklist is empty','Add a domain to protect your next focus session.')}
   </section><div class="actions"><button class="btn secondary" data-action="test">Check a website</button><button class="link" data-action="goto" data-page="schedule">Work schedule ${icon('right',16)}</button></div>`;
}
function schedule(){
  const w=state.prefs.work,now=Date.now(),next=nextBoundary(w,now);
  const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return `<form class="card panel" id="schedule"><div class="section-head"><h2>Work hours</h2><label class="switch"><input type="checkbox" name="enabled" aria-label="Enable schedule" ${w.enabled?'checked':''}><i></i></label></div>
  <p>Automatically block distracting websites during these hours, even when your focus timer is paused.</p>
  <fieldset><legend>Working days</legend><div class="week">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="day" value="${d}" ${w.days.includes(d)?'checked':''}><span>${days[d]}</span></label>`).join('')}</div></fieldset>
  <div class="times"><label>From<input type="time" name="start" value="${w.start}" required></label><label>To<input type="time" name="end" value="${w.end}" required></label></div>
  <p>Local time (${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}). An earlier end time means the shift ends the next day.</p>
  <button class="btn">Save schedule</button>
  </form><div class="card panel"><div class="row-title">${icon('schedule')}<h2>${w.enabled?(working(w,now)?'Work hours active':'Outside work hours'):'Schedule off'}</h2></div>
  <p>${next?'Next change on '+new Date(next).toLocaleString('en-US',{weekday:'long',hour:'numeric',minute:'2-digit'})+'.':'Turn on the switch and save to start automatic blocking.'}</p>
  <button class="link" data-action="goto" data-page="blocklist">Manage ${state.prefs.blocked.length} sites ${icon('right',16)}</button></div>`;
}
function reports(){
  const keys=dates(range,Date.now()),r=report(state,keys);
  return `<div class="section-head report-head"><div class="actions">${selector(range)}<span class="muted">${shortDate(keys[0])}${keys.length>1?' – '+shortDate(keys.at(-1)):''}</span></div>
  <button class="btn" data-action="export">${icon('download',17)} Export CSV</button></div>${stats(state,r)}
  ${chart(r)}<section class="card panel"><div class="section-head"><h2>Daily summary</h2><span class="muted">${r.completed} completed session${r.completed===1?'':'s'}</span></div>
  <div class="table-wrap"><table><thead><tr><th>Date</th><th>Active</th><th>Productive</th><th>Distracting</th><th>Focus</th><th>Sessions</th><th>Blocks</th></tr></thead><tbody>${r.daily.reverse().map(d=>`<tr><td>${shortDate(d.date)}</td><td>${lengthText(d.total)}</td><td>${lengthText(d.productive)}</td><td>${lengthText(d.blocked)}</td><td>${lengthText(d.focus)}</td><td>${d.completed}</td><td>${d.blocks}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function settings(){
  const pref=state.prefs;
  return `<section class="card panel"><h2>Preferences</h2>
  <div class="row"><div><strong>Website tracking</strong><p>Only count active tabs. Pause when Chrome loses focus or after one minute of inactivity.</p></div>
  <label class="switch"><input type="checkbox" aria-label="Website tracking" data-input="tracking" ${pref.tracking?'checked':''}><i></i></label></div>
  <div class="row"><div><strong>Session length</strong><p>Choose between 1 and 180 minutes before starting a session.</p></div>
  <button class="btn secondary" data-action="duration" ${state.timer?'disabled':''}>${pref.minutes} min ${icon('down',15)}</button></div>
  <div class="row"><div><strong>Productive websites</strong><p>${pref.productive.length} saved domains. You can also edit categories in Website activity.</p></div>
  <button class="btn secondary" data-action="productive">Manage</button></div></section>
  <section class="card panel"><h2>Data & privacy</h2><p>FocusGuard keeps 30 calendar days of activity in this browser profile. Your categories, schedule and timer are stored on this device.</p>
  <div class="actions"><button class="btn secondary" data-action="privacy">${icon('lock',16)} Privacy details</button><button class="btn secondary danger" data-action="clear">Clear history</button></div></section>
  ${demo?'<button class="link" data-action="reset">Reset demo data</button>':''}${!demo?'<button class="link" data-action="website">Visit FocusGuard website ↗</button>':''}<p class="muted">LKNZMZD FocusGuard · v1.1.0</p>`;
}
function mini(){
  const r=report(state,dates(1,Date.now())),onList=matches(current,state.prefs.blocked);
  return `<div class="mini"><div class="section-head">${logo}${tracking()}</div>${hero()}
  <div class="mini-stats">${[['Active today',lengthText(r.total)],['Focus time',lengthText(r.focus)],['Blocked',r.blocks]].map(([l,v])=>`<div><span>${l}</span><strong>${v}</strong></div>`).join('')}</div>
  ${current?`<div class="row"><div class="row-title">${mark(current)}<span class="domain">${esc(current)}</span></div><button class="link" data-action="${onList?'goto':'quick'}" data-page="blocklist">${onList?'On blocklist':'+ Blocklist'}</button></div>`:''}
  <button class="btn secondary wide" data-action="goto" data-page="overview">Open dashboard ${icon('expand',16)}</button></div>`;
}
function blocked(){
  const site=hostname(location.hash.slice(1)),on=!!matches(site,state.prefs.blocked)&&guarding(state,Date.now());
  return `<article class="card wall"><div class="wallhero">${landscape}${logo}</div>
  <div class="wallbody"><h1>${on?'Stay in focus':'You’re free to browse'}</h1>
  <p>${esc(site)||'This site'} ${on?'is on your blocklist. '+(working(state.prefs.work,Date.now())?'Your work schedule is active.':'Your focus session is running.'):'is available now.'}</p>
  ${running(state)&&on?'<div class="time" data-clock>'+clock()+'</div>':''}
  <div class="actions">${on || !site?'<button class="btn" data-action="leave">Close this tab</button>':'<a class="btn" href="https://'+esc(site)+'/">Open website</a>'}
  <button class="btn secondary" data-action="goto" data-page="overview">Dashboard</button></div></div></article>`;
}
const screens={overview,activity,blocklist:list,schedule,reports,settings};
function render(){
  document.body.classList.remove('menu-open');
  document.title=(popup?'FocusGuard':wall?'FocusGuard · Website blocked':pages[path()]+' · FocusGuard')+(demo?' · Demo':'');
  app.innerHTML=popup?mini():wall?blocked():sidebar()+'<main>'+header()+'<div class="content">'+screens[path()]()+'</div></main>';
  mountScene();
}
function chooseMinutes(){
  dialog('Session length',`<div class="presets">${[15,25,45,60].map(m=>`<button class="btn secondary ${m===state.prefs.minutes?'chosen':''}" data-action="minutes" data-value="${m}">${m} min</button>`).join('')}</div>
  <form id="duration"><label>Custom duration in minutes<input type="number" min="1" max="180" required name="minutes" value="${state.prefs.minutes}"></label>
  <button class="btn wide">Set duration</button></form>`);
}
function editSite(name){
  const parent=matches(name,state.prefs.blocked);
  if(parent && parent!==name) return dialog(esc(name),`<p>Covered by ${esc(parent)}. Remove the parent domain from your blocklist to change this category.</p><button class="btn" data-action="goto" data-page="blocklist">Open blocklist</button>`);
  dialog(esc(name),`<p>Apply a category to this domain and its subdomains. Distracting sites are blocked during work hours and focus sessions.</p>
    <div class="choices">${Object.entries(labels).map(([k,l])=>`<button class="btn secondary" data-action="category" ${field('site',name)} data-value="${k}"><span class="tag ${k}">${l}</span>${category(state.prefs,name)===k?icon('check'):''}</button>`).join('')}</div>`);
}
function changeSite(site,group,feedback){
  const name=hostname(site);
  if(!name) return warn('Enter a website such as example.com.');
  if(group==='blocked' && matches(name,state.prefs.blocked)) return warn('This site is already on your blocklist.');
  return update({type:'classify',site:name,group},feedback);
}
function download(){
  const keys=dates(range,Date.now());
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv(state,keys)],{type:'text/csv;charset=utf-8'}));
  a.download='FocusGuard-'+(demo?'sample-':'')+keys[0]+'-to-'+keys.at(-1)+'.csv';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function productive(){
  dialog('Productive websites',`<form class="inline" id="productive"><input name="site" placeholder="example.com" aria-label="Productive website" required maxlength="500"><button class="btn">Add</button></form>
  <div class="scroll">${state.prefs.productive.map(name=>`<div class="row"><span class="domain">${esc(name)}</span><button class="plain" data-action="delete-prod" ${field('site',name)} aria-label="Remove ${esc(name)}">${icon('trash',18)}</button></div>`).join('')}</div>`);
}
document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-action]');
  if(e.target===modal) {
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close();
  }
  if(!btn) { if(e.target.closest('nav a')) document.body.classList.remove('menu-open');return; }
  const {action:a,site,page,value}=btn.dataset;
  switch(a) {
    case 'website': {
      if(!demo){
        const hosts=chrome.runtime.getManifest().content_scripts[0].matches;
        await chrome.tabs.create({url:hosts.at(-1).slice(0,-1)});
      }
      break;
    }
    case 'menu': document.body.classList.toggle('menu-open');break;
    case 'close': modal.close();break;
    case 'reload': location.reload();break;
    case 'goto': modal.close();if(page==='activity') {range=1;query='';}go(page);break;
    case 'demo':
      dialog('Interactive demo','<p>Explore sample website activity, try the timer and test your rules. The demo cannot see or block real tabs. Changes last until you reload this page.</p><button class="btn secondary" data-action="reset">Reset demo</button>');break;
    case 'reset': if(demo) {range=period=1;query='';await update({type:'reset'},'Demo restored');}break;
    case 'tracking': {
      const t=state.prefs.tracking;
      dialog(t?'Pause tracking?':'Resume tracking?',`<p>${t?'New website time will stop recording. Focus sessions, blocking and block counts will continue.':'Count active time by domain when Chrome is focused and your device is in use.'}</p><button class="btn wide" data-action="toggle">${t?'Pause':'Resume'} tracking</button>`);break;
    }
    case 'toggle': await update({type:'tracking',value:!state.prefs.tracking});break;
    case 'start': case 'resume':
      if(current && matches(current,state.prefs.blocked)) {
        dialog('Block the active tab?',`<p>Starting focus will replace the active tab for ${esc(current)}. Save your work first.</p><button class="btn" data-action="confirm-focus" data-value="${a}">Continue</button>`);
        break;
      }
      // Fall through when the active tab can remain open.
    case 'pause': case 'stop':
      await update({type:a},a==='start'&&!state.prefs.blocked.length?'Timer started with an empty blocklist.':a==='pause'&&working(state.prefs.work,Date.now())?'Scheduled blocking is still active.':a==='stop'?'Focus time saved.':'');break;
    case 'confirm-focus': await update({type:value});break;
    case 'end':
      dialog('End focus session?','<p>Elapsed time will appear in your reports. Only finished timers count as completed sessions.</p><div class="actions"><button class="btn" data-action="stop">End session</button><button class="btn secondary" data-action="close">Cancel</button></div>');break;
    case 'duration': chooseMinutes();break;
    case 'minutes': await update({type:'duration',minutes:+value});break;
    case 'metric':
      dialog(btn.dataset.heading,'<p>'+esc(btn.dataset.description)+'</p>'+(path()==='overview'?'<p>Values cover today. Line charts show the last 14 days.</p><button class="btn" data-action="goto" data-page="reports">View reports</button>':''));break;
    case 'more': showCount+=50;$('#rows').innerHTML=activityRows();break;
    case 'edit-site': editSite(site);break;
    case 'category':
      if(category(state.prefs,site)===value) modal.close();
      else await changeSite(site,value,'Category saved');break;
    case 'remove': await changeSite(site,'remove','Removed from blocklist');break;
    case 'quick':
      if(guarding(state,Date.now())) dialog('Block this site now?',`<p>FocusGuard will replace the active tab for ${esc(current)}. Save your work first.</p><button class="btn" data-action="block-now">Add to blocklist</button>`);
      else await changeSite(current,'blocked','Added to blocklist');
      break;
    case 'block-now': await changeSite(current,'blocked','Added to blocklist');break;
    case 'test':
      dialog('Check a website','<p>Check how your current rules would handle a visit. This stays offline.</p><form class="inline" id="test"><input name="site" placeholder="example.com" aria-label="Test website" required autofocus maxlength="500"><button class="btn">Check</button></form><p id="result" role="status"></p>');break;
    case 'export':download();break;
    case 'productive': productive(); break;
    case 'delete-prod':await changeSite(site,'remove','Productive list updated');if(!modal.open) productive();break;
    case 'privacy':
      dialog('Stored on this device',`<p>${demo?'The preview uses temporary example data. ':''}The extension stores hourly totals for website domains, session time, completions and block counts for 30 calendar days.</p><p>It reads tab URLs to identify domains. It discards paths and search queries, skips incognito windows and ignores browser pages. It never reads page content or sends activity to a server.</p><p>Pause website tracking from the top bar. Use Settings to clear reports. CSV exports remain wherever you save them.</p><button class="btn" data-action="goto" data-page="settings">Settings</button>`);break;
    case 'clear':
      dialog('Clear all history?','<p>This permanently erases activity, focus time and block counts. Your preferences, lists and any running timer will stay in place.</p><div class="actions"><button class="btn red" data-action="confirm-clear">Clear history</button><button class="btn secondary" data-action="close">Cancel</button></div>');break;
    case 'confirm-clear': await update({type:'clear'},'History cleared');break;
    case 'leave': { const tab=await chrome.tabs.getCurrent();if(tab) await chrome.tabs.remove(tab.id);break; }
  }
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const data=new FormData(e.target),get=k=>data.get(k);
  switch(e.target.id){
    case 'add': await changeSite(get('site'),'blocked','Added to blocklist');break;
    case 'productive':await changeSite(get('site'),'productive','Productive list updated');if(!modal.open) productive();break;
    case 'duration':await update({type:'duration',minutes:Number(get('minutes'))});break;
    case 'schedule':await update({type:'work',work:{enabled:data.has('enabled'),start:get('start'),end:get('end'),days:data.getAll('day').map(Number)}},'Schedule saved');break;
    case 'test':{
      const name=hostname(get('site')),onList=matches(name,state.prefs.blocked);
      $('#result').textContent=!name?'Enter a valid website.':!onList?name+' is allowed.':guarding(state,Date.now())?name+' is blocked now.':name+' is allowed now. It will be blocked during work hours and focus sessions.';
      break;
    }
  }
});
document.addEventListener('change',e=>{
  if(e.target.closest('#schedule')) workEdited=true;
  switch(e.target.dataset.input){
    case 'range':range=Number(e.target.value);showCount=50;render();break;
    case 'chart':period=Number(e.target.value);render();break;
    case 'tracking':update({type:'tracking',value:e.target.checked});break;
  }
});
document.addEventListener('input',e=>{
  if(e.target.dataset.input==='query'){query=e.target.value;showCount=50;$('#rows').innerHTML=activityRows();}
});
window.addEventListener('hashchange',()=>{modal.close();workEdited=false;showCount=50;query='';range=path()==='reports'?7:1;window.scrollTo(0,0);update();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menu-open');});
function refreshable(){
  return !modal.open && !document.hidden && !document.body.classList.contains('menu-open') && (wall || popup || ['overview','reports'].includes(path())) && !['INPUT','SELECT'].includes(document.activeElement?.tagName);
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden && !modal.open && !workEdited && !['INPUT','SELECT'].includes(document.activeElement?.tagName)) update();
});
if(!demo) chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local')stale=true;});
let last=Date.now();
setInterval(()=>{
  if(!state || document.hidden) return;
  const now=Date.now();
  const text=$('[data-clock]');if(text && text.textContent!==clock())text.textContent=clock();
  const progress=$('.progress b');if(progress) progress.style.width=(100*(1-remaining(state,now)/(state.prefs.minutes*MIN)))+'%';
  const finished=running(state)&&remaining(state,now)===0;
  if(finished && !modal.open && (wall||popup||path()==='overview')) {update({type:'read'},'Session complete. Take a break.');last=now;}
  else if(refreshable() && now-last>5000 && (stale||wall||running(state)||now-last>60000)) {last=now;update();}
  const guard=$('[data-guard]');
  if(guard){
    const on=guarding(state,now);
    guard.textContent=on?'Blocking now':'Standby';guard.className='tag '+(on?'productive':'neutral');
  }
},500);
if(path()==='reports') range=7;
update();
