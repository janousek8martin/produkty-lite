"use strict";
/* Automatické zálohy: zašifrovaná záloha se sama pošle skriptu v účtu Google správce (nastroje/zalohy/skript.gs).
   Odchází jen to, co otevře správce svým klíčem. Nic jiného aplikace nikam neposílá.
   Prázdná adresa = vypnuto. Celá adresa skriptu (…/exec) musí být i v index.html v Content-Security-Policy (connect-src),
   spolu s https://script.googleusercontent.com, odkud Google vrací odpověď. */
const SCHRANKA={url:'https://script.google.com/macros/s/AKfycby9Ia4wNSWfJu-913EFSIH1-s2_Akiv4h8_y4iPLYDWwgGvTEx7jH2luum2ZbnfQ9LS/exec'};
const ODESLAT_PO_MIN=60, NEODESLANO_DNY=3;
const schrankaKod=()=>ldJ(LS_SCHRANKA,null);   // kód pro zápis, leží jen v zašifrovaném úložišti
const schrankaZapnuta=()=>!!(SCHRANKA.url&&trezor&&schrankaKod()&&spravceKlic());
let odesila=false;

/* Pošle zálohu hned; výjimka = neodesláno. */
async function posliZalohu(kod){
  const hash=zalohaHash(), obsah=await zasifruj(zalohaData(),{verejny:spravceKlic(),obsah:'zaloha'});
  /* text/plain: na jiný typ by se prohlížeč napřed ptal požadavkem, na který Google skript neumí odpovědět */
  const r=await fetch(SCHRANKA.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify({kod,zaloha:obsah}),signal:AbortSignal.timeout(60000)});
  const o=await r.json();   // skript vrací stav 200 i při odmítnutí, rozhoduje obsah odpovědi
  if(!o||o.ok!==true)throw new Error(o&&o.chyba==='kod'?'Kód nesedí.':'Skript zálohu nepřijal.');
  const ted=Date.now();
  Object.assign(zalohaStav,{odeslano:ted,odesHash:hash,posledni:ted,hash,odlozeno:0,neodeslanoOd:0});saveZal();
}
/* Má se teď poslat? Každý den, kdy se aplikace otevře, aspoň jednou (správce pozná, že zálohy chodí),
   potom jen po změně a nejvýš jednou za hodinu. */
const maOdeslat=(ted=Date.now())=>{
  if(!schrankaZapnuta())return false;
  const od=zalohaStav.odeslano||0;
  return denKlic(new Date(od))!==denKlic(new Date(ted))||ted-od>=ODESLAT_PO_MIN*60000&&zalohaStav.odesHash!==zalohaHash();
};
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
