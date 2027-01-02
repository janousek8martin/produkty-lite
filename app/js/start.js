"use strict";
/* Start aplikace. */
(async()=>{
await jedineOkno();
zalohaStav=ldJ(LS_ZAL,null)||zalohaStav;   // druhé okno mohlo mezitím zálohovat
if(!await relaceObnov())await zamek();   // heslo; teprve potom jdou data přečíst
await relaceUloz();
odbUloz(odbNacti());                  // doplní zkratky odběratelům z dřívějška
cards=load();cenik=cenikNacti();zakazky=zakNacti();
/* úklid po odstraněném měření a odesílání */
['produkty-lite-stat','produkty-lite-stat-ok','produkty-lite-sprava','produkty-lite-odeslano'].forEach(k=>localStorage.removeItem(k));
window.addEventListener('hashchange',route);
cards.forEach(upravKartu);
zakPreved();                          // zakázky uložené dřív na kartách
/* základní produkty se při prvním spuštění načtou jednou, pak už ne (aby se po smazání nevracely) */
if(!cards.length&&!ldJ('produkty-lite-zaklad',false)){seedZakladni();svJ('produkty-lite-zaklad',true)}
vratRozepsane();
save(true);
zalohaVychozi();   // výchozí stav (základní produkty) se za „změnu od zálohy“ nepočítá
/* požádá prohlížeč, aby data nemazal (ne všechny prohlížeče vyhoví) */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
document.getElementById('btnCsv').onclick=exportProdukty;
route();
schrankaStart();
pwaStart();
})();
// Spuštění aplikace: nejdřív vykreslení, potom registrace service workeru.
