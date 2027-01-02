"use strict";
/* Průchod skutečnou aplikací v rámečcích (iframe): ochrana rozepsané práce, jedno okno, zakázky, obnova zálohy.
   Zapisuje do stejného úložiště jako aplikace, proto běží jen z tests/spust.mjs (?ci=1) v prázdném profilu prohlížeče. */
async function spustitObrazovky() {
  const res = [];
  if (!new URLSearchParams(location.search).has('ci')) return { res, preskoceno: 'Testy obrazovek se spouští příkazem „node tests/spust.mjs“ (potřebují prázdné úložiště).' };
  const cekej = ms => new Promise(r => setTimeout(r, ms));
  const az = async (fn, co) => { for (let i = 0; i < 200; i++) { let v; try { v = fn(); } catch (e) { /* ještě se načítá */ } if (v) return v; await cekej(50); } throw new Error('nedočkal jsem se: ' + co); };
  const t = async (nazev, fn) => { const chyby = []; try { await fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.message); } res.push({ nazev: 'Obrazovky: ' + nazev, ok: !chyby.length, chyby }); };
  const okno = async (ponechatRelaci) => {
    if (!ponechatRelaci) sessionStorage.clear();   // rámečky sdílejí sessionStorage; nové okno má chtít heslo
    const f = document.createElement('iframe'); f.style.cssText = 'width:1100px;height:700px'; f.src = '../app/index.html?' + Math.random();
    document.body.appendChild(f); await new Promise(r => { f.onload = r; });
    const w = f.contentWindow, d = f.contentDocument;
    return { f, w, d, e: s => w.eval(s), q: s => d.querySelector(s) };
  };
  const odemkni = async o => {
    await az(() => o.q('#zHeslo'), 'heslo'); o.q('#zHeslo').value = 'zkusebni-heslo'; if (o.q('#zHeslo2')) o.q('#zHeslo2').value = 'zkusebni-heslo';
    o.q('.zamek form').requestSubmit(); await az(() => !o.q('.zamek') && o.q('.card'), 'seznam karet');
    o.w.ptal = 0; o.w.odpoved = true; o.w.confirm = () => { o.w.ptal++; return o.w.odpoved; };
  };
  const pis = (o, s, v, typ = 'input') => { const el = o.q(s); el.value = v; el.dispatchEvent(new o.w.Event(typ, { bubbles: true })); };
  const jdi = async (o, hash, s) => { o.w.location.hash = hash; await az(() => o.w.location.hash === '#' + hash && o.q(s), hash); await cekej(50); };
  const dialogOk = async (o, vypln) => { await az(() => o.q('.modal [data-a=ok]'), 'dialog'); if (vypln) vypln(); o.q('.modal [data-a=ok]').click(); await cekej(80); };

  let a = await okno(); await odemkni(a);
  const id = a.e("cards.find(c=>c.nazev==='EUR 1200×800').id"), pal = a.e("cards.find(c=>c.nazev==='Paleta 1200×1000').id");

  await t('druhé okno čeká a po zavření prvního se samo otevře se všemi daty', async ok => {
    a.e("cards[1].popis='z prvního okna';save(true)"); await a.e('trezorFronta');
    const b = await okno();
    await az(() => b.q('#druheOkno'), 'hláška o druhém okně');
    ok(!b.q('#zHeslo'), 'druhé okno pustilo k heslu');
    a.f.remove(); await odemkni(b);
    ok(!b.q('#druheOkno'), 'hláška zůstala');
    ok(b.e("cards.some(c=>c.popis==='z prvního okna')"), 'chybí změna z prvního okna');
    a = b;
  });
  await t('Zpět v prohlížeči při úpravě se zeptá; odmítnutí změny nechá, souhlas je zahodí', async ok => {
    await jdi(a, 'karta-' + id, '#v3d'); await jdi(a, `karta-${id}-edit`, '[data-k="nazev"]');
    pis(a, '[data-k="nazev"]', 'ROZEPSÁNO'); a.w.odpoved = false; a.w.ptal = 0; a.w.history.back(); await az(() => a.w.ptal, 'dotaz'); await cekej(100);
    ok(a.w.location.hash.endsWith('-edit') && a.q('[data-k="nazev"]').value === 'ROZEPSÁNO', 'po odmítnutí úprava zmizela');
    ok(a.e('kartyUlozene()').every(c => c.nazev !== 'ROZEPSÁNO'), 'rozepsaná změna by se uložila nebo zálohovala');
    a.w.odpoved = true; a.w.history.back(); await az(() => !a.e('editing'), 'konec úpravy');
    ok(a.e(`cards.find(c=>c.id==='${id}').nazev`) === 'EUR 1200×800', 'po zahození není původní název');
  });
  await t('uložení beze změny nemění čas úpravy ani verzi', async ok => {
    const pred = a.e(`JSON.stringify(cards.find(c=>c.id==='${id}'))`);
    await jdi(a, `karta-${id}-edit`, '[data-k="nazev"]'); await a.e('saveEdit()'); await az(() => !a.e('editing'), 'uložení');
    ok(a.e(`JSON.stringify(cards.find(c=>c.id==='${id}'))`) === pred, 'karta se změnila');
  });
  await t('nová karta: vyplněná se bez dotazu nezahodí, nedokončená po odchodu nezůstane', async ok => {
    const n = a.e('cards.length');
    a.e("location.hash='karta-'+newCard('eur').id+'-edit'"); await az(() => a.e('editing&&cur&&cur.nova'), 'úprava nové karty');
    pis(a, '[data-k="nazev"]', 'NOVÁ'); a.w.odpoved = false; a.w.ptal = 0; a.e('cancelEdit()');
    ok(a.w.ptal === 1 && a.e('editing'), 'zrušení se nezeptalo');
    a.w.odpoved = true; a.w.location.hash = 'produkty'; await az(() => !a.e('editing'), 'konec úpravy');
    ok(a.e('cards.length') === n && !a.e('cards.some(c=>c.nova)'), 'nedokončená karta zůstala');
  });
  await t('příklad z návrhu: dvě zakázky na stejný produkt, odhad termínu bez ceny celkem', async ok => {
    a.e('cenik.kapacita={pila:5,vytez:60,palety:40};saveCen()');
    const zadej = async (karta, ks) => { await jdi(a, 'karta-' + karta, '#v3d'); a.e('void dejDoVyroby()'); await dialogOk(a, () => pis(a, '.modal [data-f="ks"]', ks)); };
    await zadej(id, '200'); await zadej(id, '100'); await zadej(a.e("cards.find(c=>c.nazev==='Fošna 50×150×4000').id"), '100');
    ok(a.e('zakazky.length') === 3, 'zakázek: ' + a.e('zakazky.length'));
    await jdi(a, 'produkty', '.vyr');
    ok(!a.q('.vyr input'), 'v přehledu je něco k přepisování');
    const s = a.e('vytizeni(zakazky,kapacity())');
    ok(Math.abs(s.pila - 5.38744) < 1e-6 && Math.abs(s.vyroba - 7.5) < 1e-9, JSON.stringify(s));
    await jdi(a, 'karta-' + pal, '#v3d'); pis(a, '.odhad input', '250');
    ok(/hotovo asi za 14 pracovních dní/.test(a.q('#odhad').textContent), a.q('#odhad').textContent);
    ok(!/79.?362/.test(a.q('.cena').textContent), 'je vidět cena celé zakázky');
    ok(a.e('zakazky.length') === 3, 'odhad založil zakázku');
  });
  await t('hotová zakázka zmizí po potvrzení, druhá na stejný produkt zůstane; produkt s ní nejde smazat', async ok => {
    await jdi(a, 'produkty', '.vyr'); a.q('.vyr .kusu button').click(); await dialogOk(a);
    ok(a.e(`zakProKartu('${id}').length`) === 1 && a.e('zakazky.length') === 2, 'zakázky: ' + a.e('JSON.stringify(zakazky)'));
    await jdi(a, `karta-${id}-edit`, '[data-k="nazev"]'); await a.e('delCard()');
    ok(a.e(`cards.some(c=>c.id==='${id}')`) && !a.q('.modal'), 'produkt se zakázkou šel smazat');
    await jdi(a, 'produkty', '.vyr');
  });
  await t('dotaz „Ještě se vyrábí?“ je vidět po termínu, „Ano“ ho odloží', async ok => {
    ok(!a.q('.vyrdotaz'), 'dotaz je vidět předčasně');
    a.e("zakazky.forEach(z=>{z.od=Date.now()-40*864e5;delete z.dotaz});zakUloz();renderMain()");
    const n = a.d.querySelectorAll('.vyrdotaz').length; ok(n === 2, 'dotazů: ' + n);
    a.q('.vyrdotaz button.primary').click(); ok(a.d.querySelectorAll('.vyrdotaz').length === 1, 'po „Ano“ dotaz zůstal');
  });
  await t('zakázky přežijí zavření, v úložišti nejsou čitelné a obnova zálohy vrátí vše', async ok => {
    await a.e('trezorFronta'); const zaloha = a.e('JSON.stringify(zalohaData())'), zak = a.e('JSON.stringify(zakazky)');
    ok(Object.keys(localStorage).every(k => !/"ks"/.test(localStorage.getItem(k))), 'zakázky leží nezašifrované');
    a.f.remove(); a = await okno(); await odemkni(a);
    ok(a.e('JSON.stringify(zakazky)') === zak, 'po novém spuštění se zakázky liší');
    a.e('cards=cards.slice(0,2);zakazky=[];cenik.skupiny.forEach(s=>s.kc=1);save(true);zakUloz();saveCen()');
    a.w.soubor = new a.w.File([zaloha], 'z.json'); const hotovo = a.e('nactiSoubor(soubor)');
    await dialogOk(a, () => { a.q('.modal [data-f="jak"]').value = 'obnovit'; }); await hotovo;
    const po = JSON.parse(a.e('JSON.stringify(zalohaData())')), pred = JSON.parse(zaloha); delete po.exportovano; delete pred.exportovano;
    ok(JSON.stringify(po.zakazky) === JSON.stringify(pred.zakazky), 'zakázky'); ok(JSON.stringify(po.cenik) === JSON.stringify(pred.cenik), 'ceník');
    ok(po.karty.length === pred.karty.length && po.karty.every((k, i) => a.e('cenaKarty')(k).celkem === a.e('cenaKarty')(pred.karty[i]).celkem), 'karty');
  });
  await t('zakázka uložená starší verzí na kartě se převede', async ok => {
    a.e(`zakazky=[];zakUloz();cards.find(c=>c.id==='${id}').vyroba={ks:30,odb:'',od:Date.now()};save(true)`); await a.e('trezorFronta');
    a.f.remove(); a = await okno(); await odemkni(a);
    ok(a.e('zakazky.length') === 1 && a.e('zakazky[0].ks') === 30 && a.e('zakazky[0].karta') === id, a.e('JSON.stringify(zakazky)'));
    ok(!a.e("cards.some(c=>'vyroba' in c)"), 'údaj na kartě zůstal');
  });
  /* ---------- zabezpečení ---------- */
  const TAJNE = 'dlouhe-heslo-spravce', klic = await noveKlice(TAJNE);
  const soubor = (o, s, obsah) => { const d = new o.w.DataTransfer(); d.items.add(new o.w.File([JSON.stringify(obsah)], 'k.json')); o.q(s).files = d.files; };
  const heslem = async (o, h) => { await az(() => o.q('#zHeslo'), 'heslo'); o.q('#zHeslo').value = h; o.q('.zamek form').requestSubmit(); };
  await t('stránka nepustí spojení na cizí adresu ani kód v HTML; všechna tlačítka mají akci', async ok => {
    const hlaseni = []; a.d.addEventListener('securitypolicyviolation', e => hlaseni.push(e.effectiveDirective));
    await a.w.fetch('http://127.0.0.1:9/').catch(() => {});
    const x = a.d.createElement('div'); x.innerHTML = '<img src="x" onerror="window.spusteno=1">'; a.d.body.appendChild(x);
    await az(() => hlaseni.length >= 2, 'zákaz spojení i kódu'); x.remove();
    ok(hlaseni.includes('connect-src') && !a.w.spusteno, hlaseni.join());
    for (const h of ['produkty', 'cenik', 'karta-' + pal, `karta-${pal}-edit`, `karta-${pal}-plan`]) {
      await jdi(a, h, '[data-klik]');
      a.d.querySelectorAll('[data-klik],[data-zmena],[data-psani]').forEach(el => { const n = el.dataset.klik || el.dataset.zmena || el.dataset.psani; ok(a.e(`typeof AKCE['${n}']`) === 'function', `${h}: tlačítko bez akce „${n}“`); });
    }
  });
  await t('jméno odběratele je vidět až po rozkliknutí, jinde jen zkratka', async ok => {
    a.e("odbUloz([{id:'tajny',nazev:'Tajný Odběratel',upraveno:1,polozky:[]}])");
    await jdi(a, 'karta-' + pal, '#v3d'); a.q('[data-klik="pridejOdberatele"]').click();
    await az(() => a.q('.modal'), 'dialog'); ok(!/Tajný/.test(a.q('.modal').textContent), 'jméno ve výběru');
    await dialogOk(a, () => { a.q('.modal [data-f="odb"]').value = 'tajny'; a.q('.modal [data-f="cena"]').value = '321,50'; });
    ok(/TO/.test(a.q('.odbkarta').textContent) && !/Tajný/.test(a.d.body.textContent), 'jméno na kartě');
    await jdi(a, 'odberatele', '.odbradek'); ok(!/Tajný/.test(a.d.body.textContent), 'jméno v seznamu');
    a.q('.odbradek').click(); ok(/Tajný Odběratel/.test(a.q('.odbdetail').textContent) && /Historie nabídek \(1\)/.test(a.q('.odbdetail').textContent), 'detail: ' + a.q('.odbdetail').textContent);
    await jdi(a, 'produkty', '.card'); await jdi(a, 'odberatele', '.odbradek'); ok(!/Tajný/.test(a.d.body.textContent), 'jméno zůstalo otevřené');
  });
  await t('změna hesla: špatné dosavadní odmítne, nové platí a staré ne', async ok => {
    const zmen = async (s, h) => { const p = a.e('zmenHeslo()'); await dialogOk(a, () => { a.q('.modal [data-f="s"]').value = s; a.q('.modal [data-f="h"]').value = h; a.q('.modal [data-f="h2"]').value = h; }); await p; };
    const pred = localStorage.getItem('produkty-lite-trezor');
    await zmen('spatne-heslo', 'nove-heslo-1'); ok(localStorage.getItem('produkty-lite-trezor') === pred, 'změna prošla se špatným heslem');
    await zmen('zkusebni-heslo', 'nove-heslo-1');
    a.f.remove(); a = await okno(); await heslem(a, 'zkusebni-heslo'); await az(() => /Špatné/.test(a.q('#zErr').textContent), 'odmítnutí starého hesla');
    await heslem(a, 'nove-heslo-1'); await az(() => !a.q('.zamek') && a.q('.card'), 'otevření novým heslem');
  });
  await t('klíč správce: zálohu a ceník neotevře heslo, obnova ze zálohy s klíčem funguje', async ok => {
    ok(!a.e("'zar' in trezorNaDisku()"), 'vazba na zařízení bez správce');
    const p = a.e('vlozKlic()'); await az(() => a.q('.modal [data-f="n"]'), 'dialog'); soubor(a, '.modal [data-f="n"]', { format: klic.format, verejny: klic.verejny });
    await dialogOk(a); await az(() => /kódem/.test(a.q('.modal').textContent), 'kód'); ok(a.q('.modal').textContent.includes(await kodKlice(klic.verejny)), 'jiný kód'); await dialogOk(a); await p;
    const d = JSON.parse(localStorage.getItem('produkty-lite-trezor')); ok(d.zar && d.spravce && !d.heslo.salt, 'vazba na zařízení nebo klíč chybí');
    a.e('window.stazeno=[];stahni=(j,o)=>{stazeno.push(JSON.parse(JSON.stringify(o)))}'); await a.e('zalohuj()'); await a.e('cenikExport()');
    const st = a.e('stazeno'); ok(st.length === 2 && st.every(x => x.spravce && !x.heslo), 'soubor jde otevřít heslem');
    const n = a.e('cards.length'); a.e('cards=cards.slice(0,3);save(true)');
    a.w.soubor = new a.w.File([JSON.stringify(st[0])], 'z.json'); const h = a.e('nactiSoubor(soubor)');
    await az(() => a.q('.modal [data-f="s"]'), 'dialog klíče'); soubor(a, '.modal [data-f="s"]', klic); await dialogOk(a, () => { a.q('.modal [data-f="h"]').value = TAJNE; });
    await az(() => a.q('.modal [data-f="jak"]'), 'volba obnovy'); await dialogOk(a, () => { a.q('.modal [data-f="jak"]').value = 'obnovit'; }); await h;
    ok(a.e('cards.length') === n, 'obnoveno karet: ' + a.e('cards.length'));
  });
  await t('automatická záloha: vypnutá bez kódu, špatný kód odmítne, odejde jen po změně a otevře ji jen správce', async ok => {
    ok(a.e("SCHRANKA.url") === '' || /^https:/.test(a.e('SCHRANKA.url')), 'adresa schránky');
    ok(!a.e('SCHRANKA.url') || a.w.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes(` ${a.e('SCHRANKA.url')} https://script.googleusercontent.com;`), 'adresa skriptu není povolená v CSP');
    a.e("SCHRANKA.url='/zaloha'"); ok(!a.e('schrankaZapnuta()'), 'zapnuto bez kódu');
    const zapni = async kod => { const p = a.e('nastavSchranku()'); await dialogOk(a, () => { a.q('.modal [data-f="kod"]').value = kod; }); await p; };
    const obsah = async () => (await fetch('/zaloha-obsah')).json();
    await zapni('spatny-kod'); ok(!a.e('schrankaZapnuta()') && !Object.keys(await obsah()).length, 'špatný kód prošel');
    await zapni('zkusebni-kod-pro-zapis-zaloh'); await a.e('trezorFronta');
    const s = await obsah(), jmena = Object.keys(s); ok(a.e('schrankaZapnuta()') && jmena.length === 1 && /^zaloha-\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.json$/.test(jmena[0]), 'uloženo: ' + jmena.join());
    ok(!/zkusebni-kod/.test(JSON.stringify(localStorage)), 'kód leží nezašifrovaný');
    const z = await rozsifruj(JSON.parse(s[jmena[0]]), { soukromy: await nactiSoukromy(klic, TAJNE) }); ok(z.karty.length === a.e('cards.length') && !/schranka|zkusebni-kod/.test(JSON.stringify(z)), 'obsah zálohy');
    const H = 3600e3, pul = new Date(); pul.setHours(12, 0, 0, 0); const P = pul.getTime(); a.e(`zalohaStav.odeslano=${P}`);
    ok(!a.e(`maOdeslat(${P}+2*${H})`) && a.e(`maOdeslat(${P}+24*${H})`), 'beze změny má odejít jen jedna denně');
    a.e("cards[0].popis='po záloze';save(true)"); ok(!a.e(`maOdeslat(${P}+${H}/2)`) && a.e(`maOdeslat(${P}+2*${H})`), 'změna nebo hodinový odstup');
    a.e("zalohaStav.odeslano=0;SCHRANKA.url='/zaloha-neni'"); await a.e('odesliKdyzTreba()');
    ok(a.e('zalohaStav.neodeslanoOd') > 0 && !a.e('schrankaNejde()') && a.e('schrankaNejde(Date.now()+4*864e5)'), 'upozornění po 3 dnech');
    await cekej(1100); a.e("SCHRANKA.url='/zaloha'"); await a.e('odesliKdyzTreba()'); const po = await obsah(); ok(!a.e('zalohaStav.neodeslanoOd') && Object.keys(po).length === 2 && po[jmena[0]] === s[jmena[0]], 'opakování neprošlo nebo přepsalo starší zálohu');
    a.e("SCHRANKA.url=''");
  });
  await t('po obnovení stránky se heslo nechce, dokud by se aplikace nezamkla', async ok => {
    const znovu = async () => { a.f.remove(); a = await okno(true); };
    await a.e('relaceUloz()'); ok(!/zkusebni|nove-heslo/.test(JSON.stringify(sessionStorage)), 'heslo je v úložišti čitelné');
    sessionStorage.setItem('produkty-lite-relace-cas', String(Date.now() - 20 * 60000)); a.e('posledniAkce=Date.now()-20*60000');
    await znovu(); await az(() => !a.q('.zamek') && a.q('.card'), 'otevření bez hesla po 20 minutách nečinnosti');
    await a.e('trezorFronta'); a.f.remove(); sessionStorage.setItem('produkty-lite-relace-cas', String(Date.now() - 31 * 60000));
    a = await okno(true); await az(() => a.q('#zHeslo'), 'po 30 minutách heslo'); ok(!sessionStorage.getItem('produkty-lite-relace'), 'relace nezmizela');
    await heslem(a, 'nove-heslo-1'); await az(() => !a.q('.zamek') && a.q('.card'), 'odemčení');
    a.w.confirm = () => true;
  });
  await t('zámek po 30 minutách: chce heslo a vrátí rozepsanou kartu', async ok => {
    await jdi(a, `karta-${id}-edit`, '[data-k="nazev"]'); pis(a, '[data-k="nazev"]', 'ROZEPSANÁ'); const ulozeno = a.e('kartyUlozene().length');
    ok(!a.e('maZamknout(posledniAkce+29*60000)') && a.e('maZamknout(posledniAkce+30*60000)'), 'limit');
    const nacteno = new Promise(r => { a.f.onload = r; }); a.w.stara = true; a.e('posledniAkce=Date.now()-31*60000;hlidej()'); await nacteno;
    a = { ...a, w: a.f.contentWindow, d: a.f.contentDocument }; const o = a; a.e = s => o.w.eval(s); a.q = s => o.d.querySelector(s);
    ok(!a.w.stara && a.e('trezor') === null && !sessionStorage.getItem('produkty-lite-relace') && !/ROZEPSANÁ/.test(JSON.stringify(localStorage)), 'data zůstala čitelná');
    await heslem(a, 'nove-heslo-1'); await az(() => a.q('[data-k="nazev"]'), 'úprava'); a.w.confirm = () => true;
    ok(a.q('[data-k="nazev"]').value === 'ROZEPSANÁ' && a.e('rozpracovano()') && a.e('kartyUlozene().length') === ulozeno, 'rozepsaná karta se nevrátila');
    a.e('cancelEdit()'); await az(() => !a.e('editing'), 'zrušení'); ok(a.e(`cards.find(c=>c.id==='${id}').nazev`) === 'EUR 1200×800', 'uložená podoba karty se změnila');
  });
  await t('zkopírovaná data bez klíče zařízení heslo neotevře, správce ano a nastaví nové heslo', async ok => {
    const n = a.e('cards.length'); await a.e('trezorFronta'); await a.e("klicDb('readwrite',s=>s.clear())");
    a.f.remove(); a = await okno(); await heslem(a, 'nove-heslo-1'); await az(() => /jinému zařízení/.test(a.q('#zErr').textContent), 'odmítnutí');
    a.q('#zZapomenute').click(); soubor(a, '#oKlic', klic); a.q('#oHeslo').value = TAJNE; a.q('#oNove').value = a.q('#oNove2').value = 'zkusebni-heslo'; a.q('.zamek form').requestSubmit();
    await az(() => !a.q('.zamek') && a.q('.card'), 'otevření správcem'); ok(a.e('cards.length') === n, 'karet: ' + a.e('cards.length'));
    await a.e('trezorFronta'); a.f.remove(); a = await okno(); await odemkni(a); ok(a.e('cards.length') === n, 'nové heslo neplatí');
  });
  a.f.remove();
  return { res };
}
