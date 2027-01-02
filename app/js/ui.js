"use strict";

/* ================= Dialog ================= */
/** @param {{title:string,text?:string,fields?:any[],ok?:string,danger?:boolean}} volby @returns {Promise<any>} */
function dialog({title,text='',fields=[],ok='OK',danger=false}){
  return new Promise(res=>{
    const m=document.createElement('div');m.className='modal';
    m.innerHTML=`<div class="box"><h3>${esc(title)}</h3>${text?`<p style="margin:0 0 10px">${text}</p>`:''}
      <div class="fg">${fields.map(f=>`<label>${esc(f.label)}${f.options?`<select data-f="${f.k}">${f.options.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('')}</select>`:f.area?`<textarea data-f="${f.k}" rows="3">${esc(f.value||'')}</textarea>`:`<input ${f.soubor?'type="file" accept=".json,application/json" ':f.pass?'type="password" ':''}data-f="${f.k}" value="${esc(f.value||'')}">`}</label>`).join('')}</div>
      <div class="hint" id="dlgErr" style="color:#a32020"></div>
      <div class="row"><button class="ghost" data-a="x">Zrušit</button><button class="${danger?'danger':'primary'}" data-a="ok">${esc(ok)}</button></div></div>`;
    document.body.appendChild(m);
    const first=m.querySelector('[data-f]');if(first)first.focus();
    const close=v=>{m.remove();res(v)};
    m.addEventListener('click',e=>{
      if(e.target===m)return close(null);
      const a=e.target.closest('[data-a]');if(!a)return;
      if(a.dataset.a==='x')return close(null);
      const v={};m.querySelectorAll('[data-f]').forEach(el=>v[el.dataset.f]=el.type==='file'?el.files[0]||null:el.value.trim());
      const miss=fields.find(f=>f.req&&!v[f.k]);
      if(miss){m.querySelector('#dlgErr').textContent='Vyplň: '+miss.label;return}
      close(v);
    });
  });
}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}

