import {NS} from './ns.js';
NS.saveVessEdit=saveVessEdit;
/* Mengenmodell: Die Gesamtmenge (i.total) ist die einzige Wahrheit. Gefäße beschreiben nur Verpackung,
   Nenninhalt und Lagerort. Sie ändern die Menge nie, außer wenn noch gar keine Menge eingetragen ist. */
/* sheetVessel: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
/* saveVessel: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function saveVessEdit(id,vid){const i=NS.getI(id);const v=i.vessels.find(x=>x.id===vid);const c=NS.num(NS.val('vc'));if(!(c>0)){NS.$('#er').textContent='Bitte den Nenninhalt eingeben.';return}
v.cap=NS.toB(c,NS.val('vu'));v.ort=NS.VS.ort;NS.save();NS.draw();NS.toast('Gefäß geändert')}
/* rzTake: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
