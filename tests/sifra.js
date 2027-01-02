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

  await t('Správce: soubor pro něj neotevře heslo uživatelky, jen jeho klíč; klíč chrání heslo', async ok => {
    const k = await noveKlice('dlouhe-heslo-spravce'), cizi = await noveKlice('dlouhe-heslo-spravce');
    ok(!('d' in k.verejny) && !/"d":/.test(JSON.stringify(k)), 'tajná část klíče je v souboru čitelná');
    const o = JSON.parse(JSON.stringify(await zasifruj(data, { verejny: k.verejny, obsah: 'zaloha' })));
    ok(!o.heslo && o.verze === 2, 'soubor jde otevřít heslem');
    ok(await odmitne(rozsifruj(o, { heslo: 'zkusebni-heslo' })), 'heslo soubor otevřelo');
    ok(await odmitne(nactiSoukromy(k, 'jine-heslo-spravce')), 'klíč se otevřel špatným heslem');
    ok(await odmitne(rozsifruj(o, { soukromy: await nactiSoukromy(cizi, 'dlouhe-heslo-spravce') })), 'otevřel cizí klíč');
    ok(JSON.stringify(await rozsifruj(o, { soukromy: await nactiSoukromy(k, 'dlouhe-heslo-spravce') })) === JSON.stringify(data), 'správce soubor neotevřel');
    ok(/^[0-9A-F]{4}-[0-9A-F]{4}$/.test(await kodKlice(k.verejny)) && await kodKlice(k.verejny) !== await kodKlice(cizi.verejny), 'kód klíče');
  });
  await t('Odběratelé: zkratky jsou jedinečné, bez právní formy a zadanou zkratku nemění', ok => {
    const a = odbDoplnZkratky([{ nazev: 'Nová Pila Horní, s.r.o.' }, { nazev: 'Nový Pilař Hora a.s.' }, { nazev: 'Dřevo' }, { nazev: 'X', zkratka: 'NPH' }]);
    ok(a.map(o => o.zkratka).join() === 'NPH2,NPH3,DŘE,NPH', a.map(o => o.zkratka).join());
  });
  await t('Historie nabídek: nová cena se zapíše sama, oprava týž den přepíše záznam, záloha ji přenese a vyčistí', ok => {
    const den = 864e5, T = new Date(2027, 0, 4, 10).getTime(), o = { id: 'o', nazev: 'Odběratel', polozky: [{ karta: 'x', cena: 100 }] };
    odbNastavCenu(o, 'x', 110, T); odbNastavCenu(o, 'x', 111, T + 1000); odbNastavCenu(o, 'x', 111, T + den); odbNastavCenu(o, 'x', null, T + den); odbNastavCenu(o, 'x', 120, T + 2 * den);
    ok(o.nabidky.map(n => n.cena).join() === '100,111,120' && o.nabidky[0].od === 0, JSON.stringify(o.nabidky));
    const c = cistyOdberatel({ ...o, nabidky: [...o.nabidky, { karta: 'x', cena: '<b>' }, null] });
    ok(JSON.stringify(c.nabidky) === JSON.stringify(o.nabidky), 'po importu: ' + JSON.stringify(c.nabidky));
  });
  await t('Zabezpečení stránky: zákaz cizích adres a žádný kód v HTML', async ok => {
    if (location.protocol === 'file:') return;
    const html = await (await fetch('../app/index.html', { cache: 'no-store' })).text(), csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
    ok(/default-src 'none'/.test(csp) && /connect-src 'self'/.test(csp) && /script-src 'self'/.test(csp), csp || 'chybí CSP');
    for (const f of [...html.matchAll(/src="(js\/[^"]+)"/g)].map(m => m[1])) {
      const kod = await (await fetch('../app/' + f, { cache: 'no-store' })).text();
      ok(!/\son[a-z]+=\\?["']/.test(kod), f + ': kód v HTML, prohlížeč ho nespustí');
    }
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
