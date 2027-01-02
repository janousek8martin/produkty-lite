"use strict";
/* Service worker: aplikace funguje i bez internetu.
   VERZE se při nasazení nahradí otiskem commitu (viz .github/workflows/pages.yml). Při nové verzi se stará mezipaměť smaže,
   ale nová verze se zapne až po klepnutí na „Obnovit“ v aplikaci (aby nikdo nepřišel o rozpracovanou kartu).
   Lokálně (VERZE zůstává „__VERZE__“) se nic neukládá, ať vývoj nepracuje se starými soubory. */
const VERZE='__VERZE__';
const DEV=VERZE.startsWith('__');
const CACHE='produkty-lite-'+VERZE;
/* Všechny soubory aplikace. Když přidáš nový soubor do index.html, přidej ho i sem (hlídá to tests/index.html). */
const SOUBORY=['./','index.html','manifest.webmanifest','css/styl.css',
  'js/util.js','js/sifra.js','js/trezor.js','js/soubor.js','js/odberatele.js','js/data.js','js/core.js','js/jig.js','js/plan.js','js/cenik.js','js/zaloha.js','js/validace.js','js/nosnost.js','js/tisk.js','js/vyroba.js','js/schranka.js','js/zabezpeceni.js','js/ui.js','js/engine.js','js/pwa.js','js/start.js',
  'icons/apple-touch-icon.png','icons/ikona-192.png','icons/ikona-512.png'];

self.addEventListener('install',e=>{
  if(DEV)return;
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SOUBORY)));
});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith('produkty-lite-')&&k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(DEV||r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;
  e.respondWith((async()=>{
    const z=await caches.match(r,{ignoreSearch:true});
    if(z)return z;
    try{return await fetch(r)}
    catch(err){
      if(r.mode==='navigate'){const i=await caches.match('index.html');if(i)return i}
      throw err;
    }
  })());
});
