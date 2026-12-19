/* Testy pravidel, která se oproti prototypu vědomě změnila (viz docs/opravy.md).
   Používá stejné rozhraní ENGINE jako zlaté testy. */
function spustitPravidla(Z, E) {
  const res = [];
  const t = (nazev, fn) => {
    const chyby = [];
    const ok = (podm, zprava) => { if (!podm) chyby.push(zprava); };
    try { E.setCenik(JSON.parse(JSON.stringify(Z.cenik))); fn(ok); } catch (e) { chyby.push('výjimka: ' + e.message); }
    res.push({ nazev, ok: !chyby.length, chyby });
  };
  const karta = (nazev, extra) => {
    const k = Z.karty.find(x => x.nazev === nazev);
    return { id: 'x', nazev: k.nazev, kat: k.kat, p: Object.assign(JSON.parse(JSON.stringify(k.p)), extra || {}) };
  };
  const cislice = s => String(s).replace(/[^\d,]/g, '');   // z „1 279,85 Kč“ udělá „1279,85“
  const jako = s => parseFloat(cislice(s).replace(',', '.'));

  t('Zaokrouhlení: obrazovka = CSV = součet částí (všechny karty)', ok => {
    Z.karty.forEach(k => {
      const x = E.cenaKc(karta(k.nazev));
      ['drevo', 'hreb', 'frez', 'celkem'].forEach(f => ok(cislice(E.kcF(x[f])) === cislice(E.kcCsv(x[f])), `${k.nazev}: ${f} obrazovka „${E.kcF(x[f])}“ ≠ CSV „${E.kcCsv(x[f])}“`));
      const soucet = jako(E.kcF(x.drevo)) + jako(E.kcF(x.hreb)) + jako(E.kcF(x.frez));
      ok(Math.abs(soucet - jako(E.kcF(x.celkem))) < 0.001, `${k.nazev}: části na obrazovce dávají ${soucet.toFixed(2)}, celkem je ${E.kcF(x.celkem)}`);
    });
  });
  t('Zaokrouhlení: EUR paleta = 279,85 Kč (dřív „280 Kč“ na obrazovce)', ok => {
    const x = E.cenaKc(karta('EUR 1200×800'));
    ok(cislice(E.kcF(x.celkem)) === '279,85', 'celkem: ' + E.kcF(x.celkem));
    ok(cislice(E.kcF(x.drevo)) === '263,25', 'dřevo: ' + E.kcF(x.drevo));
    ok(E.kcCsv(x.celkem) === '279,85', 'CSV: ' + E.kcCsv(x.celkem));
  });
  t('Skupina ceníku: smazání používané skupiny bez náhrady se odmítne', ok => {
    const c = karta('EUR 1200×800', { cenSk: 'paletove' });
    const r = E.skSmazat('paletove', null, [c]);
    ok(!r.ok, 'smazání mělo být odmítnuto');
    ok(E.getCenik().skupiny.some(s => s.id === 'paletove'), 'skupina zmizela z ceníku');
  });
  t('Skupina ceníku: smazání s náhradou přepne karty a cena odpovídá náhradě (279,85 → 455,34)', ok => {
    const c = karta('EUR 1200×800', { cenSk: 'paletove' });
    ok(Math.abs(E.cenaKc(c).celkem - 279.85) < 1e-9, 'před: ' + E.cenaKc(c).celkem);
    const r = E.skSmazat('paletove', 'stavebni', [c]);
    ok(r.ok && r.prepsano === 1, 'výsledek: ' + JSON.stringify(r));
    ok(c.p.cenSk === 'stavebni', 'karta nemá novou skupinu');
    ok(!E.getCenik().skupiny.some(s => s.id === 'paletove'), 'skupina zůstala v ceníku');
    const m = E.material(c);
    ok(!m.chybi && m.sk.id === 'stavebni', 'materiál: ' + JSON.stringify(m.sk));
    ok(Math.abs(E.cenaKc(c).celkem - 455.34) < 1e-9, 'po: ' + E.cenaKc(c).celkem);
  });
  t('Skupina ceníku: výchozí skupina podle kategorie se po smazání přepíše explicitně', ok => {
    const c = karta('EUR 1200×800');           // bez cenSk, výchozí „paletove“
    ok(E.skId(c) === 'paletove', 'výchozí skupina: ' + E.skId(c));
    const r = E.skSmazat('paletove', 'fosny', [c]);
    ok(r.ok && c.p.cenSk === 'fosny', 'karta nebyla přepnuta: ' + JSON.stringify(r));
  });
  t('Skupina ceníku: nepoužitou skupinu lze smazat hned', ok => {
    const r = E.skSmazat('fosny', null, [karta('EUR 1200×800')]);
    ok(r.ok && r.prepsano === 0, JSON.stringify(r));
  });
  t('Skupina ceníku: poslední skupinu nejde smazat', ok => {
    E.setCenik({ ...JSON.parse(JSON.stringify(Z.cenik)), skupiny: [{ id: 'jen', n: 'Jediná', kc: 1000 }] });
    ok(!E.skSmazat('jen', null, []).ok, 'smazání mělo být odmítnuto');
  });
  t('Skupina ceníku: chybějící skupina je označena (ne tichá změna ceny)', ok => {
    const c = karta('EUR 1200×800', { cenSk: 'neexistuje' });
    ok(E.material(c).chybi === true, 'příznak chybi chybí');
    const vlastni = karta('EUR 1200×800', { cenSk: 'neexistuje', cenaM3: 7000 });
    ok(E.material(vlastni).chybi === false, 'karta s vlastní cenou nemá hlásit chybu');
  });
  return res;
}
