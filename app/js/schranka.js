"use strict";
/* Automatické zálohy: zašifrovaná záloha se sama pošle do schránky správce (nastroje/zalohy/worker.mjs).
   Odchází jen to, co otevře správce svým klíčem. Nic jiného aplikace nikam neposílá.
   Prázdná adresa = vypnuto. Stejná adresa musí být i v index.html v Content-Security-Policy (connect-src). */
const SCHRANKA={url:''};
const ODESLAT_PO_MIN=60, NEODESLANO_DNY=3;
const schrankaKod=()=>ldJ(LS_SCHRANKA,null);   // kód pro zápis, leží jen v zašifrovaném úložišti
const schrankaZapnuta=()=>!!(SCHRANKA.url&&trezor&&schrankaKod()&&spravceKlic());
let odesila=false;

/* Pošle zálohu hned; výjimka = neodesláno. */
async function posliZalohu(kod){
  const hash=zalohaHash(), obsah=await zasifruj(zalohaData(),{verejny:spravceKlic(),obsah:'zaloha'});
  const r=await fetch(SCHRANKA.url,{method:'PUT',headers:{Authorization:'Bearer '+kod,'Content-Type':'application/json'},body:JSON.stringify(obsah),signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw new Error(r.status===401?'Kód nesedí.':'Schránka zálohu nepřijala ('+r.status+').');
  const ted=Date.now();
  Object.assign(zalohaStav,{odeslano:ted,odesHash:hash,posledni:ted,hash,odlozeno:0,neodeslanoOd:0});saveZal();
}
/* Má se teď poslat? Jen když se od poslední odeslané něco změnilo, nejvýš jednou za hodinu. */
const maOdeslat=(ted=Date.now())=>schrankaZapnuta()&&ted-(zalohaStav.odeslano||0)>=ODESLAT_PO_MIN*60000&&zalohaStav.odesHash!==zalohaHash();
async function odesliKdyzTreba(){
  if(odesila||!maOdeslat())return;
  odesila=true;
  try{await posliZalohu(schrankaKod())}
  catch(e){if(!zalohaStav.neodeslanoOd){zalohaStav.neodeslanoOd=Date.now();saveZal()}}   // zkusí to znovu za 5 minut
  finally{odesila=false}
}
function schrankaStart(){odesliKdyzTreba();setInterval(odesliKdyzTreba,5*60000)}
/* upozornění až po třech dnech neúspěchu, krátký výpadek internetu nikoho nezajímá */
const schrankaNejde=(ted=Date.now())=>schrankaZapnuta()&&zalohaStav.neodeslanoOd>0&&ted-zalohaStav.neodeslanoOd>=NEODESLANO_DNY*864e5;
function schrankaBar(){
  return schrankaNejde()?`<div class="stalebar">Automatická záloha se od ${fmtD(zalohaStav.neodeslanoOd)} nedaří odeslat. Zkontroluj internet. Když je v pořádku, dej vědět správci. <button data-klik="zalohuj">Zálohovat do souboru</button></div>`:'';
}
async function nastavSchranku(){
  if(!spravceKlic()){toast('Nejdřív nastav klíč správce.');return}
  const v=await dialog({title:'Automatické zálohy',text:'Kód ti dá správce. Záloha se pak odesílá sama, otevře ji jen on.',fields:[{k:'kod',label:'Kód pro zálohy',req:true,pass:true}],ok:'Zapnout'});
  if(!v)return;
  try{await posliZalohu(v.kod);svJ(LS_SCHRANKA,v.kod);renderMain();toast('Zapnuto, první záloha je odeslaná.')}
  catch(e){toast(e.message==='Kód nesedí.'?e.message:'Zálohu se nepodařilo odeslat, nic se nezapnulo.')}
}
