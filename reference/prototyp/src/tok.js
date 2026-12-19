
/* ================= Tok výroby: postup, vytíženost pily, sklad, výroba ================= */
const LS_KUL='palety-kulatina-v1', LS_MOV='palety-sklad-pohyby-v1';
const ldJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}};
const svJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let kulatina=ldJ(LS_KUL,[]), pohyby=ldJ(LS_MOV,[]);
const saveKul=()=>svJ(LS_KUL,kulatina), saveMov=()=>svJ(LS_MOV,pohyby);
const isPalWO=w=>!isRez(w.p);
const ROM=['','I.','II.','III.'];

/* ---------- postup výrobního příkazu ---------- */
function cutComplete(w){
  if(w.rezClosed)return true;
  if(!w.termin)return false;
  return woNeeds(w).every(n=>n.cut>=n.need);
}
function woStage(w){
  const st=w.st||{}, cut=cutComplete(w);
  if(!w.termin)return {pct:null,label:'průběžně'};
  let pct,label;
  if(isPalWO(w)){
    const vyr=Math.min(w.ks,w.vyrobeno||0);
    pct=(st.prizmy?10:0)+((st.rozmitani||cut)?30:0)+60*vyr/w.ks;
    label=vyr>=w.ks?'Hotovo':vyr>0?`Montáž ${vyr}/${w.ks}`:(st.rozmitani||cut)?'Řezivo připravené':st.prizmy?'Prizmy nařezané':'Zadáno';
  }else{
    pct=w.hotovo?100:(st.prizmy?30:0)+((st.rozmitani||cut)?60:0);
    label=w.hotovo?'Hotovo':(st.rozmitani||cut)?'Řezivo hotové':st.prizmy?'Prizmy nařezané':'Zadáno';
  }
  if(label==='Hotovo')pct=100;
  return {pct:Math.round(pct),label};
}
const woHotovo=w=>w.termin&&woStage(w).pct>=100;
function setStage(id,k){const w=wos.find(x=>x.id===id);if(!w)return;w.st=w.st||{};w.st[k]=!w.st[k];saveWO();renderMain()}

/* ---------- vytíženost pily ---------- */
// kapacita: z historie zapsaných kmenů (m³ řeziva / den řezání), jinak nastavení pily
function kapacita(){
  const o=pilaOpt(), log=pilaLog().filter(x=>Date.now()-x.ts<90*864e5);
  const days=new Set(log.map(x=>new Date(x.ts).toDateString()));
  if(days.size>=5)return {v:log.reduce((a,x)=>a+x.vol,0)/days.size,zdroj:`z historie (${days.size} dní řezání)`};
  return {v:+o.kapacita||1.1,zdroj:'odhad z nastavení pily'};
}
function woM3(w){
  if(!w.termin||woHotovo(w)||cutComplete(w))return 0;
  return woNeeds(w).reduce((a,n)=>a+Math.max(0,n.need-n.cut)*n.t*n.w*n.L/1e9,0);
}
function addPracDny(d){const t=new Date();t.setHours(0,0,0,0);let n=Math.ceil(d);while(n>0){t.setDate(t.getDate()+1);if(t.getDay()%6)n--}return t}
function fronta(extra){
  const k=kapacita().v, list=wos.filter(w=>w.termin).concat(extra?[extra]:[]).sort(woSort);
  let cum=0;const kdy={};
  list.forEach(w=>{cum+=w===extra?extra._m3:woM3(w);kdy[w.id]=cum/k});
  return {m3:cum,dny:cum/k,pct:Math.round(cum/k/20*100),kdy};
}

/* ---------- sklad: kulatina ---------- */
const nextKul=()=>{let mx=0;kulatina.forEach(k=>{const m=/^K-(\d+)$/.exec(k.ev||'');if(m)mx=Math.max(mx,+m[1])});return 'K-'+String(mx+1).padStart(4,'0')};
/* objem kulatiny podle ČSN 48 0009: středová tloušťka bez kůry × délka (stejně jako kalkulačka kulatiny) */
const kulCalc=(dr,dm,L)=>{dm=+dm;L=+L;if(!(dm>0&&L>0))return null;const k2=dvaK(dm,dr),dbk=Math.max(0,dm-k2);
  return {k2,dbk,a:Math.PI*dbk*dbk/40000,v:Math.PI*dbk*dbk/40000*L,vk:Math.PI*dm*dm/40000*L,warn:dm<10||dm>70}};
