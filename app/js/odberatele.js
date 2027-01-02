"use strict";
/* Odběratelé: kdo co bere a za kolik. Interní údaj: jde jen do zálohy (zašifrované), nikdy do tisku ani CSV. */
const LS_ODB='produkty-lite-odberatele';
/** @returns {Odberatel[]} */
const odbNacti=()=>{const a=ldJ(LS_ODB,[]);return Array.isArray(a)?a:[]};
const odbUloz=a=>svJ(LS_ODB,odbDoplnZkratky(a));
/* Zkratka: v seznamech, na kartě i ve výrobě je vidět jen ona, celé jméno až po rozkliknutí odběratele. Každá je jen jednou. */
function navrhZkratky(nazev,obsazene){
  const slova=nazev.replace(/[,\s]+(s\.?\s*r\.?\s*o\.?|a\.?\s*s\.?|k\.?\s*s\.?|v\.?\s*o\.?\s*s\.?)$/i,'').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const z=(slova.length>1?slova.slice(0,3).map(s=>s[0]).join(''):(slova[0]||'?').slice(0,3)).toLocaleUpperCase('cs');
  let n=1;while(obsazene.has(n>1?z+n:z))n++;
  return n>1?z+n:z;
}
function odbDoplnZkratky(a){
  const mam=new Set();   // nejdřív zadané zkratky, teprve potom se navrhují chybějící
  a.forEach(o=>{if(o.zkratka&&!mam.has(o.zkratka))mam.add(o.zkratka);else delete o.zkratka});
  a.forEach(o=>{if(!o.zkratka){o.zkratka=navrhZkratky(o.nazev,mam);mam.add(o.zkratka)}});
  return a;
}
const cistaZkratka=x=>cText(x).trim().toLocaleUpperCase('cs').slice(0,8);

/* Cena pro odběratele. Každá nová cena se sama zapíše do historie nabídek; oprava ve stejný den přepíše dnešní záznam.
   Název výrobku se ukládá také, aby šla historie číst i po smazání karty. */
/** @param {Odberatel} o @param {string} karta @param {number|null} cena */
function odbNastavCenu(o,karta,cena,ted=Date.now()){
  const p=o.polozky.find(x=>x.karta===karta);if(!p)return;
  const h=o.nabidky||(o.nabidky=[]), c=cards.find(k=>k.id===karta), nazev=c&&c.nazev||'Bez názvu';
  const posledni=()=>h.filter(n=>n.karta===karta).pop();
  if(typeof p.cena==='number'&&!posledni())h.push({karta,nazev,cena:p.cena,od:0});   // cena z doby před historií, datum neznáme
  p.cena=cena;
  const l=posledni();
  if(cena===null||l&&l.cena===cena)return;
  if(l&&l.od&&denKlic(new Date(l.od))===denKlic(new Date(ted)))Object.assign(l,{cena,nazev,od:ted});else h.push({karta,nazev,cena,od:ted});
}
function odbHistorieHtml(o){
  const h=(o.nabidky||[]).slice().reverse().sort((x,y)=>y.od-x.od);
  return h.length?`<details class="odbhist"><summary>Historie nabídek (${h.length})</summary><table><tbody>${h.map(n=>`<tr><td>${n.od?fmtD(n.od):'dříve'}</td><td>${esc(n.nazev)}</td><td class="n">${kcF(n.cena)} / ks</td></tr>`).join('')}</tbody></table></details>`:'';
}
const odbProKartu=id=>odbNacti().flatMap(o=>o.polozky.filter(p=>p.karta===id).map(p=>({id:o.id,zkratka:o.zkratka,cena:p.cena})));
function odbZmen(id,fn){const a=odbNacti(),o=a.find(x=>x.id===id);if(!o)return;fn(o,a);o.upraveno=Date.now();odbUloz(a)}

/* Stránka jako běžný adresář zákazníků: vlevo seznam jmen, vpravo vždy jen jeden odběratel.
   Ceny všech najednou se nikde nezobrazí, stránka se netiskne a nejde z ní kopírovat. */
let odbVyber=null, odbHledej='', odbProdukt='', odbStrana=0;
const ODB_NA_STRANU=10;
const odbPocet=n=>n===1?'1 výrobek':n>=2&&n<=4?n+' výrobky':n+' výrobků';
/* hledat jde i podle celého jména a odebíraných výrobků (název, kód), ve výsledku je ale jen zkratka */
const odbKarty=o=>o.polozky.map(p=>cards.find(c=>c.id===p.karta)).filter(Boolean);
const odbHledany=o=>(!odbProdukt||o.polozky.some(p=>p.karta===odbProdukt))
  &&[o.nazev,o.zkratka,...odbKarty(o).flatMap(c=>[c.nazev||'',c.kod||''])].some(s=>s.toLocaleLowerCase('cs').includes(odbHledej.trim().toLocaleLowerCase('cs')));
