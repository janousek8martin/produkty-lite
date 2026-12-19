
/* ================= ERP: úvodní okno, uživatelé a oprávnění, zprávy ================= */
const IKO={
  produkty:'<path d="M6 30h36M6 30v6h36v-6M10 36v4M24 36v4M38 36v4M8 30V18h32v12M8 24h32M16 18v12M32 18v12"/>',
  prikazy:'<rect x="11" y="8" width="26" height="34" rx="3"/><path d="M18 8V5h12v3M17 18h14M17 25h14M17 32h9"/><path d="M33 31l2.5 2.5L40 29" />',
  pila:'<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="4"/><path d="M24 9l3-4M37 16l5-1M39 29l4 3M29 38l1 5M17 38l-3 4M9 29l-5 1M9 17l-4-3M18 9l-2-4"/>',
  vyroba:'<path d="M28 12l8 8-3 3-8-8z"/><path d="M26 18L10 34a3 3 0 004 4l16-16"/><path d="M30 8l10 10"/>',
  sklad:'<path d="M5 20L24 8l19 12v22H5z"/><path d="M12 42V26h24v16M12 32h24M12 37h24"/>',
  dodaci:'<path d="M4 14h24v20H4zM28 20h8l6 7v7H28z"/><circle cx="12" cy="36" r="4"/><circle cx="35" cy="36" r="4"/><path d="M9 20h12M9 26h8"/>',
  pokladna:'<rect x="5" y="14" width="38" height="22" rx="3"/><circle cx="24" cy="25" r="5"/><path d="M10 19v12M38 19v12M9 10h30"/>',
  naklady:'<path d="M12 6h24v36l-4-3-4 3-4-3-4 3-4-3-4 3z"/><path d="M18 15h12M18 22h12M18 29h8"/>',
  vyrdata:'<path d="M8 40V8M8 40h32"/><path d="M14 32l8-9 6 5 10-12"/><circle cx="38" cy="16" r="2"/>',
  zpravy:'<path d="M8 10h32a3 3 0 013 3v18a3 3 0 01-3 3H22l-9 7v-7H8a3 3 0 01-3-3V13a3 3 0 013-3z"/><path d="M14 19h20M14 25h13"/>',
  nastaveni:'<circle cx="18" cy="16" r="6"/><path d="M7 38c0-7 5-12 11-12s11 5 11 12"/><path d="M33 22h10M33 29h10M33 36h10"/>',
  domu:'<path d="M6 22L24 7l18 15M11 18v22h26V18M20 40V28h8v12"/>'
};
const ico=(k,s=48)=>`<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKO[k]}</svg>`;
const MODULY=[
  {id:'produkty',n:'Produkty',hash:'produkty',barva:'#2F5D3A'},
  {id:'prikazy',n:'Výrobní příkazy',hash:'prikazy',barva:'#3D6A8C'},
  {id:'pila',n:'Pila',hash:'pila',barva:'#B9803F'},
  {id:'vyroba',n:'Výroba',hash:'vyroba',barva:'#7A5532'},
  {id:'sklad',n:'Sklad',hash:'sklad',barva:'#5B6B3A'},
  {id:'dodaci',n:'Dodací listy',hash:'dodaci',barva:'#2E6E6A'},
  {id:'pokladna',n:'Pokladna',hash:'pokladna',barva:'#8C6B1F'},
  {id:'naklady',n:'Náklady',hash:'naklady',barva:'#8C3B2F'},
  {id:'vyrdata',n:'Výrobní data',hash:'vyrdata',barva:'#38556B',admin:true},
  {id:'zpravy',n:'Zprávy',hash:'zpravy',barva:'#6B4E8C'},
  {id:'nastaveni',n:'Nastavení',hash:'nastaveni',barva:'#4A524C',admin:true}
];
const LS_USR='palety-uzivatele-v1', LS_ME='palety-prihlasen-v1', LS_MSG='palety-zpravy-v1';
let uzivatele=ldJ(LS_USR,null);
if(!uzivatele){uzivatele=[
  {id:'u1',jmeno:'Administrátor',role:'jednatel',admin:true,moduly:MODULY.map(m=>m.id)},
  {id:'u2',jmeno:'Obchod',role:'obchodní zástupkyně',ceny:true,odb:true,moduly:['produkty','prikazy','sklad','dodaci','pokladna','zpravy']},
  {id:'u3',jmeno:'Pilař',role:'pila',moduly:['pila','sklad','zpravy']},
  {id:'u4',jmeno:'Mistr výroby',role:'montáž palet',moduly:['produkty','prikazy','vyroba','sklad','dodaci','zpravy']}];svJ(LS_USR,uzivatele)}
