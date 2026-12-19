if(window.__T)window.__E=s=>eval(s);window.__ready=boot();
/* installable app: register the service worker when served over http(s) */
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!window.__T)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
/* remember the browser's install offer so a menu button can show it */
let installEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;window.dispatchEvent(new Event('gw-installable'))});
