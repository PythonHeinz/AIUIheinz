/* erzeugt von tools/portierung/paket.py. Netz zuerst, Cache als Rueckfall; die Dateiliste wird beim Installieren geladen (App laeuft danach offline). */
var CACHE = "paket-convert2-185d036821";
var FILES = ["./", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "index.html", "lib/core.css", "lib/core.js", "lib/icons.svg", "lib/store.js", "manifest.webmanifest", "paket-start.js", "tools/convert2/convert2.css", "tools/convert2/index.html", "tools/convert2/mod/epub-lesen.js", "tools/convert2/mod/epub-schreiben.js", "tools/convert2/mod/erkennen.js", "tools/convert2/mod/html.js", "tools/convert2/mod/markdown.js", "tools/convert2/mod/tabellen.js", "tools/convert2/mod/text.js", "tools/convert2/mod/umwandeln.js", "tools/convert2/mod/zip.js", "tools/convert2/ui/base.js", "tools/convert2/ui/i18n.js", "tools/convert2/ui/main.js", "tools/convert2/ui/reader.js"];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
    var u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.origin !== location.origin) return;
    e.respondWith(fetch(e.request).then(function (r) {
        if (r.ok) { var c = r.clone(); caches.open(CACHE).then(function (ch) { ch.put(e.request, c); }); }
        return r;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