/* ================= Nástěnka ================= */
const board=document.getElementById('board');
const DEF_YAW=-0.62, DEF_PITCH=0.5;
function thumb(p,w,h){
  if(missing(p).length)return `<div style="height:100%;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px">nevyplněné rozměry</div>`;
  return render3D(geom(eff(p)).boxes,{w,h,yaw:DEF_YAW,pitch:DEF_PITCH,pad:8,sw:0.5});
}
let fKat='vse', fQ='';
function filterBar(list,onlyId){
  const cnt=id=>list.filter(c=>(c.kat||'paleta')===id).length;
  return `<div class="filters"${onlyId?` id="${onlyId}"`:''}><input class="fq" type="search" placeholder="Hledat název nebo kód…" value="${esc(fQ)}">
    <div class="chipsf"><button data-k="vse" class="${fKat==='vse'?'on':''}">Vše <span>${list.length}</span></button>${
    KAT.filter(k=>cnt(k.id)).map(k=>`<button data-k="${k.id}" class="${fKat===k.id?'on':''}">${k.n} <span>${cnt(k.id)}</span></button>`).join('')}</div></div>`;
}
function filtered(list){
  const q=fQ.trim().toLowerCase();
  return list.filter(c=>(fKat==='vse'||(c.kat||'paleta')===fKat)&&(!q||(c.nazev||'').toLowerCase().includes(q)||(c.kod||'').toLowerCase().includes(q)));
}
function bindFilters(root,rerender){
  root.querySelectorAll('.chipsf button').forEach(b=>b.onclick=()=>{fKat=b.dataset.k;rerender()});
  const q=root.querySelector('.fq');q.oninput=()=>{fQ=q.value;rerender(true)};
}
function renderBoard(keepFocus){
  board.className='board';
  if(!cards.length){
    board.innerHTML=`<div class="empty">Zatím tu nejsou žádné karty produktů.<br><br><button class="primary" data-klik="askNew">+ Vytvořit první kartu</button></div>`;
    return;
  }
  const list=filtered(cards).sort((a,b)=>(a.kat||'paleta')===(b.kat||'paleta')?(a.nazev||'').localeCompare(b.nazev||'','cs',{numeric:true}):KAT.findIndex(k=>k.id===(a.kat||'paleta'))-KAT.findIndex(k=>k.id===(b.kat||'paleta')));
  board.innerHTML=instalaceBar()+zalohaBar()+staleBar()+vyrobaPanel()+filterBar(cards)+(list.length?list.map(cardHtml).join(''):`<div class="empty">Nic neodpovídá filtru.</div>`);
  board.querySelectorAll('.card').forEach(el=>el.addEventListener('click',()=>location.hash='karta-'+el.dataset.id));
  bindFilters(board,renderBoard);
  if(keepFocus){const q=board.querySelector('.fq');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
}
function cardHtml(c){
  const ok=!missing(c.p).length, g=ok?geom(eff(c.p)):null;
  return `<article class="card" data-id="${c.id}">
    <div class="thumb">${thumb(c.p,260,118)}</div>
    <div class="body">
      <div class="t"><span>${esc(c.nazev||'Bez názvu')}</span><span class="code">${esc(c.kod||'')}</span></div>
      <div class="m">${esc(katName(c.kat||'paleta'))} · ${g?(g.rez?`${fmt(g.H)} × ${fmt(g.W)} × ${fmt(g.L)} mm`:`${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm`):'—'}</div>${ksKarty(c.id)?`<span class="vyrstitek">Vyrábí se · ${ksKarty(c.id)} ks</span>`:''}
    </div></article>`;
}

function askNew(){
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="box"><h3>Nová karta – kategorie produktu</h3><div class="katgrid">
    ${KAT.map(k=>`<button data-kat="${k.id}"><b>${k.n}</b><small>${cards.filter(c=>(c.kat||'paleta')===k.id).length} karet</small></button>`).join('')}
    </div><div class="row"><button class="ghost" data-x="1">Zrušit</button></div></div>`;
  m.addEventListener('click',e=>{
    if(e.target===m||e.target.closest('[data-x]'))return m.remove();
    const b=e.target.closest('[data-kat]');if(!b)return;
    m.remove();askNew2(b.dataset.kat);
  });
  document.body.appendChild(m);
}
function askNew2(kat){
  const ex=cards.filter(c=>(c.kat||'paleta')===kat).sort((a,b)=>(a.nazev||'').localeCompare(b.nazev||'','cs'));
  const m=document.createElement('div');m.className='modal';
  const tpl=kat==='paleta'?Object.entries(SABLONY).map(([k,t])=>`<button class="tpl" data-t="${k}"><div class="tp">${thumb(t.p,240,84)}</div><b>${esc(t.nazev)}</b><small>${esc(t.popis)}</small></button>`).join(''):'';
  m.innerHTML=`<div class="box wide"><h3>Nová karta – ${esc(katName(kat))}</h3>
    <div class="tpls">${tpl}<button class="tpl blank" data-t="blank"><div class="tp">+</div><b>Prázdná karta</b><small>Bez předvyplněných rozměrů.</small></button></div>
    ${ex.length?`<h4 style="margin:14px 0 6px">Nebo vyjdi z existující karty (kopie, kterou jen upravíš)</h4>
      <input class="fq" type="search" placeholder="Hledat…" style="width:100%;margin-bottom:6px">
      <div class="prodlist">${ex.map(c=>`<button class="prod" data-src="${c.id}" data-q="${esc(((c.nazev||'')+' '+(c.kod||'')).toLowerCase())}"><span class="pt">${thumb(c.p,90,46)}</span><span class="pn"><b>${esc(c.nazev||'Bez názvu')}</b><small>${esc(c.kod)}</small></span></button>`).join('')}</div>`:''}
    <div class="row"><button class="ghost" data-back="1">← Kategorie</button><button class="ghost" data-x="1">Zrušit</button></div></div>`;
  const q=m.querySelector('.fq');if(q)q.oninput=()=>m.querySelectorAll('[data-src]').forEach(b=>b.style.display=b.dataset.q.includes(q.value.toLowerCase())?'':'none');
  m.addEventListener('click',e=>{
    if(e.target===m||e.target.closest('[data-x]'))return m.remove();
    if(e.target.closest('[data-back]')){m.remove();return askNew()}
    const t=e.target.closest('[data-t]'), src=e.target.closest('[data-src]');
    if(!t&&!src)return;
    m.remove();
    const c=src?newCard(null,kat,cards.find(x=>x.id===src.dataset.src)):newCard(t.dataset.t==='blank'?null:t.dataset.t,kat);
    location.hash='karta-'+c.id+'-edit';
  });
  document.body.appendChild(m);
}
document.getElementById('btnNew').onclick=askNew;
/* nabídka „Více“ se zavře po výběru i po klepnutí vedle */
document.addEventListener('click',e=>{const m=document.getElementById('menu');if(m.open&&!e.target.closest('#menu summary'))m.open=false});

/* ================= Detail ================= */
/* Karta má dva režimy: náhled (čtení, tisk) a úprava. Uložení úpravy = nová verze; předchozí verze se drží
   měsíc, pak se program zeptá, jestli ji archivovat, nebo smazat. */
const detail=document.getElementById('detail');
/** @type {Karta|null} */
let cur=null;
/** @type {Karta|null} */
let editBak=null;
let yaw=DEF_YAW, pitch=DEF_PITCH, g3=null, editing=false;
const locked=()=>!editing;
const VERZE_DNY=30;

const N=(label,path,cls='')=>`<label class="${cls}">${label}<input type="number" inputmode="decimal" min="0" step="1" data-k="${path}"></label>`;
const TX=(label,path,cls='')=>`<label class="${cls}">${label}<input type="text" data-k="${path}"></label>`;
const STEP=(label,id)=>`<div class="step"><span>${label}</span><div class="ctl"><button data-st="${id}" data-d="-1">−</button><b id="sv-${id}"></b><button data-st="${id}" data-d="1">+</button></div></div>`;
const STEPS={nohy:['p.nohy',2,5],kostek:['p.kostek',2,5]};
const JSEL=()=>`<label class="full">Jakost řeziva (nejhorší přípustná)<select data-k="p.jakost">${[1,2,3].map(j=>`<option value="${j}">${JAKOST[j].n} – ${JAKOST[j].popis}</option>`).join('')}</select></label>`;
const ISPM=()=>`<label class="chk full"><input type="checkbox" data-k="p.ispm"> Tepelná úprava ISPM 15</label>`;
const cardSig=c=>JSON.stringify([c.nazev,c.kod,c.popis,c.poznamka,c.p,c.cena||'']);

/* Úprava karty: číslované oddíly, otevřený je vždy jen jeden. Zavřený oddíl ukazuje, co v něm je vyplněné. */
const KROK=(key,cislo,nazev,telo,open)=>`<details class="krok" data-s="${key}"${open?' open':''}><summary><i>${cislo}</i><span><b>${nazev}</b><small></small></span><em></em></summary><div class="telo">${telo}</div></details>`;
function bindKroky(){
  const vse=[...detail.querySelectorAll('details.krok')];
  vse.forEach(d=>d.addEventListener('toggle',()=>{
    if(!d.open)return;
    vse.forEach(o=>{if(o!==d)o.open=false});
    const nad=d.getBoundingClientRect().top-detail.querySelector('#dhead').offsetHeight-8;
    if(nad<0)detail.scrollBy(0,nad);
  }));
}
function souhrn(){
  const p=cur.p, v=x=>x===''||x==null?'?':x, sk=skupina(skId(cur));
  const nos=p.nos&&+p.nos.kg;
  const t={
    zaklad:[cur.nazev||'bez názvu',cur.kod,sk&&sk.n,p.ispm&&'ISPM 15'].filter(Boolean).join(' · '),
    rozmer:isRez(p)?`${v(p.t)} × ${v(p.w)} × ${v(p.L)} mm`:`${v(p.L)} × ${v(p.W)} mm${p.rohy?' · zkosené rohy':''}`
  };
  if(!isRez(p))Object.assign(t,{
    vrch:`desek: ${(p.vrch.vzor||'').length} · tloušťka ${v(p.vrch.t)} · šířky ${v(p.vrch.wS)} / ${v(p.vrch.wU)}`,
    svlaky:`šířka ${v(p.svlak.w)} · tloušťka ${v(p.svlak.t)}`,
    nohy:`noh: ${v(p.nohy)} · kostek na nohu: ${v(p.kostek)}${p.spodek==='ram'?' · s rámem':''}`,
    hreby:'pravidla výpočtu, běžně se nemění',
    nosnost:nos?`${nos.toLocaleString('cs-CZ')} kg · jen pro nás`:'nezadána · jen pro nás'
  });
  detail.querySelectorAll('details.krok').forEach(d=>{
    const k=d.dataset.s, chybi=!!d.querySelector('input.miss')||(k==='zaklad'&&!(cur.nazev||'').trim());
    d.querySelector('small').textContent=t[k]||'';
    const em=d.querySelector('em');
    em.textContent=chybi?'doplnit':(k==='hreby'||k==='nosnost')?'':'✓';
    d.classList.toggle('chybi',chybi);
  });
}
function updCena(){
  const el=detail.querySelector('#dcena');if(!el)return;
  const x=cenaKc(cur);
  el.innerHTML=x?`<small>Materiál bez DPH</small><b>${kcF(x.celkem)} / ks</b>`:'<small>Materiál bez DPH</small><b>–</b>';
}
function openDetail(id,edit){
  cur=cards.find(c=>c.id===id);
  if(!cur){closeDetail();return}
  if(!cur.p.jakost)cur.p.jakost=isRez(cur.p)?2:(cur.nazev||'').startsWith('EUR')?1:2;
  if(!isRez(cur.p)&&(!cur.p.spodek||cur.p.spodek==='bez'))cur.p.spodek='nohy';
  if(edit&&!editing){editing=true;editBak=clone(cur)}
  detail.hidden=false;document.body.style.overflow='hidden';
  if(!editing)return openView();
  if(isRez(cur.p))return openDetailRez();
  yaw=DEF_YAW;pitch=DEF_PITCH;
  detail.innerHTML=`
  <div class="dhead" id="dhead"></div>
  <div class="dgrid edit">
    <section class="form">
      ${KROK('zaklad',1,'Základ',`<div class="fg">
        ${TX('Název','nazev','full')}
        ${TX('Kód','kod')}
        ${JSEL()}${materialPole()}
        ${ISPM()}
        <label class="full">Popis / použití<textarea data-k="popis" placeholder="k čemu paleta slouží, pro koho…"></textarea></label>
        <label class="full">Poznámka pro výrobu<textarea data-k="poznamka" placeholder="ošetření, značení, balení, tolerance…"></textarea></label>
      </div>`,true)}
      ${KROK('rozmer',2,'Rozměr palety (mm)',`<div class="fg">
        ${N('Délka – podél noh','p.L')}${N('Šířka','p.W')}
      </div><label class="chk"><input type="checkbox" data-k="p.rohy"> Zkosené rohy palety</label>`)}
      ${KROK('vrch',3,'Vrchní desky',`
        ${STEP('Počet desek','desek')}
        <div class="fg">
          ${N('Tloušťka','p.vrch.t','full')}
          ${N('Široká (Š) – šířka','p.vrch.wS')}${N('Úzká (Ú) – šířka','p.vrch.wU')}
        </div>
        <div class="hint">Klepnutím přepni desku Š ↔ Ú (pořadí přes šířku palety):</div>
        <div class="chips" id="chips"></div>
        <div class="hint" id="gapHint"></div>
      `)}
      ${KROK('svlaky',4,'Svlaky (nosné desky)',`<div class="fg">
        ${N('Šířka','p.svlak.w')}${N('Tloušťka','p.svlak.t')}
      </div><div class="hint" id="svHint"></div>`)}
      ${KROK('nohy',5,'Nohy a spodek',`
        ${STEP('Počet noh','nohy')}${STEP('Kostek na nohu','kostek')}
        <div class="fg">
          <label class="full">Spodní rám<select data-k="p.spodek">
            <option value="nohy">Bez rámu</option>
            <option value="ram">S rámem</option></select></label>
        </div>
        <div id="spodniF">
          <div class="fg" style="margin-top:8px">
            ${N('Spodní deska – tloušťka','p.spodni.t')}${N('Spodní deska – šířka','p.spodni.wOut')}
            <div id="ramF" class="full fg" style="grid-template-columns:1fr 1fr;gap:8px 10px">${N('Příčná deska rámu – šířka','p.spodni.wRam')}</div>
          </div>
          <label class="chk"><input type="checkbox" data-k="p.spodni.frez"> Frézované spodní desky (horní podélné hrany mezi kostkami)</label>
        </div>
        <div class="fg" style="margin-top:8px">
          ${N('Kostka – délka','p.kostka.l')}${N('Kostka – výška','p.kostka.h')}
          ${N('Kostka – šířka','p.kostka.wOut')}
        </div>
        <label class="chk"><input type="checkbox" data-k="p.ruzne"> Vnitřní nohy mají jinou šířku</label>
        <div class="fg" id="inner" style="margin-top:8px">
          <span id="innerSp">${N('Vnitřní spodní deska – šířka','p.spodni.wIn')}</span>${N('Vnitřní kostka – šířka','p.kostka.wIn')}
        </div>
      `)}
      <div class="pokroc">Pokročilé</div>
      ${KROK('hreby',6,'Hřebíky',`
        <div class="hint">Křížení = vrchní deska leží na svlaku. „Nad nohou“ = hřebík prochází i do kostky.</div>
        <div class="fg">
          ${N('Nad nohou – Š (ks/křížení)','p.hreb.nadS')}${N('Nad nohou – Ú','p.hreb.nadU')}
          ${N('Mezi nohami – Š','p.hreb.mimoS')}${N('Mezi nohami – Ú','p.hreb.mimoU')}
          ${N('Spodní → kostka (ks/kostka)','p.hreb.spodni')}${N('Svlak → kostka navíc','p.hreb.svlak')}
          ${TX('Typ – nad nohou','p.hreb.typNad')}${TX('Typ – mezi nohami','p.hreb.typMimo')}
          ${TX('Typ – spodní','p.hreb.typSpodni')}${TX('Typ – svlak navíc','p.hreb.typSvlak')}
        </div>`)}
      ${KROK('nosnost',7,'Nosnost',nosForm())}
    </section>
    <section class="preview">
      <div id="warns"></div>
      <div class="views" id="views"></div>
      <div class="v3dwrap" id="v3d"><div id="v3dsvg" style="height:100%"></div>
        <div class="r"><button data-v="iso">3D</button><button data-v="front">Čelo</button><button data-v="side">Bok</button></div>
        <div class="h">Táhni pro otočení</div></div>
      <div class="tables">
        <details class="panel tab"><summary>Kusovník – 1 paleta <small id="kusN"></small></summary><div id="kus"></div></details>
        <details class="panel tab"><summary>Hřebíky – 1 paleta (odhad) <small id="hrebN"></small></summary><div id="hreb"></div></details>
      </div>
    </section>
  </div>`;
  bindFields();bindKroky();
  detail.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>stepper(b.dataset.st,+b.dataset.d));
  setup3D();bindViewBtns();
  renderHead();refresh();
}
function bindFields(){
  detail.querySelectorAll('[data-k]').forEach(el=>{
    const v=el.dataset.k==='p.cenSk'?(skupina(skId(cur))?skId(cur):''):getPath(cur,el.dataset.k);
    if(el.type==='checkbox')el.checked=!!v;else el.value=v??'';
    el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'?'change':'input',()=>onField(el));
  });
  bindNos();
}
function bindViewBtns(){
  detail.querySelectorAll('.v3dwrap .r button').forEach(b=>b.onclick=e=>{
    e.stopPropagation();
    const v={iso:[DEF_YAW,DEF_PITCH],front:[Math.PI/2,0.0001],side:[0,0.0001]}[b.dataset.v];
    yaw=v[0];pitch=v[1];draw3D();
  });
}

/* Čelní a boční pohled vedle sebe ve stejném měřítku: šířky sloupců podle šířky výkresů v mm. */
function stejneMeritko(el){
  if(!el)return;
  const w=[...el.querySelectorAll('.view svg')].map(s=>s.viewBox.baseVal.width);
  /* 74 px = mezera 14 + vnitřní okraje dvou panelů po 30; bez toho by měřítka nebyla přesně stejná. Horní řada (údaje, 3D) má stejné sloupce. */
  if(w.length===2)[el,el.parentNode.querySelector('.vtop')].forEach(x=>x&&x.style.setProperty('--sloupce',`calc((100% - 74px) * ${(w[0]/(w[0]+w[1])).toFixed(4)} + 30px) minmax(0,1fr)`));
  const max=Math.max(...w);el.querySelectorAll('.view').forEach((v,i)=>v.style.setProperty('--pomer',Math.round(w[i]/max*100)+'%'));
}

/* ---- náhled karty (jen ke čtení) ---- */
function openView(){
  const rez=isRez(cur.p), ok=!missing(cur.p).length;
  yaw=rez?-0.35:DEF_YAW;pitch=rez?0.45:DEF_PITCH;
  const e=ok?eff(cur.p):null, g=ok?geom(e):null;g3=g;
  const row=(k,v)=>v?`<div class="kv"><span>${k}</span><b>${v}</b></div>`:'';
  const rozm=!g?'—':g.rez?`${fmt(g.H)} × ${fmt(g.W)} × ${fmt(g.L)} mm`:`${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm`;
  const konst=g&&!g.rez?[`${g.n} nohy × ${g.k} kostky`,g.spodek==='ram'?'s rámem':'',g.fz?'frézované spodní desky':'',g.rz?'zkosené rohy':''].filter(Boolean).join(' · '):'';
  const v=ok?views(e,g):[];
  detail.innerHTML=`
  <div class="dhead" id="dhead"></div>
  <div class="vwrap">
    ${zakKartaHtml(cur)}
    ${odbKartaHtml(cur)}
    <div class="vtop">
      <section class="panel vinfo"><h4 class="eyeb">Produkt</h4>
        ${row('Kategorie',esc(katName(cur.kat||'paleta')))}
        ${row('Rozměr',rozm)}${row('Provedení',konst)}${row('Jakost řeziva',`${JAKOST[cur.p.jakost||2].n}`)}${(m=>row('Řezivo',esc(m.sk.n)))(material(cur))}${row('Tepelná úprava',cur.p.ispm?'ISPM 15':'')}
        ${cur.popis?`<div class="kv full"><span>Popis</span><div>${esc(cur.popis)}</div></div>`:''}
        ${cur.poznamka?`<div class="kv full note"><span>Poznámka pro výrobu</span><div>${esc(cur.poznamka)}</div></div>`:''}
        ${ok?'':'<div class="warn">Karta nemá vyplněné všechny rozměry – doplň je v úpravě.</div>'}
      </section>
      <div class="v3dwrap small" id="v3d"><div id="v3dsvg" style="height:100%"></div><div class="h">Táhni pro otočení</div></div>
    </div>
    ${ok?(g.rez?`<section class="panel view vrez"><h3>${v[0].t}</h3>${v[0].svg}</section>`
      :`<div class="vviews"><section class="panel view"><h3>${v[0].t}</h3>${v[0].svg}</section><section class="panel view"><h3>${v[1].t}</h3>${v[1].svg}</section></div>
      <div class="tables"><div class="panel"><h3>Kusovník – 1 paleta</h3>${tableKus(kusovnik(e,g))}</div><div class="panel"><h3>Hřebíky – 1 paleta (odhad)</h3>${tableHreb(hrebiky(e,g))}</div></div>`):''}
    ${nosView(cur)}
    ${cenaHtml(cur)}
    ${verzeHtml()}
  </div>`;
  stejneMeritko(detail.querySelector('.vviews'));
  setup3D();renderHead();setTimeout(draw3D,0);
}
function verzeHtml(){
  const vs=(cur.verze||[]).slice().sort((a,b)=>b.rev-a.rev);
  if(!vs.length)return '';
  return `<details class="panel hist"><summary>Předchozí verze (${vs.length})</summary><table><tbody>${vs.map(v=>{
    const dny=Math.floor((Date.now()-v.ulozeno)/864e5);
    return `<tr><td>Verze ${v.rev}</td><td>platila do ${fmtD(v.ulozeno)}${v.zmeny&&v.zmeny.vety.length?`<small class="zm">pak: ${esc(v.zmeny.vety.join(" · "))}</small>`:""}</td><td>${v.arch?'<span class="pill">archiv</span>':dny>=VERZE_DNY?'<span class="pill st-Ke-schválení">déle než měsíc</span>':`smaže se za ${VERZE_DNY-dny} dní, pokud ji neuložíš do archivu`}</td>
      <td class="n"><button data-klik="tiskVerze" data-a="${v.rev}">Tisk</button> ${v.arch?'':`<button data-klik="verzeArch" data-a="${v.rev}">Archivovat</button>`} <button class="danger" data-klik="verzeDel" data-a="${v.rev}">Smazat</button></td></tr>`}).join('')}</tbody></table></details>`;
}
function verzeArch(rev){const v=(cur.verze||[]).find(x=>x.rev===rev);if(v){v.arch=true;save(true);openView()}}
async function verzeDel(rev){const ok=await dialog({title:`Smazat verzi ${rev}?`,ok:'Smazat',danger:true});if(!ok)return;cur.verze=cur.verze.filter(x=>x.rev!==rev);save(true);openView()}

/* staré verze: po měsíci se program zeptá (pruh nad seznamem produktů) */
function staleVerze(){const out=[];cards.forEach(c=>(c.verze||[]).forEach(v=>{if(!v.arch&&Date.now()-v.ulozeno>=VERZE_DNY*864e5)out.push({c,v})}));return out}
function staleBar(){
  const s=staleVerze();if(!s.length)return '';
  return `<div class="stalebar">Máš ${s.length} ${s.length===1?'předchozí verzi karty':s.length<5?'předchozí verze karet':'předchozích verzí karet'} starší než měsíc (${[...new Set(s.map(x=>esc(x.c.nazev)))].slice(0,3).join(', ')}${s.length>3?'…':''}). Co s nimi?
    <button data-klik="staleDo" data-a="arch">Archivovat</button><button class="danger" data-klik="staleDo" data-a="del">Smazat</button></div>`;
}
function staleDo(a){staleVerze().forEach(({c,v})=>{if(a==='arch')v.arch=true;else c.verze=c.verze.filter(x=>x!==v)});save(true);toast(a==='arch'?'Verze archivovány.':'Verze smazány.');renderMain()}

function stepper(id,d){
  if(locked())return;
  if(id==='desek'){
    const v=cur.p.vrch.vzor||'S';const n=clamp(v.length+d,1,15);if(n===v.length)return;
    cur.p.vrch.vzor=n>v.length?v+(v.slice(-1)==='S'&&v.includes('U')&&v.length>1?'U':'S'):v.slice(0,n);
  }else{const [path,a,b]=STEPS[id];setPath(cur,path,clamp((+getPath(cur,path)||a)+d,a,b))}
  touch();
}
function onField(el){
  if(locked())return;
  let v;
  if(el.type==='checkbox')v=el.checked;
  else if(el.type==='number'||el.dataset.k==='p.jakost'){v=el.value===''?'':parseFloat(el.value);if(v!==''&&!isFinite(v))return}
  else v=el.value;
  setPath(cur,el.dataset.k,v);
  if(el.dataset.k==='p.ispm'&&!v)delete cur.p.ispm;   // nezaškrtnuté = pole v kartě není
  touch(el.dataset.k.startsWith('p.'));
  if(el.dataset.k==='nazev'||el.dataset.k==='kod')renderHead();
  souhrn();
}
function touch(geomChanged=true){if(geomChanged)refresh()}
/* rozpracovaná úprava: má neuložené změny? / zahodit ji (nová karta zmizí, stávající se vrátí do uložené podoby) */
const rozpracovano=()=>!!(editing&&editBak&&cur&&cardSig(cur)!==cardSig(editBak));
function zahodUpravu(){
  if(editing&&editBak){if(editBak.nova)cards=cards.filter(c=>c.id!==editBak.id);else restoreBak()}
  editing=false;editBak=null;
}
function closeDetail(){zahodUpravu();detail.hidden=true;detail.innerHTML='';document.body.style.overflow='';cur=null;renderMain()}
function restoreBak(){const i=cards.findIndex(c=>c.id===editBak.id);if(i>=0){cards[i]=editBak;if(cur&&cur.id===editBak.id)cur=editBak}}

function renderHead(){
  const btn=(label,akce,cls='',a='')=>`<button class="${cls}" data-klik="${akce}" data-a="${a}">${label}</button>`;
  let acts;
  if(editing){
    acts=btn('Uložit','saveEdit','primary')+btn('Zrušit','cancelEdit')+(cur.nova?'':btn('Smazat kartu','delCard','danger'));
  }else{
    const plan=isRez(cur.p)?'':btn('Výrobní plán','jdi','',`karta-${cur.id}-plan`);
    acts=btn('+ Odběratel','pridejOdberatele')+btn('Dát do výroby','dejDoVyroby')+btn('Upravit','jdi','primary',`karta-${cur.id}-edit`)+btn('Tisk pro odběratele','tiskKarty')+btn('Duplikovat','dupCard')+plan;
  }
  detail.querySelector('#dhead').innerHTML=`<button data-klik="${editing?'cancelEdit':'jdi'}" data-a="produkty" title="Zpět">←</button>
    <div class="title"><b>${editing?(cur.nova?'Nová karta':'Úprava karty'):esc(cur.nazev||'Bez názvu')}</b><span class="code">${editing?esc(cur.nazev||''):esc(cur.kod||'')}</span>${!editing&&ksKarty(cur.id)?`<span class="vyrstitek">Vyrábí se · ${ksKarty(cur.id)} ks</span>`:''}</div>${editing?'<div class="dcena" id="dcena"></div>':''}${acts}`;
  if(editing)updCena();
}
/* text s výsledkem kontroly a rozdílem oproti předchozí verzi pro potvrzovací okno */
function zmenyHtml(cmp){
  if(!cmp)return '';
  const radky=cmp.pole.map(z=>`<tr><td>${esc(z.popis)}</td><td class="n">${esc(z.pred)} → <b>${esc(z.po)}</b></td></tr>`).join('');
  return `${cmp.vety.length?`<div class="dlsum" style="text-align:left"><b>${cmp.vety.map(esc).join(' · ')}</b></div>`:''}
    ${radky?`<table style="width:100%;margin-top:6px"><tbody>${radky}</tbody></table>`:''}`;
}
async function saveEdit(){
  const k=kontrola(cur);
  if(k.chyby.length){
    await dialog({title:'Kartu nejde uložit',text:`<ul style="margin:0;padding-left:18px">${k.chyby.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`,ok:'Zpět k úpravě'});
    return;
  }
  const zmena=!cur.nova&&cardSig(cur)!==cardSig(editBak);
  const cmp=zmena?porovnej(editBak,cur):null;
  if(zmena||k.varovani.length){
    const text=(k.varovani.length?`<div class="warn">${k.varovani.map(x=>'⚠ '+esc(x)).join('<br>')}</div>`:'')
      +(zmena?`<p style="margin:0 0 6px">Změny oproti verzi ${editBak.rev||1}:</p>${zmenyHtml(cmp)}`:'');
    const ok=await dialog({title:zmena?`Uložit jako verzi ${(editBak.rev||1)+1}?`:'Uložit s upozorněním?',text,ok:zmena?`Uložit verzi ${(editBak.rev||1)+1}`:'Uložit'});
    if(!ok)return;
  }
  if(cur.nova){delete cur.nova}
  else if(zmena){
    cur.verze=(cur.verze||[]).concat([{rev:editBak.rev,nazev:editBak.nazev,kod:editBak.kod,popis:editBak.popis,poznamka:editBak.poznamka,p:editBak.p,od:editBak.updated,ulozeno:Date.now(),
      zmeny:{vety:cmp.vety,pole:cmp.pole.map(z=>`${z.popis}: ${z.pred} → ${z.po}`)}}]);
    cur.rev=(editBak.rev||1)+1;
  }else{zahodUpravu();toast('Beze změny.');location.hash='karta-'+cur.id;return}   // čas úpravy se nemění, karta není novější
  cur.updated=Date.now();
  editing=false;editBak=null;save(true);
  toast('Uloženo'+(cur.verze&&cur.verze.length&&cur.rev>1?` – předchozí verze se drží ${VERZE_DNY} dní`:''));
  location.hash='karta-'+cur.id;
}
function cancelEdit(){
  if(rozpracovano()&&!confirm('Zahodit neuložené změny?'))return;
  const id=cur.id, nova=cur.nova;zahodUpravu();location.hash=nova?'produkty':'karta-'+id;
}
function dupCard(){
  const c=clone(cur);
  Object.assign(c,{id:uid(),kod:nextKod(),nazev:(c.nazev||'')+' (kopie)',rev:1,verze:[],hist:[],nova:true,created:Date.now(),updated:Date.now()});
  cards.unshift(c);save(true);location.hash='karta-'+c.id+'-edit';
}
async function delCard(){
  if(zakProKartu(cur.id).length){toast('Produkt se vyrábí. Nejdřív dokonči jeho zakázky.');return}
  const v=await dialog({title:'Smazat kartu?',text:`„${esc(cur.nazev||'Bez názvu')}“ se nevratně smaže i se všemi verzemi.`,ok:'Smazat',danger:true});
  if(!v)return;
  const id=cur.id;editing=false;editBak=null;cards=cards.filter(c=>c.id!==id);save(true);location.hash='produkty';
}

/* ---- výpočty a náhled ---- */
function refresh(){
  if(isRez(cur.p))return refreshRez();
  const p=cur.p, miss=missing(p);
  detail.querySelectorAll('.form input[type=number][data-k]').forEach(el=>el.classList.toggle('miss',miss.includes(el.dataset.k.slice(2))));
  detail.querySelector('#inner').style.display=p.ruzne?'':'none';
  const spk=p.spodek||'nohy';
  detail.querySelector('#innerSp').style.display='contents';
  detail.querySelector('#ramF').style.display=spk==='ram'?'':'none';
  const wr=detail.querySelector('[data-k="p.spodni.wRam"]');if(wr)wr.placeholder=`= šířka spodní desky (${p.spodni.wOut||'?'})`;
  ['nohy','kostek'].forEach(id=>detail.querySelector('#sv-'+id).textContent=getPath(cur,STEPS[id][0]));
  detail.querySelector('#sv-desek').textContent=String((p.vrch.vzor||'').length);
  const chips=detail.querySelector('#chips');
  chips.innerHTML=[...(p.vrch.vzor||'')].map((c,i)=>`<button class="chip ${c}" data-i="${i}" ${locked()?'disabled':''}>${c==='U'?'Ú':'Š'}</button>`).join('');
  chips.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{if(locked())return;const a=[...cur.p.vrch.vzor];a[+b.dataset.i]=a[+b.dataset.i]==='U'?'S':'U';cur.p.vrch.vzor=a.join('');touch()});
  const box3=detail.querySelector('#v3d');
  if(miss.length){
    g3=null;
    detail.querySelector('#warns').innerHTML='';
    detail.querySelector('#v3dsvg').innerHTML=`<div class="ph">Doplň rozměry v oddílech označených „doplnit“<br>a model se vykreslí.</div>`;
    ['#views','#kus','#hreb'].forEach(s=>detail.querySelector(s).innerHTML='');
    nosRefresh();
    detail.querySelector('.tables').style.display='none';
    detail.querySelector('#gapHint').textContent='';detail.querySelector('#svHint').textContent='';
    souhrn();updCena();
    return;
  }
  detail.querySelector('.tables').style.display='';
  const e=eff(p), g=geom(e);g3=g;
  detail.querySelector('#gapHint').textContent=g.m>1?`Mezera mezi deskami: ${fmt(g.gap)} mm (dopočteno).`:'';
  detail.querySelector('#svHint').textContent=`Počet svlaků = kostek na nohu (${g.k}), délka = šířka palety (${fmt(g.W)} mm).`;
  {const kk=kontrola(cur);detail.querySelector('#warns').innerHTML=kk.chyby.map(x=>`<div class="warn err">✖ ${esc(x)}</div>`).join('')+kk.varovani.map(x=>`<div class="warn">⚠ ${esc(x)}</div>`).join('')}
  draw3D();
  detail.querySelector('#views').innerHTML=views(e,g).map(v=>`<div class="panel view"><h3>${v.t}</h3>${v.svg}</div>`).join('');
  stejneMeritko(detail.querySelector('#views'));
  const kus=kusovnik(e,g), hr=hrebiky(e,g);
  detail.querySelector('#kus').innerHTML=tableKus(kus);
  detail.querySelector('#hreb').innerHTML=tableHreb(hr);
  detail.querySelector('#kusN').textContent=`dílů: ${kus.reduce((a,r)=>a+r.ks,0)}`;
  detail.querySelector('#hrebN').textContent=`ks: ${hr.reduce((a,r)=>a+r.ks,0)}`;
  nosRefresh();souhrn();updCena();
}
function draw3D(){
  const box=detail.querySelector('#v3dsvg');if(!box||!g3)return;
  const r=box.getBoundingClientRect();
  box.innerHTML=render3D(g3.boxes,{w:Math.max(200,r.width),h:Math.max(200,r.height),yaw,pitch,pad:24,sw:0.9});
}
function setup3D(){
  const el=detail.querySelector('#v3d');let drag=null;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);el.style.cursor='grabbing'});
  el.addEventListener('pointermove',e=>{if(!drag)return;
    yaw+=(e.clientX-drag.x)*0.01;   // model se otáčí ve směru tažení
    pitch=clamp(pitch+(e.clientY-drag.y)*0.01,-Math.PI/2+0.0001,Math.PI/2-0.0001);
    drag={x:e.clientX,y:e.clientY};draw3D()});
  const end=()=>{drag=null;el.style.cursor=''};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
}
window.addEventListener('resize',()=>{if(cur)draw3D()});

/* ================= Tisk ================= */
function printCard(rev){
  const snap=rev?(cur.verze||[]).find(v=>v.rev===rev):null;
  const K=snap?{...cur,...snap}:cur;
  const h=zakaznickyTisk(K);
  if(!h){toast('Karta nemá vyplněné všechny rozměry.');return}
  document.getElementById('print').innerHTML=h;
  setTimeout(()=>window.print(),50);
}


/* ================= Detail – řezivo ================= */
function openDetailRez(){
  yaw=-0.35;pitch=0.45;
  detail.hidden=false;document.body.style.overflow='hidden';
  detail.innerHTML=`
  <div class="dhead" id="dhead"></div>
  <div class="dgrid edit">
    <section class="form">
      ${KROK('zaklad',1,'Základ – '+esc(katName(cur.kat)),`<div class="fg">
        ${TX('Název','nazev','full')}${TX('Kód','kod')}
        <label class="full">Popis / použití<textarea data-k="popis"></textarea></label>
        <label class="full">Poznámka pro výrobu<textarea data-k="poznamka" placeholder="dřevina, vlhkost, hoblování, tolerance…"></textarea></label>
      </div>`,true)}
      ${KROK('rozmer',2,'Rozměr a řezivo (mm)',`<div class="fg">
        ${N('Tloušťka','p.t')}${N('Šířka','p.w')}${N('Délka','p.L','full')}
        ${JSEL()}${materialPole()}
        ${ISPM()}
      </div>`)}
    </section>
    <section class="preview">
      <div class="views" id="views"></div>
      <div class="v3dwrap" id="v3d"><div id="v3dsvg" style="height:100%"></div><div class="h">Táhni pro otočení</div></div>
    </section>
  </div>
`;
  if(!cur.p.jakost)cur.p.jakost=2;
  detail.querySelectorAll('[data-k]').forEach(el=>{
    const v=el.dataset.k==='p.cenSk'?(skupina(skId(cur))?skId(cur):''):getPath(cur,el.dataset.k);
    const box=el.type==='checkbox';if(box)el.checked=!!v;else el.value=v??'';
    el.addEventListener(box||el.tagName==='SELECT'?'change':'input',()=>{
      if(locked())return;
      let v=box?el.checked:el.value;if(el.type==='number'||el.dataset.k==='p.jakost'){v=v===''?'':parseFloat(v)}
      setPath(cur,el.dataset.k,v);
      if(el.dataset.k==='p.ispm'&&!v)delete cur.p.ispm;
      if(el.dataset.k.startsWith('p.'))refreshRez();
      if(el.dataset.k==='nazev'||el.dataset.k==='kod')renderHead();
      souhrn();
    });
  });
  bindKroky();setup3D();renderHead();refreshRez();
}
function refreshRez(){
  const miss=missing(cur.p);
  detail.querySelectorAll('.form input[type=number][data-k]').forEach(el=>el.classList.toggle('miss',miss.includes(el.dataset.k.slice(2))));
  if(miss.length){g3=null;detail.querySelector('#v3dsvg').innerHTML='<div class="ph">Doplň tloušťku, šířku a délku.</div>';detail.querySelector('#views').innerHTML='';souhrn();updCena();return}
  const g=geom(cur.p);g3=g;draw3D();
  detail.querySelector('#views').innerHTML=views(cur.p,g).map(v=>`<div class="panel view"><h3>${v.t}</h3>${v.svg}</div>`).join('');
  stejneMeritko(detail.querySelector('#views'));
  souhrn();updCena();
}


/* ================= Hlavní obrazovky, navigace, směrování ================= */
function renderMain(){
  navUpd();
  ({cenik:renderCenik,odberatele:renderOdberatele}[location.hash.slice(1)]||renderBoard)();
}
function renderOdberatele(){board.className='board';board.innerHTML=odberateleHtml();odberateleBind(board)}
function renderCenik(){board.className='board';board.innerHTML=cenikHtml();cenikBind(board)}
function navUpd(){
  const nav=document.getElementById('nav');
  const h=(location.hash||'#').slice(1), akt=['cenik','odberatele'].includes(h)?h:'produkty';
  nav.innerHTML=[['produkty','Produkty'],['odberatele','Odběratelé'],['cenik','Ceník']].map(([k,n])=>`<a href="#${k}" class="nb ${akt===k?'on':''}"><span>${n}</span></a>`).join('');
  ['btnNew','btnCsv'].forEach(id=>document.getElementById(id).style.display=akt==='produkty'?'':'none');
}
function route(){
  /* odchod z úpravy jinak než tlačítkem (Zpět v prohlížeči, odkaz): neuložené změny se bez dotazu nezahodí */
  if(editing&&editBak&&location.hash!==`#karta-${editBak.id}-edit`){
    if(rozpracovano()&&!confirm('Zahodit neuložené změny?')){history.pushState(null,'',`#karta-${editBak.id}-edit`);return}
    zahodUpravu();
  }
  if(location.hash!=='#odberatele')odbVyber=null;   // jméno odběratele se znovu ukáže až po klepnutí
  const m=location.hash.match(/karta-([a-z0-9]+)(-plan|-edit)?/);
  if(m&&m[2]==='-plan')openPlan(m[1]);else if(m)openDetail(m[1],m[2]==='-edit');else if(cur||!detail.hidden)closeDetail();else renderMain();
}

/* ================= Záloha (export) a import ================= */
function stahni(jmeno,obsah){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obsah)],{type:'application/json'}));
  a.download=jmeno+'-'+denKlic()+'.json';document.body.appendChild(a);a.click();a.remove();
}
/* Co odchází ze zařízení, otevře jen správce. Dokud svůj klíč nenastaví, šifruje se heslem. */
const proKoho=heslo=>{const verejny=spravceKlic();return verejny?{verejny}:{heslo}};
async function zalohuj(){
  stahni('produkty-lite',await zasifruj(zalohaData(),{...proKoho(trezor.heslo),obsah:'zaloha'}));
  toast(spravceKlic()?'Záloha uložena. Otevře ji jen správce.':'Záloha uložena.');
  zalohaOznac();if(!location.hash.startsWith('#karta'))renderMain();
}
/* načtení souboru (Import i „Načíst ceník“): zašifrovaný se nejdřív zkusí otevřít heslem do aplikace */
async function nactiSoubor(f){
  try{
    let d=JSON.parse(await f.text());
    const sifra=d&&d.format===SIFRA_FORMAT;
    if(sifra&&d.spravce&&!d.heslo){
      const v=await dialog({title:'Soubor otevře jen správce',fields:[{k:'s',label:'Tajný klíč správce (soubor)',req:true,soubor:true},{k:'h',label:'Heslo ke klíči',req:true,pass:true}],ok:'Otevřít'});
      if(!v)return;
      try{d=await rozsifruj(d,{soukromy:(await otevriKlicSpravce(v.s,v.h)).soukromy})}catch(x){toast('Klíč nebo heslo nesedí.');return}
    }else if(sifra){
      try{d=await rozsifruj(d,{heslo:trezor.heslo})}
      catch(e){
        const v=await dialog({title:'Heslo k souboru',fields:[{k:'h',label:'Heslo',req:true,pass:true}],ok:'Načíst'});
        if(!v)return;
        try{d=await rozsifruj(d,{heslo:v.h})}catch(x){toast('Heslo k souboru nesedí.');return}
      }
    }else if(d&&d.format===CENIK_FORMAT){toast('Ceník jde načíst jen zašifrovaný.');return}
    const druh=importDruh(d);let obnovit=false;
    if(druh.ok&&druh.druh==='zaloha'){
      const kdy=d.exportovano&&new Date(d.exportovano);
      const v=await dialog({title:'Načíst zálohu',text:`${kdy&&!isNaN(+kdy)?'Záloha z '+fmtTs(kdy)+'. ':''}Obnovení nahradí karty, ceník, odběratele i zakázky v aplikaci.`,
        fields:[{k:'jak',label:'Co udělat',options:[['doplnit','Jen doplnit chybějící a novější, ceník nechat'],['obnovit','Obnovit vše ze zálohy']]}],ok:'Načíst'});
      if(!v)return;
      obnovit=v.jak==='obnovit';
    }
    const r=zalohaImport(d,{obnovit});if(r.ok)save(true);
    renderMain();toast(r.hlaska);
  }catch(err){toast('Soubor se nepodařilo načíst.')}
}
document.getElementById('btnExport').onclick=zalohuj;
document.getElementById('btnHeslo').onclick=spravaHesla;
document.getElementById('btnZamek').onclick=zamkni;
document.getElementById('btnImport').onclick=()=>document.getElementById('fileImport').click();
document.getElementById('fileImport').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  await nactiSoubor(f);
  e.target.value='';
};

