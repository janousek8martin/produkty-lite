"use strict";
/* Výroba: co se právě vyrábí a jak je vytížená pila a výroba.
   Zakázka je jen údaj na kartě: karta.vyroba = { ks, odb, od, dotaz? }. Kapacity jsou v cenik.kapacita
   = { pila: m³ kulatiny za den, vytez: % řeziva z kulatiny, palety: ks za den }. Obojí jde do zálohy. */
const MESIC_DNI=21,   // plný pruh = měsíc pracovních dní
   BEZ_KAPACIT_DNI=7, ZNOVU_DNI=2;

const kapacity=()=>cenik.kapacita||{};
const veVyrobe=()=>cards.filter(c=>c.vyroba&&c.vyroba.ks>0).sort((a,b)=>a.vyroba.od-b.vyroba.od);

/* posun o n pracovních dní (po–pá; svátky se nepočítají) */
function pracovniDny(od,n){
  const d=new Date(od);
  while(n>0){d.setDate(d.getDate()+1);if(d.getDay()%6)n--}
  return d.getTime();
}
/* dny práce, které zakázka zabere; null = chybí údaj (kapacita nebo rozměry) */
function praceZakazky(c,k){
  const x=cenaKarty(c), ks=c.vyroba.ks;
  return {
    pila:x&&k.pila>0&&k.vytez>0?x.m3*ks/(k.vytez/100)/k.pila:null,
    vyroba:!isRez(c.p)&&k.palety>0?ks/k.palety:null
  };
}
function vytizeni(seznam,k){
  return seznam.reduce((s,c)=>{const p=praceZakazky(c,k);s.pila+=p.pila||0;s.vyroba+=p.vyroba||0;return s},{pila:0,vyroba:0});
}
/* Kdy se na zakázku zeptat: až by při práci popořadě měla být hotová. Bez kapacit za týden. */
function terminDotazu(c,seznam,k){
  const v=c.vyroba;
  if(v.dotaz)return v.dotaz;
  const fronta=vytizeni(seznam.slice(0,seznam.indexOf(c)+1),k), dni=Math.max(fronta.pila,fronta.vyroba);
  return pracovniDny(v.od,dni>0?Math.max(1,Math.ceil(dni-1e-9)):BEZ_KAPACIT_DNI);
}

