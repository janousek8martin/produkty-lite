/* ================= Odběratelé produktu – interní lišta na kartě =================
   Jen pro interní použití: nevstupuje do exportu produktů (CSV) ani do tisku karty.
   Uloženo zvlášť od karty (duplikace karty ani historie verzí odběratele nepřenáší).
   Vidí admin a uživatelé s právem „Odběratelé“. */
const LS_ODB='palety-odberatele-v1';
let odbKarty=ldJ(LS_ODB,{})||{};
const saveOdb=()=>svJ(LS_ODB,odbKarty);
const vidiOdb=()=>{const u=ja();return !!(u.admin||u.odb)};
function odbStrip(c){
  if(!vidiOdb()||!c||c.nova)return '';
  const l=odbKarty[c.id]||[];
  const item=n=>`<span class="odbi">${esc(n)}</span>`;
  const run=l.length?`<div class="odbrun" style="animation-duration:${Math.max(12,l.length*5)}s">${l.map(item).join('')}${l.map(item).join('')}</div>`
    :'<span class="odbe">Zatím nikdo nezapsaný</span>';
  return `<div class="odbs" title="Interní – nevidí se v exportu ani v tisku"><span class="odbl">Berou ${l.length?`(${l.length})`:''}</span>
    <div class="odbt">${run}</div><button class="odbb" onclick="odbUprav()">Upravit</button></div>`;
}
async function odbUprav(){
  if(!vidiOdb()||!cur)return;
  const zn=[...new Set([...Object.values(odbKarty).flat(),...(typeof dodaci!=='undefined'?dodaci.map(d=>d.odb&&d.odb.nazev).filter(Boolean):[])])];
  const v=await dialog({title:'Kdo bere – '+(cur.nazev||'produkt'),text:'Jedna firma na řádek. Interní údaj – nejde do exportu ani do tisku.'+(zn.length?`<br><small style="color:var(--muted)">Známé firmy: ${zn.slice(0,12).map(esc).join(', ')}</small>`:''),
    fields:[{k:'l',label:'Odběratelé',area:true,value:(odbKarty[cur.id]||[]).join('\n')}],ok:'Uložit'});
  if(!v)return;
  const l=[...new Set(v.l.split(/\n|;/).map(s=>s.trim()).filter(Boolean))];
  if(l.length)odbKarty[cur.id]=l;else delete odbKarty[cur.id];
  saveOdb();openView();toast('Odběratelé uloženi')
}
