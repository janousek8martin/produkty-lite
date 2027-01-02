"use strict";
/* Heslo, klíč správce a automatický zámek (obrazovky). Šifrování je v sifra.js, uložení v trezor.js. */
const SPRAVCE_MIN=12;      // nejkratší heslo ke klíči správce
const ZAMEK_MIN=30;        // po kolika minutách bez práce se aplikace zamkne
const RELACE_MIN=ZAMEK_MIN; // obnovení stránky (F5) nechce heslo, dokud by se aplikace sama nezamkla

/* ---------- přihlášení přes obnovení stránky ----------
   Jen v sessionStorage (zmizí se zavřením panelu) a zašifrované klíčem zařízení, který nejde z prohlížeče vyexportovat. */
const SS_RELACE='produkty-lite-relace', SS_CAS='produkty-lite-relace-cas';
const relaceZrus=()=>{sessionStorage.removeItem(SS_RELACE);sessionStorage.removeItem(SS_CAS)};
async function relaceUloz(){
  try{
    const d=new TextEncoder().encode(JSON.stringify({raw:b64(trezor.raw),heslo:trezor.heslo}));
    sessionStorage.setItem(SS_RELACE,JSON.stringify(await aesZasifruj(await klicZarizeni(),d)));
    sessionStorage.setItem(SS_CAS,String(Date.now()));
  }catch(e){relaceZrus()}    // bez klíče zařízení se prostě bude chtít heslo
}
/* true = data otevřena bez hesla */
async function relaceObnov(){
  const o=sessionStorage.getItem(SS_RELACE), t=trezorNaDisku();
  if(!o||!t||!(Date.now()-+sessionStorage.getItem(SS_CAS)<RELACE_MIN*60000)){relaceZrus();return false}
  try{
    const r=JSON.parse(new TextDecoder().decode(await aesRozsifruj(await klicZarizeniNacti(),JSON.parse(o))));
    await trezorOtevri(t,unb64(r.raw),r.heslo);
    return true;
  }catch(e){trezor=null;relaceZrus();return false}
}
window.addEventListener('pagehide',()=>{if(sessionStorage.getItem(SS_RELACE)&&!zamyka&&!maZamknout())sessionStorage.setItem(SS_CAS,String(posledniAkce))});

