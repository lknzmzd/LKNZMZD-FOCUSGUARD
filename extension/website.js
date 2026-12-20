// Isolated content script on the exact FocusGuard origin(s) in this build.
// There is no page-to-extension message listener. Only real button clicks work.
(() => {
  if (window !== window.top || location.protocol !== 'https:' ||
      !document.querySelector('meta[name="focusguard-app"][content="lknzmzd-v1"]')) return;
  const destinations=['overview','activity','blocklist','schedule','reports','settings'];
  document.addEventListener('click',async event=>{
    const button=event.target.closest?.('button[data-open]');
    const page=button?.dataset.open;
    if(!event.isTrusted || !destinations.includes(page) || button.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    let ok=false;
    try {
      const result=await chrome.runtime.sendMessage({type:'launch',page});
      ok=result?.ok===true;
    } catch { /* The extension may have been reloaded. */ }
    document.dispatchEvent(new Event(ok?'focusguard-opened':'focusguard-unavailable'));
  },true);
  document.documentElement.dataset.focusguard='ready';
  document.dispatchEvent(new Event('focusguard-ready'));
})();
