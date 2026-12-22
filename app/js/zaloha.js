"use strict";
/* Záloha, import a hlídání úložiště. Čisté funkce bez obrazovky, aby šly testovat (tests/pravidla.js). */
const FORMAT='produkty-lite', FORMAT_VERZE=1;
/* Po kolika dnech bez zálohy se aplikace připomene. iOS maže data webových aplikací, které nejsou na ploše,
   po 7 dnech bez otevření [F ze zadání]; 5 dnů nechává rezervu. */
const ZALOHA_DNY=5;
const LS_ZAL='produkty-lite-zaloha';
let zalohaStav=ldJ(LS_ZAL,null)||{};
if(!zalohaStav.prvni){zalohaStav.prvni=Date.now();svJ(LS_ZAL,zalohaStav)}
const saveZal=()=>svJ(LS_ZAL,zalohaStav);

/* otisk dat (karty + ceník): podle něj poznáme, jestli se od poslední zálohy něco změnilo */
function zalohaHash(){
  const s=JSON.stringify({karty:cards,cenik,odberatele:odbNacti()});let h=2166136261;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}
  return (h>>>0).toString(16)+':'+s.length;
}
/* Má se teď zobrazit připomínka? Jen když jsou data, od zálohy se změnila, uplynulo ZALOHA_DNY a není odloženo. */
function zalohaPotreba({now,posledni,prvni,odlozeno,pocet,zmenilo}){
  if(!pocet||!zmenilo)return false;
  if(odlozeno&&now<odlozeno)return false;
  return now-(posledni||prvni||now)>=ZALOHA_DNY*864e5;
}
const zalohaPripomenout=()=>zalohaPotreba({now:Date.now(),posledni:zalohaStav.posledni,prvni:zalohaStav.prvni,odlozeno:zalohaStav.odlozeno,pocet:cards.length,zmenilo:zalohaStav.hash!==zalohaHash()});
/* po stažení zálohy; poprvé (po načtení základních produktů) i jako výchozí bod, aby se nepřipomínala nezměněná data */
function zalohaOznac(){zalohaStav.posledni=Date.now();zalohaStav.hash=zalohaHash();zalohaStav.odlozeno=0;saveZal()}
function zalohaVychozi(){if(!zalohaStav.hash){zalohaStav.hash=zalohaHash();saveZal()}}
function zalohaOdloz(dny=1){zalohaStav.odlozeno=Date.now()+dny*864e5;saveZal()}
const zalohaData=()=>{const s=statNacti();return {format:FORMAT,verze:FORMAT_VERZE,exportovano:new Date().toISOString(),karty:cards,cenik,odberatele:odbNacti(),statistiky:{od:s.od,dny:s.dny},...(spravaNacti()?{sprava:spravaNacti()}:{})}};
/* záznamy o používání ze zálohy: doplní jen dny, které v zařízení nejsou */
function zalohaStatistiky(z){
  if(!z||!z.dny||typeof z.dny!=='object')return;
  const d=statNacti();
  Object.entries(z.dny).forEach(([den,v])=>{if(!d.dny[den]&&v&&v.obrazovky){d.dny[den]=v;if(!d.od||den<d.od)d.od=den}});
  svJ(STAT_KLIC,d);
}

/* úložiště prohlížeče (localStorage): zhruba 5 milionů znaků [O]; varování od 80 % */
const ULOZ_LIMIT=5000000;
function ulozisteZnaky(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('produkty-lite-'))n+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return n}
const ulozisteVarovani=n=>n>=ULOZ_LIMIT*0.8;

/* převod karet ze starších dat (z prototypu): bez schvalovacích stavů, spodek jen s rámem / bez rámu, verze místo revizí */
function upravKartu(c){
  ['stav','schvalil','schvalenoTs','revize','hist'].forEach(k=>delete c[k]);if(!Array.isArray(c.verze))c.verze=[];
  if(c.p&&c.p.spodek==='bez')c.p.spodek='nohy';
  if(c.p&&!c.p.jakost)c.p.jakost=isRez(c.p)?2:(c.nazev||'').startsWith('EUR')?1:2;
  return c;
}
const kartaPlatna=c=>!!c&&typeof c==='object'&&typeof c.id==='string'&&c.id!==''&&!!c.p&&typeof c.p==='object';

/* Načtení souboru: samostatný ceník, záloha aplikace, nebo soubor z prototypu. Neplatné karty se přeskočí. */
function zalohaImport(data){
  if(data&&data.format===CENIK_FORMAT){const r=cenikNahraj(data);return {ok:r.ok,hlaska:r.hlaska,nove:0,akt:0,preskoceno:0}}
  if(data&&data.format===FORMAT&&+data.verze>FORMAT_VERZE)return {ok:false,hlaska:'Záloha je z novější verze aplikace. Aktualizuj aplikaci.',nove:0,akt:0,preskoceno:0};
  const list=Array.isArray(data)?data:(data&&Array.isArray(data.karty)?data.karty:null);
  if(!list&&!(data&&data.cenik))return {ok:false,hlaska:'V souboru nejsou karty ani ceník.',nove:0,akt:0,preskoceno:0};
  let nove=0,akt=0,preskoceno=0;
  (list||[]).forEach(c=>{
    if(!kartaPlatna(c)){preskoceno++;return}
    const k=upravKartu(c),i=cards.findIndex(x=>x.id===k.id);
    if(i<0){cards.push(k);nove++}else if((k.updated||0)>(cards[i].updated||0)){cards[i]=k;akt++}
  });
  if(data&&data.statistiky)zalohaStatistiky(data.statistiky);
  if(data&&data.odberatele)odbSlouc(data.odberatele);
  let cen='';if(data&&data.cenik)cen=' '+cenikNahraj(data).hlaska;
  return {ok:true,nove,akt,preskoceno,hlaska:`Import: ${nove} nových karet, ${akt} aktualizovaných${preskoceno?`, ${preskoceno} přeskočeno (neplatné)`:''}.${cen}`};
}