let zpravy=ldJ(LS_MSG,[]);
const saveUsr=()=>svJ(LS_USR,uzivatele), saveMsg=()=>svJ(LS_MSG,zpravy);
const ja=()=>uzivatele.find(u=>u.id===prihlasenId())||{id:'-',jmeno:'Nepřihlášen',moduly:[]};
const smi=id=>{const u=ja();const m=MODULY.find(x=>x.id===id);return !!u&&(u.admin||(!(m&&m.admin)&&(u.moduly||[]).includes(id)))};
const mojeZpravy=()=>{const u=ja();return zpravy.filter(z=>z.komu==='vsichni'||z.komu===u.id||z.od===u.id)};
const neprectene=()=>{const u=ja();return mojeZpravy().filter(z=>z.od!==u.id&&!(z.precetli||[]).includes(u.id)).length};

function modStav(id){
  try{
    if(id==='produkty')return `${cards.filter(c=>!c.nova).length} karet`;
    if(id==='prikazy'){const o=wos.filter(w=>!w.hotovo).length;return `${o} otevřených`}
    if(id==='pila'){const f=fronta();return `vytížení ${f.pct} % · fronta ${n2(f.m3,1)} m³`}
    if(id==='vyroba'){const n=wos.filter(w=>!w.hotovo&&(w.kat||'paleta')==='paleta').reduce((a,w)=>a+(lzeVyrobit(w).n||0),0);return n?`lze smontovat ${n} ks`:'nic k montáži'}
    if(id==='sklad'){const sk=kulatina.filter(k=>k.stav==='skladem');return `kulatina ${sk.length} ks · ${n2(sk.reduce((a,k)=>a+kulV(k),0),1)} m³`}
    if(id==='dodaci'){const m=new Date().toISOString().slice(0,7);const n=dodaci.filter(d=>!d.storno&&(d.datum||'').startsWith(m)).length;return `${n} tento měsíc`}
    if(id==='pokladna')return `stav ${kc(pokStav())}`;
    if(id==='naklady'){const m=new Date().toISOString().slice(0,7);return `${kcR(naklady.filter(n=>(n.datum||'').startsWith(m)).reduce((a,n)=>a+n.castka,0))} tento měsíc`}
    if(id==='vyrdata'){const p=pasy.filter(x=>!x.sundan).slice(-1)[0];return p?`pás ${p.cislo} na pile`:`${pilaLog().length} zapsaných kmenů`}
    if(id==='zpravy'){const n=neprectene();return n?`${n} nepřečtené`:'vše přečteno'}
    if(id==='nastaveni')return `${uzivatele.length} uživatelů`;
  }catch(e){}
  return '';
}
function renderHome(){
  board.className='board home';
  const u=ja(), mm=MODULY.filter(m=>smi(m.id)), h=new Date().getHours();
  board.innerHTML=`<div class="hhead"><div><h1>${h<10?'Dobré ráno':h<18?'Dobrý den':'Dobrý večer'}, ${esc(u.jmeno)}</h1><div class="hsub">${(d=>d[0].toUpperCase()+d.slice(1))(new Date().toLocaleDateString('cs-CZ',{weekday:'long',day:'numeric',month:'long'}))}</div></div></div>
    <div class="tiles">${mm.map(m=>{const st=m.id==='nastaveni'?'uživatelé, oprávnění, záloha':modStav(m.id),badge=m.id==='zpravy'&&neprectene();
      return `<a class="tile" href="#${m.hash}" style="--c:${m.barva}"><span class="ti">${ico(m.id,56)}</span>${badge?`<span class="tb">${badge}</span>`:''}<span class="tn">${m.n}</span><span class="ts">${st}</span></a>`}).join('')}</div>
    ${mm.length?'':'<div class="empty">Nemáš přidělené žádné části programu. Ozvi se administrátorovi.</div>'}`;
}

