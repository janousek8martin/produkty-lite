"use strict";

/* ================= Data ================= */
const STAVY=['Návrh','Ke schválení','Platná','Vyřazená'];
const STAV_POPIS={'Návrh':'rozpracované, lze upravovat','Ke schválení':'čeká na kontrolu vedoucího výroby','Platná':'schválený standard – podle toho se vyrábí','Vyřazená':'už se nevyrábí'};
const LS_KEY='produkty-lite-karty-v1', LS_AUTOR='produkty-lite-autor';
let memory=null;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>{const r=Math.round(v*10)/10;return (Number.isInteger(r)?String(r):r.toFixed(1).replace('.',','))};
const stCls=s=>'st-'+s.replace(/ /g,'-');
const fmtD=ts=>new Date(ts).toLocaleDateString('cs-CZ');
/** @param {number|Date} ts */
const fmtTs=ts=>{const d=new Date(ts);return d.toLocaleDateString('cs-CZ')+' '+d.toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit'})};

const HREB_STD={nadS:1,nadU:1,mimoS:2,mimoU:2,spodni:2,svlak:0,typNad:'2,8×80',typMimo:'2,8×34',typSpodni:'2,8×60',typSvlak:''};
/** @type {Record<string,{nazev:string,popis:string,p:any}>} */
const SABLONY={
  eur:{nazev:'EUR 1200×800',popis:'Podle kusovníku z vašich kalkulací (EPAL 1). Vrch Š-Ú-Š-Ú-Š, frézované spodní desky, zkosené rohy.',
    p:{L:1200,W:800,nohy:3,kostek:3,ruzne:true,spodek:'nohy',rohy:true,
      spodni:{t:22,wOut:100,wIn:140,frez:true},kostka:{l:140,wOut:100,wIn:140,h:78},svlak:{w:140,t:22},
      vrch:{t:22,wS:140,wU:100,vzor:'SUSUS'},
      hreb:{nadS:3,nadU:3,mimoS:2,mimoU:2,spodni:3,svlak:0,typNad:'',typMimo:'',typSpodni:'',typSvlak:''}}},
  std:{nazev:'Standardka 1200×800',popis:'Vaše současná standardka: 5 desek 120 mm, mezera 50 mm, kostky 100×100×80.',
    p:{L:1200,W:800,nohy:3,kostek:3,ruzne:false,
      spodni:{t:20,wOut:100,wIn:100,frez:false},kostka:{l:100,wOut:100,wIn:100,h:80},svlak:{w:100,t:20},
      vrch:{t:20,wS:120,wU:100,vzor:'SSSSS'},hreb:clone(HREB_STD)}},
  prum:{nazev:'Paleta 1200×1000',popis:'Výchozí rozměry jsou odhad – uprav podle výrobku.',
    p:{L:1200,W:1000,nohy:3,kostek:3,ruzne:true,
      spodni:{t:22,wOut:100,wIn:140,frez:false},kostka:{l:140,wOut:100,wIn:140,h:78},svlak:{w:140,t:22},
      vrch:{t:22,wS:140,wU:100,vzor:'SUSUSUS'},hreb:clone(HREB_STD)}},
  pul:{nazev:'Půlpaleta 800×600',popis:'Výchozí rozměry jsou odhad – uprav podle výrobku.',
    p:{L:800,W:600,nohy:3,kostek:3,ruzne:false,
      spodni:{t:22,wOut:100,wIn:100,frez:false},kostka:{l:100,wOut:100,wIn:100,h:78},svlak:{w:100,t:22},
      vrch:{t:22,wS:100,wU:80,vzor:'SSSSS'},hreb:clone(HREB_STD)}},
};
const BLANK={L:'',W:'',nohy:3,kostek:3,ruzne:false,spodek:'nohy',rohy:false,
  spodni:{t:'',wOut:'',wIn:'',frez:false},kostka:{l:'',wOut:'',wIn:'',h:''},svlak:{w:'',t:''},
  vrch:{t:'',wS:'',wU:'',vzor:'SSSSS'},hreb:clone(HREB_STD)};

/** @returns {Karta[]} */
function load(){try{const s=ldS(LS_KEY);return s?JSON.parse(s):[]}catch(e){return memory||[]}}
let cards=load();
let saveTimer=null;
/* Co se ukládá a zálohuje: bez nedokončených nových karet, u rozpracované úpravy její poslední uložená podoba. */
/** @returns {Karta[]} */
function kartyUlozene(){
  const bak=typeof editBak==='undefined'?null:editBak;
  return cards.filter(c=>!c.nova).map(c=>bak&&bak.id===c.id?bak:c);
}
function save(now){
  clearTimeout(saveTimer);
  const doit=()=>{try{zapS(LS_KEY,JSON.stringify(kartyUlozene()));ulozeniChyba=false}catch(e){memory=cards;oznacChybuUlozeni()}};
  if(now)doit();else saveTimer=setTimeout(doit,250);
}
function getAutor(){try{return localStorage.getItem(LS_AUTOR)||''}catch(e){return ''}}
function setAutor(v){try{localStorage.setItem(LS_AUTOR,v)}catch(e){}}
function nextKod(){
  let mx=0;cards.forEach(c=>{const m=/^P-(\d+)$/.exec(c.kod||'');if(m)mx=Math.max(mx,+m[1])});
  return 'P-'+String(mx+1).padStart(3,'0');
}
/** @returns {Karta} */
function newCard(tpl,kat='paleta',src=null){
  const t=tpl?SABLONY[tpl]:null;
  const p=src?clone(src.p):t?clone(t.p):kat==='paleta'?clone(BLANK):clone(BLANK_REZ);
  if(!p.jakost)p.jakost=kat==='paleta'?(tpl==='eur'?1:2):2;
  const c={id:uid(),kod:nextKod(),kat,nazev:src?(src.nazev||'')+' (kopie)':t?t.nazev:'',popis:src?src.popis||'':'',poznamka:src?src.poznamka||'':'',rev:1,
    p,verze:[],nova:true,created:Date.now(),updated:Date.now()};
  cards.unshift(c);save(true);return c;
}

/* efektivní parametry: bez rozdílných noh = vnitřní stejné jako krajní */
/* kategorie produktů */
const KAT=[{id:'paleta',n:'Paleta'},{id:'paletove',n:'Paletové řezivo'},{id:'stavebni',n:'Stavební řezivo'},{id:'fosny',n:'Fošny'},{id:'prkna',n:'Prkna'},
  {id:'late',n:'Střešní latě'},{id:'tramy',n:'Trámy'},{id:'hranoly',n:'Hranoly'},{id:'ostatni',n:'Ostatní'}];
/* základní produkty – rozměry jsou běžné ukázkové, ověřit podle toho, co pila skutečně řeže */
/** @type {any[]} */
const ZAKLADNI=[
  ...Object.keys({eur:1,std:1,prum:1,pul:1}).map(k=>({kat:'paleta',tpl:k})),
  ...[['Paletová deska 22×100×1200',22,100,1200],['Paletová deska 22×140×1200',22,140,1200],['Svlak 22×140×800',22,140,800],
      ['Paletová kostka 78×100×140',78,100,140],['Paletová kostka 78×140×140',78,140,140]].map(([n,t,w,L])=>({kat:'paletove',n,t,w,L,j:3})),
  ...[['Krokev 80×160×5000',80,160,5000],['Pozednice 140×140×5000',140,140,5000]].map(([n,t,w,L])=>({kat:'stavebni',n,t,w,L,j:2})),
  ...[['Fošna 50×150×4000',50,150,4000],['Fošna 50×200×4000',50,200,4000],['Fošna 50×200×5000',50,200,5000]].map(([n,t,w,L])=>({kat:'fosny',n,t,w,L,j:2})),
  ...[['Prkno 25×100×4000',25,100,4000],['Prkno 25×150×4000',25,150,4000]].map(([n,t,w,L])=>({kat:'prkna',n,t,w,L,j:2})),
  ...[['Střešní lať 30×50×4000',30,50,4000],['Střešní lať 40×60×4000',40,60,4000]].map(([n,t,w,L])=>({kat:'late',n,t,w,L,j:2})),
  ...[['Trám 100×200×5000',100,200,5000],['Trám 140×200×6000',140,200,6000]].map(([n,t,w,L])=>({kat:'tramy',n,t,w,L,j:2})),
  ...[['Hranol 80×80×4000',80,80,4000],['Hranol 100×100×4000',100,100,4000],['Hranol 120×120×4000',120,120,4000]].map(([n,t,w,L])=>({kat:'hranoly',n,t,w,L,j:2})),
];
function seedZakladni(){
  let n=0;
  ZAKLADNI.forEach(z=>{
    const nazev=z.tpl?SABLONY[z.tpl].nazev:z.n;
    if(cards.some(c=>(c.nazev||'')===nazev))return;
    const c=newCard(z.tpl||null,z.kat);
    if(!z.tpl){c.nazev=z.n;c.p={typ:'rezivo',t:z.t,w:z.w,L:z.L,jakost:z.j}}
    c.popis='Základní produkt – rozměry ověř a uprav podle skutečnosti.';
    delete c.nova;
    n++;
  });
  cards.reverse(); // newCard přidává na začátek – vrátit pořadí kódů
  save(true);return n;
}
const katName=id=>(KAT.find(k=>k.id===id)||KAT[0]).n;
const isRez=p=>p&&p.typ==='rezivo';
const BLANK_REZ={typ:'rezivo',t:'',w:'',L:''};
/* jakost řeziva – povolená oblina (podíl strany průřezu). Zdroj: DIN 4074-1 (S13 ≤ 1/4, S10 a S7 ≤ 1/3);
   přiřazení I.→S13, II.→S10, III.→S7 je předpoklad, upravit podle zvyklostí pily. */
const JAKOST={1:{n:'I.',oblina:0,popis:'bez obliny a bez vad, ze zdravého jádra'},2:{n:'II.',oblina:1/3,popis:'≈ S10 · oblina max 1/3, ze zdravého jádra'},3:{n:'III.',oblina:1/3,popis:'≈ S7 · oblina max 1/3, smí i z poškozené vrstvy (paletové)'}};
function eff(p){
  if(isRez(p))return clone(p);
  const q=clone(p);
  if(!q.ruzne){q.spodni.wIn=q.spodni.wOut;q.kostka.wIn=q.kostka.wOut}
  return q;
}
function missing(p){
  if(isRez(p))return ['t','w','L'].filter(k=>!(+p[k]>0));
  const bez=p.spodek==='bez';
  const req=['L','W','kostka.l','kostka.h','kostka.wOut','svlak.w','svlak.t','vrch.t','vrch.wS'];
  if(!bez)req.push('spodni.t','spodni.wOut');
  if(p.ruzne){req.push('kostka.wIn');if(!bez)req.push('spodni.wIn')}
  if((p.vrch.vzor||'').includes('U'))req.push('vrch.wU');
  return req.filter(k=>!(+getPath(p,k)>0));
}
function getPath(o,p){return p.split('.').reduce((a,k)=>a?.[k],o)}
function setPath(o,p,v){const ks=p.split('.');const last=ks.pop();const t=ks.reduce((a,k)=>a[k]??(a[k]={}),o);t[last]=v}
