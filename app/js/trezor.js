"use strict";
/* Zašifrované úložiště v zařízení. Po zadání hesla se data rozšifrují do paměti, do prohlížeče se zapisují jen zašifrovaná.
   Klíče ze seznamu TREZOR_KLICE nikdy neleží v localStorage nezašifrované. */
const LS_TREZOR='produkty-lite-trezor';
const TREZOR_KLICE=['produkty-lite-karty-v1','produkty-lite-cenik-v1','produkty-lite-stat','produkty-lite-odberatele','produkty-lite-sprava'];
const HESLO_MIN=8;
let trezor=null;   // {raw, heslo, obal, spravce, data:{klíč: text}} – jen v paměti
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
    localStorage.setItem(LS_TREZOR,JSON.stringify({v:1,heslo:t.obal,spravce:t.spravce,...d}));
    ulozeniChyba=false;
  }).catch(()=>oznacChybuUlozeni());
  return trezorFronta;
}
/* první spuštění: založí trezor a přesune do něj data, která dřív ležela nezašifrovaná */
async function trezorZaloz(heslo){
  const raw=nahodne(32), data={};
  TREZOR_KLICE.forEach(k=>{const v=localStorage.getItem(k);if(v!==null)data[k]=v});
  trezor={raw,heslo,obal:await obalHeslem(raw,heslo),spravce:null,data};
  await trezorUloz();
  if(!trezorNaDisku())throw new Error('Zašifrovaná data se nepodařilo uložit.');
  TREZOR_KLICE.forEach(k=>localStorage.removeItem(k));
}
async function trezorOtevri(t,raw,heslo){
  trezor={raw,heslo,obal:t.heslo,spravce:t.spravce||null,data:JSON.parse(new TextDecoder().decode(await aesRozsifruj(raw,t)))};
}
async function trezorOdemkni(heslo){const t=trezorNaDisku();await trezorOtevri(t,await rozbalHeslem(t.heslo,heslo),heslo)}
/* zapomenuté heslo: správce přinese svůj klíč a nastaví se nové heslo */
async function trezorObnov(soubor,hesloKlice,noveHeslo){
  const t=trezorNaDisku(), raw=await rozbalSpravci(t.spravce,await nactiSoukromy(soubor,hesloKlice));
  await trezorOtevri(t,raw,noveHeslo);
  trezor.obal=await obalHeslem(raw,noveHeslo);
  await trezorUloz();
}
async function trezorSpravce(verejny){if(trezor){trezor.spravce=await obalSpravci(trezor.raw,verejny);await trezorUloz()}}

/* ---- zamykací obrazovka; splní se po odemčení ---- */
function zamek(){
  return new Promise(hotovo=>{
    const t=trezorNaDisku(), m=document.createElement('div');m.className='zamek';
    const pole=(id,popis)=>`<label>${popis}<input type="password" id="${id}" autocomplete="${t&&id==='zHeslo'?'current-password':'new-password'}"></label>`;
    const forma=obnova=>{
      m.innerHTML=`<form class="box fg">
        <h3 class="full">${obnova?'Obnova hesla':t?'Zadej heslo':'Nastav si heslo'}</h3>
        ${obnova?`<label class="full">Soubor s klíčem správce<input type="file" id="zKlic" accept=".json,application/json"></label><label class="full">Heslo ke klíči<input type="password" id="zKlicHeslo"></label>`:''}
        <div class="full fg" style="grid-template-columns:1fr">${pole('zHeslo',obnova||!t?'Nové heslo':'Heslo')}${obnova||!t?pole('zHeslo2','Heslo znovu'):''}</div>
        ${t||obnova?'':`<div class="hint full">Aspoň ${HESLO_MIN} znaků. Zapiš si ho, bez něj se k datům nedostaneš.</div><div class="hint full">Aplikace zaznamenává, jak se používá, a jednou měsíčně posílá data správci.</div>`}
        <div class="hint full" id="zErr" style="color:#a32020"></div>
        <button class="primary full" id="zOk">${t&&!obnova?'Odemknout':'Uložit heslo'}</button>
        ${t&&t.spravce?`<button type="button" class="ghost full" id="zJinak">${obnova?'Zpět':'Zapomenuté heslo'}</button>`:''}</form>`;
      const q=s=>m.querySelector(s), err=x=>q('#zErr').textContent=x;
      const j=q('#zJinak');if(j)j.onclick=()=>forma(!obnova);
      q('form').onsubmit=async e=>{
        e.preventDefault();
        const h=q('#zHeslo').value.trim();
        if(obnova||!t){
          if(h.length<HESLO_MIN)return err(`Heslo musí mít aspoň ${HESLO_MIN} znaků.`);
          if(h!==q('#zHeslo2').value.trim())return err('Hesla se neshodují.');
        }
        q('#zOk').disabled=true;err('');
        try{
          if(obnova)await trezorObnov(JSON.parse(await q('#zKlic').files[0].text()),q('#zKlicHeslo').value.trim(),h);
          else if(t)await trezorOdemkni(h);
          else await trezorZaloz(h);
          m.remove();hotovo();
        }catch(x){q('#zOk').disabled=false;err(obnova?'Klíč nebo heslo ke klíči nesedí.':t?'Špatné heslo.':'Nepodařilo se uložit: '+x.message)}
      };
      q('#zHeslo').focus();
    };
    document.body.appendChild(m);
    forma(false);
  });
}
