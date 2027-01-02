"use strict";
/* Kontrola karty před uložením (krok 7) a porovnání dvou verzí (krok 8). Čisté funkce bez obrazovky, testují se v tests/pravidla.js.
   CHYBA = karta nedává smysl (nejde vyrobit / nejde spočítat) a uložení se zablokuje.
   VAROVÁNÍ = neobvyklé, ale možné; jen upozorní a uložit jde. */

/* Meze „obvyklého“ rozměru v mm [O: odhad pro dřevěné palety a řezivo, vlastník je může změnit]. */
const MEZE={
  pal:{L:[300,2500],W:[300,2500],H:[60,400]},
  rez:{t:[10,300],w:[20,500],L:[50,8000]}
};
/* Hlášky z warnings() v core.js, které jsou chyby (karta se nedá postavit). Zbylé hlášky jsou varování. */
const CHYBOVE_HLASKY=[/^Vrchní desky se nevejdou/,/^Nohy \(spodní desky\) se překrývají/,/^Kostky se v noze překrývají/];

function kontrola(c){
  const chyby=[],varovani=[];
  if(!c||!c.p)return {chyby:['Karta nemá žádné parametry.'],varovani};
  if(!String(c.nazev||'').trim())chyby.push('Vyplň název karty.');
  const miss=missing(c.p);
  const rez=isRez(c.p);
  /* neplatné číslo (záporné, nečíselné) poznáme i u vyplněných polí; prázdné pole řeší missing() */
  if(miss.length)chyby.push('Chybí rozměry: '+miss.map(k=>MISS_NAZEV[k]||k).join(', ')+'.');
  if(miss.length)return {chyby,varovani};
  const e=eff(c.p),g=geom(e);
  warnings(e,g).forEach(h=>(CHYBOVE_HLASKY.some(r=>r.test(h))?chyby:varovani).push(h));
  /** @param {string} nazev @param {number} v @param {number[]} rozsah */
  const mez=(nazev,v,[a,b])=>{if(v<a||v>b)varovani.push(`${nazev} ${fmt(v)} mm je mimo obvyklý rozsah ${fmt(a)} až ${fmt(b)} mm. Zkontroluj, že nechybí nula nebo naopak.`)};
  if(rez){mez('Tloušťka',+c.p.t,MEZE.rez.t);mez('Šířka',+c.p.w,MEZE.rez.w);mez('Délka',+c.p.L,MEZE.rez.L)}
  else{mez('Délka palety',g.L,MEZE.pal.L);mez('Šířka palety',g.W,MEZE.pal.W);mez('Výška palety',g.z4??g.H,MEZE.pal.H)}
  if(!rez&&c.p.cenaM3!=null&&c.p.cenaM3!==''&&!(+c.p.cenaM3>=0))chyby.push('Vlastní cena za m³ musí být číslo, nula nebo víc.');
  return {chyby,varovani};
}
const MISS_NAZEV={L:'délka',W:'šířka',t:'tloušťka',w:'šířka','kostka.l':'délka kostky','kostka.h':'výška kostky','kostka.wOut':'šířka kostky','kostka.wIn':'šířka vnitřní kostky',
  'svlak.w':'šířka svlaku','svlak.t':'tloušťka svlaku','vrch.t':'tloušťka vrchní desky','vrch.wS':'šířka široké vrchní desky','vrch.wU':'šířka úzké vrchní desky',
  'spodni.t':'tloušťka spodní desky','spodni.wOut':'šířka spodní desky','spodni.wIn':'šířka vnitřní spodní desky'};

/* ---------- porovnání dvou verzí karty ---------- */
const POPISKY={nazev:'Název',kod:'Kód',popis:'Popis',poznamka:'Poznámka',L:'Délka',W:'Šířka',t:'Tloušťka',w:'Šířka',nohy:'Počet noh',kostek:'Kostek na nohu',
  ruzne:'Vnitřní nohy jiné',spodek:'Spodní rám',rohy:'Zkosené rohy',ispm:'Tepelná úprava ISPM 15',jakost:'Jakost','spodni.t':'Spodní deska: tloušťka','spodni.wOut':'Spodní deska: šířka krajní',
  'spodni.wIn':'Spodní deska: šířka vnitřní','spodni.wRam':'Spodní rám: šířka','spodni.frez':'Frézované spodní desky','kostka.l':'Kostka: délka','kostka.h':'Kostka: výška',
  'kostka.wOut':'Kostka: šířka krajní','kostka.wIn':'Kostka: šířka vnitřní','svlak.w':'Svlak: šířka','svlak.t':'Svlak: tloušťka','vrch.t':'Vrchní deska: tloušťka',
  'vrch.wS':'Vrchní deska: široká','vrch.wU':'Vrchní deska: úzká','vrch.vzor':'Vzor vrchních desek',cenSk:'Skupina řeziva',cenaM3:'Vlastní cena za m³',
  'nos.kg':'Nosnost (kg)','nos.uloz':'Nosnost: uložení','nos.zat':'Nosnost: zatížení','nos.prost':'Nosnost: prostředí','nos.rez':'Nosnost: rezerva (%)'};
