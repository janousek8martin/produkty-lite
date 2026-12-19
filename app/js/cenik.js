"use strict";
/* ================= Ceník: skupiny řeziva (Kč/m³) → cena dřeva v produktu; jen výsledky, bez práce a bez přirážky =================
   Karta produktu nese skupinu řeziva (z ní cena Kč/m³) a může mít vlastní cenu za m³ (přepíše skupinu). */
const LS_CEN='produkty-lite-cenik-v1';
const CEN_DEF={skupiny:[{id:'stavebni',n:'Stavební řezivo',kc:10000},{id:'paletove',n:'Paletové řezivo',kc:6000},{id:'fosny',n:'Fošny',kc:8000}],hrebik:0.1,frez:10};
let cenik=(()=>{const c=ldJ(LS_CEN,null);return c&&Array.isArray(c.skupiny)?{...CEN_DEF,...c}:clone(CEN_DEF)})();
const saveCen=()=>svJ(LS_CEN,cenik);
let cenyZap=ldJ('produkty-lite-ceny',true);
const vidiCeny=()=>cenyZap;
const nastavCeny=v=>{cenyZap=!!v;svJ('produkty-lite-ceny',cenyZap)};
const katSk=kat=>({paleta:'paletove',paletove:'paletove',fosny:'fosny',ostatni:'paletove'}[kat]||'stavebni');
/* Skupina řeziva, kterou karta požaduje (výchozí podle kategorie). Může odkazovat na skupinu, která už v ceníku není. */
const skId=c=>(c.p&&c.p.cenSk)||katSk(c.kat||'paleta');
const skupina=id=>cenik.skupiny.find(s=>s.id===id);
/* materiálové údaje karty. Když požadovaná skupina v ceníku chybí, cena se počítá podle první skupiny,
   ale výsledek nese příznak `chybi` a obrazovka na to upozorní (dřív se cena tiše změnila o desítky procent). */
function material(c){const p=c.p||{};let sk=skupina(skId(c)),chybi=false;
  if(!sk){sk=cenik.skupiny[0];chybi=!(p.cenaM3>0)}
  return {sk,kcM3:p.cenaM3>0?+p.cenaM3:sk.kc,vlastni:p.cenaM3>0,chybi}}
/* Smazání skupiny: karty, které ji používají, se přepnou na zvolenou náhradní skupinu (explicitně, ne tiše). */
const skPouziva=(id,seznam=cards)=>seznam.filter(c=>skId(c)===id);
function skSmazat(id,naId,seznam=cards){
  if(cenik.skupiny.length<2)return {ok:false,duvod:'Poslední skupinu nejde smazat.'};
  const pouz=skPouziva(id,seznam);
  if(pouz.length&&!(naId&&naId!==id&&skupina(naId)))return {ok:false,duvod:'Vyber skupinu, kterou se smazaná nahradí.'};
  pouz.forEach(c=>{c.p.cenSk=naId});
  cenik.skupiny=cenik.skupiny.filter(s=>s.id!==id);
  return {ok:true,prepsano:pouz.length};
}
function cenaKarty(c){
  if(!c||missing(c.p).length)return null;
  const e=eff(c.p),g=geom(e),mt=material(c);
  const m3=g.rez?g.H*g.W*g.L/1e9:kusovnik(e,g).reduce((a,r)=>a+r.d*r.s*r.t*r.ks,0)/1e9;
  const hreb=g.rez?0:hrebiky(e,g).reduce((a,h)=>a+h.ks,0);
  const drevo=m3*mt.kcM3, hr=hreb*cenik.hrebik, fr=!g.rez&&g.fz?(+cenik.frez||0):0;
  return {rez:g.rez,m3,drevo,hreb:hr,frez:fr,celkem:drevo+hr+fr,mt};
}
/* Jednotné zaokrouhlení peněz: vždy na haléře, stejně na obrazovce, v exportu i všude jinde.
   Celkem = součet zaokrouhlených částí, aby čísla na obrazovce seděla (dřív: dřevo „263 Kč“ + 6,60 + 10,00 ≠ celkem „280 Kč“). */
const kcR=v=>Math.round((+v+Number.EPSILON)*100)/100;
const kcF=v=>n2(kcR(v),2)+' Kč';                                   // zobrazení: 279,85 Kč
const kcCsv=v=>kcR(v).toFixed(2).replace('.',',');                // CSV: 279,85 (bez mezer a měny)
function cenaKc(c){const x=cenaKarty(c);if(!x)return null;
  const drevo=kcR(x.drevo),hreb=kcR(x.hreb),frez=kcR(x.frez);
  return {...x,drevo,hreb,frez,celkem:kcR(drevo+hreb+frez)}}
