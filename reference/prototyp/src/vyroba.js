
/* ================= Výroba – work ordery ================= */
const LS_WO='palety-vyroba-v1';
function loadWO(){try{const s=localStorage.getItem(LS_WO);return s?JSON.parse(s):[]}catch(e){return []}}
let wos=loadWO();
// starší work ordery (bez termínu): termín = den zadání, ať je vidět, že se mají doplnit
wos.forEach(w=>{if(w.termin===undefined){w.termin=new Date(w.ts).toISOString().slice(0,10);w.prio=2;w.jakost=(!w.kat||w.kat==='paleta')?3:2;w.vyrezano={}}});
function saveWO(){try{localStorage.setItem(LS_WO,JSON.stringify(wos))}catch(e){}}
function nextWO(){
  let mx=0;wos.forEach(w=>{const m=/^WO-(\d+)$/.exec(w.cislo||'');if(m)mx=Math.max(mx,+m[1])});
  return 'WO-'+String(mx+1).padStart(4,'0');
}
let woOpen=null;

const PRIO={1:'Vysoká',2:'Střední',3:'Nízká'};
/* pořadí: s termínem podle data, při stejném datu podle priority; trvalá poptávka za nimi podle priority */
function woSort(a,b){
  const ta=a.termin?0:1, tb=b.termin?0:1;
  if(ta!==tb)return ta-tb;
  if(a.termin&&b.termin&&a.termin!==b.termin)return a.termin<b.termin?-1:1;
  return (a.prio||2)-(b.prio||2)||a.ts-b.ts;
}
function terminTxt(w){
  if(!w.termin){const z=zasobaStav(w);return `<span class="pill st-Platná">trvalá poptávka</span>${z?` <small style="color:${z.plna?'var(--muted)':'#9a4a00'}">zásoba ${z.ks}/${z.cil} ks${z.plna?' – plná, neřeže se':''}</small>`:''}`}
  const d=new Date(w.termin+'T00:00:00'), dnes=new Date();dnes.setHours(0,0,0,0);
  const dny=Math.round((d-dnes)/864e5);
  return `<b>${d.toLocaleDateString('cs-CZ')}</b> <small style="color:${dny<0?'#b00':dny<=3?'#9a4a00':'var(--muted)'}">${dny<0?`${-dny} dní po termínu`:dny===0?'dnes':`za ${dny} dní`}</small>`;
}
function renderVyroba(){
  board.className='board vyroba';
  const all=wos.slice().sort(woSort), list=all.filter(w=>!woHotovo(w)), hot=all.filter(woHotovo);
  const F=fronta(), K=kapacita();
  const row=w=>{
        const c=cards.find(x=>x.id===w.cardId);
        const novejsi=c&&c.rev!==w.rev?` <span class="pill st-Ke-schválení" title="Karta byla mezitím upravena">karta je teď ve verzi ${c.rev}</span>`:'';
        const neplatna='';
        const pr=woProgress(w), stg=woStage(w);
        const pozde=w.termin&&F.kdy[w.id]!==undefined&&!woHotovo(w)&&addPracDny(F.kdy[w.id])>new Date(w.termin+'T23:59:59');
        return `<tr class="wo" data-id="${w.id}"><td class="u">${esc(w.cislo)}</td>
          <td><b>${esc(w.nazev||'Bez názvu')}</b> <span style="color:var(--muted)">${esc(w.kod)} · verze ${w.rev}</span>${neplatna}${novejsi}
            ${stg.pct!==null?`<div class="bar"><i style="width:${stg.pct}%"></i></div><small style="color:var(--muted)">${stg.label} · ${stg.pct} %${pr.need?` · vyřezáno ${pr.pct} % dílů`:''}${w.rezClosed?' · řezání uzavřeno':''}</small>`:`<small style="color:var(--muted)">${w.zasoba>0?`trvalá poptávka – drží se zásoba ${w.zasoba} ks`:'trvalá poptávka – řeže se průběžně'}</small>`}
            ${pozde?`<div><small style="color:#b00">⚠ podle fronty pily se řezání nestihne do termínu</small></div>`:''}</td>
          <td class="n"><b>${w.termin?w.ks:'∞'}</b> ${w.termin?'ks':''}</td><td>${terminTxt(w)}</td>
          <td><span class="prio p${w.prio||2}">${PRIO[w.prio||2]}</span></td><td>${JAKOST[w.jakost||2].n}</td>
          <td class="n"><button onclick="toggleWO('${w.id}')">${woOpen===w.id?'Skrýt':'Detail'}</button></td></tr>
          ${woOpen===w.id?`<tr><td colspan="7" class="wodet">${woDetail(w)}</td></tr>`:''}`;
  };
  const head=`<table><thead><tr><th>Číslo</th><th>Produkt a postup</th><th class="n">Množství</th><th>Termín</th><th>Priorita</th><th>Jakost</th><th></th></tr></thead><tbody>`;
  board.innerHTML=`<div class="vhead"><h2>Výrobní příkazy</h2><span class="c">${list.length} otevřených · seřazeno podle termínu a priority</span>
    <button class="primary" onclick="askWO()">+ Nový výrobní příkaz</button></div>
    <div class="panel kap"><b>Vytíženost pily: ${F.pct} %</b> <span class="c">(fronta ${F.m3.toFixed(2).replace('.',',')} m³ řeziva ≈ ${fmt(F.dny)} pracovních dní z 20 · kapacita ${K.v.toFixed(2).replace('.',',')} m³/den – ${K.zdroj})</span>
      <div class="bar" style="max-width:none"><i style="width:${Math.min(100,F.pct)}%;background:${F.pct>100?'#b00':F.pct>80?'#c98a00':'var(--accent)'}"></i></div></div>
    ${list.length?`<div class="panel wolist">${head}${list.map(row).join('')}</tbody></table></div>`
    :`<div class="empty">Žádné otevřené výrobní příkazy. Klikni na <b>+ Nový výrobní příkaz</b>.</div>`}
    ${hot.length?`<details class="panel more" style="margin-top:14px"><summary>Hotové (${hot.length})</summary>${head}${hot.map(row).join('')}</tbody></table></details>`:''}`;
  board.querySelectorAll('[data-wf]').forEach(el=>el.addEventListener('change',()=>{
    const w=wos.find(x=>x.id===el.dataset.id);const k=el.dataset.wf;
    if(k==='trvala'){w.termin=el.checked?'':(w._t||new Date().toISOString().slice(0,10))}
    else if(k==='termin'){w.termin=el.value;w._t=el.value}
    else if(k==='zasoba'){w.zasoba=Math.max(0,parseInt(el.value)||0)}
    else if(k==='cut'){w.vyrezano=w.vyrezano||{};w.vyrezano[el.dataset.key]=Math.max(0,parseInt(el.value)||0)}
    else w[k]=k==='ks'?Math.max(1,parseInt(el.value)||1):+el.value;
    saveWO();renderVyroba();
  }));
}
function closeCut(id){const w=wos.find(x=>x.id===id);w.rezClosed=!w.rezClosed;saveWO();renderVyroba()}
function toggleWO(id){woOpen=woOpen===id?null:id;renderVyroba()}
function woCalc(w){const e=eff(w.p), g=geom(e);return {e,g,kus:kusovnik(e,g),hr:hrebiky(e,g)}}
function woTables(w){
  const {kus,hr}=woCalc(w), ks=w.termin?w.ks:1;
  if(!hr.length)return `<div class="wotabs" style="grid-template-columns:1fr"><div>${''}`+woKusTab(kus,ks,w)+`</div></div>`;
  return `<div class="wotabs"><div><h3>${w.termin?`Díly na ${ks} ks`:'Díly na 1 ks (trvalá poptávka)'}</h3><table><thead><tr><th>Díl</th><th class="n">D × Š × T (mm)</th><th class="n">ks / pal.</th><th class="n">celkem</th></tr></thead><tbody>${
    kus.map(r=>`<tr><td>${esc(r.dil)}${r.pozn?`<br><small style="color:var(--muted)">${esc(r.pozn)}</small>`:''}</td><td class="n">${fmt(r.d)} × ${fmt(r.s)} × ${fmt(r.t)}</td><td class="n">${r.ks}</td><td class="n"><b>${(r.ks*ks).toLocaleString('cs-CZ')}</b></td></tr>`).join('')
  }</tbody></table></div>
  <div><h3>${w.termin?`Hřebíky na ${ks} ks`:'Hřebíky na 1 ks'} (odhad)</h3><table><thead><tr><th>Místo</th><th>Typ</th><th class="n">celkem</th></tr></thead><tbody>${
    hr.map(r=>`<tr><td>${esc(r.misto)}</td><td>${esc(r.typ||'—')}</td><td class="n"><b>${(r.ks*ks).toLocaleString('cs-CZ')}</b></td></tr>`).join('')
  }</tbody><tfoot><tr><td>Celkem</td><td></td><td class="n">${(hr.reduce((a,r)=>a+r.ks,0)*ks).toLocaleString('cs-CZ')}</td></tr></tfoot></table></div></div>`;
}
function woDetail(w){
  const c=cards.find(x=>x.id===w.cardId);
  const ed=`<div class="woedit">
    <label>Množství<input type="number" min="1" data-wf="ks" data-id="${w.id}" value="${w.ks}" ${w.termin?'':'disabled'}></label>
    <label>Termín<input type="date" data-wf="termin" data-id="${w.id}" value="${w.termin||''}" ${w.termin?'':'disabled'}></label>
    <label class="chk"><input type="checkbox" data-wf="trvala" data-id="${w.id}" ${w.termin?'':'checked'}> trvalá poptávka</label>
    ${w.termin?'':`<label title="Řeže se, jen dokud na skladě není tolik kusů (vyřezané díly, které ještě nejsou smontované / vydané). Prázdné = bez omezení.">Udržovat zásobu (ks)<input type="number" min="0" data-wf="zasoba" data-id="${w.id}" value="${w.zasoba||''}" placeholder="bez omezení"></label>`}
    <label>Priorita<select data-wf="prio" data-id="${w.id}">${[1,2,3].map(p=>`<option value="${p}" ${(w.prio||2)===p?'selected':''}>${PRIO[p]}</option>`).join('')}</select></label>
    <label>Jakost<select data-wf="jakost" data-id="${w.id}">${[1,2,3].map(j=>`<option value="${j}" ${(w.jakost||2)===j?'selected':''}>${JAKOST[j].n}</option>`).join('')}</select></label></div>`;
  const st=w.st||{};
  // materiál a původ: co si příkaz nese od zadání + z kterých kmenů se skutečně řezalo
  const mt=c?material(c):null, km={};pohyby.filter(p=>p.woId===w.id&&p.kmen).forEach(p=>km[p.kmen]=(km[p.kmen]||0)+p.n);
  const kmInfo=Object.keys(km).map(id=>{const k=kulatina.find(x=>x.id===id),lg=k&&pilaLog().filter(x=>x.ev===k.ev).slice(-1)[0];return k?`${esc(k.ev)} (${k.druh==='paletak'?'paleťák':'stavební'}${lg&&lg.V?`, výtěžnost ${Math.round(lg.vol/lg.V*100)} %`:''})`:''}).filter(Boolean);
  const matHtml=`<div class="womat"><span><b>Řezivo:</b> ${esc((cenik.skupiny.find(s=>s.id===w.cenSk)||(mt&&mt.sk)||{n:'—'}).n)}${vidiCeny()&&(w.cenaM3||mt)?` · ${(+w.cenaM3||mt.kcM3).toLocaleString('cs-CZ')} Kč/m³`:''}</span>
    <span><b>Kulatina:</b> ${KUL[w.kulatina||(mt?mt.kul:'any')]}</span><span><b>Řezáno z:</b> ${kmInfo.length?kmInfo.join(', '):'zatím nic'}</span></div>`;
  const post=w.termin?`<div class="postup"><b>Postup:</b>
    <button class="${st.prizmy?'on':''}" onclick="setStage('${w.id}','prizmy')">${st.prizmy?'✔ ':''}Prizmy nařezané</button>
    <button class="${st.rozmitani||cutComplete(w)?'on':''}" onclick="setStage('${w.id}','rozmitani')">${st.rozmitani||cutComplete(w)?'✔ ':''}Rozmítání / řezivo hotové</button>
    ${isPalWO(w)?`<span class="hint" style="margin:0">Montáž se zapisuje v záložce Výroba (${w.vyrobeno||0}/${w.ks} ks).</span>`:`<button class="${w.hotovo?'on':''}" onclick="(function(){const x=wos.find(q=>q.id==='${w.id}');x.hotovo=!x.hotovo;saveWO();renderVyroba()})()">${w.hotovo?'✔ ':''}Hotovo / předáno</button>`}</div>
    <h3 style="margin-top:10px">Řezání – plán vs. skutečnost</h3><table><thead><tr><th>Díl T × Š × D</th><th class="n">Má se vyřezat</th><th class="n">Vyřezáno</th></tr></thead><tbody>${
      woNeeds(w).map(n=>`<tr><td><b>${n.key}</b> <small style="color:var(--muted)">${esc(n.nazvy.join(', '))}</small></td><td class="n">${n.need}</td><td class="n"><input type="number" min="0" data-wf="cut" data-key="${n.key}" data-id="${w.id}" value="${n.cut}" style="width:90px;border:1px solid var(--line);border-radius:7px;padding:5px;text-align:right"></td></tr>`).join('')
    }</tbody></table>
    <div class="woact" style="margin-top:6px"><button onclick="closeCut('${w.id}')">${w.rezClosed?'Znovu otevřít řezání':'Uzavřít řezání se skutečnými počty'}</button><span class="hint" style="margin:0">Pila zapisuje vyřezané kusy sama; tady jde opravit ručně. Uzavření = řezání je hotové i když čísla nesedí s plánem.</span></div>`:'';
  return `<div class="wobox"><div class="thumbw">${thumb(w.p,220,110)}</div><div style="flex:1">${ed}${matHtml}${post}<details class="more" style="margin-top:10px"><summary>Kusovník a hřebíky</summary>${woTables(w)}</details>
    <div class="woact">${c?`<button onclick="location.hash='karta-${c.id}-plan'">Výrobní plán šablony</button><button onclick="location.hash='karta-${c.id}'">Karta produktu</button>`:'<span class="hint">Karta produktu byla smazána.</span>'}
    <button onclick="printWO('${w.id}')">Tisk příkazu</button><button class="danger" onclick="delWO('${w.id}')">Smazat</button></div></div></div>`;
}
function askWO(){
  if(!cards.length){toast('Nejdřív vytvoř kartu produktu.');return}
  const m=document.createElement('div');m.className='modal';
  const draw=()=>{
    const list=filtered(cards).filter(c=>!c.nova).sort((a,b)=>(a.nazev||'').localeCompare(b.nazev||'','cs'));
    const sel=m.querySelector('input[name=prod]:checked')?.value;
    m.querySelector('#plist').innerHTML=list.map(c=>{const ok=!missing(c.p).length;
      return `<label class="prod ${ok?'':'dis'}"><input type="radio" name="prod" value="${c.id}" ${ok?'':'disabled'} ${sel===c.id?'checked':''}>
      <span class="pt">${thumb(c.p,90,46)}</span><span class="pn"><b>${esc(c.nazev||'Bez názvu')}</b><small>${esc(c.kod)} · ${esc(katName(c.kat||'paleta'))} · jakost ${JAKOST[c.p.jakost||2].n}</small></span></label>`}).join('')||'<div class="hint">Nic neodpovídá filtru.</div>';
    m.querySelectorAll('input[name=prod]').forEach(r=>r.onchange=()=>{const c=cards.find(x=>x.id===r.value);
      m.querySelector('#woJ').value=c.p.jakost||2});
  };
  m.innerHTML=`<div class="box wide"><h3>Nový výrobní příkaz</h3><div id="ff"></div>
    <div class="prodlist" id="plist"></div>
    <div class="fg" style="margin-top:12px;grid-template-columns:1fr 1fr 1fr">
      <label>Množství (ks)<input id="woKs" type="number" min="1" step="1" inputmode="numeric"></label>
      <label>Vyrobit do<input id="woT" type="date"></label>
      <label class="chk" style="align-self:end"><input type="checkbox" id="woTr"> trvalá poptávka (bez termínu)</label>
      <label id="woZw" hidden title="Řeže se jen do doplnění zásoby. Prázdné = řezat průběžně bez omezení.">Udržovat zásobu (ks)<input id="woZ" type="number" min="0" placeholder="bez omezení"></label>
      <label>Priorita<select id="woP"><option value="1">Vysoká</option><option value="2" selected>Střední</option><option value="3">Nízká</option></select></label>
      <label>Jakost řeziva (nejhorší přípustná)<select id="woJ">${[1,2,3].map(j=>`<option value="${j}" ${j===2?'selected':''}>${JAKOST[j].n} – ${JAKOST[j].popis}</option>`).join('')}</select></label>
      <label>Zadal<input id="woKdo" value="${esc(getAutor())}"></label></div>
    <div class="kapnew" id="kapNew"></div>
    <div class="hint">Stejný termín → dřív se dělá vyšší priorita. Trvalá poptávka se řeže průběžně podle priority, když zbývá místo v kmeni.</div>
    <div class="hint" id="woErr" style="color:#a32020"></div>
    <div class="row"><button class="ghost" data-a="x">Zrušit</button><button class="primary" data-a="ok">Zadat výrobní příkaz</button></div></div>`;
  document.body.appendChild(m);
  const ff=m.querySelector('#ff');const drawF=()=>{ff.innerHTML=filterBar(cards);bindFilters(ff,(k)=>{drawF();draw();if(k){const q=ff.querySelector('.fq');q.focus();q.setSelectionRange(q.value.length,q.value.length)}})};
  drawF();draw();
  const tr=m.querySelector('#woTr');
  const kapNew=()=>{
    const sel=m.querySelector('input[name=prod]:checked'), ks=parseInt(m.querySelector('#woKs').value), t=m.querySelector('#woT').value, F0=fronta();
    let h=`Vytíženost pily teď <b>${F0.pct} %</b> (fronta ${fmt(F0.dny)} prac. dní).`;
    if(sel&&!tr.checked&&ks>0){
      const c=cards.find(x=>x.id===sel.value);
      const tmp={id:'_new',cardId:c.id,p:c.p,ks,termin:t||'9999-12-31',prio:+m.querySelector('#woP').value,ts:Date.now(),vyrezano:{}};
      tmp._m3=woNeeds(tmp).reduce((a,n)=>a+n.need*n.t*n.w*n.L/1e9,0);
      const F1=fronta(tmp), kdy=addPracDny(F1.kdy['_new']);
      h+=` Tenhle příkaz přidá <b>+${F1.pct-F0.pct} %</b> (${tmp._m3.toFixed(2).replace('.',',')} m³ řeziva) → <b>${F1.pct} %</b>. Řezání podle pořadí hotové asi <b>${kdy.toLocaleDateString('cs-CZ')}</b>`+
        (t&&kdy>new Date(t+'T23:59:59')?` – <span style="color:#b00">po termínu!</span>`:'.');
    }else if(tr.checked)h+=' Trvalá poptávka se do vytíženosti nepočítá.';
    m.querySelector('#kapNew').innerHTML=h;
  };
  tr.onchange=()=>{m.querySelector('#woT').disabled=tr.checked;m.querySelector('#woKs').disabled=tr.checked;m.querySelector('#woZw').hidden=!tr.checked;kapNew()};
  ['#woKs','#woT','#woP'].forEach(q=>m.querySelector(q).addEventListener('input',kapNew));
  m.querySelector('#plist').addEventListener('change',kapNew);kapNew();
  m.addEventListener('click',e=>{
    if(e.target===m)return m.remove();
    const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='x')return m.remove();
    const sel=m.querySelector('input[name=prod]:checked'), trv=tr.checked, ks=parseInt(m.querySelector('#woKs').value), termin=m.querySelector('#woT').value;
    const err=m.querySelector('#woErr');
    if(!sel){err.textContent='Vyber produkt.';return}
    if(!trv&&!(ks>0)){err.textContent='Zadej množství (celé číslo větší než 0).';return}
    if(!trv&&!termin){err.textContent='Zadej datum „Vyrobit do“, nebo zaškrtni trvalou poptávku.';return}
    const c=cards.find(x=>x.id===sel.value), kdo=m.querySelector('#woKdo').value.trim();
    if(kdo)setAutor(kdo);
    const w={id:uid(),cislo:nextWO(),cardId:c.id,nazev:c.nazev,kod:c.kod,rev:c.rev,...(m=>({cenSk:m.sk.id,cenaM3:m.kcM3,kulatina:m.kul}))(material(c)),kat:c.kat||'paleta',p:clone(c.p),
      ks:trv?0:ks,termin:trv?'':termin,zasoba:trv?Math.max(0,parseInt(m.querySelector('#woZ').value)||0):0,prio:+m.querySelector('#woP').value,jakost:+m.querySelector('#woJ').value,vyrezano:{},kdo,ts:Date.now()};
    wos.push(w);saveWO();woOpen=w.id;m.remove();
    toast(`Výrobní příkaz ${w.cislo} zadán`);
    renderVyroba();
  });
}
async function delWO(id){
  const w=wos.find(x=>x.id===id);if(!w)return;
  const v=await dialog({title:`Smazat ${w.cislo}?`,text:`${esc(w.nazev)} – ${w.ks} ks`,ok:'Smazat',danger:true});
  if(!v)return;wos=wos.filter(x=>x.id!==id);saveWO();renderVyroba();
}
function printWO(id){
  const w=wos.find(x=>x.id===id);if(!w)return;
  const {g}=woCalc(w);
  document.getElementById('print').innerHTML=`
    <div class="ph"><div><h1>${esc(w.cislo)} · ${esc(w.nazev||'Paleta')}</h1><div>${esc(w.kod)} · verze ${w.rev} · ${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm</div></div>
      <div class="rev"><b>${w.termin?w.ks+' ks':'trvalá poptávka'}</b><br>${w.termin?'do '+new Date(w.termin+'T00:00:00').toLocaleDateString('cs-CZ')+'<br>':''}priorita ${PRIO[w.prio||2]} · jakost ${JAKOST[w.jakost||2].n}<br>zadáno ${fmtTs(w.ts)}${w.kdo?`<br>${esc(w.kdo)}`:''}</div></div>
    <div class="pgrid"><div class="pbox"><h3>Model</h3>${render3D(g.boxes,{w:600,h:300,yaw:DEF_YAW,pitch:DEF_PITCH,pad:10,sw:0.8})}</div>
    <div class="pbox"><h3>Hotovo</h3><div style="font-size:11pt;line-height:2">Vyrobeno: ________ ks<br>Datum: ________________<br>Podpis: ________________</div></div>
    <div class="pbox wide">${woTables(w)}</div></div>`;
  setTimeout(()=>window.print(),50);
}

