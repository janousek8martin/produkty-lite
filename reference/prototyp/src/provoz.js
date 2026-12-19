
/* ================= Náklady (fakturantka) a Výrobní data pily (jen admin) ================= */
const LS_NAK='palety-naklady-v1', LS_PAS='palety-pilove-pasy-v1';
let naklady=ldJ(LS_NAK,[]), pasy=ldJ(LS_PAS,[]);
const saveNak=()=>svJ(LS_NAK,naklady), savePas=()=>svJ(LS_PAS,pasy);
const NSK=[['kulatina','Kulatina'],['mzdy_pila','Mzdy – pila'],['mzdy_mont','Mzdy – montáž'],['energie','Energie'],['pasy','Pilové pásy a údržba pily'],['material','Hřebíky a materiál'],['doprava','Doprava a PHM'],['rezie','Ostatní režie']];
const nskN=k=>(NSK.find(x=>x[0]===k)||[,k])[1];
const PILA_SK=['mzdy_pila','energie','pasy']; // provoz pily
const aktPas=()=>{const p=pasy.filter(x=>!x.sundan).slice(-1)[0];return p?p.id:null};
const kcR=v=>Math.round(v).toLocaleString('cs-CZ')+' Kč';
const mesic=ts=>new Date(ts).toISOString().slice(0,7);
const mesN=s=>new Date(s+'-01T00:00:00').toLocaleDateString('cs-CZ',{month:'long',year:'numeric'});

/* ---------- Náklady ---------- */
let nakMes='';
function renderNaklady(){
  board.className='board vyroba';
  const tm=nakMes||new Date().toISOString().slice(0,7);
  const mes=[...new Set([tm,...naklady.map(n=>(n.datum||'').slice(0,7)),...pilaLog().map(x=>mesic(x.ts))])].filter(Boolean).sort().reverse();
  const vM=naklady.filter(n=>(n.datum||'').startsWith(tm)), sum=k=>vM.filter(n=>n.sk===k).reduce((a,n)=>a+n.castka,0);
  const logs=pilaLog().filter(x=>mesic(x.ts)===tm), m3=logs.reduce((a,x)=>a+(x.vol||0),0), hod=logs.reduce((a,x)=>a+(x.casMin||0),0)/60;
  const prov=PILA_SK.reduce((a,k)=>a+sum(k),0);
  const ukaz=[['Kulatina na m³ řeziva',m3?sum('kulatina')/m3:null,'Kč/m³'],['Provoz pily na m³ řeziva',m3?prov/m3:null,'Kč/m³'],['Provoz pily na hodinu řezání',hod?prov/hod:null,'Kč/h']];
  board.innerHTML=`<div class="vhead"><h2>Náklady</h2><span class="c">faktury a výdaje podle skupin · bez DPH</span><button class="primary" style="margin-left:auto" onclick="nakNovy()">+ Zapsat náklad</button></div>
    <div class="panel"><div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><label>Měsíc <select onchange="nakMes=this.value;renderNaklady()">${mes.map(x=>`<option value="${x}" ${x===tm?'selected':''}>${mesN(x)}</option>`).join('')}</select></label>
      <span class="hint" style="margin:0 0 0 auto">řeziva vyrobeno ${n2(m3,2)} m³${hod?` · řezání ${n2(hod,1)} h`:''}</span></div>
    <div class="nakg"><table class="xt"><thead><tr><th>Skupina</th><th class="n">Kč</th></tr></thead><tbody>${NSK.map(([k,n])=>`<tr><td>${n}</td><td class="n">${sum(k)?kcR(sum(k)):'—'}</td></tr>`).join('')}
      <tr class="sum"><td>Celkem</td><td class="n">${kcR(vM.reduce((a,n)=>a+n.castka,0))}</td></tr></tbody></table>
      <div><h4 class="ch4" style="margin-top:0">Dopočteno z výroby</h4>${ukaz.map(([n,v,j])=>`<div class="cbig" style="margin-bottom:8px"><small>${n}</small><b>${v==null?'—':Math.round(v).toLocaleString('cs-CZ')+' '+j}</b></div>`).join('')}
        ${hod&&prov?`<button onclick="nakDoPily(${Math.round(prov/hod)})">Použít ${Math.round(prov/hod).toLocaleString('cs-CZ')} Kč/h v nastavení pily</button>`:''}
        <div class="hint">Provoz pily = mzdy pila + energie + pásy a údržba. Hodiny řezání se berou z pracovního režimu pily (čas od výběru kmene po zápis).</div></div></div></div>
    <div class="panel">${vM.length?`<table><thead><tr><th>Datum</th><th>Dodavatel</th><th>Doklad</th><th>Skupina</th><th>Poznámka</th><th class="n">Kč bez DPH</th><th></th></tr></thead><tbody>${
      vM.slice().sort((a,b)=>b.datum.localeCompare(a.datum)).map(n=>`<tr><td>${dCz(n.datum)}</td><td>${esc(n.dodavatel||'')}</td><td>${esc(n.doklad||'')}</td><td>${nskN(n.sk)}</td><td>${esc(n.pozn||'')}</td><td class="n">${kcR(n.castka)}</td><td class="n"><button onclick="nakDel('${n.id}')">Smazat</button></td></tr>`).join('')}</tbody></table>`
      :'<div class="hint">V tomto měsíci zatím žádný náklad.</div>'}</div>`;
}
async function nakNovy(){
  const v=await dialog({title:'Zapsat náklad',fields:[{k:'datum',label:'Datum (RRRR-MM-DD)',value:dnesISO(),req:true},{k:'dodavatel',label:'Dodavatel'},{k:'doklad',label:'Číslo faktury / dokladu'},
    {k:'castka',label:'Částka bez DPH (Kč)',req:true},{k:'sk',label:'Skupina: '+NSK.map((x,i)=>`${i+1} ${x[1]}`).join(', '),value:'1',req:true},{k:'pozn',label:'Poznámka'}],ok:'Zapsat'});
  if(!v)return;const c=numCz(v.castka);if(!(c>0))return toast('Neplatná částka');const i=Math.max(1,Math.min(NSK.length,parseInt(v.sk)||1))-1;
  naklady.push({id:uid(),datum:v.datum,dodavatel:v.dodavatel||'',doklad:v.doklad||'',castka:c,sk:NSK[i][0],pozn:v.pozn||'',ts:Date.now(),kdo:ja().jmeno});saveNak();nakMes=v.datum.slice(0,7);renderNaklady()}
