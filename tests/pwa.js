"use strict";
/* Kontrola aplikace na plochu a offline (krok 11). Načítá soubory ze serveru, proto neběží, když se testy otevřou přímo z disku (file://). */
async function spustitPwa() {
  const res = [];
  const t = async (nazev, fn) => { const chyby = []; try { await fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.message); } res.push({ nazev, ok: !chyby.length, chyby }); };
  if (location.protocol === 'file:') return { res, preskoceno: 'Kontroly aplikace na plochu a offline se spouští jen přes server (adresa začíná http), ne z disku.' };
  const text = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u + ' → ' + r.status); return r.text(); };
  const html = await text('../app/index.html'), sw = await text('../app/sw.js');
  const manifest = JSON.parse(await text('../app/manifest.webmanifest'));
  const seznam = (sw.match(/const SOUBORY=\[([\s\S]*?)\];/) || [, ''])[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
  await t('PWA: každý soubor z index.html je v seznamu offline souborů (sw.js)', ok => {
    const potreba = [...html.matchAll(/(?:src|href)="((?:js|css|icons)\/[^"]+|manifest\.webmanifest)"/g)].map(m => m[1]);
    ok(potreba.length > 10, 'v index.html jsem našel jen ' + potreba.length + ' souborů');
    potreba.forEach(f => ok(seznam.includes(f), `chybí v sw.js: ${f} (aplikace by offline nefungovala)`));
    ['./', 'index.html'].forEach(f => ok(seznam.includes(f), 'chybí ' + f));
  });
  await t('PWA: všechny soubory v seznamu offline souborů opravdu existují', async ok => {
    for (const f of seznam.filter(x => x !== './')) { const r = await fetch('../app/' + f, { cache: 'no-store' }); ok(r.ok, `${f} → ${r.status}`); }
  });
  await t('PWA: manifest má název, start, rozsah, režim aplikace a ikony 192 a 512 se správnými rozměry', async ok => {
    ok(manifest.name && manifest.short_name, 'název');
    ok(manifest.start_url === './' && manifest.scope === './', 'start_url a scope musí být relativní (aplikace běží pod /produkty-lite/)');
    ok(manifest.display === 'standalone', 'display');
    for (const velikost of [192, 512]) {
      const ik = manifest.icons.find(i => i.sizes === velikost + 'x' + velikost && i.type === 'image/png');
      ok(ik, 'chybí ikona ' + velikost);
      if (!ik) continue;
      ok(seznam.includes(ik.src), ik.src + ' není v seznamu offline souborů');
      const rozm = await new Promise(r => { const im = new Image(); im.onload = () => r(im.naturalWidth + 'x' + im.naturalHeight); im.onerror = () => r('nenačetlo se'); im.src = '../app/' + ik.src; });
      ok(rozm === velikost + 'x' + velikost, `${ik.src}: skutečný rozměr ${rozm}`);
    }
    ok(manifest.icons.some(i => i.purpose === 'maskable'), 'chybí maskable ikona');
  });
  await t('PWA: stránka odkazuje na manifest, ikonu pro iPhone a barvu lišty', ok => {
    ok(/rel="manifest" href="manifest\.webmanifest"/.test(html), 'manifest');
    ok(/rel="apple-touch-icon" href="icons\/apple-touch-icon\.png"/.test(html), 'apple-touch-icon');
    ok(/name="theme-color"/.test(html), 'theme-color');
    ok(/name="apple-mobile-web-app-capable"/.test(html), 'apple-mobile-web-app-capable');
  });
  await t('PWA: service worker nemá absolutní cesty (aplikace běží v podadresáři) a čeká na potvrzení aktualizace', ok => {
    ok(!seznam.some(f => f.startsWith('/')), 'absolutní cesta v seznamu souborů');
    ok(!/skipWaiting\(\)\s*[;)]/.test(sw.replace(/addEventListener\('message'[\s\S]*?\}\);/, '')), 'skipWaiting mimo zprávu SKIP_WAITING: aplikace by se aktualizovala bez ptaní');
    ok(/const VERZE='__VERZE__'/.test(sw), 'chybí značka __VERZE__, nasazení by nepoznalo novou verzi');
  });
  await t('PWA: nasazení doplní verzi do sw.js (bez toho by se aplikace u uživatelů neaktualizovala)', async ok => {
    const wf = await text('../.github/workflows/pages.yml');
    ok(/__VERZE__/.test(wf) && /app\/sw\.js/.test(wf), 'pages.yml nenahrazuje __VERZE__ v app/sw.js');
    ok(wf.indexOf('__VERZE__') < wf.indexOf('upload-pages-artifact'), 'verze se musí doplnit před nahráním');
  });
  return { res };
}
