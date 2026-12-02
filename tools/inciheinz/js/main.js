/* Einstieg der App: laedt alle Module in Schichtenreihenfolge (unten zuerst). */
import {Z} from './zustand.js';
import * as m_katalog from './katalog.js';
import * as m_sprache from './sprache.js';
import * as m_symbole from './symbole.js';
import * as m_basis from './basis.js';
import * as m_fach from './fach.js';
import * as m_io from './io.js';
import * as m_test from './test.js';
import * as m_rez from './rez.js';
import * as m_ui from './ui.js';
import * as m_lager from './lager.js';
import * as m_ki from './ki.js';
import * as m_kern from './kern.js';

/* Zugriff fuer Tests und Konsole: jeder Name ist auch als window.<Name> les- und (fuer Zustand) schreibbar */
const NSX={...m_katalog,...m_sprache,...m_symbole,...m_basis,...m_fach,...m_io,...m_test,...m_rez,...m_ui,...m_lager,...m_ki,...m_kern};
for(const k of Object.keys(NSX)){try{Object.defineProperty(window,k,{get:()=>NSX[k],set:()=>{},configurable:true})}catch(e){}}
for(const k of ["BZPRE","BZST","CAM","CCL","CCO","CH","CU","DOCL","DRG","DR_LAST","DR_PEND","ED","FI","HBUSY","HD","HIGN","HMAX","HT","IMP","INV","KI_AUS_BUSY","KI_BUSY","KI_GA","KI_GQ","KI_MAP","KI_MSG","KI_PHOTO","KI_PROD_BUSY","KI_RZ_BUSY","KI_SEND","KI_WIDX","LANG","LE","LIEFCB","LOC","NEU","OBS","OCRCB","OCRF","OCRX","PDFCTX","PH","PK","PP","R","RC","RCH","RE","RM","RZALTBK","RZAS","RZAV","RZDN","RZF","RZIM","RZINS","RZKIMODE","RZMODE","RZNR","RZPHCB","RZPK","RZQ","RZS","RZSU","RZW","RZX","RZ_CB","S","SETCTX","SHARE22","SNAV","SNAVCLICK","SNAVH","SNAVPEND","SNAVRAW","SNAVT","TOASTED","TRS","UNDO","UPD55","XF","XG","closeSheet","dlFile","mk","rzBN","rzBewOpen","rzNT","scan","sheetClear","stack"]){try{Object.defineProperty(window,k,{get:()=>Z[k],set:v=>{Z[k]=v},configurable:true})}catch(e){}}
/* Service Worker */
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){window.addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}})}