/* ---------- obrazovka ---------- */
const dnyText=d=>{const x=Math.ceil(d*10-1e-9)/10;return `práce na ${x.toLocaleString('cs-CZ')} ${x===1?'den':!Number.isInteger(x)?'dne':x>=2&&x<=4?'dny':'dní'}`};
const odbJmeno=id=>{const o=id&&odbNacti().find(x=>x.id===id);return o?o.nazev:''};
function pruh(nazev,dni){
  return `<div class="vyrr"><span>${nazev}</span><span>${dni>0?dnyText(dni):'volno'} z ${MESIC_DNI} v měsíci</span></div><div class="vyrt${dni>MESIC_DNI?' plno':''}"><i style="width:${Math.min(100,dni/MESIC_DNI*100)}%"></i></div>`;
}
/* panel nad seznamem produktů */
function vyrobaPanel(){
  const k=kapacity(), a=veVyrobe(), pila=k.pila>0&&k.vytez>0, vyr=k.palety>0;
  if(!a.length&&!pila&&!vyr)return '';
  const s=vytizeni(a,k), ted=Date.now();
  const dotazy=a.filter(c=>terminDotazu(c,a,k)<=ted).map(c=>`<div class="vyrdotaz"><span>Ještě se vyrábí <b>${esc(c.nazev||'Bez názvu')}</b> (${c.vyroba.ks} ks)?</span>
    <button class="primary" onclick="vyrobaTrva('${c.id}')">Ano</button><button onclick="vyrobaKonec('${c.id}')">Ne</button></div>`).join('');
  return `<section class="panel vyr">${pila?pruh('Pila',s.pila):''}${vyr?pruh('Výroba',s.vyroba):''}
    ${a.length?`<ul>${a.map(c=>`<li><span>${new Date(c.vyroba.od).toLocaleDateString('cs-CZ')} · <a href="#karta-${c.id}">${esc(c.nazev||'Bez názvu')}</a> · ${c.vyroba.ks} ks${odbJmeno(c.vyroba.odb)?' · '+esc(odbJmeno(c.vyroba.odb)):''}</span><button onclick="vyrobaKonec('${c.id}')">Odstranit</button></li>`).join('')}</ul>`:''}
    <button onclick="nastavKapacity()">${pila||vyr?'Kapacity':'Nastavit kapacity'}</button></section>${dotazy}`;
}
function prekresliPoVyrobe(){detail.hidden?renderMain():openView()}
function vyrobaTrva(id){
  const c=cards.find(x=>x.id===id);if(!c||!c.vyroba)return;
  c.vyroba.dotaz=pracovniDny(Date.now(),ZNOVU_DNI);c.updated=Date.now();save(true);prekresliPoVyrobe();
}
function vyrobaKonec(id){
  const c=cards.find(x=>x.id===id);if(!c)return;
  delete c.vyroba;c.updated=Date.now();save(true);prekresliPoVyrobe();toast('Vyřazeno z výroby.');
}
async function nastavKapacity(){
  const k=kapacity(), t=x=>x>0?String(x).replace('.',','):'';
  const v=await dialog({title:'Kapacity',text:'Prázdné pole = ukazatel se nezobrazí.',fields:[
    {k:'pila',label:'Pila: kolik m³ kulatiny pořeže denně',value:t(k.pila)},
    {k:'vytez',label:'Výtěžnost: kolik % řeziva z kulatiny vyjde',value:t(k.vytez)},
    {k:'palety',label:'Výroba: kolik palet denně',value:t(k.palety)}],ok:'Uložit'});
  if(!v)return;
  const n=x=>{const y=numCz(x);return y>0?y:undefined};
  cenik.kapacita={pila:n(v.pila),vytez:n(v.vytez)>100?100:n(v.vytez),palety:n(v.palety)};
  saveCen();renderMain();
}
async function dejDoVyroby(){
  const odb=odbSerazeni();
  const v=await dialog({title:'Dát do výroby',fields:[{k:'ks',label:'Počet kusů',req:true},{k:'odb',label:'Pro koho',options:[['','– neuvedeno –'],...odb.map(o=>[o.id,o.nazev])]}],ok:'Vyrábí se'});
  if(!v)return;
  const ks=Math.round(numCz(v.ks));
  if(!(ks>0)){toast('Zadej počet kusů.');return}
  cur.vyroba={ks,odb:v.odb,od:Date.now()};cur.updated=Date.now();save(true);openView();
}
async function pridejOdberatele(){
  const odb=odbSerazeni();
  const v=await dialog({title:'Přidat odběratele',fields:[
    ...(odb.length?[{k:'odb',label:'Odběratel',options:[['','– nový –'],...odb.map(o=>[o.id,o.nazev])]}]:[]),
    {k:'n',label:odb.length?'Název nového odběratele':'Název odběratele'},
    {k:'cena',label:'Cena za kus bez DPH (Kč)'}],ok:'Přidat'});
  if(!v)return;
  if(!v.odb&&!v.n){toast('Vyber odběratele, nebo napiš název nového.');return}
  const n=numCz(v.cena), cena=n>=0?n:null, a=odbNacti();
  let o=a.find(x=>v.odb?x.id===v.odb:x.nazev.toLocaleLowerCase('cs')===v.n.toLocaleLowerCase('cs'));
  if(!o){o={id:uid(),nazev:v.n,polozky:[]};a.push(o)}
  const p=o.polozky.find(x=>x.karta===cur.id);
  if(!p)o.polozky.push({karta:cur.id,cena});else if(cena!==null)p.cena=cena;
  o.upraveno=Date.now();odbUloz(a);openView();toast('Odběratel uložen.');
}
/* jména odběratelů v přehledu výroby nejdou kopírovat, stejně jako jinde */
['copy','cut','contextmenu','dragstart'].forEach(typ=>document.addEventListener(typ,e=>{
  if(e.target.closest&&e.target.closest('.vyr'))e.preventDefault();
}));
