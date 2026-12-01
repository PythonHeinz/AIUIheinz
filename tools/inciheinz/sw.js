/* INCIheinz Service Worker – Build 20261201-181430. Wird bei jedem Build neu erzeugt (Dateiliste + Cache-Name gehören zusammen). */
const CACHE='inciheinz-v1.0-20261201-181430';
const OCRC='inciheinz-ocr';
const SHELL=["./", "index.html", "css/app.css", "manifest.webmanifest", "icon-192.png", "icon-512.png", "js/ns.js", "js/katalog-daten.js", "js/kern-a.js", "js/aktionen.js", "js/sprache.js", "js/kern-b.js", "js/symbole.js", "js/kern-c.js", "js/qr.js", "js/kern-q.js", "js/js7.js", "js/js8.js", "js/js9.js", "js/js10.js", "js/js11.js", "js/js12.js", "js/js13.js", "js/js14.js", "js/js15.js", "js/js16.js", "js/js17.js", "js/js18.js", "js/js19.js", "js/testdaten.js", "js/js20.js", "js/js21.js", "js/js22.js", "js/js23.js", "js/js24.js", "js/js25.js", "js/js26.js", "js/js27.js", "js/js28.js", "js/js29.js", "js/js30.js", "js/js31.js", "js/js32.js", "js/testdaten_ki.js", "js/js33.js", "js/js34.js", "js/js35.js", "js/js36.js", "js/js37.js", "js/js38.js", "js/js39.js", "js/js40.js", "js/js41.js", "js/js42.js", "js/js43.js", "js/js44.js", "js/js45.js", "js/testdaten_kaeser.js", "js/js46.js", "js/js47.js", "js/js48.js", "js/js49.js", "js/js50.js", "js/js51.js", "js/js52.js", "js/js53.js", "js/js54.js", "js/js55.js", "js/js56.js", "js/kern-d.js", "js/main.js", "lib/medien.js", "lib/speicher.js"];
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
