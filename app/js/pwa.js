"use strict";
/* Aplikace na ploše a offline: registrace service workeru, nabídka aktualizace, nápověda pro přidání na plochu (iPhone, iPad). */
const LS_INST='produkty-lite-instalace';
const jeStandalone=()=>window.navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);
const jeIos=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);

function pwaStart(){
  if(!('serviceWorker' in navigator))return;
  const meloRizeni=!!navigator.serviceWorker.controller;   // při úplně první návštěvě se nesmí stránka sama znovu načíst
  let obnovuje=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!meloRizeni||obnovuje)return;obnovuje=true;location.reload()});
  navigator.serviceWorker.register('sw.js').then(reg=>{
    const cekaji=()=>{if(reg.waiting&&navigator.serviceWorker.controller)pwaNabidka(reg.waiting)};
    cekaji();
    reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')cekaji()})});
    setInterval(()=>reg.update().catch(()=>{}),60*60*1000);   // kontrola nové verze každou hodinu, když je aplikace otevřená
  }).catch(()=>{});
}
function pwaNabidka(w){
  if(document.getElementById('pwaBar'))return;
  const d=document.createElement('div');d.id='pwaBar';d.className='pwabar';
  d.innerHTML='<span>Je k dispozici nová verze aplikace.</span><button class="primary" id="pwaObnov">Obnovit</button><button id="pwaPozdeji">Později</button>';
  document.body.appendChild(d);
  document.getElementById('pwaPozdeji').onclick=()=>d.remove();
  document.getElementById('pwaObnov').onclick=()=>{
    if(typeof editing!=='undefined'&&editing&&!confirm('Máš rozpracovanou úpravu karty. Po obnovení se ztratí. Obnovit i tak?'))return;
    w.postMessage('SKIP_WAITING');
  };
}
/* nápověda nad seznamem produktů (jen na iPhonu a iPadu v Safari, dokud není aplikace na ploše a hláška není zavřená) */
function instalaceBar(){
  if(!jeIos()||jeStandalone()||ldJ(LS_INST,false))return '';
  return `<div class="stalebar"><span><b>Aplikace na plochu:</b> v Safari klepni na Sdílet (čtvereček se šipkou) a vyber „Přidat na plochu“. Pozor: aplikace na ploše má <b>vlastní úložiště</b>, karty a ceník ze Safari v ní nebudou. Nejdřív udělej zálohu a v aplikaci z plochy ji načti tlačítkem Import.</span> <button onclick="zalohuj()">Zálohovat teď</button><button onclick="svJ(LS_INST,true);renderMain()">Rozumím</button></div>`;
}
