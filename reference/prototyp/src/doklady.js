
/* ================= Dodací listy a pokladna ================= */
const LS_DL='palety-dodaci-v1', LS_POK='palety-pokladna-v1', LS_FIRMA='palety-firma-v1';
let dodaci=ldJ(LS_DL,[]), pokladna=ldJ(LS_POK,{pocatek:0,pocatekDatum:'',pol:[]}), firma=ldJ(LS_FIRMA,{nazev:'Vaše firma',adresa:'',ico:'',dic:''});
const saveDL=()=>svJ(LS_DL,dodaci), savePok=()=>svJ(LS_POK,pokladna), saveFirma=()=>svJ(LS_FIRMA,firma);
const LIMIT_HOT=270000; // zákon č. 254/2004 Sb., § 4 odst. 1 – součet plateb témuž příjemci za jeden den
const kc=v=>(Math.round(v*100)/100).toLocaleString('cs-CZ',{minimumFractionDigits:0,maximumFractionDigits:2})+' Kč';
const dnesISO=()=>new Date().toISOString().slice(0,10);
const dCz=s=>s?new Date(s+'T00:00:00').toLocaleDateString('cs-CZ'):'';
const JEDN=['ks','m³','bm','prms','kg'];
const rok=()=>new Date().getFullYear();
const nextCis=(pref,list,key='cislo')=>{const p=`${pref}-${rok()}-`;let mx=0;list.forEach(x=>{const s=x[key]||'';if(s.startsWith(p))mx=Math.max(mx,+s.slice(p.length)||0)});return p+String(mx+1).padStart(4,'0')};
const expedovano=w=>dodaci.filter(d=>!d.storno).reduce((a,d)=>a+d.pol.filter(p=>p.woId===w.id).reduce((b,p)=>b+(+p.mn||0),0),0);
const hotoveKs=w=>isPalWO(w)?(w.vyrobeno||0):(w.hotovo?w.ks:0);

