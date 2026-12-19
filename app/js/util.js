"use strict";
/* Pomocné funkce: ukládání do localStorage, formát čísel. */
const ldJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}};
const svJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const n2=(v,d=2)=>(+v).toLocaleString('cs-CZ',{minimumFractionDigits:d,maximumFractionDigits:d});
const numCz=s=>{s=String(s??'').trim().replace(/\s/g,'').replace(',','.');const v=parseFloat(s);return isFinite(v)?v:NaN};
