"use strict";
/* Výroba: orientační přehled, jak je vytížená pila a výroba a kolik práce jde ještě přibrat. Není to řízení výroby.
   Zakázka = { id, karta, ks, odb, od, dotaz? }; na jeden produkt jich může být víc.
   Do vytížení se počítá celá, dokud ji někdo neoznačí za hotovou (pak se odstraní), vždy podle aktuální podoby karty.
   Kapacity jsou v cenik.kapacita = { pila: m³ kulatiny za den, vytez: % řeziva z kulatiny, palety: ks za den }. Obojí jde do zálohy. */
const LS_ZAK='produkty-lite-zakazky';
const MESIC_DNI=21,   // plný pruh = měsíc pracovních dní
   BEZ_KAPACIT_DNI=7, ZNOVU_DNI=2;
/** @type {Zakazka[]} */
let zakazky=[];       // načte start.js po odemčení
const zakNacti=()=>{const a=ldJ(LS_ZAK,[]);return Array.isArray(a)?a:[]};
const zakUloz=()=>svJ(LS_ZAK,zakazky);

const kapacity=()=>cenik.kapacita||{};
const kartaZak=z=>cards.find(c=>c.id===z.karta);
const veVyrobe=()=>zakazky.filter(kartaZak).sort((a,b)=>a.od-b.od);
const zakProKartu=id=>veVyrobe().filter(z=>z.karta===id);
const ksKarty=id=>zakProKartu(id).reduce((s,z)=>s+z.ks,0);

/* Do 28. 12. 2026 byla zakázka údaj na kartě (karta.vyroba). Převod na seznam; stálé id brání zdvojení při opakovaném importu. */
function zakZKarty(c){
  const v=c&&c.vyroba, ks=v?Math.round(+v.ks):0;if(!(ks>0))return null;
  return cistaZakazka({id:'z'+c.id,karta:c.id,ks,odb:v.odb,od:v.od,dotaz:v.dotaz});
}
function zakPreved(){
  const stare=cards.filter(c=>'vyroba' in c);if(!stare.length)return;
  stare.forEach(c=>{const z=zakZKarty(c);if(z&&!zakazky.some(x=>x.id===z.id))zakazky.push(z)});
  zakUloz();                            // nejdřív uložit zakázky, teprve potom je odebrat z karet
  stare.forEach(c=>delete c.vyroba);
}

/* posun o n pracovních dní (po–pá; svátky se nepočítají) */
function pracovniDny(od,n){
  const d=new Date(od);
  while(n>0){d.setDate(d.getDate()+1);if(d.getDay()%6)n--}
  return d.getTime();
}
/* dny práce na `ks` kusů; null = chybí údaj (kapacita nebo rozměry) nebo se dílny netýká (řezivo ve výrobě palet) */
function praceKusu(c,ks,k){
  const x=cenaKarty(c);
  return {
    pila:x&&k.pila>0&&k.vytez>0?x.m3*ks/(k.vytez/100)/k.pila:null,
    vyroba:!isRez(c.p)&&k.palety>0?ks/k.palety:null
  };
}
function vytizeni(seznam,k){
  return seznam.reduce((s,z)=>{const c=kartaZak(z);if(!c)return s;const p=praceKusu(c,z.ks,k);s.pila+=p.pila||0;s.vyroba+=p.vyroba||0;return s},{pila:0,vyroba:0});
}
/* Za kolik pracovních dní bude hotovo `ks` kusů, když přijdou na řadu po zakázkách `pred`. Pila a výroba běží souběžně,
   rozhoduje pomalejší; u řeziva jen pila. null = nejsou zadané kapacity. */
function odhadDni(c,ks,k,pred){
  const p=praceKusu(c,ks,k), f=vytizeni(pred,k);
  const dny=[p.pila===null?null:f.pila+p.pila,p.vyroba===null?null:f.vyroba+p.vyroba].filter(x=>x!==null);
  return dny.length?Math.max(1,Math.ceil(Math.max(...dny)-1e-9)):null;
}
/* Kdy se na zakázku zeptat: až by při práci popořadě měla být hotová. Bez kapacit za týden. */
function terminDotazu(z,seznam,k){
  if(z.dotaz)return z.dotaz;
  const c=kartaZak(z);
  return pracovniDny(z.od,(c&&odhadDni(c,z.ks,k,seznam.slice(0,seznam.indexOf(z))))||BEZ_KAPACIT_DNI);
}