const kulV=k=>{const c=kulCalc(k.dr,k.dm,k.L);return c?c.v:0};
const DRUH={stavebni:'Stavební kulatina',paletak:'Paleťák'};
const SBIH=1; // [odhad] sbíhavost cm na 1 m, když se nezadá ⌀ paty a konce
const n2=(v,d=2)=>(+v).toLocaleString('cs-CZ',{minimumFractionDigits:d,maximumFractionDigits:d});
const numCz=s=>{s=String(s??'').trim().replace(/\s/g,'').replace(',','.');const v=parseFloat(s);return isFinite(v)?v:NaN};
const DR_KR={sm:'SM, JD',bo:'BO, VJ, DG',bod:'BO-odd., MD',bk:'BK, JV, HB…',db:'DB, JL, JS…'};
const evInc=(ev,i)=>{const m=/^(.*?)(\d+)$/.exec(ev);return m?m[1]+String(+m[2]+i).padStart(m[2].length,'0'):(i?ev+'-'+(i+1):ev)};
function prijemka(){
  const m=document.createElement('div');m.className='modal';
  const dnes=new Date().toISOString().slice(0,10);
  let rows=[], konce=true;
  try{konce=localStorage.getItem('palety-prijemka-konce')!=='0'}catch(e){}
  const drOpt=v=>Object.entries(DREVINY).map(([k,d])=>`<option value="${k}" title="${esc(d.n)}" ${k===v?'selected':''}>${DR_KR[k]}</option>`).join('');
  const kOpt=v=>Object.entries(DRUH).map(([k])=>`<option value="${k}" ${k===v?'selected':''}>${k==='paletak'?'Paleťák':'Stavební'}</option>`).join('');
  m.innerHTML=`<div class="box xwide prij"><h3>Přejímka kulatiny</h3>
    <div class="fg" style="grid-template-columns:160px 1fr 1fr">
      <label>Datum<input id="pD" type="date" value="${dnes}"></label>
      <label>Dodavatel<input id="pS" placeholder="název dodavatele"></label>
      <label>Dodací list (nepovinné)<input id="pDL"></label>
    </div>
    <dl class="ptot"><div class="lead"><dt>Objem bez kůry</dt><dd id="tV">0,00<small>m³</small></dd></div><div><dt>Počet kusů</dt><dd id="tN">0<small>ks</small></dd></div><div><dt>Objem v kůře</dt><dd id="tVk">0,00<small>m³</small></dd></div></dl>
    <div class="ptool"><button data-a="konce" id="pKonce"></button><span class="hint" style="margin:0">Ø v cm s kůrou. Střed je povinný (objem podle ČSN 48 0009); pata, konec, průhyb a menší Ø (zploštění) zpřesní plán řezu. Další řádek přibude sám.</span></div>
    <div class="psheet"><div class="pc ph"><div>Ev. č.</div><div>Dřevina</div><div>Druh</div><div class="r">Délka m</div><div class="r hc">Ø pata</div><div class="r">Ø střed</div><div class="r hc">Ø konec</div><div class="r hc" title="Průhyb: největší mezera mezi napnutou šňůrou a kmenem">Průhyb cm</div><div class="r hc" title="Menší průměr uprostřed (zploštění)">Ø menší</div><div class="r">Kusů</div><div class="r">Objem m³</div><div></div></div><div id="pRows"></div></div>
    <div class="hint" id="pErr" style="color:#a32020"></div>
    <div class="row"><button class="ghost" data-a="x">Zavřít</button><button class="primary" data-a="save" id="pSave">Uložit přejímku</button></div></div>`;
  document.body.appendChild(m);
  const q=s=>m.querySelector(s), box=q('.prij');
  const setKonce=on=>{konce=on;box.classList.toggle('nokonce',!on);q('#pKonce').textContent=on?'Skrýt doplňkové míry':'Zobrazit Ø paty, konce, průhyb';try{localStorage.setItem('palety-prijemka-konce',on?'1':'0')}catch(e){}};
  setKonce(konce);
  const cnt=r=>Math.max(1,Math.round(numCz(r.n))||1);
  const valid=r=>!!kulCalc(r.dr,numCz(r.d),numCz(r.l));
  const empty=r=>!r.l&&!r.d&&!r.d0&&!r.d1&&!r.pr&&!r.dmin&&(!r.evMan);
  // evidenční čísla: předvyplněná po sobě, přepsané číslo platí a další řádky navazují za ním
  const renum=()=>{let next=nextKul();rows.forEach(r=>{const inp=r._evI;
    if(r.evMan){next=evInc(r.ev,valid(r)?cnt(r):0)}else{r.ev=next;if(document.activeElement!==inp)inp.value=empty(r)?'':next;inp.placeholder=next;if(valid(r))next=evInc(next,cnt(r))}
    r._evN.textContent=valid(r)&&cnt(r)>1?'…'+evInc(r.ev,cnt(r)-1).replace(/^.*?(\d+)$/,'$1'):''})};
  const paint=r=>{const c=kulCalc(r.dr,numCz(r.d),numCz(r.l)),o=r._el.querySelector('.o');
    o.textContent=c?n2(c.v*cnt(r),2):'';r._el.classList.toggle('warned',!!(c&&c.warn));r._el.title=c&&c.warn?'Průměr je mimo ověřený rozsah 10–70 cm':''};
  const totals=()=>{let v=0,vk=0,n=0;rows.filter(valid).forEach(r=>{const c=kulCalc(r.dr,numCz(r.d),numCz(r.l)),k=cnt(r);v+=c.v*k;vk+=c.vk*k;n+=k});
    q('#tV').innerHTML=n2(v)+'<small>m³</small>';q('#tVk').innerHTML=n2(vk)+'<small>m³</small>';q('#tN').innerHTML=n+'<small>ks</small>';
    q('#pSave').textContent=n?`Uložit přejímku (${n} ks)`:'Uložit přejímku';renum()};
  const add=()=>{const last=rows[rows.length-1]||{};
    const r={dr:last.dr||'sm',k:last.k||'stavebni',l:'',d:'',n:'1',d0:'',d1:'',pr:'',dmin:'',ev:'',evMan:false};
    const el=document.createElement('div');el.className='pc pr';
    el.innerHTML=`<div class="evw"><input data-f="ev" class="evi"><span class="evn"></span></div><div><select data-f="dr">${drOpt(r.dr)}</select></div><div><select data-f="k">${kOpt(r.k)}</select></div>
      <div><input data-f="l" inputmode="decimal" placeholder="${last.l||''}"></div><div class="hc"><input data-f="d0" inputmode="decimal"></div><div><input data-f="d" inputmode="decimal"></div><div class="hc"><input data-f="d1" inputmode="decimal"></div><div class="hc"><input data-f="pr" inputmode="decimal"></div><div class="hc"><input data-f="dmin" inputmode="decimal"></div>
      <div><input data-f="n" inputmode="numeric" placeholder="1"></div><div class="o"></div><button class="del" title="Smazat řádek" tabindex="-1">×</button>`;
    r._el=el;r._evI=el.querySelector('.evi');r._evN=el.querySelector('.evn');r._lastL=last.l||'';rows.push(r);q('#pRows').appendChild(el);
    const upd=e=>{const f=e.target.dataset.f;if(!f)return;
      if(f==='ev'){r.evMan=!!e.target.value.trim();r.ev=e.target.value.trim()}else r[f]=e.target.value;
      if(f==='n'&&!r.n)r.n='1';
      if(f==='d'&&!r.l&&r._lastL){r.l=r._lastL;el.querySelector('[data-f=l]').value=r.l} // délka z předchozího řádku
      if(r===rows[rows.length-1]&&!empty(r))add();
      paint(r);totals()};
    el.addEventListener('input',upd);el.addEventListener('change',upd);
    el.querySelector('.evi').addEventListener('blur',renum);
    el.querySelector('.del').onclick=()=>{if(rows.length<2||r===rows[rows.length-1]&&empty(r))return;rows=rows.filter(x=>x!==r);el.remove();totals()};
    totals();return r;};
  add();
  const filled=()=>rows.some(valid);
  m.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.f){e.preventDefault();
    const r=rows.find(x=>x._el.contains(e.target)),i=rows.indexOf(r),f=e.target.dataset.f,nx=rows[i+1];if(nx){const t=nx._el.querySelector(`[data-f=${f}]`)||nx._el.querySelector('[data-f=d]');t.focus()}}});
  m.addEventListener('click',e=>{
    if(e.target===m&&!filled())return m.remove();
    const a=e.target.closest('[data-a]');if(!a)return;
    if(a.dataset.a==='konce'){setKonce(!konce);return}
    if(a.dataset.a==='x'){if(filled()&&!confirm('Zavřít bez uložení? Zadané kusy se ztratí.'))return;m.remove();return}
    if(a.dataset.a==='save'){
      const ok=rows.filter(valid);
      if(!ok.length){q('#pErr').textContent='Zadej aspoň jeden kus (délka a Ø střed).';return}
      const bad=rows.filter(r=>!valid(r)&&!empty(r));
      if(bad.length&&!confirm(`${bad.length} neúplných řádků se neuloží. Pokračovat?`))return;
      renum();
      const evs=[];ok.forEach(r=>{for(let i=0;i<cnt(r);i++)evs.push(evInc(r.ev,i))});
      const dup=evs.filter((v,i)=>evs.indexOf(v)!==i||kulatina.some(k=>k.ev===v));
      if(dup.length){q('#pErr').textContent='Evidenční číslo už existuje: '+[...new Set(dup)].slice(0,5).join(', ');return}
      const hd={datum:q('#pD').value,dodavatel:q('#pS').value.trim(),dodaci:q('#pDL').value.trim()};
      let V=0,j=0;
      ok.forEach(r=>{const L=numCz(r.l),dm=numCz(r.d);
        let d0=numCz(r.d0),d1=numCz(r.d1),odhad=false;
        if(!(d0>0)){d0=+(dm+SBIH*L/2).toFixed(1);odhad=true}if(!(d1>0)){d1=+Math.max(dm*0.6,dm-SBIH*L/2).toFixed(1);odhad=true}
        for(let i=0;i<cnt(r);i++){const k={id:uid(),ev:evs[j++],...hd,druh:r.k,dr:r.dr,L:String(L),d0:String(d0),dm:String(dm),d1:String(d1),pruhyb:numCz(r.pr)>0?String(numCz(r.pr)):'',dmin:numCz(r.dmin)>0?String(numCz(r.dmin)):'',odhad,stav:'skladem',ts:Date.now()};
          kulatina.push(k);V+=kulV(k)}});
      saveKul();m.remove();toast(`Přijato ${evs.length} ks · ${n2(V)} m³ bez kůry · ${evs[0]}${evs.length>1?' až '+evs[evs.length-1]:''}`);renderMain();
    }
  });
  setTimeout(()=>q('#pS').focus(),0);
}

