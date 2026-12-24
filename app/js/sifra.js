"use strict";
/* Šifrování (vestavěné WebCrypto prohlížeče). Jen čisté funkce, bez obrazovky a bez úložiště.
   Obsah se šifruje náhodným klíčem (AES-GCM 256). Ten klíč se zabalí heslem (PBKDF2-SHA-256). */
const SIFRA_FORMAT='produkty-lite-sifra', PBKDF_ITER=600000;
const b64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const nahodne=n=>crypto.getRandomValues(new Uint8Array(n));
const aesKlic=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function aesZasifruj(raw,bytes){const iv=nahodne(12);return {iv:b64(iv),data:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKlic(raw),bytes))}}
async function aesRozsifruj(raw,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},await aesKlic(raw),unb64(o.data)))}
async function zHesla(heslo,salt,iter){
  const z=await crypto.subtle.importKey('raw',new TextEncoder().encode(heslo),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},z,256));
}
async function obalHeslem(raw,heslo){const salt=nahodne(16);return {salt:b64(salt),iter:PBKDF_ITER,...await aesZasifruj(await zHesla(heslo,salt,PBKDF_ITER),raw)}}
/* vyhodí chybu, když heslo nesedí */
const rozbalHeslem=async(o,heslo)=>aesRozsifruj(await zHesla(heslo,unb64(o.salt),o.iter),o);

async function zasifruj(objekt,{heslo,obsah}){
  if(!heslo)throw new Error('Chybí heslo.');
  const raw=nahodne(32), o={format:SIFRA_FORMAT,verze:1,obsah};
  o.heslo=await obalHeslem(raw,heslo);
  return Object.assign(o,await aesZasifruj(raw,new TextEncoder().encode(JSON.stringify(objekt))));
}
async function rozsifruj(o,{heslo}){
  if(!o||o.format!==SIFRA_FORMAT)throw new Error('Není to zašifrovaný soubor aplikace.');
  if(+o.verze>1)throw new Error('Soubor je z novější verze aplikace.');
  const raw=await rozbalHeslem(o.heslo,heslo);
  return JSON.parse(new TextDecoder().decode(await aesRozsifruj(raw,o)));
}