/* ---------- zprávy ---------- */
function renderZpravy(){
  board.className='board vyroba';
  const u=ja(), list=mojeZpravy().slice().sort((a,b)=>b.ts-a.ts);
  const jm=id=>id==='vsichni'?'všichni':((uzivatele.find(x=>x.id===id)||{}).jmeno||'?');
  board.innerHTML=`<div class="vhead"><h2>Zprávy</h2><span class="c">${list.length} zpráv</span></div>
    <div class="panel zmsg"><div class="fg" style="grid-template-columns:220px 1fr auto;align-items:end">
      <label>Komu<select id="zK"><option value="vsichni">Všichni</option>${uzivatele.filter(x=>x.id!==u.id).map(x=>`<option value="${x.id}">${esc(x.jmeno)}</option>`).join('')}</select></label>
      <label>Zpráva<input id="zT" placeholder="Napiš zprávu…"></label><button class="primary" id="zS">Odeslat</button></div></div>
    <div class="zlist">${list.map(z=>{const nova=z.od!==u.id&&!(z.precetli||[]).includes(u.id);
      return `<div class="zm ${z.od===u.id?'moje':''} ${nova?'nova':''}"><div class="zh"><b>${esc(jm(z.od))}</b> → ${esc(jm(z.komu))}<span>${fmtTs(z.ts)}</span></div><div class="zt">${esc(z.text)}</div></div>`}).join('')||'<div class="hint">Zatím žádné zprávy.</div>'}</div>`;
  const send=()=>{const t=board.querySelector('#zT').value.trim();if(!t)return;zpravy.push({id:uid(),od:u.id,komu:board.querySelector('#zK').value,text:t,ts:Date.now(),precetli:[u.id]});saveMsg();renderZpravy();navUpd()};
  board.querySelector('#zS').onclick=send;board.querySelector('#zT').addEventListener('keydown',e=>{if(e.key==='Enter')send()});
  // označit jako přečtené (po vykreslení, aby byly nové zvýrazněné)
  let ch=false;list.forEach(z=>{if(!(z.precetli||[]).includes(u.id)){(z.precetli=z.precetli||[]).push(u.id);ch=true}});if(ch){saveMsg();navUpd()}
}

/* ---------- uživatelé a oprávnění ---------- */
function renderNastaveni(){
  board.className='board vyroba';
  const mm=MODULY.filter(m=>!m.admin);
  board.innerHTML=`<div class="vhead"><h2>Uživatelé a nastavení</h2><span class="c">kdo vidí které části programu</span><button class="primary" style="margin-left:auto" onclick="usrAdd()">+ Přidat uživatele</button></div>
    <div class="panel"><table class="perm"><thead><tr><th>Uživatel</th><th>Role</th>${mm.map(m=>`<th class="c"><span class="pi" style="color:${m.barva}">${ico(m.id,26)}</span><br>${m.n}</th>`).join('')}<th class="c" title="Vidí ceny, náklady a marže na kartách">Ceny</th><th class="c" title="Vidí na kartách lištu firem, které produkt berou (interní)">Odběratelé</th><th class="c">Admin</th><th>Heslo</th><th></th></tr></thead><tbody>
    ${uzivatele.map(u=>`<tr><td><input value="${esc(u.jmeno)}" data-u="${u.id}" data-p="jmeno"></td><td><input value="${esc(u.role||'')}" data-u="${u.id}" data-p="role"></td>
      ${mm.map(m=>`<td class="c"><input type="checkbox" data-u="${u.id}" data-m="${m.id}" ${u.admin||(u.moduly||[]).includes(m.id)?'checked':''} ${u.admin?'disabled':''}></td>`).join('')}
      <td class="c"><input type="checkbox" data-u="${u.id}" data-p="ceny" ${u.admin||u.ceny?'checked':''} ${u.admin?'disabled':''}></td>
      <td class="c"><input type="checkbox" data-u="${u.id}" data-p="odb" ${u.admin||u.odb?'checked':''} ${u.admin?'disabled':''}></td>
      <td class="c"><input type="checkbox" data-u="${u.id}" data-p="admin" ${u.admin?'checked':''}></td>
      <td>${u.hash?`<button onclick="usrReset('${u.id}')" title="Uživatel si při příštím přihlášení vymyslí nové">Resetovat</button>`:'<span class="hint" style="margin:0">nenastaveno</span>'}${u.novy?' <span class="pill st-Ke-schválení">nový</span>':''}</td>
      <td class="n">${u.id===ja().id?'<span class="hint" style="margin:0">ty</span>':`<button onclick="usrDel('${u.id}')">Smazat</button>`}</td></tr>`).join('')}</tbody></table>
    <div class="hint">Admin vidí všechno včetně této stránky. Změny platí hned. Nový uživatel (Přidat se na přihlašovací obrazovce) vidí jen Zprávy, dokud mu tu něco nezaškrtneš.</div></div>
    <div class="panel"><h3 style="margin-top:0">Přihlášení</h3><div class="fg" style="grid-template-columns:260px 1fr;align-items:end">
      <label>Odhlásit po nečinnosti (minut)<input type="number" min="5" max="480" id="aTo" value="${authSet().timeout}"></label><span class="hint" style="margin:0">Po této době bez dotyku se program vrátí na „Kdo jsi?“. Hesla jsou v prototypu uložená jen v tomto prohlížeči (zahashovaná).</span></div></div>
    ${cenikHtml()}
    <div class="panel"><h3 style="margin-top:0">Údaje firmy na dokladech</h3><div class="fg" style="grid-template-columns:1.2fr 1.6fr .7fr .7fr">
      ${[['nazev','Název'],['adresa','Adresa'],['ico','IČO'],['dic','DIČ']].map(([k,n])=>`<label>${n}<input data-firma="${k}" value="${esc(firma[k]||'')}"></label>`).join('')}</div>
      <div class="hint">Tiskne se na dodací listy a pokladní doklady.</div></div>
    <div class="panel"><h3 style="margin-top:0">Data</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="document.getElementById('btnExport').click()">Export – záloha do souboru</button><button onclick="document.getElementById('fileImport').click()">Import ze zálohy</button></div>
    <div class="hint">Data prototypu jsou jen v tomto prohlížeči. Záloha uloží karty, příkazy, sklad i historii pily.</div></div>`;
  cenikBind(board);
  board.querySelector('#aTo').addEventListener('change',e=>{const v=Math.max(5,Math.min(480,+e.target.value||45));svJ(LS_AUTHSET,{...authSet(),timeout:v});toast(`Odhlášení po ${v} min nečinnosti`)});
  board.querySelectorAll('[data-firma]').forEach(el=>el.addEventListener('change',()=>{firma[el.dataset.firma]=el.value.trim();saveFirma();toast('Uloženo')}));
  board.querySelectorAll('[data-u]').forEach(el=>el.addEventListener('change',()=>{
    const u=uzivatele.find(x=>x.id===el.dataset.u);if(!u)return;
    if(el.dataset.m){u.moduly=u.moduly||[];if(el.checked){if(!u.moduly.includes(el.dataset.m))u.moduly.push(el.dataset.m)}else u.moduly=u.moduly.filter(x=>x!==el.dataset.m)}
    else if(el.dataset.p==='ceny'){u.ceny=el.checked}
    else if(el.dataset.p==='odb'){u.odb=el.checked}
    else if(el.dataset.p==='admin'){if(!el.checked&&uzivatele.filter(x=>x.admin).length<2){el.checked=true;return toast('Aspoň jeden uživatel musí být admin.')}u.admin=el.checked}
    else u[el.dataset.p]=el.value.trim();
    delete u.novy;
    saveUsr();renderNastaveni();navUpd()}));
}
async function usrAdd(){const v=await dialog({title:'Nový uživatel',fields:[{k:'jmeno',label:'Jméno',req:true},{k:'role',label:'Role / pozice'}],ok:'Přidat'});
  if(!v)return;uzivatele.push({id:uid(),jmeno:v.jmeno,role:v.role||'',moduly:['zpravy']});saveUsr();renderNastaveni();navUpd()}
