"use strict";
/* Statistiky používání: počty a časy po dnech, otevírané karty a změny cen, uložené pouze v tomto prohlížeči.
   Nikam se neodesílají; ven se dostanou jen jako součást zálohy.
   Měří se od prvního spuštění (souhlas!==false), vypnout jde v podrobnostech. */
const STAT_KLIC='produkty-lite-stat', STAT_DNY=180, STAT_TIK=5, STAT_NECINNOST=60000;

const statPrazdne=()=>({format:'produkty-lite-stat',verze:1,souhlas:null,od:null,dny:{}});
const statDenKlic=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
/* hlášky se ukládají bez čísel a bez textu v uvozovkách, aby v nich nebyly údaje z karet */
const statAnon=t=>String(t).replace(/[„"'][^“"']*[“"']/g,'„…“').replace(/\d+(?:[ \u00a0]\d{3})*(?:[.,]\d+)?/g,'#').slice(0,160);

/* skupina: 'obrazovky' | 'akce' | 'upravy' | 'hlasky'; obrazovky mají počet otevření n a aktivní sekundy s */
function statPridej(data,den,skupina,klic,n=1,s=0){
  const d=data.dny[den]||(data.dny[den]={obrazovky:{},akce:{},upravy:{},hlasky:{}});
  if(skupina==='obrazovky'){const o=d.obrazovky[klic]||(d.obrazovky[klic]={n:0,s:0});o.n+=n;o.s+=s}
  else if(skupina==='ceny')(d.ceny||(d.ceny=[])).push(klic);
  else{const g=d[skupina]||(d[skupina]={});g[klic]=(g[klic]||0)+n}
  if(!data.od||den<data.od)data.od=den;
  const dny=Object.keys(data.dny).sort();
  while(dny.length>STAT_DNY)delete data.dny[dny.shift()];
  return data;
}
function statSoucet(data){
  const v={dni:Object.keys(data.dny).length,obrazovky:{},akce:{},upravy:{},hlasky:{},karty:{},ceny:[]};
  Object.values(data.dny).forEach(d=>{
    Object.entries(d.obrazovky).forEach(([k,o])=>{const c=v.obrazovky[k]||(v.obrazovky[k]={n:0,s:0});c.n+=o.n;c.s+=o.s});
    ['akce','upravy','hlasky','karty'].forEach(g=>Object.entries(d[g]||{}).forEach(([k,n])=>v[g][k]=(v[g][k]||0)+n));
    v.ceny.push(...(d.ceny||[]));
  });
  return v;
}

/* ---- napojení na prohlížeč ---- */
function statNacti(){const d=ldJ(STAT_KLIC,null);return d&&d.format==='produkty-lite-stat'&&d.dny?d:statPrazdne()}
function statZapis(skupina,klic,n,s){
  const d=statNacti();
  if(d.souhlas===false)return;
  svJ(STAT_KLIC,statPridej(d,statDenKlic(),skupina,klic,n,s));
}
/* změna ceny: co, z kolika na kolik a kdy */
function statCena(co,z,na){
  if(z===na)return;
  statZapis('ceny',{kdy:new Date().toISOString(),co,z,na});
}
function statHlasky(chyby,varovani){
  chyby.forEach(t=>statZapis('hlasky','chyba: '+statAnon(t)));
  varovani.forEach(t=>statZapis('hlasky','varování: '+statAnon(t)));
}

const statObrazovkaNyni=()=>{
  const m=location.hash.match(/karta-[a-z0-9]+(-plan|-edit)?/);
  if(m)return m[1]==='-plan'?'plán přípravku':m[1]==='-edit'?'úprava karty':'náhled karty';
  return location.hash==='#cenik'?'ceník':location.hash==='#odberatele'?'odběratelé':'seznam produktů';
};
/* počítají se jen tlačítka z tohoto seznamu, jiný text se nikdy neuloží */
const STAT_TLACITKA={btnNew:'Nová karta',btnCsv:'Export produktů',btnExport:'Záloha',btnImport:'Import'};
const STAT_POPISKY=['+ Přidat odběratele','+ Výrobek','Upravit','Výrobní plán','Tisk','Tisk pro odběratele','Tisk plánu','Duplikovat','Uložit','Zrušit','Smazat','Smazat kartu','Export','+ Základní produkty','Vrátit na skupinu','Uložit ceník do souboru','Načíst ceník ze souboru','+ Přidat skupinu','Obnovit','Archivovat','3D','Bok','Čelo'];
function statAkceZ(el){
  if(!el)return null;
  if(el.closest('article.card'))return 'Otevření karty';
  const b=el.closest('button,a.nb');
  if(!b)return null;
  if(STAT_TLACITKA[b.id])return STAT_TLACITKA[b.id];
  if(b.matches('a.nb'))return {'#cenik':'Záložka Ceník','#odberatele':'Záložka Odběratelé'}[b.getAttribute('href')]||'Záložka Produkty';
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

/* ---- oznámení a podrobnosti ---- */
function statBar(){
  if(statNacti().souhlas!==null||ldJ('produkty-lite-stat-ok',false))return '';
  return `<div class="stalebar"><span><b>Měření používání:</b> aplikace zaznamenává, které obrazovky, tlačítka a karty se používají, jak dlouho a jak se mění ceny, aby šla zlepšovat. Jednou měsíčně se data (karty, ceny, odběratelé a tyto záznamy) zašifrovaně posílají správci.</span>
    <button onclick="svJ('produkty-lite-stat-ok',true);renderMain()">Rozumím</button><button onclick="statOkno()">Podrobnosti</button></div>`;
}
const statOdkaz=()=>`<div style="grid-column:1/-1;text-align:center"><button class="ghost" onclick="statOkno()">Měření používání</button></div>`;
function statOkno(){
  const zap=statNacti().souhlas!==false;
  const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div class="box"><h3>Měření používání</h3>
    <p>Měření je <b>${zap?'zapnuté':'vypnuté'}</b>. Zaznamenává se: otevřené obrazovky a aktivní čas na nich, stisky tlačítek, otevřené karty (kód a název), změny cen, uložené a zrušené úpravy a chybové hlášky. Záznamy se drží nejvýše ${STAT_DNY} dní, jsou součástí zálohy a měsíčního odeslání správci.</p>
    <div class="row"><button data-a="prepni">${zap?'Vypnout měření':'Zapnout měření'}</button><button class="primary" data-a="x">Zavřít</button></div></div>`;
  m.addEventListener('click',e=>{
    if(e.target===m)return m.remove();
    const b=e.target.closest('[data-a]');if(!b)return;
    if(b.dataset.a==='prepni')statSouhlas(!zap);
    m.remove();
    if(b.dataset.a!=='x')statOkno();
  });
  document.body.appendChild(m);
}
function statSouhlas(ano){const d=statNacti();d.souhlas=ano;svJ(STAT_KLIC,d)}