function woKusTab(kus,ks,w){
  return `<h3>${w.termin?`Díly na ${ks} ks`:'Díly na 1 ks (trvalá poptávka)'}</h3><table><thead><tr><th>Díl</th><th class="n">D × Š × T (mm)</th><th class="n">ks / kus</th><th class="n">celkem</th></tr></thead><tbody>${
    kus.map(r=>`<tr><td>${esc(r.dil)}</td><td class="n">${fmt(r.d)} × ${fmt(r.s)} × ${fmt(r.t)}</td><td class="n">${r.ks}</td><td class="n"><b>${(r.ks*ks).toLocaleString('cs-CZ')}</b></td></tr>`).join('')}</tbody></table>`;
}
/* co se má z work orderu vyřezat: díly normalizované na tloušťka × šířka × délka */
const pieceKey=(t,w,L)=>`${fmt(t)}×${fmt(w)}×${fmt(L)}`;
function woNeeds(w){
  const {kus}=woCalc(w);const m={};
  kus.forEach(r=>{const t=Math.min(r.s,r.t),wd=Math.max(r.s,r.t),L=r.d,k=pieceKey(t,wd,L);
    (m[k]=m[k]||{key:k,t,w:wd,L,per:0,nazvy:[]}).per+=r.ks;m[k].nazvy.push(r.dil)});
  return Object.values(m).map(x=>({...x,need:w.termin?x.per*w.ks:Infinity,cut:(w.vyrezano||{})[x.key]||0}));
}
function woProgress(w){
  if(!w.termin)return {need:0};
  const n=woNeeds(w);const need=n.reduce((a,x)=>a+x.need,0), cut=n.reduce((a,x)=>a+Math.min(x.cut,x.need),0);
  return {need,cut,pct:need?Math.round(cut/need*100):0};
}
