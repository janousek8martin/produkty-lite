"use strict";
/* Průchod skutečnou aplikací v rámečcích (iframe): ochrana rozepsané práce, jedno okno, zakázky, obnova zálohy.
   Zapisuje do stejného úložiště jako aplikace, proto běží jen z tests/spust.mjs (?ci=1) v prázdném profilu prohlížeče. */
async function spustitObrazovky() {
  const res = [];
  if (!new URLSearchParams(location.search).has('ci')) return { res, preskoceno: 'Testy obrazovek se spouští příkazem „node tests/spust.mjs“ (potřebují prázdné úložiště).' };
  const cekej = ms => new Promise(r => setTimeout(r, ms));
  const az = async (fn, co) => { for (let i = 0; i < 200; i++) { let v; try { v = fn(); } catch (e) { /* ještě se načítá */ } if (v) return v; await cekej(50); } throw new Error('nedočkal jsem se: ' + co); };
  const t = async (nazev, fn) => { const chyby = []; try { await fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.message); } res.push({ nazev: 'Obrazovky: ' + nazev, ok: !chyby.length, chyby }); };
  const okno = async () => {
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
  a.f.remove();
  return { res };
}