/* ---------- obrazovka ---------- */
const dniSlovo=x=>x===1?'den':!Number.isInteger(x)?'dne':x>=2&&x<=4?'dny':'dní';
const dnyText=d=>{const x=Math.ceil(d*10-1e-9)/10;return `práce na ${x.toLocaleString('cs-CZ')} ${dniSlovo(x)}`};
const odbJmeno=id=>{const o=id&&odbNacti().find(x=>x.id===id);return o?o.zkratka:''};   // jen zkratka
function pruh(nazev,dni){
  const volno=Math.floor(MESIC_DNI-dni+1e-9);
  return `<div class="vyrp"><div class="vyrr"><span><b>${nazev}</b> · ${dni>0?dnyText(dni):'bez práce'}</span><span>${volno>0?`volno ${volno} z ${MESIC_DNI} dní`:'měsíc je plný'}</span></div><div class="vyrt${dni>MESIC_DNI?' plno':''}"><i style="width:${Math.min(100,dni/MESIC_DNI*100)}%"></i></div></div>`;
}
/* řádek zakázky: v přehledu i s názvem produktu, na kartě bez něj */
function zakRadek(z,sNazvem){
  const c=kartaZak(z), odb=odbJmeno(z.odb);
  return `<li><span>${new Date(z.od).toLocaleDateString('cs-CZ')}${sNazvem?` · <a href="#karta-${c.id}">${esc(c.nazev||'Bez názvu')}</a>`:''}${odb?' · '+esc(odb):''}</span>
    <span class="kusu">${z.ks} ks <button data-klik="zakHotovo" data-a="${z.id}">Hotovo</button></span></li>`;
}
/* panel nad seznamem produktů */
function vyrobaPanel(){
  const k=kapacity(), a=veVyrobe(), pila=k.pila>0&&k.vytez>0, vyr=k.palety>0;
  const s=vytizeni(a,k), ted=Date.now();
  const dotazy=a.filter(z=>terminDotazu(z,a,k)<=ted).map(z=>{const odb=odbJmeno(z.odb);
    return `<div class="vyrdotaz"><span>Ještě se vyrábí <b>${esc(kartaZak(z).nazev||'Bez názvu')}</b>${odb?' · '+esc(odb):''} (${z.ks} ks)?</span>
    <button class="primary" data-klik="zakTrva" data-a="${z.id}">Ano</button><button data-klik="zakHotovo" data-a="${z.id}">Ne, hotovo</button></div>`}).join('');
  return `${dotazy}<section class="panel vyr"><div class="vyrhl"><h3>Vytížení <small>odhad podle zadaných zakázek</small></h3><button data-klik="nastavKapacity">${pila||vyr?'Kapacity':'Nastavit kapacity'}</button></div>
    ${pila||vyr||!a.length?`<div class="vyrpruhy">${pila||!a.length?pruh('Pila',s.pila):''}${vyr||!a.length?pruh('Výroba',s.vyroba):''}</div>`:''}
    ${a.length?`<ul>${a.map(z=>zakRadek(z,true)).join('')}</ul>`:''}</section>`;
}
/* panel na kartě: zakázky jen na tento produkt */
function zakKartaHtml(c){
  const a=zakProKartu(c.id);
  return a.length?`<section class="panel vyr"><h3>Vyrábí se</h3><ul>${a.map(z=>zakRadek(z,false)).join('')}</ul></section>`:'';
}
/* odhad termínu při nacenění: nic se neukládá, zakázka nevznikne */
let odhadKs={karta:'',ks:''};
function odhadText(c){
  const ks=odhadKs.karta===c.id?Math.round(numCz(odhadKs.ks)):NaN;
  if(!(ks>0))return '';
  const d=odhadDni(c,ks,kapacity(),veVyrobe());
  return d===null?'':`<b>hotovo asi za ${d.toLocaleString('cs-CZ')} ${d===1?'pracovní den':d<=4?'pracovní dny':'pracovních dní'}</b> <small>odhad podle zadaných zakázek</small>`;
}
function odhadHtml(c){
  if(odhadDni(c,1,kapacity(),[])===null)return `<div class="cprice odhad"><small>Odhad termínu se ukáže po zadání kapacit.</small><button data-klik="nastavKapacity">Nastavit kapacity</button></div>`;
  return `<div class="cprice odhad"><label>Počet kusů <input type="number" inputmode="numeric" min="1" step="1" value="${odhadKs.karta===c.id?esc(odhadKs.ks):''}" data-psani="odhadZmen"></label><span id="odhad">${odhadText(c)}</span></div>`;
}
function odhadZmen(v){odhadKs={karta:cur.id,ks:v};detail.querySelector('#odhad').innerHTML=odhadText(cur)}

