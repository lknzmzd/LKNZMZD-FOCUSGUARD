export function isWebsiteLaunch(msg,sender,api) {
  if (sender.id!==api.runtime.id || sender.frameId!==0 || !sender.tab || sender.tab.incognito ||
      msg?.type!=='launch' || !['overview','activity','blocklist','schedule','reports','settings'].includes(msg.page)) return false;
  try {
    const url=new URL(sender.url);
    return url.protocol==='https:' && url.origin===sender.origin &&
      api.runtime.getManifest().content_scripts.some(script=>script.matches.includes(url.origin+'/*'));
  } catch {return false;}
}
