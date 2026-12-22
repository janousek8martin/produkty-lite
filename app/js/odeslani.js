"use strict";
/* Jednou měsíčně pošle zašifrovaná data správci. Adresa a veřejný klíč přijdou v zašifrovaném souboru od správce
   (nejsou v repozitáři ani na webu). Otevřít data umí jen správce se svým soukromým klíčem. */
const LS_SPRAVA='produkty-lite-sprava', LS_ODESLANO='produkty-lite-odeslano';
const spravaNacti=()=>ldJ(LS_SPRAVA,null);
const spravaPlatna=s=>!!s&&typeof s.url==='string'&&s.url.startsWith('https://script.google.com/')&&!!s.klic&&s.klic.kty==='RSA';
async function spravaUloz(s){
  if(!spravaPlatna(s))return false;
  svJ(LS_SPRAVA,{url:s.url,klic:s.klic});
  await trezorSpravce(s.klic);
  return true;
}
const odeslatTed=(sprava,odeslano,mesic)=>spravaPlatna(sprava)&&odeslano!==mesic;
let odesilaSe=false;
async function odesliMesicne(){
  const s=spravaNacti(), mesic=statDenKlic().slice(0,7);
  if(odesilaSe||!odeslatTed(s,ldJ(LS_ODESLANO,null),mesic)||!navigator.onLine)return;
  odesilaSe=true;
  try{
    const o=await zasifruj(zalohaData(),{verejny:s.klic,obsah:'zaloha'});
    /* no-cors: odpověď skriptu nejde přečíst; chyba sítě vyhodí výjimku a zkusí se to příště */
    await fetch(s.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o)});
    svJ(LS_ODESLANO,mesic);
  }catch(e){}
  odesilaSe=false;
}
