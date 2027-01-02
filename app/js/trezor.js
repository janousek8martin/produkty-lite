"use strict";
/* Zašifrované úložiště v zařízení. Po zadání hesla se data rozšifrují do paměti, do prohlížeče se zapisují jen zašifrovaná.
   Klíče ze seznamu TREZOR_KLICE nikdy neleží v localStorage nezašifrované. */
const LS_TREZOR='produkty-lite-trezor';
const LS_SPRAVCE='produkty-lite-spravce', LS_ROZEPSANO='produkty-lite-rozepsano', LS_SCHRANKA='produkty-lite-schranka';
const TREZOR_KLICE=['produkty-lite-karty-v1','produkty-lite-cenik-v1','produkty-lite-odberatele','produkty-lite-zakazky',LS_SPRAVCE,LS_ROZEPSANO,LS_SCHRANKA];
const HESLO_MIN=8;
/* Aplikace smí běžet jen v jednom okně: každé okno drží všechna data v paměti a pozdější uložení by přepsalo dřívější.
   Druhé okno počká a otevře se samo, až se první zavře. Starší prohlížeč bez navigator.locks pustí aplikaci bez hlídání. */
/** @returns {Promise<void>} */
function jedineOkno(){
  if(!navigator.locks)return Promise.resolve();
  return new Promise(hotovo=>{
    let m=null;
    const t=setTimeout(()=>{
      m=document.createElement('div');m.className='zamek';m.id='druheOkno';
      m.innerHTML='<div class="box"><h3>Aplikace už je otevřená v jiném okně</h3><p>Pokračuj tam, nebo ho zavři. Tady se pak aplikace otevře sama.</p></div>';
      document.body.appendChild(m);
    },400);
    const pust=()=>{clearTimeout(t);if(m)m.remove();hotovo()};
    navigator.locks.request('produkty-lite',()=>{pust();return new Promise(()=>{})}).catch(pust);   // zámek drží do zavření okna
  });
}
/* Náhodný klíč dat (raw) je na disku zabalený dvakrát: heslem uživatelky a veřejným klíčem správce.
   Po nastavení správce je obal s heslem navíc zašifrovaný klíčem zařízení (`zar`), který leží v IndexedDB a nejde z prohlížeče
   vyexportovat: zkopírovaný obsah localStorage se proto jinde neotevře ani se správným heslem, jen klíčem správce.
   Bez správce se vazba nezapíná, po ztrátě klíče zařízení by data nikdo neotevřel. */