/* ---------- Více → Heslo a správce ---------- */
async function spravaHesla(){
  const v=spravceKlic(), m=document.createElement('div');m.className='modal';
  const kod=v?await kodKlice(v):'';
  m.innerHTML=`<div class="box"><h3>Heslo a správce</h3>
    <p>${v?`Klíč správce je nastavený, kód <b>${kod}</b>. Zálohu otevře jen správce.`:'Klíč správce není nastavený. Zapomenuté heslo nejde obnovit a zálohu otevře každý, kdo zná heslo do aplikace.'}${SCHRANKA.url?` Automatické zálohy: ${schrankaZapnuta()?'zapnuté'+(zalohaStav.odeslano?', poslední '+fmtTs(zalohaStav.odeslano):''):'vypnuté'}.`:''}</p>
    <div class="sloupec"><button data-klik="zmenHeslo">Změnit heslo</button>
      <button data-klik="vlozKlic">${v?'Vyměnit klíč správce':'Nastavit klíč správce'}</button>
      ${SCHRANKA.url&&v?'<button data-klik="nastavSchranku">Automatické zálohy</button>':''}
      <button data-klik="vytvorKlic">Vytvořit nový klíč (jen správce)</button></div>
    <div class="row"><button class="ghost">Zavřít</button></div></div>`;
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('button'))m.remove()});
  document.body.appendChild(m);
}
/* dvě stejná hesla s nejmenší délkou; vrací text chyby, nebo '' */
const chybaHesla=(a,b,min)=>a.length<min?`Heslo musí mít aspoň ${min} znaků.`:a!==b?'Hesla se neshodují.':'';
async function zmenHeslo(){
  const v=await dialog({title:'Změnit heslo',fields:[{k:'s',label:'Dosavadní heslo',req:true,pass:true},{k:'h',label:'Nové heslo',req:true,pass:true},{k:'h2',label:'Nové heslo znovu',req:true,pass:true}],ok:'Změnit'});
  if(!v)return;
  const ch=chybaHesla(v.h,v.h2,HESLO_MIN);if(ch){toast(ch);return}
  try{await rozbalObal(trezorNaDisku(),v.s)}catch(e){toast('Dosavadní heslo nesedí.');return}
  try{await zmenHesloNa(v.s,v.h);await relaceUloz();toast('Heslo změněno.')}catch(e){toast('Heslo se nepodařilo změnit, platí původní.')}
}
/* Správce si vytvoří dva soubory: tajný si nechá, druhý se vloží do aplikace uživatelky. Nic z toho se v aplikaci neukládá. */
async function vytvorKlic(){
  const v=await dialog({title:'Nový klíč správce',text:'Vzniknou dva soubory. <b>Tajný klíč</b> si nech jen ty, mimo počítač uživatelky a aspoň ve dvou kopiích. <b>Klíč do aplikace</b> se vloží do její aplikace.',
    fields:[{k:'h',label:`Heslo k tajnému klíči (aspoň ${SPRAVCE_MIN} znaků)`,req:true,pass:true},{k:'h2',label:'Heslo znovu',req:true,pass:true}],ok:'Vytvořit'});
  if(!v)return;
  const ch=chybaHesla(v.h,v.h2,SPRAVCE_MIN);if(ch){toast(ch);return}
  const k=await noveKlice(v.h);
  await nactiSoukromy(k,v.h);          // než se soubor vydá, ověří, že jde otevřít
  stahni('spravce-TAJNY-klic',k);
  setTimeout(()=>stahni('spravce-klic-do-aplikace',{format:KLIC_FORMAT,verze:1,verejny:k.verejny}),600);   // druhé stažení hned po prvním Safari umí zahodit
  await dialog({title:'Klíč je vytvořený',text:`Kód klíče je <b>${await kodKlice(k.verejny)}</b>. Stejný kód musí ukázat aplikace uživatelky po vložení klíče. Zkontroluj, že se stáhly oba soubory.`,ok:'Rozumím'});
}
async function otevriKlicSpravce(soubor,heslo){const k=JSON.parse(await soubor.text());return {verejny:k.verejny,soukromy:await nactiSoukromy(k,heslo)}}
async function vlozKlic(){
  const nyni=spravceKlic();
  const v=await dialog({title:nyni?'Vyměnit klíč správce':'Nastavit klíč správce',text:nyni?'Výměnu musí potvrdit dosavadní správce.':'Od té chvíle zálohu otevře jen správce a data půjdou otevřít jen v tomhle prohlížeči.',
    fields:[...(nyni?[{k:'s',label:'Dosavadní tajný klíč (soubor)',req:true,soubor:true},{k:'h',label:'Heslo k dosavadnímu klíči',req:true,pass:true}]:[]),{k:'n',label:'Klíč do aplikace (soubor)',req:true,soubor:true}],ok:'Nastavit'});
  if(!v)return;
  if(nyni){
    try{const s=await otevriKlicSpravce(v.s,v.h);await rozbalSpravci(trezor.spravce,s.soukromy)}
    catch(e){toast('Dosavadní klíč nesedí, nic se nezměnilo.');return}
  }
  let novy;
  try{const k=JSON.parse(await v.n.text());if(k.format!==KLIC_FORMAT)throw new Error();novy={kty:'RSA',n:k.verejny.n,e:k.verejny.e,alg:'RSA-OAEP-256',ext:true};await obalSpravci(nahodne(32),novy)}
  catch(e){toast('Tohle není klíč správce.');return}
  const kod=await kodKlice(novy);
  if(!await dialog({title:'Souhlasí kód?',text:`Kód klíče je <b>${kod}</b>. Porovnej ho s kódem, který má správce.`,ok:'Souhlasí, nastavit'}))return;
  try{await nastavSpravce(novy);toast('Klíč správce nastaven. Udělej novou zálohu.')}catch(e){toast('Klíč se nepodařilo nastavit, nic se nezměnilo.')}
}

/* ---------- automatický zámek ----------
   Zamčení = uložit, zahodit všechna data z paměti (nové načtení stránky) a chtít heslo.
   Rozepsaná karta se uloží zašifrovaně a po odemčení se otevře znovu. */
let posledniAkce=Date.now(), zamyka=false;
const maZamknout=(ted=Date.now())=>!!trezor&&ted-posledniAkce>=ZAMEK_MIN*60000;
async function zamkni(){
  if(zamyka||!trezor)return;
  zamyka=true;
  if(editing&&editBak&&rozpracovano())svJ(LS_ROZEPSANO,{cur,bak:editBak});
  save(true);await trezorFronta;
  if(ulozeniChyba){zamyka=false;posledniAkce=Date.now();return}   // neuložená data se nesmí zahodit
  relaceZrus();
  location.reload();
}
['pointerdown','keydown','wheel'].forEach(typ=>window.addEventListener(typ,e=>{
  if(zamyka||maZamknout()){e.stopPropagation();if(typ!=='wheel'&&e.cancelable)e.preventDefault();zamkni();return}   // první dotek po dlouhé pauze jen zamkne
  posledniAkce=Date.now();
},{capture:true,passive:typ==='wheel'}));
const hlidej=()=>{if(maZamknout())zamkni()};
setInterval(hlidej,15000);
document.addEventListener('visibilitychange',hlidej);window.addEventListener('focus',hlidej);
/* po odemčení: vrátí rozepsanou kartu do úpravy */
function vratRozepsane(){
  const r=ldJ(LS_ROZEPSANO,null);if(!r)return;
  const c=cards.find(x=>x.id===r.cur.id);
  if(r.bak.nova&&!c)cards.unshift(r.cur);else if(c)cards[cards.indexOf(c)]=r.cur;else{smazS(LS_ROZEPSANO);return}
  editing=true;editBak=r.bak;
  history.replaceState(null,'',`#karta-${r.cur.id}-edit`);
  smazS(LS_ROZEPSANO);
}
