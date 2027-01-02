"use strict";
/* Zašifrované úložiště v zařízení. Po zadání hesla se data rozšifrují do paměti, do prohlížeče se zapisují jen zašifrovaná.
   Klíče ze seznamu TREZOR_KLICE nikdy neleží v localStorage nezašifrované. */
const LS_TREZOR='produkty-lite-trezor';
const TREZOR_KLICE=['produkty-lite-karty-v1','produkty-lite-cenik-v1','produkty-lite-odberatele','produkty-lite-zakazky'];
const HESLO_MIN=8;
/* Aplikace smí běžet jen v jednom okně: každé okno drží všechna data v paměti a pozdější uložení by přepsalo dřívější.
   Druhé okno počká a otevře se samo, až se první zavře. Starší prohlížeč bez navigator.locks pustí aplikaci bez hlídání. */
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
let trezor=null;   // {raw, heslo, obal, data:{klíč: text}} – jen v paměti
let trezorFronta=Promise.resolve();
const vTrezoru=k=>!!trezor&&TREZOR_KLICE.includes(k);
const ldS=k=>vTrezoru(k)?(trezor.data[k]??null):localStorage.getItem(k);
function zapS(k,text){if(vTrezoru(k)){trezor.data[k]=text;trezorUloz()}else localStorage.setItem(k,text)}
const trezorNaDisku=()=>{try{return JSON.parse(localStorage.getItem(LS_TREZOR)||'null')}catch(e){return null}};
/* zápisy jdou za sebou, aby starší nepřepsal novější */
function trezorUloz(){
  const t=trezor;
  trezorFronta=trezorFronta.then(async()=>{
    const d=await aesZasifruj(t.raw,new TextEncoder().encode(JSON.stringify(t.data)));
    localStorage.setItem(LS_TREZOR,JSON.stringify({v:1,heslo:t.obal,...d}));
    ulozeniChyba=false;
  }).catch(()=>oznacChybuUlozeni());
  return trezorFronta;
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
  trezor={raw,heslo,obal:t.heslo,data:JSON.parse(new TextDecoder().decode(await aesRozsifruj(raw,t)))};
  /* dřívější verze ukládaly i záznamy o používání a nastavení odesílání: smazat */
  const stare=Object.keys(trezor.data).filter(k=>!TREZOR_KLICE.includes(k));
  stare.forEach(k=>delete trezor.data[k]);
  if(stare.length||t.spravce)await trezorUloz();
}
async function trezorOdemkni(heslo){const t=trezorNaDisku();await trezorOtevri(t,await rozbalHeslem(t.heslo,heslo),heslo)}
/* ---- zamykací obrazovka; splní se po odemčení ---- */
function zamek(){
  return new Promise(hotovo=>{
    const t=trezorNaDisku(), m=document.createElement('div');m.className='zamek';
    const pole=(id,popis)=>`<label>${popis}<input type="password" id="${id}" autocomplete="${t?'current-password':'new-password'}"></label>`;
    m.innerHTML=`<form class="box fg">
      <h3 class="full">${t?'Zadej heslo':'Nastav si heslo'}</h3>
      <div class="full fg" style="grid-template-columns:1fr">${t?pole('zHeslo','Heslo'):pole('zHeslo','Nové heslo')+pole('zHeslo2','Heslo znovu')}</div>
      ${t?'':`<div class="hint full">Aspoň ${HESLO_MIN} znaků. Zapiš si ho, bez něj se k datům nedostaneš.</div>`}
      <div class="hint full" id="zErr" style="color:#a32020"></div>
      <button class="primary full" id="zOk">${t?'Odemknout':'Uložit heslo'}</button></form>`;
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
      }catch(x){q('#zOk').disabled=false;err(t?'Špatné heslo.':'Nepodařilo se uložit: '+x.message)}
    };
    q('#zHeslo').focus();
  });
}
