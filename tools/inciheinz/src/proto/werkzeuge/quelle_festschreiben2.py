"""HISTORISCH (Phase 3c-2a, 01.12.2026): arbeitet die Textersetzungen von patch6.py (Symbole) und patch4.py (Sprache) in die Quellen ein.
Gleiches Verfahren wie quelle_festschreiben.py: Zusammensetzen mit Markierungen, patch6/patch4 (ohne die großen Datenblöcke, die Platzhalter werden), danach zerlegen.
Aufruf in einem Arbeitsordner mit Kopie von src/proto (Stand Commit 7cbc8a6):  python3 quelle_festschreiben2.py ZIELORDNER"""
import re,sys,os
ziel=sys.argv[1];os.makedirs(ziel,exist_ok=True)
rd=lambda n:open(n,encoding='utf-8',newline='').read()
names=[l for l in rd('js_reihenfolge.txt').split('\n') if l]
# 1) Zusammensetzen mit Markierungen
t=rd('tpl7_quelle.html')
js='/*@@JSB@@*/'+'\n'.join('/*@@B %s@@*/'%n+rd(n)+'/*@@E@@*/' for n in names)+'/*@@JSE@@*/'
css='/*@@CSSB@@*/'+rd('css_zusatz.css')+'/*@@CSSE@@*/'+rd('css18.css')+rd('css23.css')
for k,v in (('/*@@INCLUDE_QR@@*/','/*@@B qr.js@@*/'+rd('qr.js')+'/*@@E@@*/'),('/*@@INCLUDE_JS@@*/',js),('/*@@INCLUDE_CSS@@*/',css)):
    assert t.count(k)==1;t=t.replace(k,v)
open('tpl5_pre7.html','w',encoding='utf-8',newline='').write(t)
# 2) patch6 und patch4 mit Platzhaltern statt Datenblöcken
p6=rd('patch6.py')
assert p6.count('const SY=%s;')==1 and p6.count('"%json.dumps(SY,ensure_ascii=False)')==1
p6=p6.replace('const SY=%s;','const SY=/*@@INCLUDE_SY@@*/;').replace('"%json.dumps(SY,ensure_ascii=False)','"')
exec(compile(p6,'patch6_markiert','exec'),{})
p4=rd('patch4.py')
a='const LANGS={en:{dict:%s,pats:%s},es:{dict:%s,pats:%s}};'
assert p4.count(a)==1
i=p4.index(a);j=p4.index(',1)',i)
p4=p4[:i]+'const LANGS=/*@@INCLUDE_LANGS@@*/;'+'\\nconst locOf=l=>l===\'en\'?\'en-GB\':l===\'es\'?\'es-ES\':\'de-DE\';",1)'+p4[j+3:]
exec(compile(p4,'patch4_markiert','exec'),{})
T=rd('tpl6.html')
# 3) Zerlegen
m=re.search(r'/\*@@JSB@@\*/(.*?)/\*@@JSE@@\*/',T,re.S);reg=m.group(1)
teile=re.findall(r'/\*@@B (\S+?)@@\*/(.*?)/\*@@E@@\*/',reg,re.S)
assert [n for n,_ in teile]==names
for n,c in teile:open(os.path.join(ziel,n),'w',encoding='utf-8',newline='').write(c)
T=T.replace(m.group(0),'/*@@INCLUDE_JS@@*/')
m=re.search(r'/\*@@B qr\.js@@\*/(.*?)/\*@@E@@\*/',T,re.S)
open(os.path.join(ziel,'qr.js'),'w',encoding='utf-8',newline='').write(m.group(1));T=T.replace(m.group(0),'/*@@INCLUDE_QR@@*/')
m=re.search(r'/\*@@CSSB@@\*/(.*?)/\*@@CSSE@@\*/',T,re.S)
open(os.path.join(ziel,'css_zusatz.css'),'w',encoding='utf-8',newline='').write(m.group(1));T=T.replace(m.group(0)+rd('css18.css')+rd('css23.css'),'/*@@INCLUDE_CSS@@*/');assert m.group(0) not in T
assert '@@' not in re.sub(r'/\*@@INCLUDE_\w+@@\*/','',T)
open(os.path.join(ziel,'tpl7_quelle.html'),'w',encoding='utf-8',newline='').write(T)
print('ok',len(T))
