"use strict";
/* Přísná kontrola dat z načteného souboru. Čisté funkce bez obrazovky (testy: tests/pravidla.js).
   Každý záznam se složí znovu jen ze známých polí se správným typem; co nesedí, se odmítne (vrací null).
   Díky tomu se ze souboru nedostane do aplikace cizí kód ani hodnota, na které by spadl výpočet. */
const jeObjekt=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const cId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x)?x:null;
const cText=x=>typeof x==='string'?x:typeof x==='number'?String(x):'';
const cCas=x=>typeof x==='number'&&isFinite(x)&&x>=0&&x<=8.64e15?x:0;
/* rozměr: číslo, číslo zapsané jako text, nebo prázdné pole; jinak výjimka (karta je neplatná) */
function cCislo(x){
  if(x===''||x===null||x===undefined)return '';
  const n=typeof x==='number'?x:typeof x==='string'&&x.trim()?Number(x):NaN;
  if(!isFinite(n))throw new Error('neplatné číslo');
  return n;
}
const POLE_KARTY={
  cisla:['L','W','nohy','kostek','t','w','jakost','cenaM3','spodni.t','spodni.wOut','spodni.wIn','spodni.wRam','kostka.l','kostka.wOut','kostka.wIn','kostka.h','svlak.w','svlak.t',
    'vrch.t','vrch.wS','vrch.wU','hreb.nadS','hreb.nadU','hreb.mimoS','hreb.mimoU','hreb.spodni','hreb.svlak','nos.kg'],
  ano:['ruzne','rohy','ispm','spodni.frez'],
  texty:['cenSk','hreb.typNad','hreb.typMimo','hreb.typSpodni','hreb.typSvlak']
};
function cisteParametry(p){
  if(!jeObjekt(p))return null;
  const rez=p.typ==='rezivo', q=rez?{typ:'rezivo'}:{};
  if(!rez&&!['spodni','kostka','svlak','vrch'].every(k=>jeObjekt(p[k])))return null;
  try{
    POLE_KARTY.cisla.forEach(k=>{const v=getPath(p,k);if(v!==undefined&&v!==null)setPath(q,k,cCislo(v))});
  }catch(e){return null}
  POLE_KARTY.ano.forEach(k=>{const v=getPath(p,k);if(v!==undefined)setPath(q,k,v===true)});
  POLE_KARTY.texty.forEach(k=>{const v=getPath(p,k);if(v!==undefined&&v!==null)setPath(q,k,cText(v))});
  if(![1,2,3].includes(q.jakost))delete q.jakost;
  if(rez)return q;
  q.spodek=p.spodek==='ram'?'ram':'nohy';
  q.vrch.vzor=cText(p.vrch.vzor).toUpperCase().replace(/[^SU]/g,'').slice(0,15)||'S';
  if(q.nos){
    const z=(k,volby)=>{const v=String(p.nos[k]??'');q.nos[k]=volby.includes(v)?v:volby[0]};
    z('uloz',['zem','regal_d','regal_s']);z('zat',['rov','nerov']);z('prost',['kryte','venku']);z('rez',['0','10','25','50']);
  }
  return q;
}
const cVerze=x=>Math.max(1,Math.round(+x)||1);
/** @returns {Karta|null} */
function cistaKarta(c){
  if(!jeObjekt(c)||!cId(c.id))return null;
  const p=cisteParametry(c.p);if(!p)return null;
  const kat=KAT.some(k=>k.id===c.kat)?c.kat:isRez(p)?'ostatni':'paleta';
  const verze=(Array.isArray(c.verze)?c.verze:[]).map(v=>{
    const vp=jeObjekt(v)?cisteParametry(v.p):null;if(!vp)return null;
    const texty=a=>(Array.isArray(a)?a:[]).map(cText), z=jeObjekt(v.zmeny)?v.zmeny:null;
    return {rev:cVerze(v.rev),nazev:cText(v.nazev),kod:cText(v.kod),popis:cText(v.popis),poznamka:cText(v.poznamka),p:vp,od:cCas(v.od),ulozeno:cCas(v.ulozeno),
      ...(z?{zmeny:{vety:texty(z.vety),pole:texty(z.pole)}}:{}),...(v.arch===true?{arch:true}:{})};
  }).filter(Boolean);
  return upravKartu({id:c.id,kod:cText(c.kod),kat,nazev:cText(c.nazev),popis:cText(c.popis),poznamka:cText(c.poznamka),rev:cVerze(c.rev),p,verze,created:cCas(c.created),updated:cCas(c.updated)});
}
/** @returns {Odberatel|null} */
function cistyOdberatel(o){
  if(!jeObjekt(o)||!cId(o.id)||!Array.isArray(o.polozky))return null;
  const nazev=cText(o.nazev).trim();if(!nazev)return null;
  const cena=x=>typeof x==='number'&&isFinite(x)&&x>=0, zkratka=cistaZkratka(o.zkratka);
  const nabidky=(Array.isArray(o.nabidky)?o.nabidky:[]).filter(n=>jeObjekt(n)&&cId(n.karta)&&cena(n.cena)).map(n=>({karta:n.karta,nazev:cText(n.nazev),cena:n.cena,od:cCas(n.od)}));
  return {id:o.id,nazev,...(zkratka?{zkratka}:{}),...(nabidky.length?{nabidky}:{}),upraveno:cCas(o.upraveno),polozky:o.polozky.filter(p=>jeObjekt(p)&&cId(p.karta))
    .map(p=>({karta:p.karta,cena:cena(p.cena)?p.cena:null}))};
}
/** @returns {Zakazka|null} */
function cistaZakazka(z){
  if(!jeObjekt(z)||!cId(z.id)||!cId(z.karta))return null;
  const cele=x=>typeof x==='number'&&Number.isInteger(x)&&x>0&&x<=1e9;
  if(!cele(z.ks))return null;
  return {id:z.id,karta:z.karta,ks:z.ks,odb:cId(z.odb)||'',od:cCas(z.od),...(cCas(z.dotaz)?{dotaz:z.dotaz}:{})};
}
/** @returns {Kapacita|null} */
function cistaKapacita(k){
  if(!jeObjekt(k))return null;
  const n=x=>typeof x==='number'&&isFinite(x)&&x>0?x:undefined;
  return {pila:n(k.pila),vytez:n(k.vytez)>100?100:n(k.vytez),palety:n(k.palety)};
}
