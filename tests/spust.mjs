/* Spustí všechny testy v Chromu bez okna a skončí chybou, když některý neprojde. Nic se neinstaluje.
   Použití: node tests/spust.mjs   (jiný prohlížeč: proměnná prostředí CHROME s cestou)
   Když Chrome není, vypíše adresu, kterou stačí do 3 minut otevřít v jakémkoli prohlížeči. */
import http from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import schranka from '../nastroje/zalohy/worker.mjs';

const koren = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(c => c && existsSync(c));

const ulozene = new Map(), prostredi = { KOD: 'zkusebni-kod-pro-zapis-zaloh', ORIGIN: 'http://x', ZALOHY: { put: async (k, v) => { ulozene.set(k, v); } } };
let hotovo; const vysledek = new Promise(r => { hotovo = r; });
const server = http.createServer(async (q, r) => {
  const cesta = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (q.method === 'POST' && cesta === '/vysledek') { let t = ''; for await (const c of q) t += c; r.end(); hotovo(JSON.parse(t)); return; }
  /* skutečný kód schránky s úložištěm v paměti */
  if (cesta.startsWith('/zaloha')) {
    if (cesta === '/zaloha-obsah') { r.end(JSON.stringify(Object.fromEntries(ulozene))); return; }
    let t = ''; for await (const c of q) t += c;
    const o = await schranka.fetch(new Request('http://x' + cesta, { method: q.method, headers: { authorization: q.headers.authorization || '' }, body: t || undefined }), prostredi);
    r.writeHead(o.status, Object.fromEntries(o.headers)); r.end(await o.text()); return;
  }
  const soubor = path.join(koren, cesta.endsWith('/') ? cesta + 'index.html' : cesta);
  if (!soubor.startsWith(koren + path.sep)) { r.writeHead(403); r.end(); return; }
  try {
    let d = await readFile(soubor);
    /* testy ovládají aplikaci přes eval; ostatní zákazy (cizí adresy, kód v HTML) zůstávají a testují se */
    if (cesta === '/app/index.html') d = d.toString().replace("script-src 'self'", "script-src 'self' 'unsafe-eval'");
    r.writeHead(200, { 'content-type': TYPY[path.extname(soubor)] || 'text/plain' }); r.end(d); } catch { r.writeHead(404); r.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const adresa = `http://127.0.0.1:${server.address().port}/tests/index.html?ci=1`;
if (!chrome) console.log('Chrome jsem nenašel. Otevři: ' + adresa);
const profil = await mkdtemp(path.join(tmpdir(), 'produkty-lite-test-'));
const p = chrome && spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profil}`,
  ...(process.env.CI ? ['--no-sandbox'] : []), adresa], { stdio: 'ignore' });
if (p) p.on('error', e => hotovo({ chyba: e.message }));
const limit = setTimeout(() => hotovo({ chyba: 'testy nedoběhly do 3 minut' }), 180000);
const v = await vysledek;
clearTimeout(limit);
if (p) {
  const konec = new Promise(r => p.exitCode === null ? p.once('exit', r) : r());
  p.kill(); await Promise.race([konec, new Promise(r => setTimeout(r, 5000))]);
}
server.close(); server.closeAllConnections();
await rm(profil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});

const testy = v.testy || [], spatne = testy.filter(t => !t.ok);
spatne.forEach(t => console.log('✗ ' + t.nazev + '\n   ' + t.chyby.join('\n   ')));
console.log(v.chyba ? 'CHYBA: ' + v.chyba : `${testy.length - spatne.length} / ${testy.length} v pořádku`);
process.exit(v.chyba || spatne.length || !testy.length ? 1 : 0);
