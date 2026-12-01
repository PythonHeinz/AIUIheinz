# Baut die auslieferbare App (seit Phase 3c-2b als Einzeldateien): index.html + css/app.css + js/*.js + sw.js mit Dateiliste.
# Die Einzeldatei (tpl6 -> built.html) bleibt für die Artefakt-Vorschau und die Syntaxprüfung (chk.js).
import re,os,json,shutil,time as _t
d='/mnt/user-data/outputs/netlify/'
_mp='/home/claude/work/katalog_master.json'
# Katalog: eine einzige Quelle, src/katalog_master.json (build.sh kopiert sie nach /home/claude/work). Kein Rückgriff auf eingebettete Altstände.
if not os.path.exists(_mp): raise SystemExit('FEHLER: Katalogquelle fehlt: '+_mp+' (build.sh kopiert src/katalog_master.json dorthin)')
_cj=json.load(open(_mp,encoding='utf-8'))
if not isinstance(_cj.get('items'),list) or not _cj['items']: raise SystemExit('FEHLER: katalog_master.json ohne items')
cat=json.dumps(_cj['items'],ensure_ascii=False,separators=(',',':'))
cat=cat
V='1.0'
STAMP=_t.strftime('%Y%m%d-%H%M%S')
TJ=json.load(open('teile.json',encoding='utf-8'))
kopf,teile=TJ['kopf'],TJ['teile']
# Teile: JS-Dateien; der Text der Build-Version
teile=[[n,x.replace('__CAT__',cat,1)] for n,x in teile]
teile=[[n,x.replace('Version 0.3 (Bedienkonzept)','Version %s (Web-App)'%V)] for n,x in teile]
css=re.search(r'<style>(.*?)</style>',kopf,re.S).group(1)
head2=kopf.replace('<style>'+css+'</style>','<link rel="stylesheet" href="css/app.css">',1)
extra='''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#2C5E3B">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="INCIheinz">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="inci-build" content="@@STAMP@@">'''.replace('@@STAMP@@',STAMP)
assert '</head><body>' in head2
head2=head2.replace('</head><body>',extra+'</head><body>',1)
for sub in ('js','css'):
    shutil.rmtree(d+sub,ignore_errors=True);os.makedirs(d+sub)
open(d+'css/app.css','w',encoding='utf-8',newline='').write(css)
dateien=['js/ns.js']
open(d+'js/ns.js','w',encoding='utf-8',newline='').write("/* Gemeinsamer Namensraum der Module (Zwischenstufe des Umzugs, siehe src/MODULUMBAU.md). Alle Dateien holen ihn mit: import {NS} from './ns.js'. */\nexport const NS={};\n")
for n,x in teile:
    open(d+'js/%s.js'%n,'w',encoding='utf-8',newline='').write(x);dateien.append('js/%s.js'%n)
main="""/* Einstieg der App: hier steht die Reihenfolge, in der die Module ausgewertet werden (sie ist die frühere Reihenfolge der Skripte). */
import {NS} from './ns.js';
"""+''.join("import './%s.js';\n"%n for n,x in teile)+"""
/* Zugriff für Tests und Konsole: jeder Name des Namensraums NS ist auch als window.<Name> les- und schreibbar */
for(const k of Object.keys(NS)){try{Object.defineProperty(window,k,{get:()=>NS[k],set:v=>{NS[k]=v},configurable:true})}catch(e){}}
/* Service Worker (früher ein eingebettetes Skript am Ende der Seite) */
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){window.addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}})}
"""
open(d+'js/main.js','w',encoding='utf-8',newline='').write(main);dateien.append('js/main.js')
skripte='<script type="module" src="js/main.js"></script>\n'
body=head2+skripte+'</body></html>\n'
open(d+'index.html','w',encoding='utf-8',newline='').write(body)
# Service Worker: alle Dateien einer Version in einen eigenen Cache (Name enthält die Build-Kennung); erst wenn alles da ist, übernimmt er
lib=sorted('lib/'+f for f in os.listdir(d+'lib') if f.endswith('.js'))
shell=['./','index.html','css/app.css','manifest.webmanifest','icon-192.png','icon-512.png']+dateien+lib
SW2="""/* INCIheinz Service Worker – Build %s. Wird bei jedem Build neu erzeugt (Dateiliste + Cache-Name gehören zusammen). */
const CACHE='inciheinz-v%s-%s';
const OCRC='inciheinz-ocr';
const SHELL=%s;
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
"""%(STAMP,V,STAMP,json.dumps(shell))
open(d+'sw.js','w',encoding='utf-8').write(SW2)
shutil.copy(_mp,d+'katalog.json')   # Update-Quelle der App (Katalog aktualisieren) = dieselbe Datei wie der eingebettete Grundkatalog
print('katalog.json',len(_cj['items']),'Version',_cj.get('version'))
print('Dateien',len(dateien),'SW-Liste',len(shell))
