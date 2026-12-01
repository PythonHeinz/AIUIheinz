import {NS} from './ns.js';
NS.withLang=withLang;NS.docTr=docTr;NS.docData=docData;NS.docTextLines=docTextLines;NS.rzTextOf_L2=rzTextOf_L2;NS.rzPdf_L2=rzPdf_L2;NS.pdfWrap_L2=pdfWrap_L2;NS.rzPrintDoc_L2=rzPrintDoc_L2;NS.rzPubGo_L2=rzPubGo_L2;NS.rzShareGo_L2=rzShareGo_L2;NS.docLangHtml=docLangHtml;NS.docLangPick=docLangPick;NS.docLangPut=docLangPut;NS.rzxLang=rzxLang;NS.rzsLang=rzsLang;NS.sheetRzPub_L2=sheetRzPub_L2;NS.sheetRzShare_L2=sheetRzShare_L2;NS.mutSet=mutSet;NS.sheetMutLang=sheetMutLang;NS.kiProdSys=kiProdSys;NS.rzCardHtml_L2=rzCardHtml_L2;NS.rzTextOf_L3=rzTextOf_L3;NS.sheetDirty=sheetDirty;NS.draftsClear=draftsClear;NS.idraftRestore=idraftRestore;NS.openSheet_L4=openSheet_L4;NS.invCommit_L2=invCommit_L2;NS.rzImportOpen_L3=rzImportOpen_L3;NS.prodApply_L6=prodApply_L6;NS.sheetImport_L2=sheetImport_L2;
/* Dokumentsprache für Druck, PDF und Teilen */
NS.DOCL=null;
function withLang(l,fn){const o=NS.LANG,ol=NS.LOC;try{NS.LANG=l;NS.LOC=NS.locOf(l);return fn()}finally{NS.LANG=o;NS.LOC=ol}}
const DOC_LANGS=[['de','Deutsch'],['en','English'],['es','Español']];
NS.DOC_LANGS=DOC_LANGS;
/* Vor dem Lesen: Texte des Rezepts in die Dokumentsprache bringen (Übersetzungsspeicher, dann Wörterbuch) */
function docTr(s){return (typeof s==='string'&&s.trim())?NS.trStr(s):s}
function docData(d,l){return withLang(l,()=>{const c=JSON.parse(JSON.stringify(d));['name','zweck','ergibt'].forEach(k=>{if(c[k])c[k]=docTr(c[k])});
(c.phasen||[]).forEach(p=>{p.name=docTr(p.name);(p.z||[]).forEach(z=>{if(!z.item&&!z.cid)z.name=docTr(z.name)})});
(c.mod||[]).forEach(m=>{if(m.titel)m.titel=docTr(m.titel);if(m.text)m.text=docTr(m.text)});return c})}
const DOC_HEAD=/^(Zutaten gesamt|Zutaten|Phasen|Zubereitung)$/;
NS.DOC_HEAD=DOC_HEAD;
function docTextLines(txt,l){return withLang(l,()=>txt.split('\n').map(z=>{if(!z.trim())return z;if(DOC_HEAD.test(z))return NS.trStr(z);
let m=z.match(/^(Einsatzzweck|Ziel-pH|Ergibt|Zeitaufwand|Schwierigkeit|Haltbarkeit|Abfüllung|Hinweis|Notiz|INCI \(Entwurf\)|Summe): (.*)$/);if(m)return NS.trStr(m[1])+': '+m[2];
m=z.match(/^Version (\d+)(.*)$/);if(m)return NS.trStr('Version')+' '+m[1]+m[2];
m=z.match(/^([\d.,]+ g )(.+)$/);if(m)return m[1]+NS.trStr(m[2]);return z}).join('\n'))}
function rzTextOf_L2(id,vn){if(!NS.DOCL)return NS.rzTextOf_L1(id,vn);const r=NS.rzGet(id),v=NS.rzVer(r,vn||NS.rzCurV(r).n),old=v.d;v.d=docData(old,NS.DOCL);try{return docTextLines(NS.rzTextOf_L1(id,vn),NS.DOCL)}finally{v.d=old}}
function rzPdf_L2(id,vn,o){if(!NS.DOCL)return NS.rzPdf_L1(id,vn,o);return withLang(NS.DOCL,()=>NS.rzPdf_L1(id,vn,o))}
function pdfWrap_L2(s,w,sz,b){return NS.pdfWrap_L1(NS.DOCL?NS.TT(String(s==null?'':s)):s,w,sz,b)}
function rzPrintDoc_L2(css,title,body){if(!NS.DOCL)return NS.rzPrintDoc_L1(css,title,body);const l=NS.DOCL;const doc=new DOMParser().parseFromString('<bo'+'dy>'+body+'</bo'+'dy>','text/html');withLang(l,()=>{NS.trWalk(doc.body)});
return NS.rzPrintDoc_L1(css,withLang(l,()=>NS.trStr(title)),doc.body.innerHTML)}
const docRun=(L,fn)=>{NS.DOCL=L||NS.LANG;try{return fn()}finally{NS.DOCL=null}};
NS.docRun=docRun;
function rzPubGo_L2(){const k=NS.RZX&&NS.RZX.kind;return docRun(NS.RZX&&NS.RZX.lang,()=>NS.rzPubGo_L1())}
function rzShareGo_L2(dl){return docRun(NS.RZS&&NS.RZS.lang,()=>NS.rzShareGo_L1(dl))}
function docLangHtml(cur,fn){return `<div class="cap" style="margin:14px 0 6px">Sprache des Dokuments</div><div class="tb" style="gap:8px;flex-wrap:wrap">${DOC_LANGS.map(x=>`<button type="button" class="pill ${cur===x[0]?'on':''}" style="width:auto;height:auto" data-click="${fn}" data-click-a0="${x[0]}">${x[1]}</button>`).join('')}</div><div class="s" style="margin-top:6px">Texte ohne Übersetzung erscheinen in ihrer Originalsprache. Übersetzungen pflegst du am Rezept.</div>`}
function docLangPick(o,l){o.lang=l;const s=NS.shEl();if(!s)return;s.querySelectorAll('#doclang .pill').forEach((b,i)=>b.classList.toggle('on',DOC_LANGS[i][0]===l))}
function docLangPut(o,fn){const s=NS.shEl();if(!s||s.querySelector('#doclang'))return;if(!o.lang)o.lang=NS.LANG;const b=s.querySelector('.btns');const d=document.createElement('div');d.id='doclang';d.innerHTML=docLangHtml(o.lang,fn);if(b)b.parentNode.insertBefore(d,b);else s.appendChild(d);try{NS.trWalk(d)}catch(e){}}
function rzxLang(l){docLangPick(NS.RZX,l)}function rzsLang(l){docLangPick(NS.RZS,l)}
function sheetRzPub_L2(k,keep){NS.sheetRzPub_L1(k,keep);if(NS.RZX&&(k==='card'||k==='book'||k==='txt'))docLangPut(NS.RZX,'rzxLang')}
function sheetRzShare_L2(id){NS.sheetRzShare_L1(id);if(NS.RZS)docLangPut(NS.RZS,'rzsLang')}
/* Zielsprache (Muttersprache) global in den App-Einstellungen */
function mutSet(l){NS.S.mut=l;NS.save();sheetMutLang();NS.setNavFix()}
function sheetMutLang(){NS.setSub('Meine Sprache (Zielsprache)',`<div class="tb" style="gap:8px;flex-wrap:wrap">${DOC_LANGS.map(x=>`<button type="button" class="pill ${NS.mutL()===x[0]?'on':''}" style="width:auto;height:auto" data-click="mutSet" data-click-a0="${x[0]}">${x[1]}</button>`).join('')}</div><div class="s" style="margin-top:10px">In diese Sprache übersetzt die KI fremdsprachige Rezepte beim Import und bei „Übersetzen“. Die Sprache der App stellst du unter „Sprache“ ein.</div>`)}
/* Artikeldaten aus KI-Lesungen: Freitexte in der Zielsprache, Original bleibt als Quelle erhalten */
function kiProdSys(){const l=NS.langName(NS.mutL());return NS.KI_PROD_SYS+` Sprache der Ausgabe ist ${l}: name, sonstige.name und Freitext in sonstige.wert schreibst du auf ${l}. Der Name ist die übliche Bezeichnung des Rohstoffs in dieser Sprache, ohne Marke, Shop-Zusätze und Packungsgröße. In name_original steht der Name wörtlich wie im Dokument. INCI-Bezeichnungen, Zahlen, Einheiten, CAS-Nummern und H-Sätze bleiben unverändert.`}

