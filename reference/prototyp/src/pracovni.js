
/* ================= Pracovní režim pily (tablet, dotykové ovládání) ================= */
const LS_PRAC='palety-pracovni-rezim-v1'; // zapamatováno na zařízení: po přihlášení se tablet vrátí rovnou do režimu
let prac=null; // {tab, wz:{step,logId,P,mode,act}}
const PTABS=[['prace','Práce','<path d="M16 10l22 14-22 14z"/>'],['corezat','Co řezat','<path d="M10 12h28M10 24h28M10 36h18"/>'],
  ['kmeny','Kmeny','<ellipse cx="14" cy="24" rx="7" ry="12"/><path d="M14 12h22a7 12 0 010 24H14"/><ellipse cx="14" cy="24" rx="2.5" ry="4.5"/>'],
  ['plan','Plán řezu','<circle cx="24" cy="24" r="16"/><path d="M12 18h24M10 24h28M12 30h24M20 10v28M28 10v28"/>'],
  ['postup','Postup','<path d="M8 36l10-10 7 7 15-17"/><path d="M32 16h8v8"/>'],
  ['zapsane','Zapsané kmeny','<rect x="10" y="8" width="28" height="34" rx="3"/><path d="M16 17h16M16 24h16M16 31h10"/>'],
  ['nast','Nastavení pily','<circle cx="24" cy="24" r="6"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>']];
