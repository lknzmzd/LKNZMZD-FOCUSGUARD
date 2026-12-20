import {mountScene} from '../extension/scene.mjs';
import {icon} from '../extension/icons.mjs';
mountScene();
const $=q=>document.querySelector(q);
let toastTimeout;
function notice(message){
  $('#toast').textContent=message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>$('#toast').classList.remove('visible'),3600);
}
const menu=$('#menu');
function changeMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  $('#nav').classList.toggle('open',open);
}
menu.onclick=()=>changeMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('keydown',e=>{if(e.key==='Escape')changeMenu(false);});
document.addEventListener('click',e=>{if (!menu.contains(e.target))changeMenu(false);});
const prompt=$('#prompt');
function setup(page='overview',error=false){
  const approved=['activity','blocklist','schedule','reports','overview','settings'];
  $('#preview').href='./demo/#'+(approved.includes(page)?page:'overview');
  $('#message').textContent=error
    ? 'Chrome could not open the extension. Refresh this page or reload FocusGuard on the extensions page.'
    : 'Install FocusGuard 1.1 in desktop Chrome and refresh this page to open private screens. If the site address is outside your extension’s allowed list, use the shield in your toolbar instead.';
  if(!prompt.open)prompt.showModal();
}
$('#how').onclick=()=>prompt.close();
$('.close').onclick=()=>prompt.close();
function showConnection(){
  if(document.documentElement.dataset.focusguard==='ready'){
    $('#connect').classList.add('ready');
    $('#connect span').textContent='Extension connected';
  }
}
showConnection();
document.addEventListener('focusguard-ready',showConnection);
document.addEventListener('focusguard-unavailable',()=>setup('overview',true));
document.addEventListener('focusguard-opened',()=>notice('Opened in FocusGuard'));
$('#connect').onclick=()=>$('#connect').classList.contains('ready')?notice('Connected. Choose a shortcut to open it in Chrome.'):setup();
for(const button of document.querySelectorAll('button[data-open]')){
  // The extension intercepts trusted clicks before this fallback handler.
  button.onclick=()=>setup(button.dataset.open);
}
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText('chrome://extensions');notice('Chrome address copied');}
  catch{notice('Enter chrome://extensions in the address bar.');}
};
// The standalone timer cannot read, change or start an extension session.
const key='fg.web.timer.v1';
let timer={minutes:25,left:1500000,end:null};
try{
  const t=JSON.parse(sessionStorage.getItem(key));
  if(t && [15,25,45].includes(t.minutes) && Number.isFinite(t.left) && t.left>=0 && t.left<=t.minutes*60000 && (t.end===null||Number.isFinite(t.end)))timer=t;
}catch{}
function save(){try{sessionStorage.setItem(key,JSON.stringify(timer));}catch{}}
function left(){return timer.end===null?timer.left:Math.min(timer.minutes*60000,Math.max(0,timer.end-Date.now()));}
let status='';
function paint(){
  const ms=left(),secs=Math.ceil(ms/1000);
  if(!ms && timer.end!==null){
    timer.end=null;timer.left=0;save();notice('Session complete. Take a break.');
  }
  const time=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
  if($('#clock').textContent!==time) $('#clock').textContent=time;
  $('#ring').style.strokeDashoffset=String(100-100*ms/(timer.minutes*60000));
  const state=!ms?'Session complete':timer.end?'Focusing':ms===timer.minutes*60000?'Ready to focus':'Paused';
  if(state!==status){
    status=state;$('#state').textContent=state;
    $('#toggle').innerHTML=icon(timer.end?'pause':'play',16)+' '+(timer.end?'Pause':!ms?'Start again':state==='Paused'?'Resume':'Start focus');
  }
  for(const b of document.querySelectorAll('[data-min]')){
    b.disabled=!!timer.end;b.setAttribute('aria-pressed',String(+b.dataset.min===timer.minutes));
  }
}
function reset(n){timer={minutes:n,left:n*60000,end:null};save();paint();}
for(const b of document.querySelectorAll('[data-min]')) b.onclick=()=>reset(+b.dataset.min);
$('#reset').onclick=()=>reset(timer.minutes);
$('#toggle').onclick=()=>{
  if(timer.end!==null){timer.left=left();timer.end=null;}
  else {if(!timer.left)timer.left=timer.minutes*60000;timer.end=Date.now()+timer.left;}
  save();paint();
};
paint();setInterval(()=>{if(timer.end!==null && !document.hidden)paint();},300);
document.addEventListener('visibilitychange',paint);
