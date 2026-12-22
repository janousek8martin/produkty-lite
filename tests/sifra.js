"use strict";
/* Šifrování, odběratelé a odesílání. Asynchronní, proto zvlášť od pravidla.js. */
async function spustitSifra() {
  const res = [];
  const t = async (nazev, fn) => { const chyby = []; try { await fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.message); } res.push({ nazev, ok: !chyby.length, chyby }); };
  const odmitne = async p => { try { await p; return false; } catch (e) { return true; } };
  const data = { karty: [{ id: 'a', nazev: 'Žluťoučký' }], odberatele: [{ id: 'o', nazev: 'Tajný odběratel', polozky: [] }] };
  let klic;
  await t('Šifra: heslem zašifrovaný soubor neobsahuje čitelná data a otevře se jen správným heslem', async ok => {
    const o = await zasifruj(data, { heslo: 'zkusebni-heslo', obsah: 'zaloha' });
    ok(!/Tajný|Žluťoučký|karty/.test(JSON.stringify(o)), 'čitelná data v souboru');
    ok(JSON.stringify(await rozsifruj(o, { heslo: 'zkusebni-heslo' })) === JSON.stringify(data), 'po rozšifrování nesedí');
    ok(await odmitne(rozsifruj(o, { heslo: 'jine-heslo' })), 'špatné heslo mělo být odmítnuto');
    const z = { ...o, data: o.data.slice(0, -4) + (o.data.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA') };
    ok(await odmitne(rozsifruj(z, { heslo: 'zkusebni-heslo' })), 'upravený soubor měl být odmítnut');
  });
  await t('Šifra: data pro správce otevře jen jeho klíč (a jeho heslo)', async ok => {
    klic = await noveKlice('heslo-ke-klici');
    ok(!('d' in klic.verejny) && !JSON.stringify(klic.soukromy).includes('"d":'), 'soukromý klíč je čitelný');
    const o = await zasifruj(data, { verejny: klic.verejny, obsah: 'zaloha' });
    ok(!o.heslo, 'nemá jít otevřít heslem');
    const priv = await nactiSoukromy(klic, 'heslo-ke-klici');
    ok((await rozsifruj(o, { soukromy: priv })).odberatele[0].nazev === 'Tajný odběratel', 'správce neotevřel');
    ok(await odmitne(nactiSoukromy(klic, 'spatne-heslo')), 'klíč se špatným heslem');
  });
  await t('Odesílání: jen na Google skript, jen s klíčem a jednou za měsíc', async ok => {
    const s = { url: 'https://script.google.com/macros/s/x/exec', klic: { kty: 'RSA' } };
    ok(odeslatTed(s, null, '2026-12') && odeslatTed(s, '2026-11', '2026-12'), 'mělo se odeslat');
    ok(!odeslatTed(s, '2026-12', '2026-12'), 'podruhé v měsíci ne');
    ok(!odeslatTed(null, null, '2026-12') && !odeslatTed({ ...s, url: 'https://example.com/' }, null, '2026-12') && !odeslatTed({ url: s.url }, null, '2026-12'), 'neplatné nastavení');
  });
  await t('Odběratelé: import slučuje podle id a nepřepíše novější; do tisku ani CSV se nedostanou', async ok => {
    const puvodni = localStorage.getItem(LS_ODB);
    try {
      odbUloz([{ id: 'o1', nazev: 'Naše jméno', upraveno: 500, polozky: [{ karta: 'x', cena: 123.45 }] }]);
      odbSlouc([{ id: 'o1', nazev: 'Staré', upraveno: 100, polozky: [] }, { id: 'o2', nazev: 'Nový', upraveno: 1, polozky: [] }, null, { id: 5 }]);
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
