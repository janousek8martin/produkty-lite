"use strict";
/* Šifrování (vestavěné WebCrypto prohlížeče). Jen čisté funkce, bez obrazovky a bez úložiště.
   Obsah se šifruje náhodným klíčem (AES-GCM 256). Ten klíč se zabalí heslem (PBKDF2-SHA-256) a/nebo veřejným
   klíčem správce (RSA-OAEP). Soukromý klíč správce je jen v souboru u správce, do gitu nepatří. */
const SIFRA_FORMAT='produkty-lite-sifra', KLIC_FORMAT='produkty-lite-klic', PBKDF_ITER=600000;
const b64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const nahodne=n=>crypto.getRandomValues(new Uint8Array(n));
const RSA={name:'RSA-OAEP',hash:'SHA-256'};
/* klíč: bajty, nebo hotový klíč, který z prohlížeče nejde vyexportovat (klíč zařízení) */
const aesKlic=raw=>raw instanceof CryptoKey?Promise.resolve(raw):crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function aesZasifruj(raw,bytes){const iv=nahodne(12);return {iv:b64(iv),data:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKlic(raw),bytes))}}
async function aesRozsifruj(raw,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},await aesKlic(raw),unb64(o.data)))}
async function zHesla(heslo,salt,iter){
  const z=await crypto.subtle.importKey('raw',new TextEncoder().encode(heslo),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},z,256));
}
async function obalHeslem(raw,heslo){const salt=nahodne(16);return {salt:b64(salt),iter:PBKDF_ITER,...await aesZasifruj(await zHesla(heslo,salt,PBKDF_ITER),raw)}}
/* vyhodí chybu, když heslo nesedí */
const rozbalHeslem=async(o,heslo)=>aesRozsifruj(await zHesla(heslo,unb64(o.salt),o.iter),o);
async function obalSpravci(raw,verejny){return b64(await crypto.subtle.encrypt({name:'RSA-OAEP'},await crypto.subtle.importKey('jwk',verejny,RSA,false,['encrypt']),raw))}
const rozbalSpravci=async(s,soukromy)=>new Uint8Array(await crypto.subtle.decrypt({name:'RSA-OAEP'},soukromy,unb64(s)));

/** @param {any} objekt @param {{heslo?:string,verejny?:JsonWebKey,obsah:string}} volby @returns {Promise<SifrovanySoubor>} */
async function zasifruj(objekt,{heslo,verejny,obsah}){
  if(!heslo&&!verejny)throw new Error('Chybí heslo i klíč správce.');
  const raw=nahodne(32), o={format:SIFRA_FORMAT,verze:heslo?1:2,obsah};
  if(heslo)o.heslo=await obalHeslem(raw,heslo);
  if(verejny)o.spravce=await obalSpravci(raw,verejny);
  return Object.assign(o,await aesZasifruj(raw,new TextEncoder().encode(JSON.stringify(objekt))));
}
/** @param {SifrovanySoubor} o @param {{heslo?:string,soukromy?:CryptoKey}} volby */
async function rozsifruj(o,{heslo,soukromy}){
  if(!o||o.format!==SIFRA_FORMAT)throw new Error('Není to zašifrovaný soubor aplikace.');
  if(+o.verze>2)throw new Error('Soubor je z novější verze aplikace.');
  if(!soukromy&&!o.heslo)throw new Error('Soubor otevře jen správce svým klíčem.');
  const raw=soukromy&&o.spravce?await rozbalSpravci(o.spravce,soukromy):await rozbalHeslem(o.heslo,heslo);
  return JSON.parse(new TextDecoder().decode(await aesRozsifruj(raw,o)));
}
/* krátký kód klíče, aby šlo na obou počítačích porovnat, že je to ten samý */
async function kodKlice(verejny){
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verejny.n)));
  return [...h.slice(0,4)].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase().replace(/^(.{4})/,'$1-');
}
/* nový pár klíčů správce; soukromý je v souboru zašifrovaný heslem */
async function noveKlice(heslo){
  const k=await crypto.subtle.generateKey({...RSA,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt']);
  const verejny=await crypto.subtle.exportKey('jwk',k.publicKey);
  return {format:KLIC_FORMAT,verze:1,verejny,soukromy:await zasifruj(await crypto.subtle.exportKey('jwk',k.privateKey),{heslo,obsah:'klic'})};
}
async function nactiSoukromy(soubor,heslo){
  if(!soubor||soubor.format!==KLIC_FORMAT)throw new Error('Tohle není soubor s klíčem správce.');
  return crypto.subtle.importKey('jwk',await rozsifruj(soubor.soukromy,{heslo}),RSA,false,['decrypt']);
}
