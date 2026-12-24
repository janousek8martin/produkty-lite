"use strict";
/* Pomocné funkce: ukládání do localStorage, formát čísel. */
/* ldS a zapS jsou v trezor.js: citlivé klíče čtou a zapisují zašifrovaně */
const ldJ=(k,d)=>{try{return JSON.parse(ldS(k)||'null')??d}catch(e){return d}};
let ulozeniChyba=false;
function oznacChybuUlozeni(){ulozeniChyba=true;if(typeof hlasChybuUlozeni==='function')hlasChybuUlozeni()}
const svJ=(k,v)=>{try{zapS(k,JSON.stringify(v));return true}catch(e){oznacChybuUlozeni();return false}};
const n2=(v,d=2)=>(+v).toLocaleString('cs-CZ',{minimumFractionDigits:d,maximumFractionDigits:d});
const numCz=s=>{s=String(s??'').trim().replace(/\s/g,'').replace(',','.');const v=parseFloat(s);return isFinite(v)?v:NaN};
const denKlic=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
