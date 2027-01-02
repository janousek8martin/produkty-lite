"use strict";
/* Šifrování, odběratelé. Asynchronní, proto zvlášť od pravidla.js. */
async function spustitSifra() {
  const res = [];
  const t = async (nazev, fn) => { const chyby = []; try { await fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.message); } res.push({ nazev, ok: !chyby.length, chyby }); };
  const odmitne = async p => { try { await p; return false; } catch (e) { return true; } };
  const data = { karty: [{ id: 'a', nazev: 'Žluťoučký' }], odberatele: [{ id: 'o', nazev: 'Tajný odběratel', polozky: [] }] };
  await t('Šifra: heslem zašifrovaný soubor neobsahuje čitelná data a otevře se jen správným heslem', async ok => {
    const o = await zasifruj(data, { heslo: 'zkusebni-heslo', obsah: 'zaloha' });
    ok(!/Tajný|Žluťoučký|karty/.test(JSON.stringify(o)), 'čitelná data v souboru');
    ok(JSON.stringify(await rozsifruj(o, { heslo: 'zkusebni-heslo' })) === JSON.stringify(data), 'po rozšifrování nesedí');
    ok(await odmitne(rozsifruj(o, { heslo: 'jine-heslo' })), 'špatné heslo mělo být odmítnuto');
    const z = { ...o, data: o.data.slice(0, -4) + (o.data.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA') };
    ok(await odmitne(rozsifruj(z, { heslo: 'zkusebni-heslo' })), 'upravený soubor měl být odmítnut');
  });

  await t('Odběratelé: import slučuje podle id a nepřepíše novější; do tisku ani CSV se nedostanou', async ok => {
    const puvodni = localStorage.getItem(LS_ODB);
    try {
      odbUloz([{ id: 'o1', nazev: 'Naše jméno', upraveno: 500, polozky: [{ karta: 'x', cena: 123.45 }] }]);
      zalohaImport({ karty: [], odberatele: [{ id: 'o1', nazev: 'Staré', upraveno: 100, polozky: [] }, { id: 'o2', nazev: 'Nový', upraveno: 1, polozky: [] }, null, { id: 5 }] });
      const a = odbNacti();
      ok(a.length === 2 && a[0].nazev === 'Naše jméno', JSON.stringify(a));
      ok(odbProKartu('x')[0].cena === 123.45, 'cena pro kartu');
      const k = window.ZLATE.karty[0], c = { id: 'x', nazev: k.nazev, kod: 'P-1', kat: k.kat, p: JSON.parse(JSON.stringify(k.p)) };
      const vystup = zakaznickyTisk(c) + produktyCsv([c]);
      ok(!/Naše jméno|123[,.]45/.test(vystup), 'odběratel v tisku nebo CSV');
    } finally { puvodni === null ? localStorage.removeItem(LS_ODB) : localStorage.setItem(LS_ODB, puvodni); }
  });
  return res;
}