/** @type {Trezor|null} */
let trezor=null;   // {raw, heslo, obal, zar, spravce, data:{klíč: text}} – jen v paměti
let trezorFronta=Promise.resolve();
const vTrezoru=k=>!!trezor&&TREZOR_KLICE.includes(k);
const ldS=k=>vTrezoru(k)?(trezor.data[k]??null):localStorage.getItem(k);
function zapS(k,text){if(vTrezoru(k)){trezor.data[k]=text;trezorUloz()}else localStorage.setItem(k,text)}
function smazS(k){if(vTrezoru(k)){delete trezor.data[k];trezorUloz()}else localStorage.removeItem(k)}
const trezorNaDisku=()=>{try{return JSON.parse(localStorage.getItem(LS_TREZOR)||'null')}catch(e){return null}};
/* zápisy jdou za sebou, aby starší nepřepsal novější */
function trezorUloz(){
  const t=trezor;
  trezorFronta=trezorFronta.then(async()=>{
    const d=await aesZasifruj(t.raw,new TextEncoder().encode(JSON.stringify(t.data)));
    localStorage.setItem(LS_TREZOR,JSON.stringify({v:2,heslo:t.obal,...(t.zar?{zar:true}:{}),...(t.spravce?{spravce:t.spravce}:{}),...d}));
    ulozeniChyba=false;
  }).catch(()=>oznacChybuUlozeni());
  return trezorFronta;
}
/* změna obalů (heslo, správce); když se nezapíše na disk, platí dál původní */
async function trezorZmen(zmena){
  const pred={heslo:trezor.heslo,obal:trezor.obal,zar:trezor.zar,spravce:trezor.spravce,data:trezor.data};
  Object.assign(trezor,zmena);
  await trezorUloz();
  const d=trezorNaDisku();
  if(ulozeniChyba||!d||JSON.stringify(d.heslo)!==JSON.stringify(trezor.obal)){Object.assign(trezor,pred);throw new Error('Nepodařilo se zapsat do prohlížeče.')}
}
/* ---- klíč zařízení (IndexedDB) ---- */
function klicDb(rezim,fn){
  return new Promise((ok,ne)=>{
    const o=indexedDB.open('produkty-lite',1);
    o.onupgradeneeded=()=>o.result.createObjectStore('klice');
    o.onerror=()=>ne(o.error);
    o.onsuccess=()=>{
      const db=o.result, tx=db.transaction('klice',rezim), r=fn(tx.objectStore('klice'));
      tx.oncomplete=()=>{db.close();ok(r.result)};
      tx.onabort=()=>{db.close();ne(tx.error)};
    };
  });
}
const klicZarizeniNacti=()=>klicDb('readonly',s=>s.get('zarizeni'));
async function klicZarizeni(){
  const k=await klicZarizeniNacti();if(k)return k;
  const novy=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  await klicDb('readwrite',s=>s.put(novy,'zarizeni'));
  const zpet=await klicZarizeniNacti();
  if(!zpet)throw new Error('Prohlížeč neuložil klíč zařízení.');
  return zpet;
}
async function vytvorObal(raw,heslo,zar){
  const o=await obalHeslem(raw,heslo);
  return zar?aesZasifruj(await klicZarizeni(),new TextEncoder().encode(JSON.stringify(o))):o;
}
const JINE_ZARIZENI='jine-zarizeni';
async function rozbalObal(t,heslo){
  let o=t.heslo;
  if(t.zar){
    try{o=JSON.parse(new TextDecoder().decode(await aesRozsifruj(await klicZarizeniNacti(),o)))}
    catch(e){throw new Error(JINE_ZARIZENI)}
  }
  return rozbalHeslem(o,heslo);
}
/* ---- heslo a správce ---- */
const spravceKlic=()=>ldJ(LS_SPRAVCE,null);   // veřejný klíč správce, nebo null
async function zmenHesloNa(stare,nove){
  await rozbalObal(trezorNaDisku(),stare);   // ověří dosavadní heslo, jinak výjimka
  await trezorZmen({heslo:nove,obal:await vytvorObal(trezor.raw,nove,trezor.zar)});
}
async function nastavSpravce(verejny){
  await trezorZmen({spravce:await obalSpravci(trezor.raw,verejny),zar:true,obal:await vytvorObal(trezor.raw,trezor.heslo,true),
    data:{...trezor.data,[LS_SPRAVCE]:JSON.stringify(verejny)}});
}
/* zapomenuté heslo nebo jiný počítač: správce otevře data svým klíčem a nastaví nové heslo */
async function trezorObnov(soukromy,nove){
  const t=trezorNaDisku(), raw=await rozbalSpravci(t.spravce,soukromy);
  const obal=await vytvorObal(raw,nove,true);
  await trezorOtevri(t,raw,nove);
  try{await trezorZmen({heslo:nove,obal,zar:true})}catch(e){trezor=null;throw e}
}
/* první spuštění: založí trezor a přesune do něj data, která dřív ležela nezašifrovaná */
async function trezorZaloz(heslo){
  const raw=nahodne(32), data={};
  TREZOR_KLICE.forEach(k=>{const v=localStorage.getItem(k);if(v!==null)data[k]=v});
  trezor={raw,heslo,obal:await obalHeslem(raw,heslo),data};
  await trezorUloz();
  if(!trezorNaDisku())throw new Error('Zašifrovaná data se nepodařilo uložit.');
  TREZOR_KLICE.forEach(k=>localStorage.removeItem(k));
}
async function trezorOtevri(t,raw,heslo){
  /* `spravce` ve verzi 1 je pozůstatek zrušeného odesílání, neplatí */
  const spravce=t.v>=2?t.spravce:undefined;
  trezor={raw,heslo,obal:t.heslo,zar:!!t.zar,spravce,data:JSON.parse(new TextDecoder().decode(await aesRozsifruj(raw,t)))};
  /* dřívější verze ukládaly i záznamy o používání a nastavení odesílání: smazat */
  const stare=Object.keys(trezor.data).filter(k=>!TREZOR_KLICE.includes(k));
  stare.forEach(k=>delete trezor.data[k]);
  if(stare.length||t.v!==2)await trezorUloz();
}
async function trezorOdemkni(heslo){const t=trezorNaDisku();await trezorOtevri(t,await rozbalObal(t,heslo),heslo)}
/* ---- zamykací obrazovka; splní se po odemčení ---- */
/** @returns {Promise<void>} */
function zamek(){
  return new Promise(hotovo=>{
    const t=trezorNaDisku(), m=document.createElement('div');m.className='zamek';
    const pole=(id,popis)=>`<label>${popis}<input type="password" id="${id}" autocomplete="${t?'current-password':'new-password'}"></label>`;
    m.innerHTML=`<form class="box fg">
      <h3 class="full">${t?'Zadej heslo':'Nastav si heslo'}</h3>
      <div class="full fg" style="grid-template-columns:1fr">${t?pole('zHeslo','Heslo'):pole('zHeslo','Nové heslo')+pole('zHeslo2','Heslo znovu')}</div>
      ${t?'':`<div class="hint full">Aspoň ${HESLO_MIN} znaků. Zapiš si ho, bez něj se k datům nedostaneš.</div>`}
      <div class="hint full" id="zErr" style="color:#a32020"></div>
      <button class="primary full" id="zOk">${t?'Odemknout':'Uložit heslo'}</button>
      ${t&&t.v>=2&&t.spravce?'<button type="button" class="ghost full" id="zZapomenute">Zapomenuté heslo</button>':''}</form>`;
    document.body.appendChild(m);
    const q=s=>m.querySelector(s), err=x=>q('#zErr').textContent=x;
    q('form').onsubmit=async e=>{
      e.preventDefault();
      const h=q('#zHeslo').value.trim();
      if(!t){
        if(h.length<HESLO_MIN)return err(`Heslo musí mít aspoň ${HESLO_MIN} znaků.`);
        if(h!==q('#zHeslo2').value.trim())return err('Hesla se neshodují.');
      }
      q('#zOk').disabled=true;err('');
      try{
        if(t)await trezorOdemkni(h);else await trezorZaloz(h);
        m.remove();hotovo();
      }catch(x){q('#zOk').disabled=false;
        err(x.message===JINE_ZARIZENI?'Data patří k jinému zařízení, nebo prohlížeč smazal jejich klíč. Otevře je jen správce přes „Zapomenuté heslo“.':t?'Špatné heslo.':'Nepodařilo se uložit: '+x.message)}
    };
    if(q('#zZapomenute'))q('#zZapomenute').onclick=()=>zamekObnova(m,()=>{m.remove();hotovo()});
    q('#zHeslo').focus();
  });
}
/* obnova hesla na zamykací obrazovce; `hotovo` se zavolá po otevření dat */
function zamekObnova(m,hotovo){
  m.innerHTML=`<form class="box fg">
    <h3 class="full">Nové heslo nastaví správce</h3>
    <label>Tajný klíč správce (soubor)<input type="file" id="oKlic" accept=".json,application/json"></label>
    <label>Heslo ke klíči správce<input type="password" id="oHeslo" autocomplete="off"></label>
    <label>Nové heslo do aplikace<input type="password" id="oNove" autocomplete="new-password"></label>
    <label>Nové heslo znovu<input type="password" id="oNove2" autocomplete="new-password"></label>
    <div class="hint full" id="zErr" style="color:#a32020"></div>
    <button class="primary full" id="oOk">Nastavit heslo</button><button type="button" class="ghost full" id="oZpet">Zpět</button></form>`;
  const q=s=>m.querySelector(s), err=x=>q('#zErr').textContent=x;
  q('#oZpet').onclick=()=>location.reload();
  q('form').onsubmit=async e=>{
    e.preventDefault();
    const f=q('#oKlic').files[0], h=q('#oNove').value.trim();
    if(!f)return err('Vyber soubor s tajným klíčem správce.');
    if(h.length<HESLO_MIN)return err(`Nové heslo musí mít aspoň ${HESLO_MIN} znaků.`);
    if(h!==q('#oNove2').value.trim())return err('Nová hesla se neshodují.');
    q('#oOk').disabled=true;err('');
    let soukromy;
    try{soukromy=await nactiSoukromy(JSON.parse(await f.text()),q('#oHeslo').value.trim())}
    catch(x){q('#oOk').disabled=false;return err('Klíč se nepodařilo otevřít. Zkontroluj soubor a heslo ke klíči.')}
    try{await trezorObnov(soukromy,h);hotovo()}
    catch(x){q('#oOk').disabled=false;err('Data se nepodařilo otevřít. Nejspíš patří k jinému klíči správce.')}
  };
}
