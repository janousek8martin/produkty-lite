"use strict";
/* Start aplikace. */
window.addEventListener('hashchange',route);
/* převod starších dat (z prototypu): bez schvalovacích stavů, spodek jen s rámem / bez rámu, verze místo revizí */
cards.forEach(c=>{['stav','schvalil','schvalenoTs','revize','hist'].forEach(k=>delete c[k]);if(!c.verze)c.verze=[];
  if(c.p&&c.p.spodek==='bez')c.p.spodek='nohy';if(c.p&&!c.p.jakost)c.p.jakost=isRez(c.p)?2:(c.nazev||'').startsWith('EUR')?1:2});
/* základní produkty se při prvním spuštění načtou jednou, pak už ne (aby se po smazání nevracely) */
if(!cards.length&&!ldJ('produkty-lite-zaklad',false)){seedZakladni();svJ('produkty-lite-zaklad',true)}
save(true);
document.getElementById('btnCeny').onclick=()=>{nastavCeny(!vidiCeny());route();navUpd()};
route();
