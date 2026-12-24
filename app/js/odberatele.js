"use strict";
/* Odběratelé: kdo co bere a za kolik. Interní údaj: jde jen do zálohy (zašifrované), nikdy do tisku ani CSV. */
const LS_ODB='produkty-lite-odberatele';
const odbNacti=()=>{const a=ldJ(LS_ODB,[]);return Array.isArray(a)?a:[]};
const odbUloz=a=>svJ(LS_ODB,a);
/* import: podle id, novější záznam vyhrává */
function odbSlouc(nove){
  if(!Array.isArray(nove))return;
  const a=odbNacti();
  nove.forEach(o=>{
    if(!o||typeof o.id!=='string'||!Array.isArray(o.polozky))return;
    const i=a.findIndex(x=>x.id===o.id);
    if(i<0)a.push(o);else if((o.upraveno||0)>(a[i].upraveno||0))a[i]=o;
  });
  odbUloz(a);
}
const odbProKartu=id=>odbNacti().flatMap(o=>o.polozky.filter(p=>p.karta===id).map(p=>({id:o.id,nazev:o.nazev,cena:p.cena})));
function odbZmen(id,fn){const a=odbNacti(),o=a.find(x=>x.id===id);if(!o)return;fn(o,a);o.upraveno=Date.now();odbUloz(a)}

/* Stránka jako běžný adresář zákazníků: vlevo seznam jmen, vpravo vždy jen jeden odběratel.
   Ceny všech najednou se nikde nezobrazí, stránka se netiskne a nejde z ní kopírovat. */
let odbVyber=null, odbHledej='', odbStrana=0;
const ODB_NA_STRANU=10;
const odbPocet=n=>n===1?'1 výrobek':n>=2&&n<=4?n+' výrobky':n+' výrobků';
const odbInicialy=n=>n.trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toLocaleUpperCase('cs');
const odbHledany=n=>n.toLocaleLowerCase('cs').includes(odbHledej.trim().toLocaleLowerCase('cs'));

const odbSerazeni=()=>odbNacti().slice().sort((x,y)=>x.nazev.localeCompare(y.nazev,'cs'));
/* seznam ukazuje nejvýš 10 jmen najednou; hledá se ve všech */
function odbSeznamHtml(){
  const a=odbSerazeni();
  if(!a.length)return '<p class="odbnic">Zatím žádný odběratel.</p>';
  const nalezeni=a.filter(x=>odbHledany(x.nazev)), stran=Math.max(1,Math.ceil(nalezeni.length/ODB_NA_STRANU));
  odbStrana=Math.min(odbStrana,stran-1);
  const od=odbStrana*ODB_NA_STRANU, vypis=nalezeni.slice(od,od+ODB_NA_STRANU);
  return (vypis.map(x=>`<button class="odbradek${x.id===odbVyber?' on':''}" data-vyber="${x.id}">
      <i>${esc(odbInicialy(x.nazev))}</i><span><b>${esc(x.nazev)}</b><small>${odbPocet(x.polozky.length)}</small></span></button>`).join('')
    ||'<p class="odbnic">Nic nenalezeno.</p>')
    +(stran>1?`<div class="odbstrany"><button data-strana="-1"${odbStrana?'':' disabled'} aria-label="Předchozí">‹</button><span>${od+1}–${od+vypis.length} z ${nalezeni.length}</span><button data-strana="1"${odbStrana<stran-1?'':' disabled'} aria-label="Další">›</button></div>`:'');
}
function odberateleHtml(){
  const o=odbNacti().find(x=>x.id===odbVyber);
  return `<div class="odb${o?' vybrano':''}">
    <aside class="panel">
      <div class="odbnahore"><input type="search" id="odbQ" placeholder="Hledat odběratele…" value="${esc(odbHledej)}" autocomplete="off"><button class="primary" id="odbNovy">+ Nový</button></div>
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
    <header><i>${esc(odbInicialy(o.nazev))}</i><h2>${esc(o.nazev)}</h2><button data-prejmenuj>Přejmenovat</button></header>
    <h3>Odebírá · ceny bez DPH</h3>
    ${o.polozky.length?`<ul>${o.polozky.map(polozka).join('')}</ul>`:'<p class="odbnic">Zatím nic.</p>'}
    <select class="odbpridat" data-pridat><option value="">+ Přidat výrobek…</option>${volby(null)}</select>
    <div class="odbdole"><button class="danger" data-zrus>Smazat odběratele</button></div>`;
}
function odberateleBind(root){
  const q=root.querySelector('#odbQ'), seznam=root.querySelector('#odbSeznam');
  const prekresli=()=>{seznam.innerHTML=odbSeznamHtml()};
  q.oninput=()=>{odbHledej=q.value;odbStrana=0;prekresli()};
  seznam.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.strana){odbStrana+=+b.dataset.strana;prekresli()}else{odbVyber=b.dataset.vyber;renderMain()}
  };
  root.querySelector('#odbNovy').onclick=async()=>{
    const v=await dialog({title:'Nový odběratel',fields:[{k:'n',label:'Název',req:true}],ok:'Přidat'});if(!v)return;
    const id=uid();odbUloz(odbNacti().concat({id,nazev:v.n,upraveno:Date.now(),polozky:[]}));odbVyber=id;odbHledej='';renderMain();
  };
  const o=odbNacti().find(x=>x.id===odbVyber);if(!o)return;
  const uprav=fn=>{odbZmen(o.id,fn);renderMain()};
  root.querySelector('[data-zpet]').onclick=()=>{odbVyber=null;renderMain()};
  root.querySelector('[data-prejmenuj]').onclick=async()=>{
    const v=await dialog({title:'Přejmenovat odběratele',fields:[{k:'n',label:'Název',req:true,value:o.nazev}],ok:'Uložit'});
    if(v)uprav(x=>{x.nazev=v.n});
  };
  root.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>uprav(x=>{
    const p=x.polozky[+el.dataset.i];
    if(el.dataset.f==='karta'){p.karta=el.value;return}
    const n=numCz(el.value);p.cena=n>=0?n:null;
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
  return a.length?`<section class="panel odbkarta"><h3>Odebírají</h3><ul>${a.slice(0,ODB_NA_STRANU).map(x=>`<li><a href="#odberatele" data-odb="${x.id}">${esc(x.nazev)}</a><b>${x.cena===null||x.cena===undefined?'—':kcF(x.cena)+' / ks'}</b></li>`).join('')}${a.length>ODB_NA_STRANU?`<li>a dalších ${a.length-ODB_NA_STRANU}</li>`:''}</ul></section>`:'';
}
/* Kopírování, nabídka pravého tlačítka a přetahování jsou na odběratelích zakázané. Snímek obrazovky webová aplikace zakázat neumí. */
['copy','cut','contextmenu','dragstart'].forEach(typ=>document.addEventListener(typ,e=>{
  if(location.hash==='#odberatele'||(e.target.closest&&e.target.closest('.odbkarta')))e.preventDefault();
}));
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-odb]');if(a)odbVyber=a.dataset.odb});