/* pruh nad seznamem produktů: selhání ukládání, plné úložiště, připomínka zálohy */
function zalohaBar(){
  let h='';
  if(ulozeniChyba)h+=`<div class="stalebar" style="background:#fde8e6;border-color:#e3a39c">⚠ Data se nepodařilo uložit do prohlížeče (málo místa nebo zakázané úložiště). Nezavírej aplikaci a hned udělej zálohu. <button data-klik="zalohuj">Zálohovat teď</button></div>`;
  else if(ulozisteVarovani(ulozisteZnaky()))h+=`<div class="stalebar">Úložiště prohlížeče je z ${Math.round(ulozisteZnaky()/ULOZ_LIMIT*100)} % plné. Udělej zálohu a smaž, co nepotřebuješ. <button data-klik="zalohuj">Zálohovat teď</button></div>`;
  h+=schrankaBar();
  if(!schrankaZapnuta()&&zalohaPripomenout()){
    const d=zalohaStav.posledni?Math.floor((Date.now()-zalohaStav.posledni)/864e5):null;
    h+=`<div class="stalebar">${d===null?'Zatím jsi nezálohoval(a).':`Poslední záloha je ${d} ${d===1?'den':d<5?'dny':'dní'} stará.`} Data jsou jen v tomhle zařízení, prohlížeč je může smazat. <button data-klik="zalohuj">Zálohovat teď</button><button data-klik="zalohaZitra">Připomenout zítra</button></div>`;
  }
  return h;
}
function hlasChybuUlozeni(){try{toast('Data se nepodařilo uložit! Udělej zálohu.')}catch(e){}}
/* neuložená úprava karty: prohlížeč se před zavřením zeptá */
window.addEventListener('beforeunload',e=>{if(!zamyka&&rozpracovano()){e.preventDefault();e.returnValue=''}});

