"use strict";
/* Start aplikace. */
(async()=>{
await zamek();                        // heslo; teprve potom jdou data přečíst
cards=load();cenik=cenikNacti();
window.addEventListener('hashchange',route);
window.addEventListener('online',odesliMesicne);
cards.forEach(upravKartu);
/* základní produkty se při prvním spuštění načtou jednou, pak už ne (aby se po smazání nevracely) */
if(!cards.length&&!ldJ('produkty-lite-zaklad',false)){seedZakladni();svJ('produkty-lite-zaklad',true)}
save(true);
zalohaVychozi();   // výchozí stav (základní produkty) se za „změnu od zálohy“ nepočítá
/* požádá prohlížeč, aby data nemazal (ne všechny prohlížeče vyhoví) */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
document.getElementById('btnCsv').onclick=exportProdukty;
route();
statStart();
pwaStart();
odesliMesicne();
})();
// Spuštění aplikace: nejdřív vykreslení, potom registrace service workeru.
