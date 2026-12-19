/* Zlaté testy: porovná výpočty aplikace s referenčními čísly z prototypu (zlate.js).
   Engine = objekt s funkcemi aplikace: { setCenik(c), eff(p), geom(p), kusovnik(p,g), hrebiky(p,g), cenaKarty(c), warnings(p,g) }.
   Čísla se smí změnit jen vědomě: každá oprava s čísly před a po (viz CLAUDE.md). */
function spustitZlate(Z, E, tol = 1e-9) {
  const res = [];
  const blizko = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)) : a === b;
  const porovnej = (cesta, o, c) => {          // o = očekávané (zlaté), c = skutečné
    if (o !== null && typeof o === 'object') {
      if (c === null || typeof c !== 'object') return [`${cesta}: čekáno objekt, je ${JSON.stringify(c)}`];
      if (Array.isArray(o) && (!Array.isArray(c) || o.length !== c.length)) return [`${cesta}: čekáno ${o.length} položek, je ${Array.isArray(c) ? c.length : 'nepole'}`];
      return Object.keys(o).flatMap(k => porovnej(`${cesta}.${k}`, o[k], c[k]));
    }
    return blizko(o, c) ? [] : [`${cesta}: čekáno ${JSON.stringify(o)}, je ${JSON.stringify(c)}`];
  };
  E.setCenik(JSON.parse(JSON.stringify(Z.cenik)));
  Z.karty.forEach((k, i) => {
    const chyby = [];
    try {
      const card = { id: 'test' + i, nazev: k.nazev, kat: k.kat, p: JSON.parse(JSON.stringify(k.p)) };
      const p = E.eff(card.p);
      const g = E.geom(p);
      if (k.geom) chyby.push(...porovnej('geom', k.geom, g));
      chyby.push(...porovnej('kusovnik', k.kusovnik, E.kusovnik(p, g)));
      chyby.push(...porovnej('hrebiky', k.hrebiky, E.hrebiky(p, g)));
      const x = E.cenaKarty(card);
      const cena = { ...x, sk: x.mt && x.mt.sk && x.mt.sk.id, kcM3: x.mt && x.mt.kcM3 };
      chyby.push(...porovnej('cena', k.cena, cena));
      chyby.push(...porovnej('varovani', k.varovani || [], E.warnings(p, g)));
    } catch (e) { chyby.push('výjimka: ' + e.message); }
    res.push({ nazev: k.nazev, ok: !chyby.length, chyby });
  });
  return res;
}