/* Zahlen- und Datumsformat folgen der Dokumentsprache */
function rzCardHtml_L2(id,vn,o){return NS.DOCL?withLang(NS.DOCL,()=>NS.rzCardHtml_L1(id,vn,o)):NS.rzCardHtml_L1(id,vn,o)}
function rzTextOf_L3(id,vn){return NS.DOCL?withLang(NS.DOCL,()=>rzTextOf_L2(id,vn)):rzTextOf_L2(id,vn)}
/* Orientierung: Pfeil neben dem Titel, kein Neuladen durch Herunterziehen, Eingaben gehen nicht versehentlich verloren */
{const st=document.createElement('style');st.textContent='html,body{overscroll-behavior-y:contain}.sheet{overscroll-behavior:contain}.sheet .bk{top:14px}.sheet .bk ~ h2{padding-left:38px}';document.head.appendChild(st)}
function sheetDirty(){const s=document.getElementById('sheet');return !!s&&[...s.querySelectorAll('textarea:not([readonly])')].some(t=>t.value.trim().length>=3)}
document.addEventListener('click',e=>{const t=e.target;if(t&&t.closest){if(t.closest('#dim')&&sheetDirty()){e.stopPropagation();e.preventDefault();NS.toast('Im Fenster stehen Eingaben. Zum Schließen nutze das X.');return}if(t.closest('#sheet .x'))draftsClear()}},true);
const DR_IDS=['rzit','invt','pt'];
NS.DR_IDS=DR_IDS;
function draftsClear(){DR_IDS.forEach(id=>{try{localStorage.removeItem('inciheinz-draft-'+id)}catch(_){}})}
document.addEventListener('input',e=>{const t=e.target;if(t&&DR_IDS.includes(t.id)){try{localStorage.setItem('inciheinz-draft-'+t.id,JSON.stringify({t:Date.now(),v:t.value}))}catch(_){}}});
function idraftRestore(){DR_IDS.forEach(id=>{const e=document.getElementById(id);if(!e||e.value.trim())return;try{const d=JSON.parse(localStorage.getItem('inciheinz-draft-'+id)||'null');if(d&&d.v&&Date.now()-d.t<36e5){e.value=d.v;e.insertAdjacentHTML('afterend','<div class="s">Dein Text von eben wurde wiederhergestellt.</div>')}}catch(_){}})}
function openSheet_L4(h){NS.openSheet_L3(h);idraftRestore()}
function invCommit_L2(){const r=NS.invCommit_L1.apply(this,arguments);if(!document.getElementById('sheet'))draftsClear();return r}
function rzImportOpen_L3(){const r=NS.rzImportOpen_L2.apply(this,arguments);if(!document.getElementById('sheet'))draftsClear();return r}
function prodApply_L6(){const r=NS.prodApply_L5.apply(this,arguments);if(!document.getElementById('sheet'))draftsClear();return r}
/* Import-Blatt des Lagers: Rechnung (KI) zusätzlich anbieten */
function sheetImport_L2(){NS.sheetImport_L1.apply(this,arguments);if(!NS.kiOn())return;const s=NS.shEl();if(!s||s.querySelector('#invrow'))return;const b=s.querySelector('.btns');const d=document.createElement('div');d.id='invrow';d.innerHTML='<div class="cap" style="margin:14px 0 2px">Mit KI</div>'+NS.rowH(['import','Rechnung importieren','Preise mit Rechnungsdatum eintragen',"sheetInv"]);if(b)b.parentNode.insertBefore(d,b);else s.appendChild(d);try{NS.trWalk(d)}catch(e){}}
Object.assign(NS.ACTIONS,{
  "rzxLang":function(event,a){rzxLang(a[0])},
  "rzsLang":function(event,a){rzsLang(a[0])},
  "mutSet":function(event,a){mutSet(a[0])}
});