/* nabídka filtru: jen výrobky, které někdo odebírá */
function odbFiltrHtml(){
  const maji=new Set(odbNacti().flatMap(o=>o.polozky.map(p=>p.karta)));
  if(!maji.has(odbProdukt))odbProdukt='';
  const karty=cards.filter(c=>maji.has(c.id)).sort((x,y)=>(x.nazev||'').localeCompare(y.nazev||'','cs',{numeric:true}));
  return karty.length?`<select id="odbProdukt" aria-label="Filtr podle výrobku"><option value="">Všechny výrobky</option>${karty.map(c=>`<option value="${c.id}"${c.id===odbProdukt?' selected':''}>${esc(c.nazev||'Bez názvu')}${c.kod?' · '+esc(c.kod):''}</option>`).join('')}</select>`:'';
}

const odbSerazeni=()=>odbNacti().slice().sort((x,y)=>x.zkratka.localeCompare(y.zkratka,'cs',{numeric:true}));
/* seznam ukazuje nejvýš 10 zkratek najednou; hledá se ve všech */
function odbSeznamHtml(){
  const a=odbSerazeni();
  if(!a.length)return '<p class="odbnic">Zatím žádný odběratel.</p>';
  const nalezeni=a.filter(x=>odbHledany(x)), stran=Math.max(1,Math.ceil(nalezeni.length/ODB_NA_STRANU));
  odbStrana=Math.min(odbStrana,stran-1);
  const od=odbStrana*ODB_NA_STRANU, vypis=nalezeni.slice(od,od+ODB_NA_STRANU);
  return (vypis.map(x=>`<button class="odbradek${x.id===odbVyber?' on':''}" data-vyber="${x.id}">
      <span><b>${esc(x.zkratka)}</b><small>${odbPocet(x.polozky.length)}</small></span></button>`).join('')
    ||'<p class="odbnic">Nic nenalezeno.</p>')
    +(stran>1?`<div class="odbstrany"><button data-strana="-1"${odbStrana?'':' disabled'} aria-label="Předchozí">‹</button><span>${od+1}–${od+vypis.length} z ${nalezeni.length}</span><button data-strana="1"${odbStrana<stran-1?'':' disabled'} aria-label="Další">›</button></div>`:'');
}
function odberateleHtml(){
  const o=odbNacti().find(x=>x.id===odbVyber);
  return `<div class="odb${o?' vybrano':''}">
    <aside class="panel">
      <div class="odbnahore"><input type="search" id="odbQ" placeholder="Jméno nebo výrobek…" value="${esc(odbHledej)}" autocomplete="off"><button class="primary" id="odbNovy">Přidat odběratele</button></div>
      ${odbFiltrHtml()}
      <div id="odbSeznam">${odbSeznamHtml()}</div>
    </aside>
    <section class="panel odbdetail">${o?odbDetailHtml(o):'<p class="odbnic">Vyber odběratele ze seznamu.</p>'}</section>
  </div>`;
}
function odbDetailHtml(o){
  const karty=cards.filter(c=>!c.nova).slice().sort((x,y)=>(x.nazev||'').localeCompare(y.nazev||'','cs',{numeric:true}));
  const volby=(vybrana)=>karty.filter(k=>k.id===vybrana||!o.polozky.some(p=>p.karta===k.id))
    .map(k=>`<option value="${k.id}"${k.id===vybrana?' selected':''}>${esc(k.nazev||'Bez názvu')}${k.kod?' · '+esc(k.kod):''}</option>`).join('');
  const polozka=(p,i)=>{const c=cards.find(k=>k.id===p.karta), m=c&&cenaKc(c);
    return `<li>
      <div class="odbco">${c?`<a href="#karta-${c.id}">${esc(c.nazev||'Bez názvu')}</a><small>${esc(c.kod||'')}${m?' · materiál '+kcF(m.celkem):''}</small>`
        :`<select data-i="${i}" data-f="karta"><option value="">– vyber výrobek –</option>${volby('')}</select>`}</div>
      <label><input type="number" inputmode="decimal" step="0.01" min="0" data-i="${i}" data-f="cena" value="${p.cena??''}" placeholder="cena"><span>Kč/ks</span></label>
      <button data-smaz="${i}" title="Odebrat výrobek" aria-label="Odebrat výrobek">×</button></li>`};
  return `<button class="odbzpet" data-zpet>← Seznam</button>
    <header><h2>${esc(o.nazev)} <small>${esc(o.zkratka)}</small></h2><button data-prejmenuj>Upravit</button></header>
    <h3>Odebírá · ceny bez DPH</h3>
    ${o.polozky.length?`<ul>${o.polozky.map(polozka).join('')}</ul>`:'<p class="odbnic">Zatím nic.</p>'}
    <select class="odbpridat" data-pridat><option value="">Přidat výrobek…</option>${volby(null)}</select>
    ${odbHistorieHtml(o)}
    <div class="odbdole"><button class="danger" data-zrus>Smazat odběratele</button></div>`;
}
function odbObsazena(z,krome){
  const ma=!!cistaZkratka(z)&&odbNacti().some(o=>o.id!==krome&&o.zkratka===cistaZkratka(z));
  if(ma)toast('Tuhle zkratku už má jiný odběratel.');
  return ma;
}
function odberateleBind(root){
  const q=root.querySelector('#odbQ'), seznam=root.querySelector('#odbSeznam');
  const prekresli=()=>{seznam.innerHTML=odbSeznamHtml()};
  q.oninput=()=>{odbHledej=q.value;odbStrana=0;prekresli()};
  const filtr=root.querySelector('#odbProdukt');
  if(filtr)filtr.onchange=()=>{odbProdukt=filtr.value;odbStrana=0;prekresli()};
  seznam.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.strana){odbStrana+=+b.dataset.strana;prekresli()}else{odbVyber=b.dataset.vyber;renderMain()}
  };
  root.querySelector('#odbNovy').onclick=async()=>{
    const v=await dialog({title:'Nový odběratel',fields:[{k:'n',label:'Název',req:true},{k:'z',label:'Zkratka do seznamu (prázdné = navrhne aplikace)'}],ok:'Přidat'});if(!v)return;
    if(odbObsazena(v.z))return;
    const id=uid();odbUloz(odbNacti().concat({id,nazev:v.n,zkratka:cistaZkratka(v.z),upraveno:Date.now(),polozky:[]}));odbVyber=id;odbHledej='';odbProdukt='';renderMain();
  };
  const o=odbNacti().find(x=>x.id===odbVyber);if(!o)return;
  const uprav=fn=>{odbZmen(o.id,fn);renderMain()};
  root.querySelector('[data-zpet]').onclick=()=>{odbVyber=null;renderMain()};
  root.querySelector('[data-prejmenuj]').onclick=async()=>{
    const v=await dialog({title:'Upravit odběratele',fields:[{k:'n',label:'Název',req:true,value:o.nazev},{k:'z',label:'Zkratka do seznamu',req:true,value:o.zkratka}],ok:'Uložit'});
    if(v&&!odbObsazena(v.z,o.id))uprav(x=>{x.nazev=v.n;x.zkratka=cistaZkratka(v.z)});
  };
  root.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>uprav(x=>{
    const p=x.polozky[+el.dataset.i];
    if(el.dataset.f==='karta'){p.karta=el.value;return}
    const n=numCz(el.value);odbNastavCenu(x,p.karta,n>=0?n:null);
  }));
  const pridat=root.querySelector('[data-pridat]');
  pridat.onchange=()=>{if(pridat.value)uprav(x=>x.polozky.push({karta:pridat.value,cena:null}))};
  root.querySelectorAll('[data-smaz]').forEach(b=>b.onclick=()=>uprav(x=>x.polozky.splice(+b.dataset.smaz,1)));
  root.querySelector('[data-zrus]').onclick=async()=>{
    if(!await dialog({title:`Smazat odběratele ${o.nazev}?`,ok:'Smazat',danger:true}))return;
    odbUloz(odbNacti().filter(x=>x.id!==o.id));odbVyber=null;renderMain();
  };
}
/* panel v náhledu karty */
function odbKartaHtml(c){
  const a=odbProKartu(c.id);
  return a.length?`<section class="panel odbkarta"><h3>Odebírají</h3><ul>${a.slice(0,ODB_NA_STRANU).map(x=>`<li><a href="#odberatele" data-odb="${x.id}">${esc(x.zkratka)}</a><b>${x.cena===null||x.cena===undefined?'—':kcF(x.cena)+' / ks'}</b></li>`).join('')}${a.length>ODB_NA_STRANU?`<li>a dalších ${a.length-ODB_NA_STRANU}</li>`:''}</ul></section>`:'';
}
/* Kopírování, nabídka pravého tlačítka a přetahování jsou na odběratelích zakázané. Snímek obrazovky webová aplikace zakázat neumí. */
['copy','cut','contextmenu','dragstart'].forEach(typ=>document.addEventListener(typ,e=>{
  if(location.hash==='#odberatele'||(e.target.closest&&e.target.closest('.odbkarta')))e.preventDefault();
}));
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-odb]');if(a)odbVyber=a.dataset.odb});
