"use strict";
/* Výstup pro zákazníka (krok 10). Rozhodnutí vlastníka 19. a 20. 12. 2026: zákazník dostane JEN model, rozměry a výkresy.
   Nikdy: ceny, kusovník, hřebíky, nosnost (nezaručujeme ji, aby se na ni zákazník neodvolával), poznámku pro výrobu,
   popis, jakost ani číslo verze. Funkce je čistá (vrací HTML), aby šlo testovat, že tam nic interního není. */
const TISK_YAW=-0.62, TISK_PITCH=0.5;   // stejný pohled jako DEF_YAW a DEF_PITCH v ui.js
function zakaznickyTisk(K){
  const P=K.p;
  if(missing(P).length)return null;
  const e=eff(P), g=geom(e);
  const iso=render3D(g.boxes,{w:600,h:330,yaw:g.rez?-0.35:TISK_YAW,pitch:g.rez?0.45:TISK_PITCH,pad:10,sw:0.8});
  const v=views(e,g);
  const hdr=`<div class="ph"><div><h1>${esc(K.nazev||'Produkt')}</h1><div>${esc(K.kod||'')}</div></div>
    <div class="rev"><small>${new Date().toLocaleDateString('cs-CZ')}</small></div></div>`;
  const rozm=g.rez?`<span><b>Průřez:</b> ${fmt(g.H)} × ${fmt(g.W)} mm</span><span><b>Délka:</b> ${fmt(g.L)} mm</span>`
    :`<span><b>Rozměr:</b> ${fmt(g.L)} × ${fmt(g.W)} × ${fmt(g.H)} mm</span>`;
  const boxes=g.rez?`<div class="pbox"><h3>Model</h3>${iso}</div><div class="pbox"><h3>${v[0].t}</h3>${v[0].svg}</div>`
    :`<div class="pbox"><h3>Model</h3>${iso}</div><div class="pbox"><h3>${v[0].t}</h3>${v[0].svg}</div><div class="pbox wide"><h3>${v[1].t}</h3>${v[1].svg}</div>`;
  return `${hdr}<div class="meta">${rozm}</div><div class="pgrid">${boxes}</div>`;
}