/* ---------- výčetka kulatiny ---------- */
const TT=[['1a',10,15],['1b',15,20],['2a',20,25],['2b',25,30],['3a',30,35],['3b',35,40],['4',40,50],['5',50,60],['6',60,999]];
const ttOf=k=>{const c=kulCalc(k.dr,k.dm,k.L);const d=c?c.dbk:0;const t=TT.find(([n,a,b])=>d>=a&&d<b);return t?t[0]:'<1a'};
let vyF={stav:'skladem',druh:'',dr:'',dod:'',od:'',do:'',m:'ks'};
function vycetka(){
  const m=document.createElement('div');m.className='modal';document.body.appendChild(m);
  const draw=()=>{
    const list=kulatina.filter(k=>(!vyF.stav||k.stav===vyF.stav)&&(!vyF.druh||k.druh===vyF.druh)&&(!vyF.dr||k.dr===vyF.dr)&&(!vyF.dod||(k.dodavatel||'')===vyF.dod)&&(!vyF.od||(k.datum||'')>=vyF.od)&&(!vyF.do||(k.datum||'')<=vyF.do));
    const V=list.reduce((a,k)=>a+kulV(k),0);
    const lens=[...new Set(list.map(k=>+k.L))].sort((a,b)=>a-b);
    const tts=TT.map(t=>t[0]).filter(t=>list.some(k=>ttOf(k)===t));if(list.some(k=>ttOf(k)==='<1a'))tts.unshift('<1a');
    const cell=arr=>!arr.length?'':vyF.m==='ks'?arr.length:n2(arr.reduce((a,k)=>a+kulV(k),0));
    const sel=(id,opts,v)=>`<select data-v="${id}">${opts.map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${n}</option>`).join('')}</select>`;
    const dods=[...new Set(kulatina.map(k=>k.dodavatel||'').filter(Boolean))].sort();
    const grp=(f,nm)=>{const g={};list.forEach(k=>{const x=f(k);(g[x]=g[x]||[]).push(k)});return Object.entries(g).sort((a,b)=>b[1].length-a[1].length).map(([x,a])=>`<tr><td>${nm(x)}</td><td class="n">${a.length}</td><td class="n">${n2(a.reduce((s,k)=>s+kulV(k),0))}</td></tr>`).join('')};
    m.innerHTML=`<div class="box xwide vyc"><h3>Výčetka kulatiny</h3>
      <div class="vfil">
        <label>Stav${sel('stav',[['skladem','Skladem'],['prizma','Prizma (rozpracované)'],['rozrezano','Rozřezáno'],['','Vše']],vyF.stav)}</label>
        <label>Druh${sel('druh',[['','Vše'],...Object.entries(DRUH)],vyF.druh)}</label>
        <label>Dřevina${sel('dr',[['','Vše'],...Object.keys(DREVINY).map(k=>[k,DR_KR[k]])],vyF.dr)}</label>
        <label>Dodavatel${sel('dod',[['','Všichni'],...dods.map(d=>[d,d])],vyF.dod)}</label>
        <label>Přijato od<input type="date" data-v="od" value="${vyF.od}"></label><label>do<input type="date" data-v="do" value="${vyF.do}"></label>
      </div>
      <dl class="ptot"><div class="lead"><dt>Objem bez kůry</dt><dd>${n2(V)}<small>m³</small></dd></div><div><dt>Počet kusů</dt><dd>${list.length}<small>ks</small></dd></div><div><dt>Průměrný kmen</dt><dd>${list.length?n2(V/list.length):'0,00'}<small>m³/ks</small></dd></div></dl>
      ${list.length?`<div class="vtt"><div class="vth"><b>Délka × tloušťková třída</b><span class="seg"><button data-m="ks" class="${vyF.m==='ks'?'on':''}">ks</button><button data-m="m3" class="${vyF.m==='m3'?'on':''}">m³</button></span></div>
      <div style="overflow:auto"><table class="xt"><thead><tr><th>Délka</th>${tts.map(t=>`<th class="n">${t}</th>`).join('')}<th class="n">Celkem</th></tr></thead><tbody>
      ${lens.map(L=>{const r=list.filter(k=>+k.L===L);return `<tr><td>${fmt(L)} m</td>${tts.map(t=>`<td class="n">${cell(r.filter(k=>ttOf(k)===t))}</td>`).join('')}<td class="n"><b>${cell(r)}</b></td></tr>`}).join('')}
      <tr class="sum"><td>Celkem</td>${tts.map(t=>`<td class="n">${cell(list.filter(k=>ttOf(k)===t))}</td>`).join('')}<td class="n">${cell(list)}</td></tr></tbody></table></div>
      <div class="hint">Tloušťková třída podle středového průměru bez kůry: ${TT.map(([n,a,b])=>`${n} ${a}–${b<999?b-1:'…'}`).join(' · ')} cm.</div></div>
      <div class="vgrp"><table class="xt"><thead><tr><th>Druh</th><th class="n">ks</th><th class="n">m³</th></tr></thead><tbody>${grp(k=>k.druh,x=>DRUH[x])}</tbody></table>
        <table class="xt"><thead><tr><th>Dřevina</th><th class="n">ks</th><th class="n">m³</th></tr></thead><tbody>${grp(k=>k.dr,x=>DR_KR[x])}</tbody></table>
        <table class="xt"><thead><tr><th>Dodavatel</th><th class="n">ks</th><th class="n">m³</th></tr></thead><tbody>${grp(k=>k.dodavatel||'—',x=>esc(x))}</tbody></table></div>`
      :'<div class="hint">Filtru neodpovídá žádná kulatina.</div>'}
      <div class="row"><button data-a="print">Tisk</button><button class="primary" data-a="x">Zavřít</button></div></div>`;
  };
  draw();
  m.addEventListener('change',e=>{const v=e.target.dataset.v;if(v){vyF[v]=e.target.value;draw()}});
  m.addEventListener('click',e=>{if(e.target===m)return m.remove();const b=e.target.closest('[data-m],[data-a]');if(!b)return;
    if(b.dataset.m){vyF.m=b.dataset.m;draw();return}
    if(b.dataset.a==='x')m.remove();
    if(b.dataset.a==='print'){document.getElementById('print').innerHTML=`<h1>Výčetka kulatiny</h1><div style="margin-bottom:8px">${fmtTs(Date.now())}</div>`+m.querySelector('.vyc').innerHTML.replace(/<div class="row">[\s\S]*$/,'');window.print()}});
}

/* ---------- sklad: řezivo (vyřezané díly) ---------- */
function zasobaWO(w){ // díly vyřezané pro příkaz a ještě nespotřebované
  return woNeeds(w).map(n=>({...n,spotr:(w.spotreba||{})[n.key]||0,ma:Math.max(0,n.cut-((w.spotreba||{})[n.key]||0))}));
}
let skladTab='kul';
function renderSklad(){
  board.className='board vyroba';
  const sk=kulatina.filter(k=>k.stav==='skladem');
  const V=sk.reduce((a,k)=>a+kulV(k),0);
  const rez=[];wos.forEach(w=>zasobaWO(w).forEach(z=>{if(z.ma>0)rez.push({w,z})}));
  const byGrade={};pohyby.filter(p=>p.n>0).forEach(p=>{const k=p.key+'|'+p.grade;byGrade[k]=(byGrade[k]||0)+p.n});
  board.innerHTML=`<div class="vhead"><h2>Sklad</h2><span class="c">kulatina ${sk.length} ks · ${V.toFixed(2).replace('.',',')} m³ bez kůry</span>
    <span style="margin-left:auto;display:flex;gap:8px"><button onclick="vycetka()">Výčetka</button><button class="primary" onclick="prijemka()">+ Přejímka kulatiny</button></span></div>
    <div class="steps"><button class="${skladTab==='kul'?'on':''}" onclick="skladTab='kul';renderSklad()">Kulatina</button><button class="${skladTab==='rez'?'on':''}" onclick="skladTab='rez';renderSklad()">Řezivo a díly</button><button class="${skladTab==='hot'?'on':''}" onclick="skladTab='hot';renderSklad()">Hotové výrobky</button><button class="${skladTab==='ved'?'on':''}" onclick="skladTab='ved';renderSklad()">Piliny, odřezky, kůra</button></div>
    <div class="panel">${skladTab==='kul'?(kulatina.length?`<table><thead><tr><th>Ev. č.</th><th>Přijato</th><th>Dodavatel</th><th>Druh</th><th>Dřevina</th><th class="n">Délka</th><th class="n">⌀ s kůrou</th><th class="n">m³ bez kůry</th><th>Stav</th><th></th></tr></thead><tbody>${
        kulatina.slice().sort((a,b)=>(a.stav===b.stav?0:a.stav==='skladem'?-1:1)||b.ts-a.ts||String(a.ev).localeCompare(String(b.ev),'cs',{numeric:true})).map(k=>`<tr style="${k.stav==='skladem'?'':'color:var(--muted)'}"><td class="u">${esc(k.ev)}</td><td>${k.datum?new Date(k.datum+'T00:00:00').toLocaleDateString('cs-CZ'):''}</td><td>${esc(k.dodavatel||'')}</td><td>${DRUH[k.druh]}</td><td>${esc(DREVINY[k.dr].n.split(' (')[0])}</td><td class="n">${fmt(+k.L)} m</td><td class="n">${k.odhad?`<span title="⌀ paty a konce odhadnuto ze sbíhavosti">${k.dm} cm</span>`:`${k.d0} / ${k.dm} / ${k.d1} cm`}</td><td class="n">${kulV(k).toFixed(3).replace('.',',')}</td><td>${k.stav==='skladem'?'<span class="pill st-Platná">skladem</span>':k.stav==='prizma'?'<span class="pill st-Ke-schválení">prizma</span>':'rozřezáno'}</td>
          <td class="n">${k.stav==='skladem'?`<button onclick="kulDel('${k.id}')">Smazat</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<div class="hint">Zatím žádná kulatina. Přidej ji tlačítkem „+ Přejímka kulatiny“.</div>')
      :skladTab==='rez'?`${rez.length?`<table><thead><tr><th>Díl T × Š × D</th><th>Pro</th><th class="n">Vyřezáno</th><th class="n">Spotřebováno</th><th class="n">Na skladě</th></tr></thead><tbody>${
        rez.map(({w,z})=>`<tr><td><b>${z.key}</b> <small style="color:var(--muted)">${esc(z.nazvy.join(', '))}</small></td><td>${esc(w.cislo)} · ${esc(w.nazev)}</td><td class="n">${z.cut}</td><td class="n">${z.spotr}</td><td class="n"><b>${z.ma}</b></td></tr>`).join('')}</tbody></table>`:'<div class="hint">Žádné vyřezané díly na skladě.</div>'}
        ${Object.keys(byGrade).length?`<details class="more" style="margin-top:12px"><summary>Vyřezáno celkem podle dosažené jakosti</summary><table style="margin-top:6px"><tbody>${Object.entries(byGrade).sort().map(([k,n])=>{const [key,g]=k.split('|');return `<tr><td>${key}</td><td>${ROM[g]}</td><td class="n">${n}</td></tr>`}).join('')}</tbody></table></details>`:''}`
      :skladTab==='ved'?vedHtml()
      :`${wos.filter(w=>(w.vyrobeno||0)>0||w.hotovo).length?`<table><thead><tr><th>Příkaz</th><th>Produkt</th><th class="n">Vyrobeno</th><th class="n">Vydáno na DL</th><th class="n">Skladem</th></tr></thead><tbody>${
        wos.filter(w=>(w.vyrobeno||0)>0||w.hotovo).map(w=>{const h=hotoveKs(w),e=expedovano(w);return `<tr><td class="u">${esc(w.cislo)}</td><td>${esc(w.nazev)}</td><td class="n">${h} ks</td><td class="n">${e?e+' ks':'—'}</td><td class="n"><b>${Math.max(0,h-e)} ks</b></td></tr>`}).join('')}</tbody></table>`:'<div class="hint">Zatím nic hotového.</div>'}`}
    </div>`;
}
/* ---------- vedlejší produkty pily ---------- */
const LS_VED='palety-sklad-vedlejsi-v1';let vedOut=ldJ(LS_VED,[]);const saveVed=()=>svJ(LS_VED,vedOut);
const VED=[['piliny','Piliny','prořezy pásu a rozmítačky (odhad z šířky prořezu)'],['odrezky','Odřezky','krajiny, boční zbytky, odřezky délky'],['kura','Kůra','podle srážky na kůru ČSN 48 0009']];
function vedSum(){const z={piliny:0,odrezky:0,kura:0};pilaLog().forEach(x=>{if(x.bil)Object.keys(z).forEach(k=>z[k]+=x.bil[k]||0)});
  const o={piliny:0,odrezky:0,kura:0};vedOut.forEach(x=>o[x.k]+=x.m3);return {z,o}}
function vedHtml(){
  const {z,o}=vedSum(), logs=pilaLog().filter(x=>x.bil);
  return `<div class="stats">${VED.map(([k,n,p])=>`<div class="stat"><small>${n} na skladě</small><b>${m3(Math.max(0,z[k]-o[k]))} m³</b><small style="display:block">vzniklo ${m3(z[k])} · odvezeno ${m3(o[k])}</small><button style="margin-top:6px" onclick="vedVydej('${k}')">Odvoz / prodej</button></div>`).join('')}</div>
  <div class="hint">Objemy jsou v m³ plného dřeva, dopočtené z plánu řezu každého zapsaného kmene. Piliny jsou odhad podle šířky prořezu.</div>
  ${logs.length?`<table style="margin-top:10px"><thead><tr><th>Kmen</th><th class="n">Kulatina s kůrou</th><th class="n">Řezivo</th><th class="n">Odřezky</th><th class="n">Piliny</th><th class="n">Kůra</th></tr></thead><tbody>${
    logs.slice().reverse().map(x=>`<tr><td>${fmtTs(x.ts)}${x.ev?` · <b>${esc(x.ev)}</b>`:''}</td><td class="n">${m3(x.bil.Vk)}</td><td class="n">${m3(x.bil.rezivo)} <small>(${Math.round(x.bil.rezivo/x.bil.Vk*100)} %)</small></td><td class="n">${m3(x.bil.odrezky)}</td><td class="n">${m3(x.bil.piliny)}</td><td class="n">${m3(x.bil.kura)}</td></tr>`).join('')}</tbody></table>`:'<div class="hint">Zatím žádný zapsaný kmen.</div>'}
  ${vedOut.length?`<details class="more" style="margin-top:12px"><summary>Odvozy</summary><table style="margin-top:6px"><tbody>${vedOut.slice().reverse().map(x=>`<tr><td>${fmtTs(x.ts)}</td><td>${VED.find(v=>v[0]===x.k)[1]}</td><td>${esc(x.kam||'')}</td><td class="n">${m3(x.m3)} m³</td></tr>`).join('')}</tbody></table></details>`:''}`;
}
async function vedVydej(k){
  const n=VED.find(v=>v[0]===k)[1];
  const v=await dialog({title:`Odvoz – ${n}`,fields:[{k:'m',label:'Množství (m³ plného dřeva)',req:true},{k:'kam',label:'Komu / kam (nepovinné)'}],ok:'Zapsat'});
  if(!v)return;const m=parseFloat(String(v.m).replace(',','.'));if(!(m>0))return toast('Zadej množství.');
  vedOut.push({ts:Date.now(),k,m3:m,kam:v.kam||''});saveVed();renderSklad();
}
async function kulDel(id){const k=kulatina.find(x=>x.id===id);const v=await dialog({title:`Smazat ${k.ev}?`,ok:'Smazat',danger:true});if(!v)return;kulatina=kulatina.filter(x=>x.id!==id);saveKul();renderSklad()}

/* ---------- výroba: co lze vyrobit ze skladu dílů ---------- */
function lzeVyrobit(w){
  const z=zasobaWO(w);if(!z.length)return {n:0,chybi:[]};
  const zbyva=w.termin?Math.max(0,w.ks-(w.vyrobeno||0)):Infinity;
  let n=Math.min(zbyva,...z.map(x=>Math.floor(x.ma/x.per)));
  const chybi=z.filter(x=>Math.floor(x.ma/x.per)===Math.min(...z.map(y=>Math.floor(y.ma/y.per)))).map(x=>x.nazvy.join(', '));
  return {n:Math.max(0,n),chybi,zbyva};
}
function renderVyrobaMont(){
  board.className='board vyroba';
  const pal=wos.filter(w=>isPalWO(w)&&!woHotovo(w)).sort(woSort);
  const rez=wos.filter(w=>!isPalWO(w)&&w.termin&&!w.hotovo&&(cutComplete(w)||(w.st||{}).rozmitani)).sort(woSort);
  const zas={};wos.forEach(w=>zasobaWO(w).forEach(z=>{if(z.ma>0)zas[z.key]=(zas[z.key]||0)+z.ma}));
  board.innerHTML=`<div class="vhead"><h2>Výroba</h2><span class="c">co lze vyrobit z vyřezaných dílů</span></div>
    ${pal.length?pal.map(w=>{const c=cards.find(x=>x.id===w.cardId), lz=lzeVyrobit(w), stg=woStage(w);
      return `<div class="panel mont"><div class="thumbw">${thumb(w.p,220,110)}</div><div style="flex:1">
        <div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:17px">${esc(w.nazev)}</b><span class="u">${esc(w.cislo)}</span>${terminTxt(w)}<span class="prio p${w.prio||2}">${PRIO[w.prio||2]}</span></div>
        <div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><small>Objednáno</small><b>${w.termin?w.ks+' ks':'trvale'}</b></div><div class="stat"><small>Vyrobeno</small><b>${w.vyrobeno||0} ks</b></div><div class="stat"><small>Lze vyrobit teď</small><b style="color:${lz.n?'var(--accent)':'#9a4a00'}">${lz.n===Infinity?0:lz.n} ks</b></div></div>
        ${lz.n?'':`<div class="hint">Chybí vyřezat: ${esc([...new Set(lz.chybi)].join(', '))}</div>`}
        <div class="woact"><label class="chk" style="gap:6px">Vyrobeno teď <input type="number" min="1" id="mv-${w.id}" value="${lz.n||''}" style="width:80px;border:1px solid var(--line);border-radius:7px;padding:6px"></label>
          <button class="primary" onclick="zapisVyrobeno('${w.id}')">Zapsat</button>
          ${c?`<button onclick="location.hash='karta-${c.id}-plan'">Výrobní plán šablony</button>`:''}</div>
        ${w.termin?`<div class="bar" style="max-width:none;margin-top:10px"><i style="width:${stg.pct}%"></i></div><small style="color:var(--muted)">${stg.label} · ${stg.pct} %</small>`:''}
      </div></div>`}).join(''):'<div class="empty">Žádné palety k výrobě.</div>'}
    ${rez.length?`<div class="panel" style="margin-top:14px"><h3>Řezivo k dokončení</h3><table><tbody>${rez.map(w=>`<tr><td class="u">${esc(w.cislo)}</td><td>${esc(w.nazev)}</td><td>${terminTxt(w)}</td><td class="n"><button class="primary" onclick="rezHotovo('${w.id}')">Hotovo / předáno</button></td></tr>`).join('')}</tbody></table></div>`:''}
    <details class="panel more" style="margin-top:14px"><summary>Zásoba vyřezaných dílů pro výrobu (informativně)</summary>
      ${Object.keys(zas).length?`<table style="margin-top:8px"><tbody>${Object.entries(zas).map(([k,n])=>`<tr><td>${k}</td><td class="n">${n.toLocaleString('cs-CZ')} ks</td></tr>`).join('')}</tbody></table>`:'<div class="hint">Prázdná.</div>'}</details>`;
}
function zapisVyrobeno(id){
  const w=wos.find(x=>x.id===id), n=parseInt(board.querySelector('#mv-'+id).value);
  if(!(n>0)){toast('Zadej počet kusů.');return}
  const lz=lzeVyrobit(w);
  w.vyrobeno=(w.vyrobeno||0)+n;w.spotreba=w.spotreba||{};
  woNeeds(w).forEach(x=>{w.spotreba[x.key]=Math.min(x.cut,(w.spotreba[x.key]||0)+x.per*n)});
  saveWO();toast(n>lz.n?`Zapsáno ${n} ks (víc, než ukazoval sklad dílů – díly asi z jiného zdroje).`:`Zapsáno ${n} ks.`);renderVyrobaMont();
}
function rezHotovo(id){const w=wos.find(x=>x.id===id);w.hotovo=true;w.spotreba={};woNeeds(w).forEach(x=>w.spotreba[x.key]=x.cut);saveWO();toast(`${w.cislo} hotovo.`);renderVyrobaMont()}