async function nakDel(id){const ok=await dialog({title:'Smazat náklad?',ok:'Smazat',danger:true});if(!ok)return;naklady=naklady.filter(n=>n.id!==id);saveNak();renderNaklady()}
function nakDoPily(v){const o=pilaOpt();o.kcHod=v;setPilaOpt(o);dopCache=null;toast(`Provoz pily nastaven na ${v} Kč/h`)}

/* ---------- Výrobní data (admin) ---------- */
function renderVyrdata(){
  board.className='board vyroba';
  const l=pilaLog(), s=x=>l.reduce((a,y)=>a+(+y[x]||0),0);
  const sCas=l.filter(x=>x.casMin>0), m3t=sCas.reduce((a,x)=>a+(x.vol||0),0), hod=sCas.reduce((a,x)=>a+x.casMin,0)/60, prt=sCas.reduce((a,x)=>a+(x.pruchody||0),0);
  const secPr=prt?hod*3600/prt:null;
  const pasSt=p=>{const r=l.filter(x=>x.pas===p.id);return {n:r.length,m3:r.reduce((a,x)=>a+(x.vol||0),0),pr:r.reduce((a,x)=>a+(x.pruchody||0),0),h:r.reduce((a,x)=>a+(x.casMin||0),0)/60}};
  board.innerHTML=`<div class="vhead"><h2>Výrobní data pily</h2><span class="c">vidí jen administrátor</span></div>
    <div class="stats"><div class="stat"><small>Zapsaných kmenů</small><b>${l.length}</b></div><div class="stat"><small>Řeziva celkem</small><b>${n2(s('vol'),2)} m³</b></div>
      <div class="stat"><small>Průměrná výtěžnost</small><b>${s('V')?Math.round(s('vol')/s('V')*100):0} %</b></div>
      <div class="stat"><small>Naměřený výkon</small><b>${hod?n2(m3t/hod,2)+' m³/h':'—'}</b></div>
      <div class="stat"><small>Průměrný čas průjezdu</small><b>${secPr?Math.round(secPr)+' s':'—'}</b>${secPr?`<button style="margin-top:6px" onclick="vdDoPily(${Math.round(secPr)})">Použít v plánu řezu</button>`:''}</div></div>
    <div class="panel"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0">Pilové pásy</h3><button class="primary" style="margin-left:auto" onclick="pasNovy()">+ Nasadit nový pás</button></div>
      ${pasy.length?`<table style="margin-top:8px"><thead><tr><th>Pás</th><th>Nasazen</th><th>Sundán</th><th class="n">Kmenů</th><th class="n">Řeziva</th><th class="n">Průjezdů (odhad)</th><th class="n">Hodin řezu</th><th>Poznámka</th></tr></thead><tbody>${
        pasy.slice().reverse().map(p=>{const x=pasSt(p);return `<tr><td><b>${esc(p.cislo)}</b>${p.sundan?'':' <span class="pill st-Platná">na pile</span>'}</td><td>${fmtTs(p.nasazen)}</td><td>${p.sundan?fmtTs(p.sundan):'—'}</td><td class="n">${x.n}</td><td class="n">${n2(x.m3,2)} m³</td><td class="n">${x.pr}</td><td class="n">${n2(x.h,1)}</td><td>${esc(p.pozn||'')}</td></tr>`}).join('')}</tbody></table>`
      :'<div class="hint">Zatím žádný pás. Při výměně klikni na „Nasadit nový pás“ – od té chvíle se mu počítají kmeny, m³, průjezdy a hodiny.</div>'}</div>
    <div class="panel"><h3 style="margin-top:0">Zapsané kmeny</h3>${l.length?`<table><thead><tr><th>Kdy</th><th>Kmen</th><th>Pilař</th><th class="n">Kulatina</th><th class="n">Řezivo</th><th class="n">Výtěžnost</th><th class="n">Průjezdů (odhad)</th><th class="n">Čas</th><th>Pás</th></tr></thead><tbody>${
      l.slice().reverse().slice(0,200).map(x=>`<tr><td>${fmtTs(x.ts)}</td><td><b>${esc(x.ev||'ruční')}</b> · ${x.L} m · ⌀ ${x.dm} cm</td><td>${esc(x.kdo||'')}</td><td class="n">${n2(x.V,3)}</td><td class="n">${n2(x.vol,3)}</td><td class="n">${x.V?Math.round(x.vol/x.V*100):0} %</td><td class="n">${x.pruchody||'—'}</td><td class="n">${x.casMin!=null?x.casMin+' min':'—'}</td><td>${esc((pasy.find(p=>p.id===x.pas)||{}).cislo||'')}</td></tr>`).join('')}</tbody></table>`:'<div class="hint">Zatím nic.</div>'}
      <div class="hint">Čas se měří v pracovním režimu pily od výběru kmene po zápis. Průjezdy jsou odhad z plánu řezu. Z těchto dat se časem spočítá skutečný výkon pily a životnost pásu.</div></div>`;
}
async function pasNovy(){const v=await dialog({title:'Nasadit nový pilový pás',fields:[{k:'c',label:'Číslo / označení pásu',req:true},{k:'p',label:'Poznámka (typ, ostření…)'}],ok:'Nasadit'});
  if(!v)return;pasy.forEach(p=>{if(!p.sundan)p.sundan=Date.now()});pasy.push({id:uid(),cislo:v.c,pozn:v.p||'',nasazen:Date.now()});savePas();renderVyrdata()}
function vdDoPily(s){const o=pilaOpt();o.casPruj=s;setPilaOpt(o);dopCache=null;toast(`Čas průjezdu nastaven na ${s} s`)}