function prekresliPoVyrobe(){detail.hidden?renderMain():openView()}
function zakTrva(id){
  const z=zakazky.find(x=>x.id===id);if(!z)return;
  z.dotaz=pracovniDny(Date.now(),ZNOVU_DNI);zakUloz();prekresliPoVyrobe();
}
async function zakHotovo(id){
  const z=zakazky.find(x=>x.id===id);if(!z)return;
  const c=kartaZak(z), odb=odbJmeno(z.odb);
  const ok=await dialog({title:'Je zakázka hotová?',text:`${esc(c&&c.nazev||'Bez názvu')}${odb?' · '+esc(odb):''} · ${z.ks} ks. Zakázka se odstraní z přehledu.`,ok:'Hotovo, odstranit'});
  if(ok){zakazky=zakazky.filter(x=>x.id!==id);zakUloz();toast('Zakázka odstraněna.')}
  prekresliPoVyrobe();
}
async function nastavKapacity(){
  const k=kapacity(), t=x=>x>0?String(x).replace('.',','):'';
  const v=await dialog({title:'Kapacity',text:'Prázdné pole = ukazatel se nezobrazí.',fields:[
    {k:'pila',label:'Pila: kolik m³ kulatiny pořeže denně',value:t(k.pila)},
    {k:'vytez',label:'Výtěžnost: kolik % řeziva z kulatiny vyjde',value:t(k.vytez)},
    {k:'palety',label:'Výroba: kolik palet denně',value:t(k.palety)}],ok:'Uložit'});
  if(!v)return;
  cenik.kapacita=cistaKapacita({pila:numCz(v.pila),vytez:numCz(v.vytez),palety:numCz(v.palety)});
  saveCen();prekresliPoVyrobe();
}
async function dejDoVyroby(){
  if(missing(cur.p).length){toast('Nejdřív doplň v kartě všechny rozměry.');return}
  const odb=odbSerazeni();
  const v=await dialog({title:'Dát do výroby',fields:[{k:'ks',label:'Počet kusů',req:true,value:odhadKs.karta===cur.id?String(odhadKs.ks):''},{k:'odb',label:'Pro koho',options:[['','– neuvedeno –'],...odb.map(o=>[o.id,o.zkratka])]}],ok:'Vyrábí se'});
  if(!v)return;
  const ks=numCz(v.ks), ted=Date.now();
  const z=cistaZakazka({id:uid(),karta:cur.id,ks,odb:v.odb,od:ted});
  if(!z){toast('Zadej počet kusů jako celé číslo.');return}
  z.dotaz=terminDotazu(z,[...veVyrobe(),z],kapacity());   // termín se určí jednou, ať se po dokončení jiné zakázky nezačne ptát dřív
  zakazky.push(z);zakUloz();odhadKs={karta:'',ks:''};openView();toast('Zakázka zadána.');
}
async function pridejOdberatele(){
  const odb=odbSerazeni();
  const v=await dialog({title:'Přidat odběratele',fields:[
    ...(odb.length?[{k:'odb',label:'Odběratel',options:[['','– nový –'],...odb.map(o=>[o.id,o.zkratka])]}]:[]),
    {k:'n',label:odb.length?'Název nového odběratele':'Název odběratele'},
    {k:'cena',label:'Cena za kus bez DPH (Kč)'}],ok:'Přidat'});
  if(!v)return;
  if(!v.odb&&!v.n){toast('Vyber odběratele, nebo napiš název nového.');return}
  const n=numCz(v.cena), cena=n>=0?n:null, a=odbNacti();
  let o=a.find(x=>v.odb?x.id===v.odb:x.nazev.toLocaleLowerCase('cs')===v.n.toLocaleLowerCase('cs'));
  if(!o){o={id:uid(),nazev:v.n,upraveno:0,polozky:[]};a.push(o)}
  if(!o.polozky.some(x=>x.karta===cur.id))o.polozky.push({karta:cur.id,cena:null});
  if(cena!==null)odbNastavCenu(o,cur.id,cena);
  o.upraveno=Date.now();odbUloz(a);openView();toast('Odběratel uložen.');
}
/* jména odběratelů v přehledu výroby nejdou kopírovat, stejně jako jinde */
['copy','cut','contextmenu','dragstart'].forEach(typ=>document.addEventListener(typ,e=>{
  if(e.target.closest&&e.target.closest('.vyr'))e.preventDefault();
}));