function cenaHtml(c){
  if(!vidiCeny())return '';const x=cenaKc(c);if(!x)return '';
  const varov=x.mt.chybi?`<div class="warn">⚠ Skupina řeziva této karty už v ceníku není. Cena je dočasně počítána podle „${esc(x.mt.sk.n)}“. Vyber správnou skupinu v úpravě karty.</div>`:'';
  return `<section class="panel cena"><h3>Cena materiálu <small>bez DPH · bez práce a přirážky</small></h3>${varov}
    <div class="cgrid">${x.rez?'':`<div class="cbig"><small>Dřevo</small><b>${kcF(x.drevo)}</b></div><div class="cbig"><small>Hřebíky</small><b>${kcF(x.hreb)}</b></div>${x.frez?`<div class="cbig"><small>Frézování</small><b>${kcF(x.frez)}</b></div>`:''}`}
      <div class="cbig tot"><small>${x.rez?'Cena kusu':'Celkem'}</small><b>${kcF(x.celkem)}</b><span>/ ks</span></div></div></section>`;
}
function cenikHtml(){
  return `<div class="panel"><h3 style="margin-top:0">Ceník řeziva <small style="font-weight:400;color:var(--muted)">bez DPH · z toho se počítá cena dřeva na kartách</small></h3>
    <table class="perm cent"><thead><tr><th>Skupina řeziva</th><th class="n">Kč/m³</th><th class="n">Karet</th><th></th></tr></thead><tbody>
    ${cenik.skupiny.map((s,i)=>{const n=skPouziva(s.id).length;
      return `<tr><td><input data-sk="${i}" data-f="n" value="${esc(s.n)}"></td><td class="n"><input type="number" step="100" data-sk="${i}" data-f="kc" value="${s.kc}" style="width:110px;text-align:right"></td><td class="n">${n}</td>
      <td class="n"><button onclick="skDel(${i})">Smazat</button></td></tr>`}).join('')}</tbody></table>
    <div style="display:flex;gap:10px;align-items:end;margin-top:10px;flex-wrap:wrap"><button onclick="skAdd()">+ Přidat skupinu</button>
      <label style="margin-left:auto">Hřebík (Kč/ks)<input type="number" step="0.01" data-hreb value="${cenik.hrebik}" style="width:90px"></label>
      <label>Frézování spodních desek (Kč/paleta)<input type="number" step="1" data-frez value="${cenik.frez??10}" style="width:90px"></label></div>
    <div class="hint">Předvyplněno ukázkovými hodnotami (nejsou to skutečné ceny): stavební 10 000, paletové 6 000, fošny 8 000 Kč/m³; hřebík 0,10 Kč; frézování spodních desek 10 Kč za paletu – připočte se jen u karet s frézovanými spodními deskami. Skupinu si vybírá každá karta produktu; karta může mít i vlastní cenu za m³.</div></div>`;
}
function cenikBind(root){
  root.querySelectorAll('[data-sk]').forEach(el=>el.addEventListener('change',()=>{const s=cenik.skupiny[+el.dataset.sk];s[el.dataset.f]=el.dataset.f==='kc'?(+el.value||0):el.value.trim();saveCen();toast('Ceník uložen')}));
  const fz=root.querySelector('[data-frez]');if(fz)fz.addEventListener('change',()=>{cenik.frez=+fz.value||0;saveCen();toast('Ceník uložen')});
  const h=root.querySelector('[data-hreb]');if(h)h.addEventListener('change',()=>{cenik.hrebik=+h.value||0;saveCen();toast('Ceník uložen')});
}
async function skAdd(){const v=await dialog({title:'Nová skupina řeziva',fields:[{k:'n',label:'Název',req:true},{k:'kc',label:'Kč/m³ bez DPH',req:true}],ok:'Přidat'});if(!v)return;
  cenik.skupiny.push({id:uid(),n:v.n.trim(),kc:numCz(v.kc)||0});saveCen();renderMain()}