/* ================= Akce tlačítek =================
   Stránka nesmí spouštět kód zapsaný v HTML (Content-Security-Policy v index.html), proto tlačítka nesou jen název akce. */
const AKCE={
  askNew,saveEdit,cancelEdit,delCard,dupCard,zalohuj,skAdd,nosPouzij,printPlan,nastavKapacity,dejDoVyroby,pridejOdberatele,zmenHeslo,vlozKlic,vytvorKlic,nastavSchranku,
  jdi:a=>{location.hash=a},tiskKarty:()=>printCard(),tiskVerze:a=>printCard(+a),verzeArch:a=>verzeArch(+a),verzeDel:a=>verzeDel(+a),staleDo,
  zalohaZitra:()=>{zalohaOdloz(1);renderMain()},instalaceOk:()=>{svJ(LS_INST,true);renderMain()},
  skDel:a=>skDel(+a),cenaM3Set,cenaSkupiny:()=>cenaM3Set(''),zakHotovo,zakTrva,odhadZmen
};
[['click','klik'],['change','zmena'],['input','psani']].forEach(([typ,klic])=>document.addEventListener(typ,e=>{
  const el=e.target.closest&&e.target.closest(`[data-${klic}]`);if(!el)return;
  const fn=Object.hasOwn(AKCE,el.dataset[klic])&&AKCE[el.dataset[klic]];
  if(fn)fn(typ==='click'?el.dataset.a:el.value);
}));