async function usrReset(id){const u=uzivatele.find(x=>x.id===id);const ok=await dialog({title:`Resetovat heslo – ${esc(u.jmeno)}?`,text:'Při příštím přihlášení si vymyslí nové.',ok:'Resetovat'});if(!ok)return;delete u.hash;delete u.salt;saveUsr();renderNastaveni()}
async function usrDel(id){const u=uzivatele.find(x=>x.id===id);const ok=await dialog({title:`Smazat uživatele ${esc(u.jmeno)}?`,ok:'Smazat',danger:true});if(!ok)return;uzivatele=uzivatele.filter(x=>x.id!==id);saveUsr();renderNastaveni();navUpd()}

/* ---------- horní lišta ---------- */
function navUpd(){
  const nav=document.getElementById('nav');if(!nav)return;
  const h=(location.hash||'#').slice(1).split('-')[0], akt=h.startsWith('karta')?'produkty':h==='uvod'?'':h;
  nav.innerHTML=`<a href="#uvod" class="nb ${!akt||akt==='uvod'?'on':''}" title="Úvod">${ico('domu',20)}<span>Úvod</span></a>`+MODULY.filter(m=>smi(m.id)).map(m=>{const b=m.id==='zpravy'&&neprectene();
    return `<a href="#${m.hash}" title="${m.n}" class="nb ${akt===m.hash?'on':''}" style="--c:${m.barva}">${ico(m.id,20)}${m.id==='nastaveni'?'':`<span>${m.n}</span>`}${b?`<i class="nbb">${b}</i>`:''}</a>`}).join('');
  const u=ja(),me=document.getElementById('meBox');
  if(me)me.innerHTML=u.id==='-'?'':`<span class="lchip sm" style="background:${avBarva(u)}"><i>${esc(iniciály(u.jmeno))}</i>${esc(krestni(u.jmeno))}</span><button onclick="odhlasit()">Odhlásit</button>`;
  document.getElementById('btnNew').style.display=akt==='produkty'?'':'none';
}