const pico=(p,s=34)=>`<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

function pracStart(){if(!smi('pila'))return toast('Nemáš přístup k pile.');try{localStorage.setItem(LS_PRAC,'pila')}catch(e){}prac={tab:'prace',wz:null};pracDraw()}
async function pracKonec(){const ok=await dialog({title:'Ukončit pracovní režim?',text:'Tablet se vrátí do běžného zobrazení programu.',ok:'Ukončit'});if(!ok)return;
  try{localStorage.removeItem(LS_PRAC)}catch(e){}prac=null;document.getElementById('prac')?.remove();document.body.classList.remove('prac-on');renderMain()}
function pracAuto(){let m=null;try{m=localStorage.getItem(LS_PRAC)}catch(e){}if(m==='pila'&&smi('pila')){prac={tab:'prace',wz:null};pracDraw()}}
function pracTab(t){prac.tab=t;pracDraw()}

function pracDraw(){
  let el=document.getElementById('prac');
  if(!el){el=document.createElement('div');el.id='prac';document.body.appendChild(el);document.body.classList.add('prac-on')}
  const u=ja();
  el.innerHTML=`<div class="pbar"><div class="pt">${ico('pila',30)}<b>PILA</b><span>pracovní režim</span></div>
      <div class="pclock" id="pclock"></div>
      <span class="lchip sm" style="background:${avBarva(u)}"><i>${esc(iniciály(u.jmeno))}</i>${esc(krestni(u.jmeno))}</span>
      <button class="pbtn ghost" onclick="odhlasit()">Odhlásit</button><button class="pbtn ghost" onclick="pracKonec()">Ukončit režim</button></div>
    <nav class="ptabs">${PTABS.map(([k,n,p])=>`<button class="${prac.tab===k?'on':''}" onclick="pracTab('${k}')">${pico(p)}<span>${n}</span></button>`).join('')}</nav>
    <main class="pmain" id="pmain"></main>`;
  const tick=()=>{const c=document.getElementById('pclock');if(c)c.textContent=new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})};tick();clearInterval(pracDraw._t);pracDraw._t=setInterval(tick,15e3);
  const m=el.querySelector('#pmain');
  ({prace:pPrace,corezat:pCoRezat,kmeny:pKmeny,plan:pPlan,postup:pPostup,zapsane:pZapsane,nast:pNast})[prac.tab](m);
}

/* ---------- pomocné bloky ---------- */
const pFmtTerm=a=>a.termin?new Date(a.termin+'T00:00:00').toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric'}):'trvalá';
function coRezatHtml(){const sum=cutSummary(cutLines());
  return sum.length?`<div class="pcards">${sum.map((a,i)=>`<div class="pcard ${i<2?'hot':''}"><div class="pk">${a.key}</div><div class="pd">jakost ${JAKOST[a.jakost].n} · ${[...a.wos].join(', ')}</div>
    <div class="pn"><b>${a.rem===Infinity?'∞':a.rem.toLocaleString('cs-CZ')}</b> ks</div><div class="pterm">${pFmtTerm(a)} <span class="prio p${a.prio}">${PRIO[a.prio]}</span></div></div>`).join('')}</div>`
    :'<div class="pempty">Nic k řezání. Výrobní příkazy jsou vyřezané.</div>'}
function vyjdeTop(P,n=4){const t={};P.segs.forEach(s=>s.pl.forEach(p=>p.items.forEach(it=>t[it.line.key]=(t[it.line.key]||0)+it.n)));
  return Object.entries(t).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,c])=>`<span class="pv"><b>${c}×</b> ${k.split('×').slice(0,2).join('×')}<small>×${k.split('×')[2]}</small></span>`).join('')}
function postupHtml(P){
  const main=P.segs.flatMap(s=>s.pl.filter(p=>!p.bok)),bok=P.segs.some(s=>s.pl.some(p=>p.bok));
  const W=main.length?Math.round(Math.max(...main.map(p=>p.x1))-Math.min(...main.map(p=>p.x0))):0, H=main.length?Math.round(Math.max(...main.map(p=>p.y1))-Math.min(...main.map(p=>p.y0))):0;
  const k=P.kmen||{}, kroky=[];
  if(P.nSeg>1)kroky.push(`Nakrátit kmen od paty: ${P.seq.map(v=>fmt(v)).join(' + ')} mm.`);
  kroky.push(+k.pruhyb>0?`Kmen má průhyb ${k.pruhyb} cm – položit ho průhybem nahoru nebo dolů, ne do boku.`:'Položit kmen dření co nejvíc doprostřed.');
  kroky.push('Odříznout krajinu nahoře, otočit o 180°, odříznout krajinu dole – střídat strany, ať se pnutí uvolňuje rovnoměrně.');
  if(+pilaOpt().pasovka){kroky.push(`Otočit o 90° a srovnat boky na prizmu ${H} × ${W} mm.`);kroky.push('Prizmu rozřezat po vrstvách přes celou šířku – kusy vypadnou hotové.')}
  else{const ts=[...new Set(main.map(p=>Math.round(p.y1-p.y0)))].sort((a,b)=>a-b);
    kroky.push(`Rozřezat na desky/prizmy tloušťky ${ts.join(', ')} mm (vodorovné řezy podle schématu).`);
    kroky.push(`Desky stejné tloušťky postavit nastojato po ${pilaOpt().balik||5} ks a podélně rozřezat najednou na šířky podle schématu.`)}
  if(bok)kroky.push('Z odříznutých krajin vyříznout boční řezivo (přidat do balíku).');
  return `<details class="ppost2" open><summary>Postup řezu</summary><ol>${kroky.map(x=>`<li>${x}</li>`).join('')}</ol></details>`;
}
function schemaHtml(P){
  const keys=[...new Set(P.segs.flatMap(s=>s.pl.flatMap(p=>p.items.map(it=>it.line.key))))], col=k=>PCOL[keys.indexOf(k)%PCOL.length];
  return `<div class="pinfo"><div><small>Nakrátit od paty</small><b>${P.nSeg>1?P.seq.map(v=>fmt(v)).join(' + ')+' mm':'vcelku'}</b></div><div><small>Výtěžnost</small><b>${Math.round(P.vol/P.lm.V*100)} %</b></div><div><small>Řezivo</small><b>${n2(P.vol,3)} m³</b></div></div>
    ${postupHtml(P)}
    <div class="pcone">${coneSvg(P,col)}</div>
    <div class="pxs">${P.segs.map((s,i)=>`<div class="pxsi"><h4>Díl ${i+1} · ${fmt(s.b-s.a)} mm</h4>${xsecSvg(s,P,col)}</div>`).join('')}</div>
    <div class="hint">Kusy po stranách hranolu (boční řezivo) se řežou po otočení kmene o 90°.</div>`}
function planFor(k){const lines=cutLines();if(!lines.length)return null;const P=planLog(logToKmen(k),lines,pilaOpt());if(P)P.kmen=logToKmen(k);return P}

/* ---------- Práce: průvodce ---------- */
function pPrace(m){
  const wz=prac.wz;
  if(!wz){
    const sk=kulatina.filter(k=>k.stav==='skladem').length, pr=kulatina.filter(k=>k.stav==='prizma').length, sum=cutSummary(cutLines());
    m.innerHTML=`<div class="pstart"><button class="pgo" onclick="wzGo(1)">${pico('<path d="M16 10l22 14-22 14z"/>',64)}<span>Začít práci</span></button>
      <div class="pstat"><div><b>${sum.length}</b><span>položek k řezání</span></div><div><b>${sk}</b><span>kmenů na skladě</span></div><div><b>${pr}</b><span>rozpracovaných prizem</span></div></div></div>`;
    return;
  }
  const steps=['Co vyřezat','Vyber kmen','Pořezové schéma','Co vypadlo'];
  const head=`<div class="pwz">${steps.map((s,i)=>`<div class="${wz.step===i+1?'on':wz.step>i+1?'done':''}"><i>${wz.step>i+1?'✓':i+1}</i>${s}</div>`).join('')}<button class="pbtn ghost" onclick="prac.wz=null;pracDraw()">Přerušit</button></div>`;
  if(wz.step===1){m.innerHTML=head+`<h2 class="ph2">Tohle se musí vyřezat</h2>${coRezatHtml()}<div class="pfoot"><button class="pbtn big primary" onclick="wzGo(2)">OK, vybrat kmen →</button></div>`;return}
  if(wz.step===2){m.innerHTML=head+shlukHtml()+`<h2 class="ph2">Vyber kmen</h2><div id="wzKmeny" class="pcards logs"><div class="pempty">Počítám, co z kmenů vyjde…</div></div>`;wzKmeny();return}
  if(wz.step===3){const k=kulatina.find(x=>x.id===wz.logId);
    m.innerHTML=head+`<h2 class="ph2">Kmen ${esc(k.ev)} <small>${DRUH[k.druh]} · ${fmt(+k.L)} m · ⌀ ${k.d0}/${k.dm}/${k.d1} cm</small></h2>${schemaHtml(wz.P)}
      <div class="pfoot"><button class="pbtn big" onclick="wzGo(2)">← Jiný kmen</button><button class="pbtn big primary" onclick="wzGo(4)">Řezáno – potvrdit, co vypadlo →</button></div>`;return}
  if(wz.step===4){wzVypadlo(m,head);return}
}
function wzGo(s){
  const wz=prac.wz||(prac.wz={step:1});
  if(s===1&&!cutLines().length){toast('Není co řezat.');}
  if(s===4&&!wz.act){wz.act=actZ(wz.P);wz.mode='hotove'}
  wz.step=s;pracDraw();document.getElementById('pmain')?.scrollTo(0,0);
}
let wzRun=0;
function wzKmeny(){
  const box=document.getElementById('wzKmeny');const run=++wzRun;
  const pr=kulatina.filter(k=>k.stav==='prizma'), sk=kulatina.filter(k=>k.stav==='skladem');
  if(!pr.length&&!sk.length){box.innerHTML='<div class="pempty">Na skladě není žádná kulatina.</div>';return}
  const res=[];let i=0;const all=[...pr,...sk];
  const card=(k,P,best)=>`<button class="pcard log ${best?'best':''} ${k.stav==='prizma'?'pz':''}" onclick="wzVyber('${k.id}')">
      <div class="pk">${esc(k.ev)} ${k.stav==='prizma'?'<span class="ptag">prizma – dokončit</span>':best?'<span class="ptag g">doporučeno</span>':''}</div>
      <div class="pd">${DRUH[k.druh]} · ${fmt(+k.L)} m · ⌀ ${k.d0}/${k.dm}/${k.d1} cm</div>
      ${P?`<div class="pvy">${vyjdeTop(P)}</div><div class="pn"><b>${Math.round(P.vol/P.lm.V*100)} %</b> výtěžnost · ${n2(P.vol,2)} m³</div>`:'<div class="pd">nic z poptávky nevyjde</div>'}</button>`;
  const draw=()=>{if(run!==wzRun||!document.getElementById('wzKmeny'))return;
    const r=res.slice().sort((a,b)=>(b.k.stav==='prizma')-(a.k.stav==='prizma')||(b.P?b.P.vol/b.P.lm.V:0)-(a.P?a.P.vol/a.P.lm.V:0));
    const bestId=(r.find(x=>x.k.stav!=='prizma'&&x.P)||{}).k?.id;
    box.innerHTML=r.map(x=>card(x.k,x.P,x.k.id===bestId)).join('')+(i<all.length?`<div class="pempty">Počítám ${i}/${all.length}…</div>`:'');
    prac.wz.cache=Object.fromEntries(res.map(x=>[x.k.id,x.P]));};
  const step=()=>{if(run!==wzRun)return;const k=all[i++];if(!k)return;res.push({k,P:planFor(k)});draw();if(i<all.length)setTimeout(step,0)};
  setTimeout(step,0);
}
function wzVyber(id){const k=kulatina.find(x=>x.id===id);const P=(prac.wz.cache||{})[id]||planFor(k);if(!P)return toast('Z tohoto kmene nic z poptávky nevyjde.');
  Object.assign(prac.wz,{logId:id,P,act:null,t0:Date.now()});wzGo(3)}
function wzVypadlo(m,head){
  const wz=prac.wz,k=kulatina.find(x=>x.id===wz.logId);
  m.innerHTML=head+`<h2 class="ph2">${wz.davka?`Co vypadlo z dávky ${wz.davka.length} prizem (${wz.davka.map(d=>esc(d.k.ev)).join(', ')})?`:`Co z kmene ${esc(k.ev)} skutečně vypadlo?`}</h2>
    ${wz.davka?'':`<div class="pseg"><button class="${wz.mode==='hotove'?'on':''}" onclick="prac.wz.mode='hotove';pracDraw()">Hotové řezivo</button><button class="${wz.mode==='prizma'?'on':''}" onclick="prac.wz.mode='prizma';pracDraw()">Zůstalo jako prizma</button></div>`}
    ${wz.mode==='prizma'?`<div class="pempty" style="text-align:left">Kmen se uloží jako <b>prizma</b> (rozmítání později). Najdeš ho nahoře ve výběru kmene jako „prizma – dokončit“. U příkazů se odškrtne krok Prizmy.</div>
      <div class="pfoot"><button class="pbtn big" onclick="wzGo(3)">← Zpět na schéma</button><button class="pbtn big primary" onclick="wzUlozit()">Uložit jako prizma →</button></div>`
    :`<div class="pact">${wz.act.map((a,i)=>`<div class="parow ${a.n!==a.plan?'chg':''}"><div class="pk">${a.key}<small>${esc(a.cislo)}</small></div>
        <button class="pgr g${a.grade}" onclick="wzGrade(${i})" title="Klepni pro změnu jakosti">${ROM[a.grade]}</button>
        <div class="pstep"><button onclick="wzN(${i},-1)">−</button><b>${a.n}</b><button onclick="wzN(${i},1)">+</button></div><small class="pplan">plán ${a.plan}</small></div>`).join('')}</div>
      <div class="hint">Upravuj počty podle skutečnosti, klepnutím na jakost ji změníš (I → II → III).</div>
      <div class="pfoot"><button class="pbtn big" onclick="${wz.davka?'prac.wz={step:2};pracDraw()':'wzGo(3)'}">${wz.davka?'← Zpět':'← Zpět na schéma'}</button><button class="pbtn big primary" onclick="wzUlozit()">${wz.davka?'Zapsat dávku →':'Zapsat a další kmen →'}</button></div>`}`;
}
function wzN(i,d){const a=prac.wz.act[i];a.n=Math.max(0,a.n+d);pracDraw()}
function wzGrade(i){const a=prac.wz.act[i];a.grade=a.grade%3+1;pracDraw()}
function zapisKmen(k,P,act,ts,t0){
  let vol=0;
  act.forEach(a=>{if(!a.n)return;const w=wos.find(x=>x.id===a.woId);if(w){w.vyrezano=w.vyrezano||{};w.vyrezano[a.key]=(w.vyrezano[a.key]||0)+a.n}
    pohyby.push({ts,key:a.key,grade:a.grade,woId:a.woId,n:a.n,kmen:k.id});vol+=a.l.t*a.l.w*a.l.L*a.n/1e9});
  k.stav='rozrezano';k.rezano=ts;delete k.prizmy;
  const b=P.bil||bilance(P),bil={...b,rezivo:vol,odrezky:Math.max(0,P.lm.V-vol-b.piliny)};
  const l=pilaLog();l.push({ts,...(P.kmen||logToKmen(k)),ev:k.ev,V:P.lm.V,vol,bil,kdo:ja().jmeno,pruchody:P.pruchody||0,casMin:t0?Math.round((ts-t0)/6e4):null,pas:aktPas()});setPilaLog(l);
  return vol;
}
const actZ=P=>{const a={};P.segs.forEach(sg=>sg.pl.forEach(p=>p.items.forEach(it=>{const k=it.line.woId+'|'+it.line.key+'|'+p.grade;(a[k]=a[k]||{woId:it.line.woId,key:it.line.key,cislo:it.line.cislo,grade:p.grade,plan:0,n:0,l:it.line});a[k].plan+=it.n;a[k].n+=it.n})));return Object.values(a)};
/* rozměry prizmy každého výřezu (pro shlukování: prizmy stejné výšky jdou vedle sebe na lože a řežou se najednou) */
const prizmyZ=P=>P.segs.map(s=>{const m=s.pl.filter(p=>!p.bok);if(!m.length)return null;
  return {H:Math.round(Math.max(...m.map(p=>p.y1))-Math.min(...m.map(p=>p.y0))),W:Math.round(Math.max(...m.map(p=>p.x1))-Math.min(...m.map(p=>p.x0))),S:Math.round(s.b-s.a),
    ts:[...new Set(m.map(p=>Math.round(p.y1-p.y0)))].sort((a,b)=>a-b)}}).filter(Boolean);
function wzUlozit(){
  const wz=prac.wz,P=wz.P,k=kulatina.find(x=>x.id===wz.logId),ts=Date.now();
  if(wz.davka){ // dávka shluknutých prizem: skutečné počty se rozdělí na kmeny podle plánu
    let vol=0;wz.davka.forEach(d=>{const act=d.act.map(a=>{const tot=wz.act.find(x=>x._k===a._k);const plan=tot?tot.plan:0;
      return {...a,n:plan?Math.round(a.plan*(tot.n/plan)):a.plan,grade:tot?tot.grade:a.grade}});vol+=zapisKmen(d.k,d.P,act,ts,wz.t0?wz.t0+(ts-wz.t0)*(1-1/wz.davka.length):null)});
    saveWO();saveMov();saveKul();toast(`Dávka ${wz.davka.length} prizem zapsána · ${n2(vol,2)} m³ řeziva`);
  }else if(wz.mode==='prizma'){
    k.stav='prizma';k.prizmaTs=ts;k.prizmy=prizmyZ(P);saveKul();
    new Set(P.segs.flatMap(s=>s.pl.flatMap(p=>p.items.map(it=>it.line.woId)))).forEach(id=>{const w=wos.find(x=>x.id===id);if(w){w.st=w.st||{};w.st.prizmy=true}});saveWO();
    toast(`${k.ev} uložen jako prizma.`);
  }else{
    const vol=zapisKmen(k,P,wz.act,ts,wz.t0);saveWO();saveMov();saveKul();
    toast(`${k.ev} zapsán · ${n2(vol,2)} m³ řeziva (${Math.round(vol/P.lm.V*100)} %)`);
  }
  dopCache=null;prac.wz={step:2};pracDraw();
}
/* ---------- shlukování prizem (lze vypnout v Nastavení pily) ---------- */
function shluky(){
  /* prizmy jdou řezat spolu, když na sebe pasují násobky tloušťek desek: společné vodorovné řezy po (tloušťka + prořez).
     Bere se nejčastější tloušťka vrstvy v prizmě; výška se může lišit (vyšší prizma dá víc desek). */
  if(!+pilaOpt().shluk)return [];
  const g={};kulatina.filter(k=>k.stav==='prizma'&&k.prizmy&&k.prizmy.length).forEach(k=>{const p=k.prizmy[0];const t=(p.ts&&p.ts.length)?p.ts[0]:p.H;(g[t]=g[t]||[]).push({k,p})});
  return Object.entries(g).filter(([,a])=>a.length>=2).map(([t,a])=>({t:+t,items:a,S:Math.min(...a.map(x=>x.p.S)),W:a.reduce((s,x)=>s+x.p.W,0)}));
}
function shlukHtml(){const sh=shluky();if(!sh.length)return '';
  return `<h3 class="ph3">Shluk prizem – stejná tloušťka desek, zkrátit na stejnou délku a řezat najednou</h3><div class="pcards">${sh.map((s,i)=>`<button class="pcard log pz" onclick="wzDavka(${i})">
    <div class="pk">${s.items.length}× prizma, desky ${s.t} mm <span class="ptag">dávka</span></div><div class="pd">${s.items.map(x=>esc(x.k.ev)).join(', ')}</div>
    <div class="pd">zkrátit na ${fmt(s.S)} mm · na loži vedle sebe ${fmt(s.W)} mm</div></button>`).join('')}</div>`}
function wzDavka(i){
  const s=shluky()[i];if(!s)return;
  const davka=s.items.map(({k})=>{const P=planFor(k);return P?{k,P,act:actZ(P)}:null}).filter(Boolean);
  if(!davka.length)return toast('Pro tyto prizmy teď není poptávka.');
  const sum={};davka.forEach(d=>d.act.forEach(a=>{const key=a.woId+'|'+a.key+'|'+a.grade;a._k=key;(sum[key]=sum[key]||{...a,plan:0,n:0,_k:key});sum[key].plan+=a.plan;sum[key].n+=a.n}));
  prac.wz={step:4,mode:'hotove',davka,act:Object.values(sum),P:davka[0].P,logId:davka[0].k.id};prac.tab='prace';pracDraw();
}

/* ---------- ostatní obrazovky ---------- */
function pCoRezat(m){m.innerHTML=`<h2 class="ph2">Co řezat <small>podle termínu a priority</small></h2>${coRezatHtml()}`}
function pKmeny(m){
  const list=kulatina.filter(k=>k.stav==='skladem'||k.stav==='prizma').sort((a,b)=>(b.stav==='prizma')-(a.stav==='prizma')||String(a.ev).localeCompare(String(b.ev),'cs',{numeric:true}));
  m.innerHTML=`<h2 class="ph2">Kmeny na skladě <small>${list.length} ks · klepni pro plán řezu</small></h2>${list.length?`<div class="pcards logs">${list.map(k=>`<button class="pcard log ${k.stav==='prizma'?'pz':''}" onclick="prac.wz={step:2};wzVyber('${k.id}');prac.tab='prace';pracDraw()">
    <div class="pk">${esc(k.ev)} ${k.stav==='prizma'?'<span class="ptag">prizma</span>':''}</div><div class="pd">${DRUH[k.druh]} · ${(DR_KR||{})[k.dr]||''}</div>
    <div class="pd">${fmt(+k.L)} m · ⌀ ${k.d0}/${k.dm}/${k.d1} cm</div><div class="pn"><b>${n2(kulV(k),2)}</b> m³ bez kůry</div></button>`).join('')}</div>`:'<div class="pempty">Sklad kulatiny je prázdný.</div>'}`}
function pPlan(m){const wz=prac.wz;
  if(!wz||!wz.P){m.innerHTML='<h2 class="ph2">Plán řezu</h2><div class="pempty">Zatím není vybraný kmen. Klepni na Práce → Začít práci, nebo vyber kmen v záložce Kmeny.</div>';return}
  const k=kulatina.find(x=>x.id===wz.logId);m.innerHTML=`<h2 class="ph2">Plán řezu · ${esc(k.ev)}</h2>${schemaHtml(wz.P)}<div class="pfoot"><button class="pbtn big primary" onclick="prac.tab='prace';pracDraw()">Zpět k práci →</button></div>`}
function pPostup(m){
  const act=wos.filter(w=>!woHotovo(w)).sort(woSort);
  m.innerHTML=`<h2 class="ph2">Postup výrobních příkazů</h2>${act.length?`<div class="ppost">${act.map(w=>{const st=w.st||{},c=cutComplete(w),g=woStage(w);
    return `<div class="pprow"><div class="pk">${esc(w.nazev)}<small>${esc(w.cislo)} · ${g.label}</small><div class="bar"><i style="width:${g.pct}%"></i></div></div>
      <button class="ptg ${st.prizmy?'on':''}" onclick="setStage('${w.id}','prizmy');pracDraw()">${st.prizmy?'✓ ':''}Prizmy</button>
      <button class="ptg ${st.rozmitani||c?'on':''}" onclick="setStage('${w.id}','rozmitani');pracDraw()">${st.rozmitani||c?'✓ ':''}Rozmítání</button><b class="ppct">${g.pct} %</b></div>`}).join('')}</div>`:'<div class="pempty">Žádné otevřené příkazy.</div>'}`}
function pZapsane(m){const l=pilaLog().slice(-30).reverse();
  m.innerHTML=`<h2 class="ph2">Zapsané kmeny</h2>${l.length?`<table class="ptab"><thead><tr><th>Kdy</th><th>Kmen</th><th class="n">Kulatina</th><th class="n">Řezivo</th><th class="n">Výtěžnost</th><th>Kdo</th></tr></thead><tbody>${l.map(x=>`<tr><td>${fmtTs(x.ts)}</td><td><b>${esc(x.ev||'ruční')}</b> · ${x.L} m · ⌀ ${x.dm} cm</td><td class="n">${n2(x.V,3)} m³</td><td class="n">${n2(x.vol,3)} m³</td><td class="n"><b>${Math.round(x.vol/x.V*100)} %</b></td><td>${esc(x.kdo||'')}</td></tr>`).join('')}</tbody></table>`:'<div class="pempty">Zatím nic zapsaného.</div>'}`}
function pNast(m){const o=pilaOpt();
  const f=(k,n,st='1')=>`<label>${n}<input type="number" step="${st}" inputmode="decimal" data-po="${k}" value="${o[k]}"></label>`;
  m.innerHTML=`<h2 class="ph2">Nastavení pily</h2><div class="pnast">${f('kerfPas','Prořez pásu (mm)','0.5')}${f('kerfRoz','Prořez rozmítačky (mm)','0.5')}${f('trim','Přídavek na délku (mm)')}${f('poskozena','Poškozená vrstva u paleťáku (mm)')}${f('minSeg','Minimální délka výřezu (mm)')}
    <label>Způsob řezu<select data-po="pasovka"><option value="0" ${+o.pasovka?'':'selected'}>Desky v balíku</option><option value="1" ${+o.pasovka?'selected':''}>Prizma – mřížka</option></select></label>
    ${f('balik','Desek v balíku (ks)')}
    <label>Boční řezivo ze zbytků<select data-po="boky"><option value="1" ${+o.boky?'selected':''}>Ano</option><option value="0" ${+o.boky?'':'selected'}>Ne</option></select></label>
    <label>Shlukování prizem<select data-po="shluk"><option value="1" ${+o.shluk?'selected':''}>Zapnuto</option><option value="0" ${+o.shluk?'':'selected'}>Vypnuto</option></select></label>
    <label>Cíl plánu řezu<select data-po="cil"><option value="kc" ${o.cil!=='vytez'&&o.cil!=='nal'?'selected':''}>Nejvyšší přínos v Kč</option><option value="vytez" ${o.cil==='vytez'?'selected':''}>Maximální výtěžnost</option><option value="nal" ${o.cil==='nal'?'selected':''}>Přednost naléhavým</option></select></label></div>
    <div class="hint">Změny platí hned pro další plán řezu.</div>`;
  m.querySelectorAll('[data-po]').forEach(el=>el.addEventListener('change',()=>{const n=pilaOpt();n[el.dataset.po]=el.dataset.po==='cil'?el.value:+el.value;setPilaOpt(n);dopCache=null;toast('Uloženo')}));
}
