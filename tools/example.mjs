import {fresh,day,dates,act,MIN} from '../extension/core.mjs';
// This module is included only in the downloadable preview.
function samples(){
  const s=fresh();
  s.prefs.work.enabled=true;
  const names=['github.com','figma.com','docs.google.com','youtube.com','notion.so','calendar.google.com','mail.google.com','reddit.com'];
  const plan=[
    [0,0,0,0,6,3,3,0],[23,0,7,0,0,1,1,0],[34,0,0,5,0,0,8,0],
    [0,27,5,0,0,0,3,0],[0,0,0,10,0,0,4,4],[12,0,10,0,7,6,0,0],
    [0,26,12,6,4,4,0,0],[16,8,0,0,6,0,0,0],[0,0,14,10,0,0,5,0],
    [14,6,0,0,3,4,0,0],[0,0,4,7,0,0,2,0],[5,0,0,0,6,0,0,2],[0,0,0,0,4,2,1,0]
  ];
  const scale=[.47,.74,.58,.82,.59,.63,.89,.73,.96,.68,.87,.61,.77,1];
  dates(30,Date.now()).forEach((date,i)=>{
    const d=day(s,+new Date(date+'T12:00:00')),j=(i+12)%14;
    d.completed=[2,3,3,2,4,6,5,2,4,3,5,4,4,6][j];
    d.focus=d.completed*25*MIN;
    d.blocks=[4,5,9,14,12,4,5,3,10,6,5,9,6,12][j];
    plan.forEach((v,h)=>{
      const row=d.hours[h+8]={};
      v.forEach((minutes,k)=>{
        if(minutes) row[names[k]]=Math.round(minutes*scale[j]*(i===29?1:((h+i)%4===0?.73:1)))*MIN;
      });
    });
  });
  return s;
}
let s=samples();
export async function preview(msg) {
  if(msg.type==='reset') s=samples();
  else act(s,msg,Date.now());
  return {state:structuredClone(s),site:''};
}
