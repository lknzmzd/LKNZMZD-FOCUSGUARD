import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isWebsiteLaunch} from '../extension/launch.mjs';
const m=JSON.parse(readFileSync('extension/manifest.json','utf8'));
const api={runtime:{id:'local',getManifest:()=>m}};
const origin='https://focusguard.lknzmzd.com';
const sender={id:'local',frameId:0,tab:{id:5},origin,url:origin+'/'};
const msg={type:'launch',page:'overview'};
test('website shortcuts allow only fixed local screens',()=>{
  for(const page of ['overview','activity','reports','settings','blocklist','schedule'])assert.ok(isWebsiteLaunch({...msg,page},sender,api));
  for(const page of ['../settings','https://other.invalid','__proto__','delete','read',''])assert.ok(!isWebsiteLaunch({...msg,page},sender,api));
  for(const type of ['read','start','stop','classify','clear','tracking','work'])assert.ok(!isWebsiteLaunch({...msg,type},sender,api));
});
test('website requests must come from the correct extension, exact origin and top-level tab',()=>{
  for(const diff of [{origin:'null'},{id:'other'},{url:'http://focusguard.lknzmzd.com/'},{frameId:2},{tab:null},{tab:{incognito:true}},{url:origin+'.test/',origin:origin+'.test'}]){
    assert.ok(!isWebsiteLaunch(msg,{...sender,...diff},api));
  }
  assert.equal(m.content_scripts.length,1);
  assert.deepEqual(m.content_scripts[0].matches,[origin+'/*']);
  assert.ok(!m.externally_connectable && !m.host_permissions);
});
