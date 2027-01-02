"use strict";

/* ================= Výrobní plán – sestavení šablony z karty ================= */
const LS_JIG='palety-pripravek';
function jigOpt(){try{return Object.assign({roztec:50,profil:40,tol:1},JSON.parse(localStorage.getItem(LS_JIG)||'{}'))}catch(e){return {roztec:50,profil:40,tol:1}}}
function setJigOpt(o){try{localStorage.setItem(LS_JIG,JSON.stringify(o))}catch(e){}}
const KROKY_ALL=[...KROKY,{typ:'*',t:'Kontrola',txt:'Zkontroluj šablonu podle seznamu a polož zkušební kus.'}];
const SIPKA={'-1,-1':'↖','1,-1':'↗','1,1':'↘','-1,1':'↙'};
let PJ=null, pKrok=0;

function openPlan(id){
  cur=cards.find(c=>c.id===id);
  if(!cur){closeDetail();return}
  if(missing(cur.p).length){toast('Nejdřív doplň v kartě všechny rozměry.');location.hash='karta-'+id;return}
  detail.hidden=false;document.body.style.overflow='hidden';
  const o=jigOpt();
  detail.innerHTML=`
  <div class="dhead">
    <button data-klik="jdi" data-a="karta-${cur.id}">← Karta</button>
    <div class="title"><b>Výrobní plán šablony</b><span class="code">${esc(cur.nazev||'Bez názvu')} · ${esc(cur.kod||'')}</span>${cur.p.ispm?'<span class="ispm">ISPM 15 – tepelná úprava</span>':''}</div>
    <div class="ctrl">
      <label>Rozteč mříže (mm)<input id="jR" type="number" min="10" step="5" value="${o.roztec}"></label>
      <label>Profil jeklu (mm)<input id="jP" type="number" min="10" step="5" value="${o.profil}"></label>
      <label>Tolerance (mm)<input id="jT" type="number" min="0" step="0.5" value="${o.tol}"></label>
    </div>
    <label class="chk" style="margin:0"><input type="checkbox" id="jTit"${ldJ('produkty-lite-titul',false)?' checked':''}> Titulní strana</label>
    <button class="primary" data-klik="printPlan">Tisk plánu</button>
  </div>
  <div class="plan">
    <section>
      <div class="steps" id="pSteps"></div>
      <div class="panel"><div class="stepinfo" id="pInfo"></div><div class="diag" id="pDiag"></div></div>
    </section>
    <aside class="side">
      <div class="panel"><h3 id="pTabT"></h3><div id="pTab"></div></div>
      <div id="pChecks"></div>
      <div class="panel"><h3>Díly přípravku pro tento produkt</h3><div id="pBom"></div></div>
      <div class="panel"><h3>Výroba kusu v hotové šabloně</h3><ol class="seq" id="pSeq"></ol></div>
    </aside>
  </div>`;
  ['jR','jP','jT'].forEach(i=>detail.querySelector('#'+i).addEventListener('input',()=>{
    const n={roztec:+detail.querySelector('#jR').value,profil:+detail.querySelector('#jP').value,tol:+detail.querySelector('#jT').value};
    if(!(n.roztec>=10)||!(n.profil>=10)||!(n.tol>=0))return;
    setJigOpt(n);calcPlan();
  }));
  detail.querySelector('#jTit').onchange=e=>svJ('produkty-lite-titul',e.target.checked);
  pKrok=0;calcPlan();
}
function calcPlan(){PJ=planJig(cur.p,jigOpt());PJ.opt=jigOpt();renderPlan()}
function pozn(pt){
  const a=[];
  if(pt.typ==='O')a.push(pt.strana);
  if(pt.typ==='K')a.push(`roh ${SIPKA[pt.roh.join(',')]}`);
  if(pt.typ==='D')a.push(`šířka ${fmt(pt.sirka)} mm`+(Math.abs(pt.offY)>0?`, díra mimo střed ${pt.offY>0?'+':''}${fmt(pt.offY)} mm`:''));
  const sh=[pt.sx?`${pt.sx} mm (X)`:'',pt.sy?`${pt.sy} mm (Y)`:''].filter(Boolean);
  if(sh.length)a.push(`<b class="shim">podložka ${sh.join(' + ')}</b>`);
  if(pt.fail)a.push('<span class="err">nevejde se do žádného uzlu</span>');
  return a.join(' · ');
}
function tableFor(list){
  return `<table><thead><tr><th>Uzel</th><th>Díl</th><th>Poznámka</th></tr></thead><tbody>${
    list.slice().sort((a,b)=>a.rj-b.rj||a.ci-b.ci).map(pt=>`<tr class="${pt.fail?'bad':''}"><td class="u">${pt.uzel}</td><td><span class="sw" style="background:${TYP[pt.typ].barva}"></span>${pt.id}</td><td>${pozn(pt)}</td></tr>`).join('')
  }</tbody></table>`;
}
function planBom(){
  const g=PJ.g, n=t=>PJ.parts.filter(p=>p.typ===t);
  const dW={};n('D').forEach(p=>{const k=`${fmt(p.sirka)} mm`+(p.offY?` (díra ${p.offY>0?'+':''}${fmt(p.offY)})`:'');dW[k]=(dW[k]||0)+1});
  const sh={};PJ.parts.forEach(p=>[p.sx,p.sy].forEach(v=>{if(v)sh[v]=(sh[v]||0)+1}));
  const stack=g.z4-g.z1;
  return `<table><tbody>
    <tr><td><span class="sw" style="background:${TYP.O.barva}"></span>Obrysová opěra</td><td class="n">${n('O').length} ks</td><td>univerzální · výška ≈ ${fmt(stack)} mm</td></tr>
    <tr><td><span class="sw" style="background:${TYP.K.barva}"></span>Rohový jekl (L)</td><td class="n">${n('K').length} ks</td><td>univerzální · výška max ${fmt(g.z2-g.z1)} mm</td></tr>
    ${Object.entries(dW).map(([w,c])=>`<tr><td><span class="sw" style="background:${TYP.D.barva}"></span>Distanční kostka ${w}</td><td class="n">${c} ks</td><td>na míru · výška ${fmt(g.z3-g.z1)}–${fmt(stack)} mm</td></tr>`).join('')}
    ${Object.keys(sh).length?`<tr><td><span class="sw" style="background:#9aa3ad"></span>Podložky</td><td colspan="2">${Object.entries(sh).sort((a,b)=>+a[0]-+b[0]).map(([t,c])=>`${t} mm × ${c}`).join(', ')}</td></tr>`:''}
  </tbody></table>`;
}
function planChecks(){
  const fail=PJ.parts.filter(p=>p.fail), shim=PJ.parts.filter(p=>p.sx||p.sy);
  let h='';
  if(PJ.kolize.length)h+=`<div class="warn">⚠ Dva díly na stejném uzlu: ${PJ.kolize.map(([u,a])=>`${u} (${a.join(', ')})`).join('; ')}</div>`;
  if(fail.length)h+=`<div class="warn">⚠ ${fail.length} dílů se nevejde do žádného uzlu – uprav rozteč nebo produkt.</div>`;
  if(!PJ.kolize.length&&!fail.length)h+=`<div class="good">✔ Všech ${PJ.parts.length} dílů má svůj uzel.${shim.length?` ${shim.length} z nich potřebuje podložku.`:' Žádné podložky nejsou potřeba.'}</div>`;
  return h;
}
function checklist(){
  const g=PJ.g;
  return `<ul class="check">
    <li>☐ Počet dílů: ${['O','K','D'].map(t=>`${PJ.parts.filter(p=>p.typ===t).length}× ${TYP[t].nazev.toLowerCase()}`).join(', ')}.</li>
    <li>☐ Vnitřní rozměr mezi obrysovými opěrami: <b>${fmt(g.L)} × ${fmt(g.W)} mm</b>.</li>
    <li>☐ Úhlopříčky obrysu stejné: <b>${fmt(Math.hypot(g.L,g.W))} mm</b> (rozdíl max 2 mm).</li>
    <li>☐ Mezery mezi vrchními deskami: <b>${fmt(g.gap)} mm</b>.</li>
    ${cur.p.ispm?'<li>☐ <b>ISPM 15:</b> dřevo je tepelně upravené.</li>':''}
    <li>☐ Zkušební kus: ${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm odpovídá kartě ${esc(cur.kod||'')} Rev ${cur.rev}.</li>
  </ul>`;
}
function seqHtml(){
  const g=PJ.g;
  return [`Vlož ${g.n*g.k} kostek mezi rohové jekly.`,
    `Polož ${g.k} svlaky přes kostky (opírají se o obrysové opěry na bocích).`,
    `Polož ${g.m} vrchních desek mezi distanční kostky (pořadí ${[...g.vzor].map(c=>c==='U'?'Ú':'Š').join('-')}).`,
    'Přibij vrch podle karty produktu (počty hřebíků na kartě).',
    'Vyjmi, otoč a přibij spodní desky.',
    ...(cur.p.ispm?['Tepelná úprava ISPM 15.']:[])].map(x=>`<li>${x}</li>`).join('');
}
function renderPlan(){
  const q=s=>detail.querySelector(s);
  q('#pSteps').innerHTML=KROKY_ALL.map((k,i)=>`<button class="${i===pKrok?'on':''}" data-k="${i}"><span class="n">${i+1}</span>${k.t}</button>`).join('');
  q('#pSteps').querySelectorAll('button').forEach(b=>b.onclick=()=>{pKrok=+b.dataset.k;renderPlan()});
  const K=KROKY_ALL[pKrok], last=pKrok===KROKY.length;
  const list=last?PJ.parts:PJ.parts.filter(p=>p.typ===K.typ);
  q('#pInfo').innerHTML=`<b>Krok ${pKrok+1}: ${K.t}</b> – ${K.txt}${last?'':` <span style="color:var(--muted)">(${list.length} ks)</span>`}`;
  q('#pDiag').innerHTML=last?jigSvg(PJ,99,{all:true}):jigSvg(PJ,pKrok);
  q('#pTabT').textContent=last?'Kontrolní seznam':'Díly v tomto kroku – po řadách';
  q('#pTab').innerHTML=last?checklist():tableFor(list);
  q('#pChecks').innerHTML=planChecks();
  q('#pBom').innerHTML=planBom();
  q('#pSeq').innerHTML=seqHtml();
}
function printPlan(){
  const head=`${esc(cur.nazev||'Paleta')} · ${esc(cur.kod||'')} · verze ${cur.rev}${cur.p.ispm?' <span class="ispm">ISPM 15 – tepelná úprava</span>':''}`;
  const draft='';
  const opt=`mříž ${PJ.r} mm, profil ${fmt(2*PJ.h)} mm`;
  const pages=KROKY.map((K,i)=>{
    const list=PJ.parts.filter(p=>p.typ===K.typ);
    return `<div class="pp"><h2>${head} – šablona · Krok ${i+1}: ${K.t} (${list.length} ks) <small>${opt}</small></h2>${draft}<div>${jigSvg(PJ,i)}</div><div><p>${K.txt}</p>${tableFor(list)}</div></div>`;
  });
  pages.push(`<div class="pp"><h2>${head} – šablona · Kontrola a díly <small>${opt}</small></h2>${draft}<div>${jigSvg(PJ,99,{all:true})}</div><div>${planChecks()}${checklist()}<h3>Díly přípravku</h3>${planBom()}</div></div>`);
  if(detail.querySelector('#jTit').checked)pages.unshift(titulniStrana(cur));
  document.getElementById('print').innerHTML=pages.join('');
  setTimeout(()=>window.print(),50);
}