function plochy(o,pre='',out={}){
  Object.keys(o||{}).forEach(k=>{const v=o[k],cesta=pre+k;
    if(v&&typeof v==='object'&&!Array.isArray(v))plochy(v,cesta+'.',out);else out[cesta]=v});
  return out;
}
const hodn=v=>v===true?'ano':v===false?'ne':(v===undefined||v===null||v==='')?'—':typeof v==='number'?fmt(v):String(v);
function zmenyPoli(a,b){
  const A={nazev:a.nazev,popis:a.popis,poznamka:a.poznamka,...plochy(a.p)},B={nazev:b.nazev,popis:b.popis,poznamka:b.poznamka,...plochy(b.p)};
  const out=[];
  new Set([...Object.keys(A),...Object.keys(B)]).forEach(k=>{
    const x=A[k]??'',y=B[k]??'';if(String(x)===String(y))return;
    if(k.startsWith('hreb.'))return;   // hřebíky shrne řádek „hřebíků“ níže
    out.push({pole:k,popis:POPISKY[k]||k,pred:hodn(A[k]),po:hodn(B[k])});
  });
  return out;
}
function souhrnKarty(c){
  if(!c||!c.p||missing(c.p).length)return null;
  const e=eff(c.p),g=geom(e),kus=kusovnik(e,g);
  return {desek:kus.reduce((s,r)=>s+r.ks,0),hrebiku:g.rez?0:hrebiky(e,g).reduce((s,h)=>s+h.ks,0),
    m3:g.rez?g.H*g.W*g.L/1e9:kus.reduce((s,r)=>s+r.d*r.s*r.t*r.ks,0)/1e9,
    cena:(cenaKc(c)||{}).celkem??null,rozmer:g.rez?`${fmt(g.H)}×${fmt(g.W)}×${fmt(g.L)}`:`${fmt(g.L)}×${fmt(g.W)}×${fmt(g.z4)}`,rez:g.rez};
}
const znam=(d,j,f=n=>fmt(n))=>`${d>0?'+':'−'}${f(Math.abs(d))}${j?' '+j:''}`;
function porovnej(stara,nova){
  const pole=zmenyPoli(stara,nova),a=souhrnKarty(stara),b=souhrnKarty(nova),vety=[];
  if(a&&b){
    if(a.rozmer!==b.rozmer)vety.push(`rozměr ${a.rozmer} → ${b.rozmer} mm`);
    if(!a.rez&&a.desek!==b.desek)vety.push(`${znam(b.desek-a.desek,Math.abs(b.desek-a.desek)===1?'deska':Math.abs(b.desek-a.desek)<5?'desky':'desek')}`);
    if(!a.rez&&a.hrebiku!==b.hrebiku)vety.push(`${znam(b.hrebiku-a.hrebiku,'hřebíků')}`);
    if(Math.abs(b.m3-a.m3)>5e-7)vety.push(`řezivo ${znam(b.m3-a.m3,'m³',n=>n2(n,4))}`);
    if(a.cena!=null&&b.cena!=null&&kcR(a.cena)!==kcR(b.cena)){
      const d=kcR(b.cena-a.cena),pct=a.cena?` (${d>0?'+':'−'}${n2(Math.abs(d/a.cena*100),1)} %)`:'';
      vety.push(`cena ${kcF(a.cena)} → ${kcF(b.cena)}, ${znam(d,'Kč',n=>n2(n,2))}${pct}`);
    }
  }
  return {pole,vety,souhrnPred:a,souhrnPo:b,beze:!pole.length&&!hrebiky_zmena(stara,nova)};
}
const hrebiky_zmena=(a,b)=>JSON.stringify(a.p&&a.p.hreb)!==JSON.stringify(b.p&&b.p.hreb);
