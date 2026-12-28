"use strict";
/* Tisk pro odběratele. Rozhodnutí vlastníka 22. 12. 2026: název, kód a kategorie, datum, výchozí pohled, výkresy a kusovník.
   Nikdy: ceny, hřebíky, nosnost (nezaručujeme ji, aby se na ni odběratel neodvolával), poznámku pro výrobu,
   popis, jakost ani číslo verze. Funkce je čistá (vrací HTML), aby šlo testovat, že tam nic interního není. */
const TISK_YAW=-0.62, TISK_PITCH=0.5;   // stejný pohled jako DEF_YAW a DEF_PITCH v ui.js
function zakaznickyTisk(K){
  const P=K.p;
  if(missing(P).length)return null;
  const e=eff(P), g=geom(e);
  const iso=render3D(g.boxes,{w:600,h:460,yaw:g.rez?-0.35:TISK_YAW,pitch:g.rez?0.45:TISK_PITCH,pad:10,sw:1.2});
  const v=views(e,g);
  const hdr=`<div class="ph"><div><h1>${esc(K.nazev||'Produkt')}</h1><div>${esc(K.kod||'')} · ${esc(katName(K.kat||'paleta'))}</div></div>
    <div class="rev">${new Date().toLocaleDateString('cs-CZ')}</div></div>`;
  const box=(t,obsah,cls='')=>`<div class="pbox ${cls}"><h3>${t}</h3>${obsah}</div>`;
  const kus=box(g.rez?'Kusovník':'Kusovník – 1 paleta',tableKus(kusovnik(e,g)),'wide');
  const boxy=box('Výchozí pohled',iso)+box(v[0].t,v[0].svg)+(g.rez?'':box(v[1].t,v[1].svg,'wide'))+kus;
  return `${hdr}<div class="pgrid cust">${boxy}</div>`;
}

/* Titulní strana výrobního plánu: totéž co pro odběratele a k tomu údaje pro výrobu (bez cen). */
function titulniStrana(K){
  const zaklad=zakaznickyTisk(K);if(!zaklad)return '';
  const e=eff(K.p), g=geom(e);
  const radky=[['Verze karty',K.rev||1],['Rozměr (D × Š × V)',`${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm`],
    ['Nohy',`${g.n} × ${g.k} kostky`],['Vrchní desky',`${[...g.vzor].map(c=>c==='U'?'Ú':'Š').join('-')}, mezera ${fmt(g.gap)} mm`],
    ['Rám',g.spodek==='ram'?'s rámem':'bez rámu'],['Spodní desky',g.fz?'frézované':'nefrézované'],['Rohy',g.rz?'zkosené':'nezkosené'],['Tepelná úprava',K.p.ispm?'ISPM 15':'bez úpravy'],
    ['Jakost řeziva',`${JAKOST[K.p.jakost||2].n} a lepší`],['Řezivo',material(K).sk.n],
    ['Objem dřeva',`${(kusovnik(e,g).reduce((a,r)=>a+r.d*r.s*r.t*r.ks,0)/1e9).toFixed(4).replace('.',',')} m³ / ks`]];
  if(K.popis)radky.push(['Popis',K.popis]);
  if(K.poznamka)radky.push(['Poznámka pro výrobu',K.poznamka]);
  return `<div class="titul">${zaklad}<div class="pgrid vyroba">
    <div class="pbox"><h3>Výrobní údaje</h3><table><tbody>${radky.map(([a,b])=>`<tr><td>${a}</td><td class="note">${esc(b)}</td></tr>`).join('')}</tbody></table></div>
    <div class="pbox"><h3>Hřebíky – 1 paleta (odhad)</h3>${tableHreb(hrebiky(e,g))}</div></div>
    <div class="podpis"><span>Vyrobil(a):</span><span>Počet kusů:</span><span>Zkontroloval(a):</span><span>Datum:</span></div></div>`;
}

/* tabulky kusovníku a hřebíků (obrazovka i tisk) */
function tableKus(kus){
  return `<table><thead><tr><th>Díl</th><th class="n">D × Š × T (mm)</th><th class="n">ks</th></tr></thead><tbody>${
    kus.map(r=>`<tr><td>${esc(r.dil)}${r.pozn?`<br><small style="color:var(--muted)">${esc(r.pozn)}</small>`:''}</td><td class="n">${fmt(r.d)} × ${fmt(r.s)} × ${fmt(r.t)}</td><td class="n">${r.ks}</td></tr>`).join('')
  }</tbody><tfoot><tr><td>Celkem dílů</td><td></td><td class="n">${kus.reduce((a,r)=>a+r.ks,0)}</td></tr></tfoot></table>`;
}
function tableHreb(hr){
  return `<table><thead><tr><th>Místo</th><th>Typ</th><th class="n">ks</th></tr></thead><tbody>${
    hr.map(r=>`<tr><td>${esc(r.misto)}<br><small class="kr" style="color:var(--muted)">${r.kriz} ${r.misto.startsWith('Vrch')?'křížení':'kostek'}</small></td><td>${esc(r.typ||'—')}</td><td class="n">${r.ks}</td></tr>`).join('')
  }</tbody><tfoot><tr><td>Celkem</td><td></td><td class="n">${hr.reduce((a,r)=>a+r.ks,0)}</td></tr></tfoot></table>`;
}
