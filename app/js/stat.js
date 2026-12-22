"use strict";
/* Statistiky používání: jen počty a časy po dnech, uložené pouze v tomto prohlížeči.
   Nikam se neodesílají; ven se dostanou jen tlačítkem „Uložit do souboru“.
   Neukládá se psaný text, názvy a kódy karet, ceny ani zákazníci.
   Měří se až po potvrzení oznámení (souhlas===true) a jde to vypnout. */
const STAT_KLIC='produkty-lite-stat', STAT_DNY=180, STAT_TIK=5, STAT_NECINNOST=60000;

const statPrazdne=()=>({format:'produkty-lite-stat',verze:1,souhlas:null,od:null,dny:{}});
const statDenKlic=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/* hlášky se ukládají bez čísel a bez textu v uvozovkách, aby v nich nebyly údaje z karet */
const statAnon=t=>String(t).replace(/[„"'][^“"']*[“"']/g,'„…“').replace(/\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)?/g,'#').slice(0,160);

/* skupina: 'obrazovky' | 'akce' | 'upravy' | 'hlasky'; obrazovky mají počet otevření n a aktivní sekundy s */
function statPridej(data,den,skupina,klic,n=1,s=0){
  const d=data.dny[den]||(data.dny[den]={obrazovky:{},akce:{},upravy:{},hlasky:{}});
  if(skupina==='obrazovky'){const o=d.obrazovky[klic]||(d.obrazovky[klic]={n:0,s:0});o.n+=n;o.s+=s}
  else d[skupina][klic]=(d[skupina][klic]||0)+n;
  if(!data.od||den<data.od)data.od=den;
  const dny=Object.keys(data.dny).sort();
  while(dny.length>STAT_DNY)delete data.dny[dny.shift()];
  return data;
}
function statSoucet(data){
  const v={dni:Object.keys(data.dny).length,obrazovky:{},akce:{},upravy:{},hlasky:{}};
  Object.values(data.dny).forEach(d=>{
    Object.entries(d.obrazovky).forEach(([k,o])=>{const c=v.obrazovky[k]||(v.obrazovky[k]={n:0,s:0});c.n+=o.n;c.s+=o.s});
    ['akce','upravy','hlasky'].forEach(g=>Object.entries(d[g]).forEach(([k,n])=>v[g][k]=(v[g][k]||0)+n));
  });
  return v;
}

/* ---- napojení na prohlížeč ---- */
function statNacti(){const d=ldJ(STAT_KLIC,null);return d&&d.format==='produkty-lite-stat'&&d.dny?d:statPrazdne()}
function statZapis(skupina,klic,n,s){
  const d=statNacti();
  if(d.souhlas!==true)return;
  svJ(STAT_KLIC,statPridej(d,statDenKlic(),skupina,klic,n,s));
}
function statHlasky(chyby,varovani){
  chyby.forEach(t=>statZapis('hlasky','chyba: '+statAnon(t)));
  varovani.forEach(t=>statZapis('hlasky','varování: '+statAnon(t)));
}

const statObrazovkaNyni=()=>{
  const m=location.hash.match(/karta-[a-z0-9]+(-plan|-edit)?/);
  if(m)return m[1]==='-plan'?'plán přípravku':m[1]==='-edit'?'úprava karty':'náhled karty';
  return location.hash==='#cenik'?'ceník':'seznam produktů';
};
/* počítají se jen tlačítka z tohoto seznamu, jiný text se nikdy neuloží */
const STAT_TLACITKA={btnNew:'Nová karta',btnCeny:'Zobrazit/skrýt ceny',btnExport:'Záloha',btnImport:'Import'};
const STAT_POPISKY=['Upravit','Výrobní plán','Tisk','Tisk plánu','Duplikovat','Uložit','Zrušit','Smazat','Smazat kartu','Export','+ Základní produkty','Vrátit na skupinu','Uložit ceník do souboru','Načíst ceník ze souboru','+ Přidat skupinu','Obnovit','Archivovat','3D','Bok','Čelo'];
function statAkceZ(el){
  if(!el)return null;
  if(el.closest('article.card'))return 'Otevření karty';
  const b=el.closest('button,a.nb');
  if(!b)return null;
  if(STAT_TLACITKA[b.id])return STAT_TLACITKA[b.id];
  if(b.matches('a.nb'))return b.getAttribute('href')==='#cenik'?'Záložka Ceník':'Záložka Produkty';
  const t=b.textContent.trim();
  return STAT_POPISKY.includes(t)?t:null;
}

