/* INCIheinz Service Worker – Build 20261202-145943. Wird bei jedem Build neu erzeugt (Dateiliste + Cache-Name gehören zusammen). */
const CACHE='inciheinz-v1.0-20261202-145943';
const OCRC='inciheinz-ocr';
const SHELL=["./", "index.html", "css/app.css", "manifest.webmanifest", "icon-192.png", "icon-512.png", "js/basis.js", "js/fach.js", "js/haken.js", "js/io.js", "js/katalog.js", "js/kern.js", "js/ki.js", "js/lager.js", "js/main.js", "js/rez.js", "js/sprache.js", "js/symbole.js", "js/test.js", "js/ui.js", "js/zustand.js", "lib/medien.js", "lib/speicher.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==OCRC).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||e.request.url.indexOf('katalog.json')>=0||e.request.url.indexOf('?u=')>=0)return;
  if(e.request.url.indexOf('/ocr/')>=0){
    e.respondWith(caches.open(OCRC).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r&&r.ok)c.put(e.request,r.clone());return r}))));
    return;
  }
  /* Dateien dieser Version kommen immer aus dem Cache dieser Version (kein Mischstand); alles andere (z. B. Schrift) beim ersten Mal aus dem Netz */
  e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(e.request,r.clone());return r}))));
});