/* ---------- dodací listy ---------- */
function renderDodaci(){
  board.className='board vyroba';
  const list=dodaci.slice().sort((a,b)=>(b.datum||'').localeCompare(a.datum||'')||b.cislo.localeCompare(a.cislo));
  board.innerHTML=`<div class="vhead"><h2>Dodací listy</h2><span class="c">${dodaci.filter(d=>!d.storno).length} vystavených</span><button class="primary" style="margin-left:auto" onclick="dlNovy()">+ Nový dodací list</button></div>
    <div class="panel">${list.length?`<table><thead><tr><th>Číslo</th><th>Datum</th><th>Odběratel</th><th>Položky</th><th class="n">Celkem bez DPH</th><th>Platba</th><th></th></tr></thead><tbody>${
      list.map(d=>{const sum=d.pol.reduce((a,p)=>a+(+p.mn||0)*(+p.cena||0),0);
        return `<tr style="${d.storno?'color:var(--muted);text-decoration:line-through':''}"><td class="u">${esc(d.cislo)}</td><td>${dCz(d.datum)}</td><td>${esc(d.odb.nazev)}</td>
        <td>${d.pol.map(p=>`${fmt(+p.mn)} ${p.j} ${esc(p.nazev)}`).join(', ')}</td><td class="n">${sum?kc(sum):'—'}</td>
        <td>${d.storno?'storno':{hot:'hotově',prevod:'převodem',ne:'—'}[d.platba]||'—'}${d.pokId?' <span class="pill st-Platná">v pokladně</span>':''}</td>
        <td class="n" style="text-decoration:none"><button onclick="dlTisk('${d.id}')">Tisk</button>${d.storno?'':` <button onclick="dlStorno('${d.id}')">Storno</button>`}</td></tr>`}).join('')}</tbody></table>`
      :'<div class="hint">Zatím žádný dodací list. Vystav ho tlačítkem „+ Nový dodací list“ – zboží z hotových výrobků se odepíše ze skladu.</div>'}</div>`;
}
function dlNovy(){
  const m=document.createElement('div');m.className='modal';
  const odbList=[...new Map(dodaci.map(d=>[d.odb.nazev,d.odb])).values()];
  const hot=wos.filter(w=>hotoveKs(w)-expedovano(w)>0);
  const prodOpt=`<option value="">— vyber —</option>${hot.length?`<optgroup label="Hotové výrobky na skladě">${hot.map(w=>`<option value="wo:${w.id}">${esc(w.nazev)} · ${esc(w.cislo)} (skladem ${hotoveKs(w)-expedovano(w)})</option>`).join('')}</optgroup>`:''}
    <optgroup label="Produkty">${cards.filter(c=>!c.nova).sort((a,b)=>(a.nazev||'').localeCompare(b.nazev||'','cs')).map(c=>`<option value="c:${c.id}">${esc(c.nazev)}</option>`).join('')}</optgroup>
    <optgroup label="Ostatní"><option value="t:Piliny">Piliny</option><option value="t:Odřezky">Odřezky</option><option value="t:Kůra">Kůra</option><option value="t:">Vlastní text…</option></optgroup>`;
  m.innerHTML=`<div class="box xwide prij dlf"><h3>Nový dodací list <span class="hint" style="font-weight:400">${nextCis('DL',dodaci)}</span></h3>
    <div class="fg" style="grid-template-columns:150px 1.4fr 1.4fr 120px">
      <label>Datum<input id="dD" type="date" value="${dnesISO()}"></label>
      <label>Odběratel<input id="dO" list="dOl" placeholder="název firmy / jméno"><datalist id="dOl">${odbList.map(o=>`<option value="${esc(o.nazev)}">`).join('')}</datalist></label>
      <label>Adresa<input id="dA"></label><label>IČO<input id="dI"></label>
      <label>Doprava<select id="dDop"><option value="rozvoz">Náš rozvoz</option><option value="odber">Odběr zákazníkem</option><option value="dopravce">Dopravce</option></select></label>
      <label>SPZ / řidič (nepovinné)<input id="dSpz"></label>
      <label>Platba<select id="dPl"><option value="prevod">Převodem / fakturou</option><option value="hot">Hotově – zapsat do pokladny</option><option value="ne">Bez platby</option></select></label><span></span>
    </div>
    <div class="psheet" style="margin-top:10px"><div class="pc ph dlc"><div>Zboží</div><div>Název na dokladu</div><div class="r">Množství</div><div>Jedn.</div><div class="r">Cena/j bez DPH</div><div class="r">Celkem</div><div></div></div><div id="dRows"></div></div>
    <div class="dlsum" id="dSum"></div>
    <label style="display:block;margin-top:8px">Poznámka<input id="dPoz" style="width:100%"></label>
    <div class="hint" id="dErr" style="color:#a32020"></div>
    <div class="row"><button class="ghost" data-a="x">Zavřít</button><button class="primary" data-a="save">Vystavit dodací list</button></div></div>`;
  document.body.appendChild(m);
  const q=s=>m.querySelector(s);let rows=[];
  const empty=r=>!r.sel&&!r.nazev&&!r.mn;
  const sum=()=>rows.reduce((a,r)=>a+(numCz(r.mn)||0)*(numCz(r.cena)||0),0);
  const upd=()=>{const s=sum();q('#dSum').innerHTML=s?`Celkem bez DPH <b>${kc(s)}</b>`:'';
    if(q('#dPl').value==='hot'&&s>LIMIT_HOT)q('#dSum').innerHTML+=` <span class="warnt">Pozor: hotovostní platba nad 270 000 Kč není dovolená (zákon č. 254/2004 Sb.).</span>`};
  const add=()=>{const r={sel:'',nazev:'',mn:'',j:'ks',cena:'',woId:'',cardId:''};
    const el=document.createElement('div');el.className='pc pr dlc';
    el.innerHTML=`<div><select data-f="sel">${prodOpt}</select></div><div><input data-f="nazev" style="text-align:left"></div><div><input data-f="mn" inputmode="decimal"></div>
      <div><select data-f="j">${JEDN.map(j=>`<option>${j}</option>`).join('')}</select></div><div><input data-f="cena" inputmode="decimal"></div><div class="o v"></div><button class="del" tabindex="-1">×</button>`;
    r._el=el;rows.push(r);q('#dRows').appendChild(el);
    const h=e=>{const f=e.target.dataset.f;if(!f)return;r[f]=e.target.value;
      if(f==='sel'){const [t,id]=r.sel.split(/:(.*)/);r.woId='';r.cardId='';
        if(t==='wo'){const w=wos.find(x=>x.id===id);r.woId=id;r.cardId=w.cardId;r.nazev=w.nazev;r.j=isPalWO(w)?'ks':'ks';if(!r.mn){r.mn=String(hotoveKs(w)-expedovano(w));el.querySelector('[data-f=mn]').value=r.mn}}
        else if(t==='c'){const c=cards.find(x=>x.id===id);r.cardId=id;r.nazev=c.nazev}
        if(r.cardId&&!r.cena&&typeof vidiCeny==='function'&&vidiCeny()){const x=cenaKarty(cards.find(c=>c.id===r.cardId));if(x){r.cena=String(Math.round(x.celkem*100)/100);el.querySelector('[data-f=cena]').value=r.cena}}
        else if(t==='t'){r.nazev=id;r.j=id?'m³':'ks'}
        el.querySelector('[data-f=nazev]').value=r.nazev;el.querySelector('[data-f=j]').value=r.j;if(t==='t'&&!id)el.querySelector('[data-f=nazev]').focus()}
      const c=(numCz(r.mn)||0)*(numCz(r.cena)||0);el.querySelector('.o').textContent=c?kc(c):'';
      if(r===rows[rows.length-1]&&!empty(r))add();upd()};
    el.addEventListener('input',h);el.addEventListener('change',h);
    el.querySelector('.del').onclick=()=>{if(r===rows[rows.length-1])return;rows=rows.filter(x=>x!==r);el.remove();upd()};};
  add();
  q('#dO').addEventListener('change',()=>{const o=odbList.find(x=>x.nazev===q('#dO').value);if(o){q('#dA').value=o.adresa||'';q('#dI').value=o.ico||''}});
  q('#dPl').addEventListener('change',upd);
  m.addEventListener('click',e=>{
    const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='x'){if(rows.some(r=>!empty(r))&&!confirm('Zavřít bez uložení?'))return;m.remove();return}
    const pol=rows.filter(r=>r.nazev&&numCz(r.mn)>0).map(r=>({nazev:r.nazev,mn:numCz(r.mn),j:r.j,cena:numCz(r.cena)||0,woId:r.woId,cardId:r.cardId}));
    const err=t=>q('#dErr').textContent=t;
    if(!q('#dO').value.trim())return err('Vyplň odběratele.');
    if(!pol.length)return err('Přidej aspoň jednu položku s množstvím.');
    for(const p of pol.filter(p=>p.woId)){const w=wos.find(x=>x.id===p.woId);const zb=hotoveKs(w)-expedovano(w)-pol.filter(x=>x.woId===p.woId&&x!==p).reduce((s,x)=>s+x.mn,0);
      if(p.mn>zb&&!confirm(`${w.nazev}: skladem jen ${zb} ks, na dodacím listu ${p.mn}. Přesto vystavit?`))return}
    const d={id:uid(),cislo:nextCis('DL',dodaci),datum:q('#dD').value,odb:{nazev:q('#dO').value.trim(),adresa:q('#dA').value.trim(),ico:q('#dI').value.trim()},
      doprava:q('#dDop').value,spz:q('#dSpz').value.trim(),platba:q('#dPl').value,poznamka:q('#dPoz').value.trim(),pol,ts:Date.now(),vystavil:ja().jmeno};
    const s=pol.reduce((a,p)=>a+p.mn*p.cena,0);
    if(d.platba==='hot'){
      if(!s)return err('Pro platbu hotově vyplň ceny.');
      if(limitDen(d.datum,d.odb.nazev,s)>LIMIT_HOT&&!confirm('Součet hotovostních plateb s tímto odběratelem za den překročí 270 000 Kč – zákon č. 254/2004 Sb. to nedovoluje. Přesto zapsat?'))return;
      const p=pokNova('prijem',{datum:d.datum,castka:s,popis:`Úhrada ${d.cislo}`,partner:d.odb.nazev,kat:'Prodej palet a řeziva',dlId:d.id});d.pokId=p.id}
    dodaci.push(d);saveDL();m.remove();toast(`Vystaven ${d.cislo}`+(d.pokId?' · příjem zapsán do pokladny':''));renderMain();
    setTimeout(()=>{if(confirm('Vytisknout dodací list?'))dlTisk(d.id)},50);
  });
  setTimeout(()=>q('#dO').focus(),0);
}
async function dlStorno(id){const d=dodaci.find(x=>x.id===id);
  const ok=await dialog({title:`Stornovat ${d.cislo}?`,text:'Zboží se vrátí na sklad hotových výrobků.'+(d.pokId?' Příjem v pokladně se také stornuje.':''),ok:'Stornovat',danger:true});if(!ok)return;
  d.storno=true;if(d.pokId){const p=pokladna.pol.find(x=>x.id===d.pokId);if(p)p.storno=true;savePok()}saveDL();renderMain()}