function statStart(){
  let nyni=null, pohyb=Date.now();
  const prepni=()=>{const o=statObrazovkaNyni();if(o!==nyni){nyni=o;statZapis('obrazovky',o,1,0)}};
  window.addEventListener('hashchange',prepni);
  ['pointerdown','pointermove','keydown','scroll','touchstart'].forEach(e=>window.addEventListener(e,()=>{pohyb=Date.now()},{capture:true,passive:true}));
  document.addEventListener('click',e=>{
    const a=statAkceZ(e.target instanceof Element?e.target:null);
    if(a)statZapis('akce',a);
  },true);
  setInterval(()=>{
    if(document.visibilityState==='visible'&&Date.now()-pohyb<STAT_NECINNOST)statZapis('obrazovky',statObrazovkaNyni(),0,STAT_TIK);
  },STAT_TIK*1000);
  prepni();
}

/* ---- oznámení, přehled, export ---- */
function statSouhlas(ano){
  const d=statNacti();d.souhlas=ano;svJ(STAT_KLIC,d);
  if(ano)statZapis('obrazovky',statObrazovkaNyni(),1,0);
}
function statBar(){
  if(statNacti().souhlas!==null)return '';
  return `<div class="stalebar"><span><b>Měření používání:</b> aplikace počítá, které obrazovky a tlačítka se používají a jak dlouho, aby šla zlepšovat. Ukládá se to jen v tomto zařízení. Do statistik nejde psaný text, názvy karet ani ceny; karty a ceník se ukládají jako vždy.</span>
    <button onclick="statSouhlas(true);renderMain()">Rozumím</button><button onclick="statOkno()">Podrobnosti</button></div>`;
}
const statOdkaz=()=>`<div style="grid-column:1/-1;text-align:center"><button class="ghost" onclick="statOkno()">Statistiky používání</button></div>`;
const statCas=s=>s<60?s+' s':Math.floor(s/60)+' min '+(s%60)+' s';
function statOkno(){
  const d=statNacti(), v=statSoucet(d);
  const tab=(nadpis,radky)=>radky.length?`<h4 style="margin:12px 0 4px">${nadpis}</h4><table><tbody>${radky.map(([a,b])=>`<tr><td>${esc(a)}</td><td class="n">${esc(b)}</td></tr>`).join('')}</tbody></table>`:'';
  const serad=(o,f)=>Object.entries(o).sort((a,b)=>f(b[1])-f(a[1]));
  const stav=d.souhlas===true?'zapnuté':d.souhlas===false?'vypnuté':'zatím nepotvrzené (neměří se)';
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="box"><h3>Statistiky používání</h3>
    <p>Měření je <b>${stav}</b>. Počítá se: otevření obrazovek a aktivní čas na nich, stisky tlačítek, uložené a zrušené úpravy, chybové hlášky (bez čísel). Data zůstávají v tomto zařízení, dokud je neuložíš do souboru a nepošleš. Drží se nejvýše ${STAT_DNY} dní.</p>
    ${v.dni?`<p class="hint">Od ${esc(d.od)}, dní se záznamem: ${v.dni}.</p>`:'<p class="hint">Zatím žádné záznamy.</p>'}
    ${tab('Obrazovky',serad(v.obrazovky,o=>o.s).map(([k,o])=>[k,o.n+'× · '+statCas(o.s)]))}
    ${tab('Tlačítka',serad(v.akce,n=>n).map(([k,n])=>[k,n+'×']))}
    ${tab('Úpravy karet',serad(v.upravy,n=>n).map(([k,n])=>[k,n+'×']))}
    ${tab('Hlášky',serad(v.hlasky,n=>n).map(([k,n])=>[k,n+'×']))}
    <div class="row" style="flex-wrap:wrap">
      <button data-a="prepni">${d.souhlas===true?'Vypnout měření':'Zapnout měření'}</button>
      <button data-a="smazat"${v.dni?'':' disabled'}>Smazat záznamy</button>
      <button data-a="export"${v.dni?'':' disabled'}>Uložit do souboru</button>
      <button class="primary" data-a="x">Zavřít</button></div></div>`;
  m.addEventListener('click',e=>{
    if(e.target===m)return m.remove();
    const b=e.target.closest('[data-a]');if(!b)return;
    const a=b.dataset.a;
    if(a==='export')return statExport();
    if(a==='smazat'){if(!confirm('Smazat všechny záznamy o používání?'))return;const x=statPrazdne();x.souhlas=statNacti().souhlas;svJ(STAT_KLIC,x)}
    if(a==='prepni')statSouhlas(statNacti().souhlas!==true);
    m.remove();
    if(a!=='x')statOkno();
    if(!location.hash.startsWith('#karta'))renderMain();
  });
  document.body.appendChild(m);
}
function statExport(){
  const d=statNacti();
  const zarizeni=matchMedia('(pointer:coarse)').matches?(Math.min(screen.width,screen.height)<600?'telefon':'tablet'):'počítač';
  const out={format:d.format,verze:d.verze,exportovano:new Date().toISOString(),zarizeni,od:d.od,dny:d.dny};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));
  a.download='produkty-statistiky-'+statDenKlic()+'.json';document.body.appendChild(a);a.click();a.remove();
}
