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
  t('Cena: vlastní cena za m³ přepíše skupinu (EUR 6 000 → 7 000 Kč/m³: 279,85 → 323,72)', ok => {
    const a = E.cenaKc(karta('EUR 1200×800'));
    const b = E.cenaKc(karta('EUR 1200×800', { cenaM3: 7000 }));
    ok(Math.abs(a.celkem - 279.85) < 1e-9, 'bez vlastní ceny: ' + a.celkem);
    ok(Math.abs(b.drevo - 307.12) < 1e-9 && Math.abs(b.celkem - 323.72) < 1e-9, `s vlastní cenou: dřevo ${b.drevo}, celkem ${b.celkem}`);
    ok(b.mt.vlastni === true && b.mt.kcM3 === 7000, 'materiál: ' + JSON.stringify(b.mt));
  });
  t('Cena: stejná cena za m³ dává stejný výsledek u řeziva (Fošna 50×150×4000, 7 000 Kč/m³ = 210 Kč)', ok => {
    const x = E.cenaKc(karta('Fošna 50×150×4000', { cenaM3: 7000 }));
    ok(Math.abs(x.celkem - 210) < 1e-9, 'celkem: ' + x.celkem);
  });
  const platny = () => ({ format: 'produkty-lite-cenik', verze: 1, skupiny: [{ id: 'fosny', n: 'Fošny', kc: 7000 }, { id: 'stavebni', n: 'Stavební řezivo', kc: 10500 }], hrebik: 0.1, frez: 10 });
  t('Soubor ceníku: platný soubor se načte', ok => {
    const r = E.cenikZData(platny());
    ok(r.ok && r.cenik.skupiny.length === 2 && r.cenik.skupiny[1].kc === 10500, JSON.stringify(r));
  });
  t('Soubor ceníku: ceník uvnitř zálohy se také načte', ok => {
    const r = E.cenikZData({ format: 'produkty-lite', verze: 1, karty: [], cenik: { skupiny: [{ id: 'a', n: 'A', kc: 1 }], hrebik: 0.2, frez: 5 } });
    ok(r.ok && r.cenik.hrebik === 0.2, JSON.stringify(r));
  });
  t('Soubor ceníku: export a znovu načtení dá stejný ceník', ok => {
    const r = E.cenikZData(E.cenikSoubor());
    ok(r.ok && JSON.stringify(r.cenik.skupiny) === JSON.stringify(E.getCenik().skupiny), JSON.stringify(r));
  });
  t('Soubor ceníku: chybné soubory se odmítnou s důvodem', ok => {
    const zly = (zmena, text) => { const d = platny(); zmena(d); const r = E.cenikZData(d); ok(!r.ok, text + ': mělo být odmítnuto'); };
    zly(d => { d.skupiny = []; }, 'prázdné skupiny');
    zly(d => { d.skupiny[1].id = 'fosny'; }, 'duplicitní id');
    zly(d => { d.skupiny[0].kc = -5; }, 'záporná cena');
    zly(d => { d.skupiny[0].kc = '7000'; }, 'cena jako text');
    zly(d => { d.skupiny[0].n = ' '; }, 'prázdný název');
    zly(d => { d.hrebik = -1; }, 'záporný hřebík');
    zly(d => { d.verze = 2; }, 'novější verze');
    ok(!E.cenikZData({ ahoj: 1 }).ok, 'cizí soubor mělo být odmítnuto');
    ok(!E.cenikZData(null).ok, 'prázdný obsah mělo být odmítnuto');
  });
  return res;
}
