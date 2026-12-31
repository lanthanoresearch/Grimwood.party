if(window.__T)window.__E=s=>eval(s);window.__ready=boot();
/* installable app: register the service worker when served over http(s), once the menu is there: it fetches the page once more for
   playing without a connection, which on a slow line would hold up what the menu still needs */
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!window.__T)addEventListener('load',()=>window.__ready.finally(()=>{const sw=navigator.serviceWorker;sw.register('sw.js').catch(()=>{});/* (what is here already it need not fetch again: src/sw.js) */sw.ready.then(r=>setTimeout(()=>r.active&&r.active.postMessage({gw:'keep',L:performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/\/assets\/(?!audio)/.test(u))}),3000))}));
/* remember the browser's install offer so a menu button can show it */
let installEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;window.dispatchEvent(new Event('gw-installable'))});
