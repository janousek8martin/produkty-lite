
/* ================= Hledání „Co chceš udělat?“ – jednoduché rozpoznání české věty ================= */
/* Bez AI: text → bez diakritiky → slova; každá akce má kořeny slov s váhou, vyhraje nejvyšší skóre.
   Kořen sedí, když slovo kořenem začíná, nebo se od něj liší o jeden znak (překlep). */
const bezDia=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const slova=s=>bezDia(s).replace(/[^a-z0-9.,\- ]/g,' ').split(/\s+/).filter(Boolean);
function lev1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}
  return d+(a.length-i)+(b.length-j)<=1}
const sedi=(w,k)=>w.startsWith(k)||(k.length>=5&&w.length>=k.length&&lev1(w.slice(0,k.length),k))||(k.length>=5&&lev1(w,k));
const sleep2=ms=>new Promise(r=>setTimeout(r,ms));
async function cekej(fn,ms=3000){const t=Date.now();while(Date.now()-t<ms){const r=fn();if(r)return r;await sleep2(60)}return null}
const setVal=(el,v)=>{if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
const jit=async h=>{if(location.hash.slice(1)!==h){location.hash=h;await sleep2(120)}};
// číslo z věty (150, 3 600, 3,5)
const cislo=t=>{const m=bezDia(t).replace(/(\d)\s+(?=\d{3}\b)/g,'$1').match(/\d+(?:[.,]\d+)?/);return m?parseFloat(m[0].replace(',','.')):null};
const zaSlovem=(t,slova_)=>{const m=t.match(new RegExp('(?:^|\\s)(?:'+slova_.join('|')+')\\s+(.+)$','i'));return m?m[1].trim():''};

// [id, modul, popis, ikona modulu, kořeny {kořen: váha}, akce(text)]
const AKCE=[
 ['prijemka','sklad','Přejímka kulatiny (příjem kmenů na sklad)','sklad',{prijem:3,prijm:3,prejim:5,evid:2,zaevid:2,naskl:2,privez:3,dovez:3,kulat:4,kmen:3,klad:3,drev:2,dodavk:2},
   async t=>{await jit('sklad');prijemka();const od=zaSlovem(t,['od','dodavatel']);if(od){const i=await cekej(()=>document.getElementById('pS'));setVal(i,od)}}],
 ['vycetka','sklad','Výčetka kulatiny (přehled podle délek a průměrů)','sklad',{vycet:6,prehled:2,kolik:4,mam:1,kulat:2,kmen:2,skladem:2,trid:2,prumer:2,delk:2},async()=>{await jit('sklad');vycetka()}],
 ['sklad_rez','sklad','Sklad – řezivo a díly','sklad',{rezivo:3,dil:3,naskladu:1,sklad:2,fosn:2,prkn:2,latov:1},async()=>{skladTab='rez';await jit('sklad');renderSklad()}],
 ['sklad_hot','sklad','Sklad – hotové výrobky','sklad',{hotov:3,vyrobk:3,sklad:2,palet:1},async()=>{skladTab='hot';await jit('sklad');renderSklad()}],
 ['sklad_ved','sklad','Sklad – piliny, odřezky, kůra','sklad',{pilin:5,odrez:5,kura:4,odvoz:2,stepk:3},async()=>{skladTab='ved';await jit('sklad');renderSklad()}],
 ['sklad','sklad','Sklad kulatiny','sklad',{sklad:3,kulat:2},async()=>{skladTab='kul';await jit('sklad');renderSklad()}],
 ['novy_wo','prikazy','Nový výrobní příkaz (zakázka)','prikazy',{novy:1,zadat:2,zadej:2,zalozit:2,vytvor:1,prikaz:4,zakazk:4,objedn:4,vyrobni:2,poptav:2},
   async t=>{await jit('prikazy');askWO();const c=najdiKartu(t);const q=await cekej(()=>document.querySelector('.modal .fq'));
     if(c&&q){setVal(q,c.nazev);await sleep2(80);const p=document.querySelector('.modal .prod:not(.dis)');if(p)p.click();await sleep2(60);const n=cislo(t);if(n)setVal(document.getElementById('woKs'),String(n))}}],
 ['prikazy','prikazy','Výrobní příkazy a vytížení pily','prikazy',{prikaz:3,zakazk:3,vytiz:4,fronta:2,termin:2},async()=>jit('prikazy')],
 ['nova_karta','produkty','Nová karta produktu','produkty',{novy:1,nova:1,karta:4,kart:3,produkt:3,vytvor:1,pridat:1,paleta:1},async()=>{await jit('produkty');askNew()}],
 ['produkty','produkty','Produkty – karty výrobků','produkty',{produkt:3,karty:3,kart:2,vykres:3,kusovnik:3},async()=>jit('produkty')],
 ['pila','pila','Pila – co řezat a plán řezu','pila',{pila:3,rezat:3,rez:2,nesting:4,plan:2,vyrez:2,kmen:1},async()=>jit('pila')],
 ['prac','pila','Pracovní režim pily (tablet)','pila',{pracovn:4,rezim:3,tablet:4,obsluh:2},async()=>{await jit('pila');pracStart()}],
 ['vyroba','vyroba','Výroba – kolik palet lze smontovat','vyroba',{vyrob:3,montaz:4,smontov:4,sestav:3,sablon:2},async()=>jit('vyroba')],
 ['novy_dl','dodaci','Nový dodací list','dodaci',{novy:1,vystav:3,dodac:5,dl:4,expedic:4,odvez:2,naklad:3,prodej:1},
   async t=>{await jit('dodaci');dlNovy();const pro=zaSlovem(t,['pro','odberatel','zakaznik','pro firmu']);if(pro){const i=await cekej(()=>document.getElementById('dO'));setVal(i,pro)}}],
 ['dodaci','dodaci','Dodací listy – seznam','dodaci',{dodac:4,listy:2,dl:3},async()=>jit('dodaci')],
 ['pok_prijem','pokladna','Příjem do pokladny','pokladna',{prijem:2,prijm:2,pokladn:4,penez:3,hotov:3,trzb:4,kc:2,korun:2,zaplatil:2,vklad:3},
   async t=>{await jit('pokladna');pokZapis('prijem');await pokPrefill(t)}],
 ['pok_vydaj','pokladna','Výdaj z pokladny','pokladna',{vydaj:5,vyplat:4,zaplat:2,pokladn:3,vykup:4,nafta:4,naft:3,benzin:3,nakup:2,kc:1},
   async t=>{await jit('pokladna');pokZapis('vydaj');await pokPrefill(t)}],
 ['pokladna','pokladna','Pokladna – pokladní kniha','pokladna',{pokladn:4,stav:1,kniha:2},async()=>jit('pokladna')],
 ['zprava','zpravy','Napsat zprávu','zpravy',{zprav:4,napis:3,poslat:2,vzkaz:4,oznam:3},
   async t=>{await jit('zpravy');const txt=zaSlovem(t,['zpravu','zprava','vzkaz','napis']);const i=await cekej(()=>document.getElementById('zT'));if(i){i.focus();if(txt&&!/^(do|ve|v)\b/.test(txt))i.value=txt}}],
 ['nastaveni','nastaveni','Uživatelé, oprávnění, hesla','nastaveni',{uzivat:4,opravn:5,heslo:4,prava:3,nastav:3,zamestn:3,firma:2,ico:3},async()=>jit('nastaveni')],
 ['zaloha','nastaveni','Záloha dat (export)','nastaveni',{zaloh:5,export:5,stahn:2},async()=>{document.getElementById('btnExport').click()}],
 ['domu','','Úvodní okno','domu',{uvod:4,domu:4,hlavni:3,menu:2},async()=>{location.hash='uvod'}],
 ['odhlasit','','Odhlásit se','domu',{odhlas:6,konec:1},async()=>odhlasit()]
];
async function pokPrefill(t){const c=document.getElementById('kC');if(!await cekej(()=>document.getElementById('kC')))return;
  const n=cislo(t);if(n)setVal(document.getElementById('kC'),String(n));
  const w=slova(t),k=document.getElementById('kK');
  const KM=[[['naft','benzin','pohon','phm','tankov'],'Pohonné hmoty'],[['vykup'],'Výkup palet'],[['kulat','kmen','drev'],'Nákup kulatiny'],[['materi','hreb','sroub','nakup'],'Materiál a drobný nákup'],[['bank','odvod'],'Odvod do banky'],
    [['pilin','odrez','kur'],'Prodej pilin a odřezků'],[['palet','rezivo','fosn','prodej','dl'],'Prodej palet a řeziva'],[['vklad'],'Vklad do pokladny']];
  if(k){const hit=KM.find(([ks,cat])=>[...k.options].some(o=>o.value===cat)&&ks.some(x=>w.some(y=>y.startsWith(x))));if(hit)setVal(k,hit[1])}
  const pop=t.replace(/^\s*(zapsat|zapis|zapiš|novy|nový)?\s*(prijem|příjem|vydaj|výdaj)\s*(do|z)?\s*(pokladny)?\s*/i,'').replace(/\d[\d\s]*(?:[.,]\d+)?\s*(kc|kč|korun)?/i,'').trim();
  if(pop)setVal(document.getElementById('kO'),pop)}
function najdiKartu(t){const rozm=/\d\s*[x×]\s*\d/i.test(t);const w=slova(t).filter(x=>/\d/.test(x)?rozm:x.length>=3);let best=null,bs=0;
  cards.filter(c=>!c.nova).forEach(c=>{const cw=slova(c.nazev);const s=cw.reduce((a,x)=>a+(w.some(y=>y===x||(x.length>3&&y.startsWith(x.slice(0,4))))?(/\d/.test(x)?2:1):0),0);if(s>bs){bs=s;best=c}});return bs>=1?best:null}

// rozpoznání: akce + konkrétní věci (kmen K-0005, příkaz WO-0003, dodací list, produkt podle názvu)
function rozpoznej(t){
  const w=slova(t);if(!w.length)return [];
  const out=[];
  AKCE.forEach(([id,mod,popis,ik,koreny,akce])=>{if(mod&&!smi(mod))return;
    let s=0;Object.entries(koreny).forEach(([k,v])=>{if(w.some(x=>sedi(x,k)))s+=v});
    if(s>=3)out.push({id,popis,ik,s,akce:()=>akce(t)})});
  const T=bezDia(t);
  // konkrétní záznamy
  const ev=t.match(/\bK-?\s?(\d{1,5})\b/i);
  if(ev&&smi('pila')){const n=+ev[1];const k=kulatina.find(x=>+String(x.ev).replace(/\D/g,'')===n);
    if(k)out.push({id:'kmen',popis:`Kmen ${k.ev} – plán řezu (${DRUH[k.druh]}, ${fmt(+k.L)} m, ⌀ ${k.dm} cm)`,ik:'pila',s:9,akce:async()=>{await jit('pila');pickLog(k.id)}})}
  const wo=t.match(/\bWO-?\s?(\d{1,5})\b/i)||(/prikaz|zakazk/.test(T)&&t.match(/\b(\d{1,4})\b/));
  if(wo&&smi('prikazy')){const n=+wo[1];const x=wos.find(x=>+String(x.cislo).replace(/\D/g,'')===n);
    if(x)out.push({id:'wo',popis:`Příkaz ${x.cislo} – ${x.nazev}`,ik:'prikazy',s:8,akce:async()=>{await jit('prikazy');woDetail(x)}})}
  const dl=t.match(/\bDL-?\s?(?:\d{4}-)?(\d{1,4})\b/i);
  if(dl&&smi('dodaci')){const n=+dl[1];const d=dodaci.filter(d=>+d.cislo.split('-').pop()===n).pop();
    if(d)out.push({id:'dlx',popis:`Dodací list ${d.cislo} – ${d.odb.nazev}`,ik:'dodaci',s:8,akce:async()=>{await jit('dodaci');dlTisk(d.id)}})}
  if(smi('produkty')&&!out.some(o=>o.id==='novy_wo')){const c=najdiKartu(t);
    if(c&&w.some(x=>/\d/.test(x)||x.length>=4))out.push({id:'karta',popis:`Karta: ${c.nazev}`,ik:'produkty',s:2.5,akce:async()=>{location.hash='karta-'+c.id}})}
  return out.sort((a,b)=>b.s-a.s).slice(0,6);
}

/* ---------- pole v hlavičce ---------- */
(function(){
  const hdr=document.querySelector('header.top');if(!hdr)return;
  const box=document.createElement('div');box.className='qbox';
  box.innerHTML=`<span class="qi">${'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'}</span>
    <input id="qIn" autocomplete="off" placeholder="Co chceš udělat? např. zaevidovat příjem kulatiny"><kbd>Ctrl K</kbd><div class="qlist" id="qList" hidden></div>`;
  hdr.querySelector('.brand').after(box);
  const inp=box.querySelector('#qIn'),list=box.querySelector('#qList');let res=[],sel=0;
  const draw=()=>{if(!inp.value.trim()){list.hidden=true;return}
    res=rozpoznej(inp.value);sel=Math.min(sel,Math.max(0,res.length-1));list.hidden=false;
    list.innerHTML=res.length?res.map((r,i)=>`<button class="${i===sel?'on':''}" data-i="${i}">${ico(r.ik,20)}<span>${esc(r.popis)}</span>${i===sel?'<kbd>Enter</kbd>':''}</button>`).join('')
      :`<div class="qnic">Nerozumím. Zkus třeba: <i>příjem kulatiny</i>, <i>nový příkaz EUR 150 ks</i>, <i>výdaj 3600 nafta</i>, <i>K-0005</i>, <i>dodací list pro Stavebniny X</i>.</div>`};
  const run=async i=>{const r=res[i];if(!r)return;inp.value='';list.hidden=true;inp.blur();document.querySelectorAll('.modal').forEach(m=>m.remove());await r.akce()};
  inp.addEventListener('input',()=>{sel=0;draw()});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(sel+1,res.length-1);draw();e.preventDefault()}
    else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);draw();e.preventDefault()}
    else if(e.key==='Enter'){e.preventDefault();run(sel)}else if(e.key==='Escape'){inp.value='';draw();inp.blur()}});
  list.addEventListener('mousedown',e=>{const b=e.target.closest('[data-i]');if(b){e.preventDefault();run(+b.dataset.i)}});
  inp.addEventListener('blur',()=>setTimeout(()=>list.hidden=true,150));
  inp.addEventListener('focus',draw);
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();inp.focus();inp.select()}
    else if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!document.querySelector('.modal')){e.preventDefault();inp.focus()}});
})();
