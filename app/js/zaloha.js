"use strict";
/* Záloha, import a hlídání úložiště. Čisté funkce bez obrazovky, aby šly testovat (tests/pravidla.js). */
const FORMAT='produkty-lite', FORMAT_VERZE=2;
/* Po kolika dnech bez zálohy se aplikace připomene. iOS maže data webových aplikací, které nejsou na ploše,
   po 7 dnech bez otevření [F ze zadání]; 5 dnů nechává rezervu. */
const ZALOHA_DNY=5;
const LS_ZAL='produkty-lite-zaloha';
let zalohaStav=ldJ(LS_ZAL,null)||{};
if(!zalohaStav.prvni){zalohaStav.prvni=Date.now();svJ(LS_ZAL,zalohaStav)}
const saveZal=()=>svJ(LS_ZAL,zalohaStav);

/* otisk dat (karty + ceník): podle něj poznáme, jestli se od poslední zálohy něco změnilo */
function zalohaHash(){
  const s=JSON.stringify({karty:kartyUlozene(),cenik,odberatele:odbNacti(),zakazky});let h=2166136261;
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
const zalohaData=()=>({format:FORMAT,verze:FORMAT_VERZE,exportovano:new Date().toISOString(),karty:kartyUlozene(),cenik,odberatele:odbNacti(),zakazky});

/* úložiště prohlížeče (localStorage): zhruba 5 milionů znaků [O]; varování od 80 % */
const ULOZ_LIMIT=5000000;
function ulozisteZnaky(){let n=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('produkty-lite-'))n+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}return n}
const ulozisteVarovani=n=>n>=ULOZ_LIMIT*0.8;

/* převod karet ze starších dat (z prototypu): bez schvalovacích stavů, spodek jen s rámem / bez rámu, verze místo revizí */
function upravKartu(c){
  ['stav','schvalil','schvalenoTs','revize','hist','nova'].forEach(k=>delete c[k]);if(!Array.isArray(c.verze))c.verze=[];
  if(c.p&&c.p.spodek==='bez')c.p.spodek='nohy';
  if(c.p&&!c.p.jakost)c.p.jakost=isRez(c.p)?2:(c.nazev||'').startsWith('EUR')?1:2;
  return c;
}

/* Je to soubor, který jde načíst? Vrací {ok, druh:'cenik'|'zaloha', hlaska}. */
function importDruh(data){
  const ne=hlaska=>({ok:false,hlaska});
  if(!jeObjekt(data)&&!Array.isArray(data))return ne('V souboru nejsou karty ani ceník.');
  if(data.format===CENIK_FORMAT)return {ok:true,druh:'cenik'};
  if(data.format===FORMAT&&+data.verze>FORMAT_VERZE)return ne('Záloha je z novější verze aplikace. Aktualizuj aplikaci.');
  if(!Array.isArray(data)&&!Array.isArray(data.karty))return data.cenik?{ok:true,druh:'cenik'}:ne('V souboru nejsou karty ani ceník.');
  return {ok:true,druh:'zaloha'};
}
/* Sloučí seznamy podle id, novější záznam vyhrává. */
function slouc(puvodni,nove,cas){
  const out=puvodni.slice();let pridano=0,zmeneno=0;
  nove.forEach(n=>{const i=out.findIndex(x=>x.id===n.id);
    if(i<0){out.push(n);pridano++}else if((n[cas]||0)>(out[i][cas]||0)){out[i]=n;zmeneno++}});
  return {out,pridano,zmeneno};
}
/* Načtení souboru: samostatný ceník, záloha aplikace, nebo soubor z prototypu. Neplatné záznamy se přeskočí.
   obnovit=false: doplní chybějící a novější záznamy, ceník a kapacity nechá být.
   obnovit=true: data nahradí obsahem zálohy (část, která v souboru není, zůstane). */
function zalohaImport(data,{obnovit=false}={}){
  const d=importDruh(data), nic={nove:0,akt:0,preskoceno:0};
  if(!d.ok)return {ok:false,hlaska:d.hlaska,...nic};
  if(d.druh==='cenik'){const r=cenikNahraj(data);return {ok:r.ok,hlaska:r.hlaska,...nic}}
  const list=Array.isArray(data)?data:data.karty;
  const karty=list.map(cistaKarta).filter(Boolean);let preskoceno=list.length-karty.length;
  if(obnovit&&list.length&&!karty.length)return {ok:false,hlaska:'V záloze není žádná platná karta. Data zůstala beze změny.',...nic,preskoceno};
  const k=slouc(obnovit?[]:cards,karty,'updated');cards=k.out;

  /* zakázky: samostatný seznam, ve starších zálohách údaj na kartě */
  const ids=new Set(cards.map(c=>c.id)), surove=Array.isArray(data.zakazky)?data.zakazky:null;
  const zak=(surove?surove.map(cistaZakazka):list.filter(c=>c&&cId(c.id)).map(zakZKarty)).filter(z=>z&&ids.has(z.karta));
  if(surove)preskoceno+=surove.length-zak.length;
  zakazky=slouc(obnovit?[]:zakazky,zak,'od').out;zakUloz();

  if(Array.isArray(data.odberatele)){
    const o=data.odberatele.map(cistyOdberatel).filter(Boolean);preskoceno+=data.odberatele.length-o.length;
    odbUloz(slouc(obnovit?[]:odbNacti(),o,'upraveno').out);
  }
  const pozn=preskoceno?` Přeskočeno neplatných záznamů: ${preskoceno}.`:'';
  if(obnovit){const cen=data.cenik?' '+cenikNahraj(data).hlaska:'';
    return {ok:true,nove:k.pridano,akt:k.zmeneno,preskoceno,hlaska:`Obnoveno ze zálohy, karet: ${cards.length}.${cen}${pozn}`}}
  return {ok:true,nove:k.pridano,akt:k.zmeneno,preskoceno,hlaska:`Doplněno: ${k.pridano} nových karet, ${k.zmeneno} aktualizovaných. Ceník zůstal beze změny.${pozn}`};
}
