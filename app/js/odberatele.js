"use strict";
/* Odběratelé: kdo co bere a za kolik. Interní údaj: jde jen do zálohy (zašifrované), nikdy do tisku ani CSV. */
const LS_ODB='produkty-lite-odberatele';
const odbNacti=()=>{const a=ldJ(LS_ODB,[]);return Array.isArray(a)?a:[]};
const odbUloz=a=>svJ(LS_ODB,a);
/* import: podle id, novější záznam vyhrává */
function odbSlouc(nove){
  if(!Array.isArray(nove))return;
  const a=odbNacti();
  nove.forEach(o=>{
    if(!o||typeof o.id!=='string'||!Array.isArray(o.polozky))return;
    const i=a.findIndex(x=>x.id===o.id);
    if(i<0)a.push(o);else if((o.upraveno||0)>(a[i].upraveno||0))a[i]=o;
  });
  odbUloz(a);
}
const odbProKartu=id=>odbNacti().flatMap(o=>o.polozky.filter(p=>p.karta===id).map(p=>({nazev:o.nazev,cena:p.cena})));
function odbZmen(id,fn){const a=odbNacti(),o=a.find(x=>x.id===id);if(!o)return;fn(o,a);o.upraveno=Date.now();odbUloz(a)}

function odberateleHtml(){
  const a=odbNacti().slice().sort((x,y)=>x.nazev.localeCompare(y.nazev,'cs'));
  const karty=cards.filter(c=>!c.nova).slice().sort((x,y)=>(x.nazev||'').localeCompare(y.nazev||'','cs',{numeric:true}));
  const radek=(o,p,i)=>{const c=cards.find(k=>k.id===p.karta), m=c&&cenaKc(c);
    return `<tr><td><select data-o="${o.id}" data-i="${i}" data-f="karta">${c?'':'<option value="">– vyber výrobek –</option>'}${karty.map(k=>`<option value="${k.id}"${k.id===p.karta?' selected':''}>${esc(k.nazev||'Bez názvu')}</option>`).join('')}</select><small>${m?'materiál '+kcF(m.celkem):''}</small></td>
      <td class="n"><input type="number" inputmode="decimal" step="0.01" min="0" data-o="${o.id}" data-i="${i}" data-f="cena" value="${p.cena??''}"></td>
      <td class="n"><button data-smaz="${o.id}" data-i="${i}" title="Odebrat výrobek">×</button></td></tr>`};
  return `<div class="odbpanel"><button class="primary" id="odbNovy">+ Přidat odběratele</button>
    ${a.map(o=>`<section class="panel"><div class="odbhlava"><input data-o="${o.id}" data-f="nazev" value="${esc(o.nazev)}"><button class="danger" data-zrus="${o.id}">Smazat</button></div>
      <table class="perm cent">${o.polozky.length?'<thead><tr><th>Výrobek</th><th class="n">Kč/ks bez DPH</th><th></th></tr></thead>':''}<tbody>${o.polozky.map((p,i)=>radek(o,p,i)).join('')}</tbody></table>
      <button data-pridej="${o.id}">+ Výrobek</button></section>`).join('')}</div>`;
}
function odberateleBind(root){
  root.querySelector('#odbNovy').onclick=async()=>{
    const v=await dialog({title:'Nový odběratel',fields:[{k:'n',label:'Název',req:true}],ok:'Přidat'});if(!v)return;
    odbUloz(odbNacti().concat({id:uid(),nazev:v.n,upraveno:Date.now(),polozky:[]}));renderMain();
  };
  root.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{
    odbZmen(el.dataset.o,o=>{
      if(el.dataset.f==='nazev'){o.nazev=el.value.trim()||o.nazev;return}
      const p=o.polozky[+el.dataset.i];
      if(el.dataset.f==='karta'){p.karta=el.value;return}
      const pred=p.cena??null, n=numCz(el.value);p.cena=n>=0?n:null;
      const c=cards.find(k=>k.id===p.karta);
      statCena(`${o.nazev}: ${c?c.nazev:'výrobek'}`,pred,p.cena);
    });
    renderMain();
  });
  root.querySelectorAll('[data-pridej]').forEach(b=>b.onclick=()=>{odbZmen(b.dataset.pridej,o=>o.polozky.push({karta:'',cena:null}));renderMain()});
  root.querySelectorAll('[data-smaz]').forEach(b=>b.onclick=()=>{odbZmen(b.dataset.smaz,o=>o.polozky.splice(+b.dataset.i,1));renderMain()});
  root.querySelectorAll('[data-zrus]').forEach(b=>b.onclick=async()=>{
    if(!await dialog({title:'Smazat odběratele?',ok:'Smazat',danger:true}))return;
    odbUloz(odbNacti().filter(o=>o.id!==b.dataset.zrus));renderMain();
  });
}
/* panel v náhledu karty */
function odbKartaHtml(c){
  const a=odbProKartu(c.id);
  return a.length?`<section class="panel"><h3>Odebírají</h3><table><tbody>${a.map(x=>`<tr><td>${esc(x.nazev)}</td><td class="n">${x.cena===null||x.cena===undefined?'—':kcF(x.cena)+' / ks'}</td></tr>`).join('')}</tbody></table></section>`:'';
}
