"""HISTORISCH (nicht mehr ausführbar im aktuellen Stand): braucht patch7.py, p7b.py, tpl5_pre6.html und uploads_lager-app/qr.js aus Commit 71af68d (git show 71af68d:src/proto/patch7.py usw.).
Einmalwerkzeug Phase 3c-1 (Strang INCIheinz-Fundament): arbeitet die Textersetzungen von patch7.py und p7b.py in die Quelldateien ein.
Vorgehen: patch7.py läuft mit Markierungen um jede Quelldatei; danach wird das Ergebnis wieder an den Markierungen zerlegt.
Aufruf aus einem Arbeitsordner mit Kopie von src/proto (z. B. /tmp/q):  python3 quelle_festschreiben.py ZIELORDNER
Schreibt: ZIELORDNER/<jsN.js ...> (geänderte Quellen), tpl7_quelle.html (Vorlage mit Platzhaltern), css_zusatz.css, js_reihenfolge.txt.
Erzeugt tpl5_pre7.html (mit Markierungen) im Arbeitsordner; das Original-Ergebnis bleibt als Vergleich mit /tmp/pre7_alt.html."""
import re,sys,os
ziel=sys.argv[1];os.makedirs(ziel,exist_ok=True)
src=open('patch7.py',encoding='utf-8').read().split('\n')
names=re.findall(r"open\('([^']+)',encoding='utf-8'\)\.read\(\)",src[8])
assert src[8].startswith('js=') and len(names)==53
src[8]="JSF=%r\njs='/*@@JSB@@*/'+'\\n'.join('/*@@B %%s@@*/'%%n+open(n,encoding='utf-8').read()+'/*@@E@@*/' for n in JSF)+'/*@@JSE@@*/'"%names
s='\n'.join(src)
a="qr=open('/mnt/user-data/uploads/lager-app/qr.js',encoding='utf-8').read()"
assert a in s
s=s.replace(a,"qr='/*@@B qr.js@@*/'+open('/mnt/user-data/uploads/lager-app/qr.js',encoding='utf-8').read()+'/*@@E@@*/'")
a="css+=open('css23.css',encoding='utf-8').read()\n"
assert s.count(a)==1
s=s.replace(a,a+"css='/*@@CSSB@@*/'+css+'/*@@CSSE@@*/'\n")
exec(compile(s,'patch7_markiert','exec'))
T=open('tpl5_pre7.html',encoding='utf-8').read()
# JS-Dateien
m=re.search(r'/\*@@JSB@@\*/(.*?)/\*@@JSE@@\*/',T,re.S);reg=m.group(1)
teile=re.findall(r'/\*@@B (\S+?)@@\*/(.*?)/\*@@E@@\*/',reg,re.S)
assert [n for n,_ in teile]==names,(len(teile),len(names))
assert '\n'.join('/*@@B %s@@*/'%n+c+'/*@@E@@*/' for n,c in teile)==reg
for n,c in teile:open(os.path.join(ziel,n),'w',encoding='utf-8',newline='').write(c)
T=T.replace(m.group(0),'/*@@INCLUDE_JS@@*/')
# qr
m=re.search(r'/\*@@B qr\.js@@\*/(.*?)/\*@@E@@\*/',T,re.S);qrc=m.group(1)
T=T.replace(m.group(0),'/*@@INCLUDE_QR@@*/')
open(os.path.join(ziel,'qr.js'),'w',encoding='utf-8',newline='').write(qrc)
# css
m=re.search(r'/\*@@CSSB@@\*/(.*?)/\*@@CSSE@@\*/',T,re.S)
tail=open('css18.css',encoding='utf-8').read()+open('css23.css',encoding='utf-8').read()
assert m.group(1).endswith(tail)
open(os.path.join(ziel,'css_zusatz.css'),'w',encoding='utf-8',newline='').write(m.group(1)[:-len(tail)])
T=T.replace(m.group(0),'/*@@INCLUDE_CSS@@*/')
assert '@@' not in re.sub(r'/\*@@INCLUDE_\w+@@\*/','',T)
open(os.path.join(ziel,'tpl7_quelle.html'),'w',encoding='utf-8',newline='').write(T)
open(os.path.join(ziel,'js_reihenfolge.txt'),'w',encoding='utf-8').write('\n'.join(names)+'\n')
print('geschrieben:',len(names),'JS-Dateien, Vorlage',len(T),'Zeichen')
