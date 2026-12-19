
/* ================= Ceník: skupiny řeziva (Kč/m³) → cena dřeva v produktu; jen výsledky, bez práce a bez přirážky =================
   Karta produktu nese: skupinu řeziva (z ní cena Kč/m³, lze přepsat na kartě) a z jaké kulatiny se smí řezat.
   Výrobní příkaz si při zadání uloží kopii (skupina, Kč/m³, kulatina), aby pozdější změna ceníku neměnila staré zakázky. */
const LS_CEN='palety-cenik-v2';
const CEN_DEF={skupiny:[{id:'stavebni',n:'Stavební řezivo',kc:10000},{id:'paletove',n:'Paletové řezivo',kc:6000},{id:'fosny',n:'Fošny',kc:8000}],hrebik:0.1,frez:10};
let cenik=(()=>{const c=ldJ(LS_CEN,null);return c&&Array.isArray(c.skupiny)?{...CEN_DEF,...c}:clone(CEN_DEF)})();
const saveCen=()=>svJ(LS_CEN,cenik);
const vidiCeny=()=>{const u=ja();return !!(u.admin||u.ceny)};
const KUL={stavebni:'jen stavební kulatina',paletak:'jen paleťák',any:'libovolná kulatina'};
const katSk=kat=>({paleta:'paletove',paletove:'paletove',fosny:'fosny',ostatni:'paletove'}[kat]||'stavebni');
const katKul=kat=>(kat==='paleta'||kat==='paletove'||kat==='ostatni')?'any':'stavebni';
const skupina=id=>cenik.skupiny.find(s=>s.id===id)||cenik.skupiny[0];
/* materiálové údaje karty (doplní výchozí podle kategorie) */
function material(c){const p=c.p||{},kat=c.kat||'paleta',sk=skupina(p.cenSk||katSk(kat));
  return {sk,kcM3:p.cenaM3>0?+p.cenaM3:sk.kc,vlastni:p.cenaM3>0,kul:p.kulatina||katKul(kat)}}
function cenaKarty(c){
  if(!c||missing(c.p).length)return null;
  const e=eff(c.p),g=geom(e),mt=material(c);
  const m3=g.rez?g.H*g.W*g.L/1e9:kusovnik(e,g).reduce((a,r)=>a+r.d*r.s*r.t*r.ks,0)/1e9;
  const hreb=g.rez?0:hrebiky(e,g).reduce((a,h)=>a+h.ks,0);
  const drevo=m3*mt.kcM3, hr=hreb*cenik.hrebik, fr=!g.rez&&g.fz?(+cenik.frez||0):0;
  return {rez:g.rez,m3,drevo,hreb:hr,frez:fr,celkem:drevo+hr+fr,mt};
}
const kcF=v=>n2(v,v<100?2:0)+' Kč';
function cenaHtml(c){
  if(!vidiCeny())return '';const x=cenaKarty(c);if(!x)return '';
  return `<section class="panel cena"><h3>Cena materiálu <small>bez DPH · bez práce a přirážky · vidí admin a obchod</small></h3>
    <div class="cgrid">${x.rez?'':`<div class="cbig"><small>Dřevo</small><b>${kcF(x.drevo)}</b></div><div class="cbig"><small>Hřebíky</small><b>${kcF(x.hreb)}</b></div>${x.frez?`<div class="cbig"><small>Frézování</small><b>${kcF(x.frez)}</b></div>`:''}`}
      <div class="cbig tot"><small>${x.rez?'Cena kusu':'Celkem'}</small><b>${kcF(x.celkem)}</b><span>/ ks</span></div></div></section>`;
}
function cenikHtml(){
  return `<div class="panel"><h3 style="margin-top:0">Ceník řeziva <small style="font-weight:400;color:var(--muted)">bez DPH · z toho se počítá cena dřeva na kartách</small></h3>
    <table class="perm cent"><thead><tr><th>Skupina řeziva</th><th class="n">Kč/m³</th><th class="n">Karet</th><th></th></tr></thead><tbody>
    ${cenik.skupiny.map((s,i)=>{const n=cards.filter(c=>!c.nova&&material(c).sk.id===s.id).length;
      return `<tr><td><input data-sk="${i}" data-f="n" value="${esc(s.n)}"></td><td class="n"><input type="number" step="100" data-sk="${i}" data-f="kc" value="${s.kc}" style="width:110px;text-align:right"></td><td class="n">${n}</td>
      <td class="n">${n?'':`<button onclick="skDel(${i})">Smazat</button>`}</td></tr>`}).join('')}</tbody></table>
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
function skDel(i){cenik.skupiny.splice(i,1);saveCen();renderMain()}
/* pole na kartě (úprava) */
function materialPole(){
  return `<label class="full">Skupina řeziva (cena)<select data-k="p.cenSk">${cenik.skupiny.map(s=>`<option value="${s.id}">${esc(s.n)}${vidiCeny()?` – ${s.kc.toLocaleString('cs-CZ')} Kč/m³`:''}</option>`).join('')}</select></label>
    <label class="full">Z jaké kulatiny<select data-k="p.kulatina">${Object.entries(KUL).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>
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
    const head=['Kód','Název','Kategorie','Rozměr (mm)','Objem dřeva (m³)','Jakost','Skupina řeziva','Kulatina'].concat(ceny?['Dřevo (Kč)','Hřebíky (Kč)','Frézování (Kč)','Celkem (Kč)']:[]);
    const rows=filtered(cards).filter(c=>!c.nova).map(c=>{const ok=!missing(c.p).length,g=ok?geom(eff(c.p)):null,x=ok?cenaKarty(c):null,mt=material(c);
      const rozm=!g?'':g.rez?`${g.H}×${g.W}×${g.L}`:`${g.L}×${g.W}×${g.H}`;
      return [c.kod,c.nazev,katName(c.kat||'paleta'),rozm,x?x.m3.toFixed(4).replace('.',','):'',JAKOST[c.p.jakost||2].n,mt.sk.n,KUL[mt.kul]].concat(ceny?[x?x.drevo.toFixed(2).replace('.',','):'',x?x.hreb.toFixed(2).replace('.',','):'',x?x.frez.toFixed(2).replace('.',','):'',x?x.celkem.toFixed(2).replace('.',','):'']:[])});
    const csv='﻿'+[head,...rows].map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n');
    const b=new Blob([csv],{type:'text/csv'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download=`produkty${ceny?'-s-cenami':''}-${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);m.remove();toast('Export připraven');});
}
