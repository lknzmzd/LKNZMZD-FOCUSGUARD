import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root='extension/';
const src=async name=>readFile(root+name,'utf8');
const data=async (name,mime)=>'data:'+mime+';base64,'+(await readFile(root+'assets/'+name)).toString('base64');
const logo=await data('logo.svg','image/svg+xml');
const font=await data('inter.woff2','font/woff2');
const wireDemo={name:'preview-adapter',setup(b){
  b.onResolve({filter:/^\.\/transport\.mjs$/},()=>({path:resolve('tools/transport.mjs')}));
}};
const result=await build({entryPoints:['extension/app.mjs'],bundle:true,format:'iife',write:false,plugins:[wireDemo],target:'es2022'});
const js=result.outputFiles[0].text.replaceAll('assets/logo.svg',logo).replace(/<\/script/gi,'<\\/script');
const css=(await src('app.css')).replaceAll('assets/inter.woff2',font);
const license=(await src('assets/Inter-OFL.txt')).replaceAll('--','- -');
const html=(await src('index.html')).replace('assets/logo.svg',logo)
  .replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="app.mjs"></script>',()=>'<script>'+js+'</script>')
  .replace('</html>',()=> '<!-- '+''+'Inter font license\n'+license+' -->\n</html>');
async function write(){await mkdir('dist',{recursive:true});await writeFile('dist/LKNZMZD-FocusGuard-1.1.0-Demo.html',html);}
await write();

import {cp,rm} from 'node:fs/promises';
import {mark,icon} from '../extension/icons.mjs';
const web='dist/site';
await rm(web,{recursive:true,force:true});
await mkdir(web+'/demo',{recursive:true});
await mkdir(web+'/downloads',{recursive:true});
await cp('extension/assets',web+'/assets',{recursive:true});
const webSrc=async name=>readFile('website/'+name,'utf8');
for (const name of ['_headers','404.html','style.css','robots.txt','sitemap.xml']) await cp('website/'+name,web+'/'+name);
const special={
  github:mark('github.com'),
  chrome:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ed5040" d="M2.5 6.5A11 11 0 0 1 22 7H12L7.5 15Z"/><path fill="#37ae64" d="M2.5 6.5 8 16h6L10 23A11 11 0 0 1 2.5 6.5"/><path fill="#ffc632" d="M22 7a11 11 0 0 1-12 16l5.5-9-3.5-7Z"/><circle cx="12" cy="12" r="5" fill="#4185ec" stroke="white" stroke-width="1.7"/></svg>',
  copy:'<svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16H3V3h13v2"/></svg>',
  arrowUp:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>',
  arrow:icon('right',17),calendar:icon('schedule',22),play:icon('play',16),lock:icon('lock',15),reset:icon('reset',18)
};
const home=(await webSrc('index.html')).replace(/%%(\w+)%%/g,(_,name)=>special[name]??icon(name,21));
if(home.includes('d="undefined"'))throw new Error('Undefined icon');
await writeFile(web+'/index.html',home);
await build({entryPoints:['website/site.mjs'],bundle:true,format:'iife',outfile:web+'/site.js',target:'es2022'});
// Host the demo with external resources so the production CSP permits only packaged scripts.
await writeFile(web+'/demo/index.html',(await src('index.html')).replace('assets/logo.svg','../assets/logo.svg').replace('type="module" src="app.mjs"','src="./app.js"'));
await writeFile(web+'/demo/app.js',result.outputFiles[0].text.replaceAll('assets/logo.svg','../assets/logo.svg'));
await writeFile(web+'/demo/app.css',(await src('app.css')).replaceAll('assets/inter.woff2','../assets/inter.woff2'));
for (const name of ['guide','privacy']){
  const title=name==='guide'?'Cloudflare guide':'Privacy';
  const page=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · FocusGuard</title><link rel="icon" href="../assets/logo.svg"><link rel="stylesheet" href="../style.css"></head>
  <body><header><div class="wrap bar"><a href="../" class="brand"><img src="../assets/logo.svg" height="40" width="40" alt=""><span>FocusGuard<small>LKNZMZD</small></span></a><a class="button small white" href="../">Back to home</a></div></header>
  <main class="article wrap">${await webSrc(name+'.html')}</main></body></html>`;
  await mkdir(web+'/'+name,{recursive:true});
  await writeFile(web+'/'+name+'/index.html',page);
}