function firmaHtml(){return `<b>${esc(firma.nazev)}</b>${firma.adresa?'<br>'+esc(firma.adresa):''}${firma.ico?'<br>IČO: '+esc(firma.ico):''}${firma.dic?' · DIČ: '+esc(firma.dic):''}`}
function dlTisk(id){const d=dodaci.find(x=>x.id===id);const s=d.pol.reduce((a,p)=>a+p.mn*p.cena,0);
  document.getElementById('print').innerHTML=`<div class="doc"><div class="dh"><div>${firmaHtml()}</div><div class="dt"><h1>Dodací list</h1><div>${esc(d.cislo)}</div><div>Datum: ${dCz(d.datum)}</div></div></div>
    ${d.storno?'<div class="draft">STORNOVÁNO</div>':''}
    <div class="dodb"><small>Odběratel</small><br><b>${esc(d.odb.nazev)}</b>${d.odb.adresa?'<br>'+esc(d.odb.adresa):''}${d.odb.ico?'<br>IČO: '+esc(d.odb.ico):''}</div>
    <table class="dtab"><thead><tr><th>#</th><th>Zboží</th><th class="n">Množství</th><th>Jedn.</th>${s?'<th class="n">Cena/j bez DPH</th><th class="n">Celkem bez DPH</th>':''}</tr></thead><tbody>
    ${d.pol.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(p.nazev)}</td><td class="n">${fmt(p.mn)}</td><td>${p.j}</td>${s?`<td class="n">${p.cena?kc(p.cena):''}</td><td class="n">${p.cena?kc(p.mn*p.cena):''}</td>`:''}</tr>`).join('')}
    ${s?`<tr class="sum"><td></td><td colspan="4">Celkem bez DPH</td><td class="n">${kc(s)}</td></tr>`:''}</tbody></table>
    <div class="dmeta">Doprava: ${{rozvoz:'náš rozvoz',odber:'odběr zákazníkem',dopravce:'dopravce'}[d.doprava]}${d.spz?' · '+esc(d.spz):''} · Platba: ${{hot:'hotově',prevod:'převodem / fakturou',ne:'—'}[d.platba]}${d.poznamka?'<br>Poznámka: '+esc(d.poznamka):''}</div>
    <div class="dpodp"><div>Vystavil / předal: ${esc(d.vystavil||'')}<br><br>…………………………………</div><div>Převzal (jméno, podpis):<br><br>…………………………………</div></div></div>`;
  setTimeout(()=>window.print(),50)}

/* ---------- pokladna ---------- */
const KAT_P={prijem:['Prodej palet a řeziva','Prodej pilin a odřezků','Vklad do pokladny','Ostatní příjem'],vydaj:['Výkup palet','Nákup kulatiny','Pohonné hmoty','Materiál a drobný nákup','Odvod do banky','Ostatní výdaj']};
const pokStav=(doTs)=>pokladna.pocatek+pokladna.pol.filter(p=>!p.storno&&(!doTs||p.ts<=doTs)).reduce((a,p)=>a+(p.typ==='prijem'?p.castka:-p.castka),0);
const limitDen=(datum,partner,plus)=>pokladna.pol.filter(p=>!p.storno&&p.datum===datum&&(p.partner||'')===partner).reduce((a,p)=>a+p.castka,0)+plus;
function pokNova(typ,o){const p={id:uid(),typ,cislo:nextCis(typ==='prijem'?'PPD':'VPD',pokladna.pol.filter(x=>x.typ===typ)),ts:Date.now(),kdo:ja().jmeno,...o};pokladna.pol.push(p);savePok();return p}
let pokMes='';
function renderPokladna(){
  board.className='board vyroba';
  const mes=[...new Set(pokladna.pol.map(p=>(p.datum||'').slice(0,7)))].filter(Boolean).sort().reverse();
  const tm=pokMes||new Date().toISOString().slice(0,7);
  const vMes=pokladna.pol.filter(p=>(p.datum||'').startsWith(tm));
  const pri=vMes.filter(p=>!p.storno&&p.typ==='prijem').reduce((a,p)=>a+p.castka,0), vyd=vMes.filter(p=>!p.storno&&p.typ==='vydaj').reduce((a,p)=>a+p.castka,0);
  // průběžný zůstatek v pořadí zápisu
  const all=pokladna.pol.slice().sort((a,b)=>(a.datum||'').localeCompare(b.datum||'')||a.ts-b.ts);let z=pokladna.pocatek;const zus={};all.forEach(p=>{if(!p.storno)z+=p.typ==='prijem'?p.castka:-p.castka;zus[p.id]=z});
  const mn=s=>new Date(s+'-01T00:00:00').toLocaleDateString('cs-CZ',{month:'long',year:'numeric'});
  board.innerHTML=`<div class="vhead"><h2>Pokladna</h2><span class="c">pokladní kniha · Kč</span>
    <span style="margin-left:auto;display:flex;gap:8px"><button onclick="pokZapis('vydaj')">− Výdaj</button><button class="primary" onclick="pokZapis('prijem')">+ Příjem</button></span></div>
    <dl class="ptot"><div class="lead"><dt>Stav pokladny</dt><dd>${kc(pokStav())}</dd></div><div><dt>Příjmy · ${mn(tm)}</dt><dd>${kc(pri)}</dd></div><div><dt>Výdaje · ${mn(tm)}</dt><dd>${kc(vyd)}</dd></div></dl>
    <div class="panel"><div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><label>Měsíc <select onchange="pokMes=this.value;renderPokladna()">${(mes.includes(tm)?mes:[tm,...mes]).map(x=>`<option value="${x}" ${x===tm?'selected':''}>${mn(x)}</option>`).join('')}</select></label>
      <span class="hint" style="margin:0 0 0 auto">Počáteční stav ${kc(pokladna.pocatek)}${pokladna.pocatekDatum?' k '+dCz(pokladna.pocatekDatum):''} ${ja().admin?'<a href="#" onclick="pokPocatek();return false">změnit</a>':''}</span></div>
    ${vMes.length?`<table><thead><tr><th>Datum</th><th>Doklad</th><th>Popis</th><th>Partner</th><th>Kategorie</th><th class="n">Příjem</th><th class="n">Výdaj</th><th class="n">Zůstatek</th><th></th></tr></thead><tbody>${
      vMes.slice().sort((a,b)=>(b.datum||'').localeCompare(a.datum||'')||b.ts-a.ts).map(p=>`<tr style="${p.storno?'color:var(--muted);text-decoration:line-through':''}"><td>${dCz(p.datum)}</td><td class="u">${esc(p.cislo)}</td><td>${esc(p.popis||'')}</td><td>${esc(p.partner||'')}</td><td>${esc(p.kat||'')}</td>
        <td class="n">${p.typ==='prijem'?kc(p.castka):''}</td><td class="n">${p.typ==='vydaj'?kc(p.castka):''}</td><td class="n">${p.storno?'':kc(zus[p.id])}</td>
        <td class="n" style="text-decoration:none"><button onclick="pokTisk('${p.id}')">Doklad</button>${p.storno||p.dlId?'':` <button onclick="pokStorno('${p.id}')">Storno</button>`}</td></tr>`).join('')}</tbody></table>`:'<div class="hint">V tomto měsíci žádný pohyb.</div>'}
    <div class="hint">Hotovostní platba témuž partnerovi nesmí za den přesáhnout 270 000 Kč (zákon č. 254/2004 Sb., § 4) – program na to upozorní. Úhrady dodacích listů v hotovosti se zapisují samy.</div></div>`;
}
async function pokZapis(typ){
  const m=document.createElement('div');m.className='modal';
  const partneri=[...new Set(pokladna.pol.map(p=>p.partner).filter(Boolean))];
  m.innerHTML=`<div class="box"><h3>${typ==='prijem'?'Příjem do pokladny':'Výdaj z pokladny'} <span class="hint" style="font-weight:400">${nextCis(typ==='prijem'?'PPD':'VPD',pokladna.pol.filter(x=>x.typ===typ))}</span></h3>
    <div class="fg"><label>Datum<input id="kD" type="date" value="${dnesISO()}"></label><label>Částka (Kč)<input id="kC" inputmode="decimal"></label>
    <label class="full">Kategorie<select id="kK">${KAT_P[typ].map(k=>`<option>${k}</option>`).join('')}</select></label>
    <label class="full">${typ==='prijem'?'Od koho':'Komu'}<input id="kP" list="kPl"><datalist id="kPl">${partneri.map(p=>`<option value="${esc(p)}">`).join('')}</datalist></label>
    <label class="full">Popis<input id="kO" placeholder="${typ==='prijem'?'např. prodej 20 ks EUR palet':'např. výkup 40 ks palet'}"></label></div>
    <div class="hint" id="kErr" style="color:#a32020"></div>
    <div class="row"><button class="ghost" data-a="x">Zrušit</button><button class="primary" data-a="ok">Zapsat</button></div></div>`;
  document.body.appendChild(m);m.querySelector('#kC').focus();
  m.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(e.target===m||a&&a.dataset.a==='x')return m.remove();if(!a)return;
    const q=s=>m.querySelector(s),c=numCz(q('#kC').value),err=t=>q('#kErr').textContent=t;
    if(!(c>0))return err('Zadej částku.');if(!q('#kO').value.trim())return err('Doplň popis.');
    if(typ==='vydaj'&&c>pokStav())return err(`V pokladně je jen ${kc(pokStav())}.`);
    if(limitDen(q('#kD').value,q('#kP').value.trim(),c)>LIMIT_HOT&&!confirm('Hotovostní platby s tímto partnerem za den přesáhnou 270 000 Kč – zákon č. 254/2004 Sb. to nedovoluje. Přesto zapsat?'))return;
    const p=pokNova(typ,{datum:q('#kD').value,castka:c,kat:q('#kK').value,partner:q('#kP').value.trim(),popis:q('#kO').value.trim()});
    m.remove();toast(`Zapsáno ${p.cislo}`);pokMes=p.datum.slice(0,7);renderPokladna();navUpd()});
}
async function pokStorno(id){const p=pokladna.pol.find(x=>x.id===id);const ok=await dialog({title:`Stornovat ${p.cislo}?`,text:'Doklad zůstane v knize přeškrtnutý a nepočítá se do stavu.',ok:'Stornovat',danger:true});if(!ok)return;p.storno=true;savePok();renderPokladna()}
async function pokPocatek(){const v=await dialog({title:'Počáteční stav pokladny',fields:[{k:'c',label:'Částka (Kč)',value:String(pokladna.pocatek),req:true},{k:'d',label:'K datu (RRRR-MM-DD)',value:pokladna.pocatekDatum||dnesISO()}],ok:'Uložit'});
  if(!v)return;const c=numCz(v.c);if(!isFinite(c))return toast('Neplatná částka');pokladna.pocatek=c;pokladna.pocatekDatum=v.d;savePok();renderPokladna()}
function pokTisk(id){const p=pokladna.pol.find(x=>x.id===id);
  document.getElementById('print').innerHTML=`<div class="doc"><div class="dh"><div>${firmaHtml()}</div><div class="dt"><h1>${p.typ==='prijem'?'Příjmový':'Výdajový'} pokladní doklad</h1><div>${esc(p.cislo)}</div><div>Datum: ${dCz(p.datum)}</div></div></div>
    ${p.storno?'<div class="draft">STORNOVÁNO</div>':''}
    <table class="dtab"><tbody><tr><td>${p.typ==='prijem'?'Přijato od':'Vyplaceno komu'}</td><td><b>${esc(p.partner||'')}</b></td></tr><tr><td>Účel</td><td>${esc(p.popis||'')} (${esc(p.kat||'')})</td></tr>
    <tr class="sum"><td>Částka</td><td>${kc(p.castka)}</td></tr></tbody></table>
    <div class="dpodp"><div>Vystavil: ${esc(p.kdo||'')}<br><br>…………………………………</div><div>${p.typ==='prijem'?'Zaplatil':'Přijal'} (podpis):<br><br>…………………………………</div></div></div>`;
  setTimeout(()=>window.print(),50)}