/* Smazání skupiny: nepoužitou smaže hned, používanou jen po výběru náhrady (s náhledem změny cen). */
function skDel(i){
  const s=cenik.skupiny[i];if(!s)return;
  if(cenik.skupiny.length<2){toast('Poslední skupinu nejde smazat.');return}
  const pouz=skPouziva(s.id);
  if(!pouz.length){skSmazat(s.id);saveCen();renderMain();toast('Skupina smazána.');return}
  const jine=cenik.skupiny.filter(x=>x.id!==s.id);
  const m=document.createElement('div');m.className='modal';
  const radky=na=>pouz.slice(0,8).map(c=>{
    const a=cenaKc(c),b=cenaKc({...c,p:{...c.p,cenSk:na}});if(!a||!b)return `<tr><td>${esc(c.nazev||'Bez názvu')}</td><td colspan="3" class="n">chybí rozměry</td></tr>`;
    const d=a.celkem?((b.celkem/a.celkem-1)*100):0;
    return `<tr><td>${esc(c.nazev||'Bez názvu')}</td><td class="n">${kcF(a.celkem)}</td><td class="n">${kcF(b.celkem)}</td><td class="n">${d>0?'+':''}${n2(d,1)} %</td></tr>`}).join('')+(pouz.length>8?`<tr><td colspan="4" class="hint">… a ${pouz.length-8} dalších karet</td></tr>`:'');
  m.innerHTML=`<div class="box wide"><h3>Smazat skupinu „${esc(s.n)}“?</h3>
    <p>Skupinu používá ${pouz.length} ${pouz.length===1?'karta':pouz.length<5?'karty':'karet'}. Vyber, čím se nahradí:</p>
    <label>Nová skupina<select id="skNa">${jine.map(x=>`<option value="${x.id}">${esc(x.n)} – ${n2(x.kc,0)} Kč/m³</option>`).join('')}</select></label>
    <table style="margin-top:10px"><thead><tr><th>Karta</th><th class="n">Cena dnes</th><th class="n">Cena po výměně</th><th class="n">Změna</th></tr></thead><tbody id="skRadky">${radky(jine[0].id)}</tbody></table>
    <div class="hint">Karty s vlastní cenou za m³ se nezmění. Změna se týká jen výběru skupiny, rozměry karet zůstanou.</div>
    <div class="row"><button class="ghost" data-a="x">Zrušit</button><button class="danger" data-a="ok">Smazat a nahradit</button></div></div>`;
  document.body.appendChild(m);
  const sel=m.querySelector('#skNa');sel.onchange=()=>{m.querySelector('#skRadky').innerHTML=radky(sel.value)};
  m.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(e.target===m||a&&a.dataset.a==='x')return m.remove();if(!a)return;
    const r=skSmazat(s.id,sel.value);m.remove();
    if(!r.ok){toast(r.duvod);return}
    saveCen();save(true);renderMain();toast(`Skupina smazána, ${r.prepsano} ${r.prepsano===1?'karta přepnuta':'karet přepnuto'} na „${skupina(sel.value).n}“.`)});
}
/* pole na kartě (úprava) */
function materialPole(){
  return `<label class="full">Skupina řeziva (cena)<select data-k="p.cenSk">${cenik.skupiny.map(s=>`<option value="${s.id}">${esc(s.n)}${vidiCeny()?` – ${s.kc.toLocaleString('cs-CZ')} Kč/m³`:''}</option>`).join('')}</select></label>
    ${vidiCeny()?`<label class="full" title="Prázdné = cena skupiny">Vlastní cena řeziva (Kč/m³)<input type="number" step="100" data-k="p.cenaM3" placeholder="podle skupiny"></label>`:''}`;
}

/* ---------- export seznamu produktů ---------- */
function exportProdukty(){
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="box"><h3>Export produktů (CSV)</h3><p class="hint">Exportují se produkty podle aktuálního filtru (${filtered(cards).filter(c=>!c.nova).length} ks).</p>
    ${vidiCeny()?`<label class="chk"><input type="checkbox" id="exC"> Včetně cen (dřevo, hřebíky, frézování, celkem)</label>`:''}
    <div class="row"><button class="ghost" data-a="x">Zrušit</button><button class="primary" data-a="ok">Stáhnout CSV</button></div></div>`;
  document.body.appendChild(m);
  m.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(e.target===m||a&&a.dataset.a==='x')return m.remove();if(!a)return;
    const ceny=!!(m.querySelector('#exC')&&m.querySelector('#exC').checked);
    const head=['Kód','Název','Kategorie','Rozměr (mm)','Objem dřeva (m³)','Jakost','Skupina řeziva'].concat(ceny?['Dřevo (Kč)','Hřebíky (Kč)','Frézování (Kč)','Celkem (Kč)']:[]);
    const rows=filtered(cards).filter(c=>!c.nova).map(c=>{const ok=!missing(c.p).length,g=ok?geom(eff(c.p)):null,x=ok?cenaKc(c):null,mt=material(c);
      const rozm=!g?'':g.rez?`${g.H}×${g.W}×${g.L}`:`${g.L}×${g.W}×${g.H}`;
      return [c.kod,c.nazev,katName(c.kat||'paleta'),rozm,x?x.m3.toFixed(4).replace('.',','):'',JAKOST[c.p.jakost||2].n,mt.sk.n].concat(ceny?[x?kcCsv(x.drevo):'',x?kcCsv(x.hreb):'',x?kcCsv(x.frez):'',x?kcCsv(x.celkem):'']:[])});
    const csv='﻿'+[head,...rows].map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');
    const b=new Blob([csv],{type:'text/csv'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download=`produkty${ceny?'-s-cenami':''}-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);m.remove();toast('Export připraven');});
}
