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
    ok(r.ok && r.cenik.skupiny.length === 1 && !('hrebik' in r.cenik), 'staré ceny hřebíku a frézování se mají ignorovat: ' + JSON.stringify(r));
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
    zly(d => { d.verze = 2; }, 'novější verze');
    ok(!E.cenikZData({ ahoj: 1 }).ok, 'cizí soubor mělo být odmítnuto');
    ok(!E.cenikZData(null).ok, 'prázdný obsah mělo být odmítnuto');
  });
  /* ---------- záloha, import, úložiště ---------- */
  const DEN = 864e5, TED = 1e12;
  const pot = x => E.zalohaPotreba({ now: TED, posledni: 0, prvni: TED - 1 * DEN, odlozeno: 0, pocet: 5, zmenilo: true, ...x });
  t('Záloha: připomínka až po uplynutí lhůty, jen při změně dat a nikdy bez karet', ok => {
    ok(pot({ prvni: TED - 2 * DEN }) === false, '2 dny od prvního použití: bez připomínky');
    ok(pot({ prvni: TED - (E.ZALOHA_DNY + 1) * DEN }) === true, 'po lhůtě bez zálohy: připomínka');
    ok(pot({ posledni: TED - 3 * DEN, prvni: TED - 30 * DEN }) === false, 'záloha před 3 dny: bez připomínky');
    ok(pot({ posledni: TED - 6 * DEN, prvni: TED - 30 * DEN }) === true, 'záloha před 6 dny: připomínka');
    ok(pot({ prvni: TED - 30 * DEN, zmenilo: false }) === false, 'beze změny dat: bez připomínky');
    ok(pot({ prvni: TED - 30 * DEN, pocet: 0 }) === false, 'bez karet: bez připomínky');
    ok(pot({ prvni: TED - 30 * DEN, odlozeno: TED + DEN }) === false, 'odloženo: bez připomínky');
    ok(pot({ prvni: TED - 30 * DEN, odlozeno: TED - 1 }) === true, 'odložení vypršelo: připomínka');
  });
  t('Záloha: otisk dat se změní, když se změní karta nebo ceník', ok => {
    E.setKarty([karta('EUR 1200×800')]);
    const a = E.zalohaHash();
    ok(a === E.zalohaHash(), 'otisk není stálý');
    E.getKarty()[0].p.L = 1300;
    const b = E.zalohaHash(); ok(a !== b, 'změna karty nezměnila otisk');
    E.getCenik().skupiny[0].kc += 1;
    ok(b !== E.zalohaHash(), 'změna ceníku nezměnila otisk');
  });
  const protoKarta = (id, extra) => {
    const p = JSON.parse(JSON.stringify(Z.karty[0].p)); delete p.jakost; p.spodek = 'bez';
    return Object.assign({ id, kod: 'P-' + id, nazev: 'EUR ' + id, kat: 'paleta', stav: 'Platná', schvalil: 'Vedoucí', revize: [1], hist: [], rev: 1, updated: 100, p }, extra || {});
  };
  t('Import: soubor z prototypu (verze 3) se převede, vedlejší data se ignorují', ok => {
    E.setKarty([]);
    const r = E.zalohaImport({ verze: 3, karty: [protoKarta('a'), protoKarta('b')], vyroba: [{ id: 'w1' }], dodaci: [{ id: 'd1' }], cenik: JSON.parse(JSON.stringify(Z.cenik)) }, { obnovit: true });
    const k = E.getKarty();
    ok(r.ok && r.nove === 2 && k.length === 2, 'výsledek: ' + JSON.stringify(r));
    ok(!('stav' in k[0]) && !('schvalil' in k[0]) && !('revize' in k[0]) && !('hist' in k[0]), 'staré klíče zůstaly');
    ok(Array.isArray(k[0].verze) && k[0].p.spodek === 'nohy' && k[0].p.jakost === 1, `převod: verze=${k[0].verze} spodek=${k[0].p.spodek} jakost=${k[0].p.jakost}`);
    ok(/ceník nahrán/i.test(r.hlaska), 'ceník nebyl načten: ' + r.hlaska);
  });
  t('Import: přepíše jen novější kartu a nikdy starší', ok => {
    E.setKarty([protoKarta('a', { updated: 500, nazev: 'Naše' })]);
    const starsi = E.zalohaImport({ karty: [protoKarta('a', { updated: 100, nazev: 'Stará' })] });
    ok(starsi.akt === 0 && E.getKarty()[0].nazev === 'Naše', 'starší karta přepsala novější: ' + E.getKarty()[0].nazev);
    const novejsi = E.zalohaImport({ karty: [protoKarta('a', { updated: 900, nazev: 'Novější' })] });
    ok(novejsi.akt === 1 && E.getKarty()[0].nazev === 'Novější', 'novější karta nepřepsala: ' + E.getKarty()[0].nazev);
    ok(E.getKarty().length === 1, 'vznikl duplikát');
  });
  t('Import: neplatné karty se přeskočí a platné se načtou', ok => {
    E.setKarty([]);
    const r = E.zalohaImport({ karty: [protoKarta('a'), null, 'text', { id: 'x' }, { p: {} }, { id: '', p: {} }, { id: 'y', p: 'ne' }] });
    ok(r.ok && r.nove === 1 && r.preskoceno === 6 && E.getKarty().length === 1, JSON.stringify(r));
  });
  t('Import: záloha z novější verze aplikace i cizí soubor se odmítnou beze změny dat', ok => {
    E.setKarty([protoKarta('a')]);
    const a = E.zalohaImport({ format: 'produkty-lite', verze: 99, karty: [protoKarta('b')] });
    ok(!a.ok && E.getKarty().length === 1, 'novější verze: ' + JSON.stringify(a));
    const b = E.zalohaImport({ ahoj: 1 });
    ok(!b.ok && E.getKarty().length === 1, 'cizí soubor: ' + JSON.stringify(b));
    const c = E.zalohaImport(null);
    ok(!c.ok, 'prázdný obsah');
  });
  t('Import: samostatný ceník nezmění karty', ok => {
    E.setKarty([protoKarta('a')]);
    const r = E.zalohaImport({ format: 'produkty-lite-cenik', verze: 1, skupiny: [{ id: 'jen', n: 'Jediná', kc: 5000 }], hrebik: 0.2, frez: 0 });
    ok(r.ok && E.getKarty().length === 1 && E.getCenik().skupiny.length === 1, JSON.stringify(r));
    ok(/Pozor/.test(r.hlaska), 'chybí varování o kartách bez skupiny: ' + r.hlaska);
  });
  t('Import: doplnění nechá ceník, obnovení ho vrátí a odstraní, co v záloze není', ok => {
    E.setKarty([protoKarta('a')]); const cena = E.getCenik().skupiny[0].kc;
    const c = JSON.parse(JSON.stringify(Z.cenik)); c.skupiny[0].kc = 1111;
    const zal = { format: 'produkty-lite', verze: 1, karty: [protoKarta('b')], cenik: c };
    E.zalohaImport(zal); ok(E.getCenik().skupiny[0].kc === cena && E.getKarty().length === 2, 'doplnění');
    E.zalohaImport(zal, { obnovit: true }); ok(E.getCenik().skupiny[0].kc === 1111 && E.getKarty().map(x => x.id).join() === 'b', 'obnovení');
    const r = E.zalohaImport({ karty: [{ id: 'z' }] }, { obnovit: true }); ok(!r.ok && E.getKarty().length === 1, 'poškozená záloha smazala data');
  });
  t('Import: všechny karty projdou kontrolou beze změny ceny a kusovníku', ok => {
    Z.karty.forEach((k, i) => { const c = karta(k.nazev), x = E.cistaKarta({ ...c, id: 'k' + i });
      ok(x && E.cenaKc(x).celkem === E.cenaKc(c).celkem && E.zakaznickyTisk(x) === E.zakaznickyTisk({ ...c, kod: '', kat: x.kat }), k.nazev); });
  });
  t('Import: cizí kód a nesmyslné hodnoty se do dat nedostanou', ok => {
    const zlo = '1<img src=x onerror=alert(1)>';
    ok(E.cistaKarta(protoKarta("x');alert(1);('")) === null, 'id s kódem');
    const r = protoKarta('r'); r.p.L = zlo; ok(E.cistaKarta(r) === null, 'rozměr s kódem');
    const v = protoKarta('v', { rev: zlo, kat: zlo, verze: [{ rev: zlo, p: r.p }] }), c = E.cistaKarta(v);
    ok(c && !JSON.stringify(c).includes('<img'), JSON.stringify(c));
    E.setKarty([]); E.setZakazky([]);
    E.zalohaImport({ karty: [protoKarta('a')], zakazky: [{ id: 'q', karta: 'a', ks: zlo }, { id: 'w', karta: 'neni', ks: 5 }, { id: 'e', karta: 'a', ks: -5 }, { id: 't', karta: 'a', ks: 5, od: 1 }] });
    ok(E.getZakazky().map(x => x.id).join() === 't', JSON.stringify(E.getZakazky())); E.setZakazky([]);
  });
  t('Úložiště: varování od 80 % kapacity', ok => {
    ok(E.ulozisteVarovani(E.ULOZ_LIMIT * 0.79) === false, '79 %: bez varování');
    ok(E.ulozisteVarovani(E.ULOZ_LIMIT * 0.8) === true, '80 %: varování');
  });
  /* ---------- krok 7: kontrola karty ---------- */
  t('Kontrola: všech 23 základních karet je bez chyb a bez varování', ok => {
    Z.karty.forEach(k => {
      const r = E.kontrola({ id: 'x', nazev: k.nazev, p: JSON.parse(JSON.stringify(k.p)) });
      ok(!r.chyby.length && !r.varovani.length, `${k.nazev}: ${JSON.stringify(r)}`);
    });
  });
  t('Kontrola: chyby blokují (chybí název, nulový rozměr, desky se nevejdou, překryv noh a kostek)', ok => {
    const e = c => E.kontrola(c).chyby;
    const a = karta('EUR 1200×800'); a.nazev = '  ';
    ok(e(a).some(x => /název/i.test(x)), 'prázdný název neblokuje');
    const b = karta('EUR 1200×800', { L: 0 });
    ok(e(b).some(x => /Chybí rozměry.*délka/.test(x)), 'nulová délka neblokuje: ' + e(b));
    const c = karta('EUR 1200×800'); c.p.vrch.wS = 300;
    ok(e(c).some(x => /nevejdou/.test(x)), 'desky se nevejdou: ' + e(c));
    const d = karta('EUR 1200×800'); d.p.spodni.wOut = 400; d.p.spodni.wIn = 400;
    ok(e(d).some(x => /Nohy.*překrývají/.test(x)), 'překryv noh: ' + e(d));
    const f = karta('EUR 1200×800'); f.p.kostka.l = 500;
    ok(e(f).some(x => /Kostky.*překrývají/.test(x)), 'překryv kostek: ' + e(f));
    const g = karta('Fošna 50×150×4000', { t: 0 });
    ok(e(g).some(x => /tloušťka/.test(x)), 'nulová tloušťka řeziva: ' + e(g));
  });
  t('Kontrola: neobvyklé věci jsou jen varování, uložit jde', ok => {
    const a = karta('EUR 1200×800', { L: 120 }); a.p.kostka.l = 30;     // délka palety 120 mm: překlep (chybí nula)
    const r = E.kontrola(a);
    ok(!r.chyby.length && r.varovani.some(x => /Délka palety.*mimo obvyklý/.test(x)), JSON.stringify(r));
    const b = karta('Fošna 50×150×4000', { L: 40000 });
    const rb = E.kontrola(b);
    ok(!rb.chyby.length && rb.varovani.some(x => /Délka .*mimo obvyklý/.test(x)), JSON.stringify(rb));
    const c = karta('EUR 1200×800'); c.p.vrch.wS = 20; c.p.vrch.wU = 20;   // velká mezera mezi deskami
    const rc = E.kontrola(c);
    ok(!rc.chyby.length && rc.varovani.some(x => /Mezera/.test(x)), JSON.stringify(rc));
  });
  t('Kontrola: každá hláška z warnings() je zařazená (chyba nebo varování), žádná se neztratí', ok => {
    const c = karta('EUR 1200×800'); c.p.vrch.wS = 300; c.p.kostka.l = 500; c.p.spodni.wOut = 400; c.p.spodni.wIn = 400;
    const e = E.eff(c.p), g = E.geom(e), w = E.warnings(e, g);
    const r = E.kontrola(c);
    w.forEach(h => ok(r.chyby.includes(h) || r.varovani.includes(h), 'hláška zmizela: ' + h));
  });

  /* ---------- krok 8: rozdíl oproti předchozí verzi ---------- */
  t('Verze: beze změny je rozdíl prázdný', ok => {
    const a = karta('EUR 1200×800'), b = JSON.parse(JSON.stringify(a));
    const r = E.porovnej(a, b);
    ok(r.beze && !r.pole.length && !r.vety.length, JSON.stringify(r));
  });
  t('Verze: prodloužení EUR palety = 1200 → 1300 ukáže změnu pole, desek a ceny s čísly', ok => {
    const a = karta('EUR 1200×800'), b = karta('EUR 1200×800', { L: 1300 });
    const r = E.porovnej(a, b);
    ok(r.pole.length === 1 && r.pole[0].popis === 'Délka' && r.pole[0].pred === '1200' && r.pole[0].po === '1300', JSON.stringify(r.pole));
    const sp = r.souhrnPred, so = r.souhrnPo;
    ok(sp.desek === so.desek, 'počet desek se změnit neměl');
    const kcA = E.cenaKc(a).celkem, kcB = E.cenaKc(b).celkem;
    ok(r.vety.some(v => v.includes(E.kcF(kcA)) && v.includes(E.kcF(kcB))), 'věta o ceně: ' + r.vety.join(' | '));
    ok(r.vety.some(v => /rozměr 1200×800×144 → 1300×800×144/.test(v)), 'věta o rozměru: ' + r.vety.join(' | '));
    ok(kcB > kcA, 'delší paleta musí být dražší');
  });
  t('Verze: přidání vrchní desky ukáže „+1 deska“ a víc hřebíků', ok => {
    const a = karta('Standardka 1200×800'), b = JSON.parse(JSON.stringify(a));
    b.p.vrch.vzor = 'SSSSS'; b.p.vrch.wS = 100; b.p.vrch.vzor = 'SSSSSS'; b.p.vrch.wS = 100;
    const r = E.porovnej(a, b);
    ok(r.vety.some(v => /\+1 deska/.test(v)), r.vety.join(' | '));
    ok(r.souhrnPo.desek === r.souhrnPred.desek + 1, 'počet desek');
  });
  t('Verze: změna jen názvu či poznámky nemění cenu ani rozměr, ale je vidět v polích', ok => {
    const a = karta('EUR 1200×800'), b = JSON.parse(JSON.stringify(a)); b.nazev = 'EUR nová'; b.poznamka = 'ošetřit';
    const r = E.porovnej(a, b);
    ok(r.pole.map(x => x.popis).sort().join() === 'Název,Poznámka', JSON.stringify(r.pole));
    ok(!r.vety.length, 'věty: ' + r.vety.join(' | '));
  });
  t('Verze: změna ceny za m³ a skupiny se projeví v rozdílu', ok => {
    const a = karta('EUR 1200×800'), b = JSON.parse(JSON.stringify(a)); b.p.cenaM3 = 7000;
    const r = E.porovnej(a, b);
    ok(r.pole.some(x => x.popis === 'Vlastní cena za m³' && x.po === '7000') && r.vety.some(v => /279,85 Kč → 323,72 Kč/.test(v)), JSON.stringify(r));
  });
  /* ---------- nosnost (interní orientační údaj; zlatá čísla z prototypu) ---------- */
  const ZN = window.ZLATE_NOS, blizko = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  t(`Nosnost: ${ZN.pripady.length} případů souhlasí s prototypem (využití dílů, dovolené napětí, doporučené tloušťky, unese kg)`, ok => {
    ZN.pripady.forEach((c, i) => {
      const k = karta(c.k); k.p.nos = c.N;
      const v = E.nosVypocet(k.p), id = `${i + 1}. ${c.k}/${c.N.uloz}`;
      ok(v && v.ok === c.ok && v.maxKg === c.maxKg && blizko(v.sigDov, c.sigDov), `${id}: ok=${v && v.ok} (čekáno ${c.ok}), maxKg=${v && v.maxKg} (čekáno ${c.maxKg})`);
      ok(v.out.length === c.dily.length, `${id}: počet dílů`);
      c.dily.forEach((d, j) => {
        const o = v.out[j];
        ok(o.dil === d.dil && (o.t ?? null) === d.t && blizko(o.u, d.u) && blizko(o.uOhyb, d.uOhyb) && blizko(o.uPruh, d.uPruh) && (o.doporuc ?? null) === d.doporuc,
          `${id} / ${d.dil}: u=${o.u} (čekáno ${d.u}), doporučeno=${o.doporuc} (čekáno ${d.doporuc})`);
      });
    });
  });
  t('Nosnost: oprava 1490 → 1500 kg (referenční EUR paleta unese přesně svou jmenovitou nosnost)', ok => {
    ['zem', 'regal_d', 'regal_s'].forEach(u => {
      const p = JSON.parse(JSON.stringify(E.REF_EUR)); p.nos = { kg: E.NOS_REF[u], uloz: u, zat: 'rov', prost: 'kryte', rez: 0 };
      const v = E.nosVypocet(p);
      ok(v.ok && v.maxKg === E.NOS_REF[u], `${u}: unese ${v.maxKg}, má ${E.NOS_REF[u]} (prototyp u zem dával ${ZN.ref.zem.maxKg})`);
    });
  });
  t('Nosnost: bez zadané nosnosti, u řeziva a u nedokončené karty se nic nepočítá', ok => {
    ok(E.nosVypocet(karta('EUR 1200×800').p) === null, 'bez kg');
    const k = karta('EUR 1200×800', { L: 0 }); k.p.nos = { kg: 1000 };
    ok(E.nosVypocet(k.p) === null, 'chybí rozměr');
  });
  /* ---------- krok 10: výstup pro zákazníka (jen model, rozměry, výkresy) ---------- */
  const ZAKAZANE = [/Kč/, /Hřebík/i, /Nosnost/i, /\bkg\b/, /Poznámka/i, /výrob/i, /Jakost/i, /m³/, /Cena/i, /verze/i];
  const nic = (html, kdo, ok) => ZAKAZANE.forEach(r => ok(!r.test(html.replace(/<svg[\s\S]*?<\/svg>/g, m => m.replace(/<text[\s\S]*?<\/text>/g, ''))), `${kdo}: ve výstupu pro zákazníka je zakázaný údaj ${r}`));
  t('Tisk pro odběratele: u všech 23 karet je pohled, výkres a kusovník a žádný interní údaj', ok => {
    Z.karty.forEach(k => {
      const c = { id: 'x', nazev: k.nazev, kod: 'P-1', kat: k.kat, popis: 'INTERNÍ POPIS', poznamka: 'INTERNÍ POZNÁMKA PRO VÝROBU', rev: 4,
        p: Object.assign(JSON.parse(JSON.stringify(k.p)), { nos: { kg: 1500, uloz: 'zem' }, cenaM3: 9999 }) };
      const h = E.zakaznickyTisk(c);
      ok(h && /Výchozí pohled/.test(h) && /<svg/.test(h) && /Kusovník/.test(h), `${k.nazev}: chybí pohled, výkres nebo kusovník`);
      ok(!/INTERNÍ/.test(h) && !/1500|9999/.test(h.replace(/<svg[\s\S]*?<\/svg>/g, '')), `${k.nazev}: prosákl popis, poznámka, nosnost nebo cena`);
      nic(h, k.nazev, ok);
    });
  });
  t('Tisk pro odběratele: EUR paleta má v kusovníku desky 1200 × 140 × 22; neúplná karta se netiskne', ok => {
    const h = E.zakaznickyTisk(karta('EUR 1200×800'));
    ok(/1200 × 140 × 22/.test(h), 'kusovník: ' + h.slice(0, 300));
    ok(E.zakaznickyTisk(karta('EUR 1200×800', { L: 0 })) === null, 'neúplná karta');
  });
  t('ISPM 15: zaškrtnutá úprava je na titulní straně výrobního plánu a v porovnání verzí', ok => {
    const bez = karta('EUR 1200×800'), s = karta('EUR 1200×800', { ispm: true });
    ok(/ISPM 15/.test(E.titulniStrana(s)), 'chybí na titulní straně');
    ok(!/ISPM 15/.test(E.titulniStrana(bez)), 'je i u karty bez úpravy');
    ok(E.porovnej(bez, s).pole.some(p => p.popis === 'Tepelná úprava ISPM 15' && p.po === 'ano'), 'chybí v porovnání verzí');
  });
  t('Výroba: dny práce, víc zakázek na produkt, odhad termínu a termín dotazu', ok => {
    const k = { pila: 5, vytez: 60, palety: 40 }, pa = new Date(2026, 0, 2, 12).getTime();   // pátek
    const eur = karta('EUR 1200×800'), fos = { ...karta('Fošna 50×150×4000'), id: 'f' }, pal = { ...karta('Paleta 1200×1000'), id: 'p' };
    E.setKarty([eur, fos, pal]);
    const z = (id, c, ks) => ({ id, karta: c, ks, odb: '', od: pa });
    const a = [z('1', 'x', 80), z('2', 'x', 100), z('3', 'f', 100)], s = E.vytizeni(a, k);
    ok(Math.abs(s.pila - 3.632464) < 1e-6 && Math.abs(s.vyroba - 4.5) < 1e-9, 'vytížení: ' + JSON.stringify(s));
    ok(E.odhadDni(pal, 250, k, a) === 11, 'paleta: ' + E.odhadDni(pal, 250, k, a));
    ok(E.odhadDni(fos, 100, k, a) === 5, 'u řeziva rozhoduje jen pila: ' + E.odhadDni(fos, 100, k, a));
    ok(E.odhadDni(pal, 250, {}, a) === null, 'bez kapacit se odhad neukazuje');
    ok(E.praceKusu(eur, 30, {}).pila === null, 'bez kapacit se nepočítá');
    ok(new Date(E.pracovniDny(pa, 1)).getDay() === 1, 'po pátku má být pondělí');
    ok(new Date(E.terminDotazu(a[0], a, k)).getDate() === 6, 'dotaz za 2 pracovní dny (úterý 6. 1.)');
  });
  t('CSV: jen kód, název, kategorie a rozměr; žádné ceny, objem, jakost ani skupina', ok => {
    const csv = E.produktyCsv(Z.karty.map((k, i) => ({ id: 'i' + i, kod: 'P-' + i, nazev: k.nazev, kat: k.kat, p: JSON.parse(JSON.stringify(k.p)) })));
    const radky = csv.replace('﻿', '').split('\r\n');
    ok(radky[0] === '"Kód";"Název";"Kategorie";"Rozměr (mm)"', 'hlavička: ' + radky[0]);
    ok(radky.length === 24, 'počet řádků ' + radky.length);
    ok(radky[1].endsWith('"1200×800×144"'), 'řádek EUR: ' + radky[1]);
    ok(!/Kč|m³|Jakost|Skupina|Cena/i.test(csv), 'v CSV je cena nebo interní sloupec');
  });

  return res;
}
