/* Spustí skutečný kód nastroje/zalohy/skript.gs s náhradou služeb Googlu v paměti a vyzkouší příjem, úklid a hlídání. */
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import vm from 'node:vm';

const kod = readFileSync(new URL('../nastroje/zalohy/skript.gs', import.meta.url), 'utf8');
export function skript(hodiny = () => Date.now()) {
  const v = {}, disk = new Map(), kos = [], posta = [], spousteni = [];
  class Cas extends Date { constructor(...a) { super(...(a.length ? a : [hodiny()])); } }
  const format = (d, pasmo, f) => { const c = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: pasmo, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
    return f.replace('yyyy', c.year).replace('MM', c.month).replace('dd', c.day).replace('HH', c.hour).replace('mm', c.minute).replace('ss', c.second); };
  /* Disk po stránkách o 25 souborech, ať se vyzkouší i stránkování; id souboru = jeho název */
  const Files = { create: (m, blob) => { if (blob) disk.set(m.name, blob); return { id: blob ? m.name : 'slozka' }; },
    list: p => { if (!p.q.includes("'slozka' in parents")) throw new Error('jiná složka'); const od = +(p.pageToken || 0), a = [...disk.keys()]; return { files: a.slice(od, od + 25).map(name => ({ id: name, name })), nextPageToken: od + 25 < a.length ? String(od + 25) : undefined }; },
    update: (m, id) => { if (m.trashed !== true || !disk.delete(id)) throw new Error('nečekaná změna'); kos.push(id); } };
  const spoust = { timeBased: () => spoust, everyDays: () => spoust, atHour: () => spoust, inTimezone: () => spoust, create: () => { spousteni.push({ getHandlerFunction: () => 'uklid' }); } };
  const g = vm.createContext({
    Date: Cas, Logger: { log() {} }, Session: { getEffectiveUser: () => ({ getEmail: () => 'spravce@priklad.test' }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => v[k] ?? null, setProperty: (k, x) => { v[k] = x; }, deleteProperty: k => { delete v[k]; } }) },
    Drive: { Files }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ScriptApp: { getProjectTriggers: () => spousteni.slice(), deleteTrigger: t => spousteni.splice(spousteni.indexOf(t), 1), newTrigger: () => spoust },
    MailApp: { sendEmail: (...a) => posta.push(a) }, ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ text, setMimeType() { return this; } }) },
    Utilities: { newBlob: t => t, getUuid: randomUUID, formatDate: format, DigestAlgorithm: {}, Charset: {}, computeDigest: (a, s) => [...createHash('sha256').update(s).digest()] }
  });
  vm.runInContext(kod, g);
  return { v, disk, kos, posta, spousteni, nastav: g.nastav, novyKod: g.novyKod, doPost: g.doPost, uklid: g.uklid, coNechat: g.coNechat };
}

export function testySkriptu() {
  const res = [], t = (nazev, fn) => { const chyby = []; try { fn((c, m) => { if (!c) chyby.push(m || 'chyba'); }); } catch (e) { chyby.push('výjimka: ' + e.stack); } res.push({ nazev: 'Google skript: ' + nazev, ok: !chyby.length, chyby }); };
  const obalka = { format: 'produkty-lite-sifra', verze: 2, obsah: 'zaloha', spravce: 'a', iv: 'b', data: 'c' };
  const posli = (s, telo) => JSON.parse(s.doPost({ postData: { contents: typeof telo === 'string' ? telo : JSON.stringify(telo) } }).text);
  const DEN = 864e5, jmeno = d => `zaloha-${new Date(d).toISOString().slice(0, 10)}_15-00-00.json`, dny = (od, po) => { const a = []; for (let d = Date.parse(od); d <= Date.parse(po); d += DEN) a.push(jmeno(d)); return a; };

  t('opakované nastavení nemění kód ani nepřidá druhé spouštění; kód je dlouhý a jde vyměnit', ok => {
    const s = skript(); s.nastav(); const k = s.v.KOD; s.nastav();
    ok(k.length === 64 && s.v.KOD === k && s.spousteni.length === 1, `${k.length} ${s.spousteni.length}`);
    s.novyKod(); ok(s.v.KOD !== k && posli(s, { kod: k, zaloha: obalka }).chyba === 'kod', 'starý kód platí dál');
  });
  t('přijme jen zálohu pro správce se správným kódem a nic nepřepíše', ok => {
    let cas = Date.parse('2027-01-02T23:30:00Z'); const s = skript(() => cas); ok(posli(s, { kod: '', zaloha: obalka }).chyba === 'kod', 'před nastavením'); s.nastav(); const k = s.v.KOD;
    for (const [telo, ch] of [['', 'obsah'], ['null', 'kod'], ['{"kod":5}', 'kod'], [{ kod: 'x', zaloha: obalka }, 'kod'], [{ kod: k }, 'obsah'], [{ kod: k, zaloha: { ...obalka, heslo: {} } }, 'obsah'], [{ kod: k, zaloha: { ...obalka, verze: 1 } }, 'obsah'], ['x'.repeat(15000001), 'velikost']])
      ok(posli(s, telo).chyba === ch, `čekáno ${ch}: ${JSON.stringify(telo).slice(0, 60)}`);
    ok(!s.disk.size, 'něco se uložilo');
    ok(posli(s, { kod: k, zaloha: obalka }).ok && s.disk.has('zaloha-2027-01-03_00-30-00.json'), 'den podle českého času: ' + [...s.disk.keys()]);
    ok(posli(s, { kod: k, zaloha: obalka }).chyba === 'pocet', 'přepsala se záloha ze stejné vteřiny');
    for (let i = 0; i < 60; i++) { cas += 1000; posli(s, { kod: k, zaloha: obalka }); } ok(s.disk.size === 40, 'denní limit: ' + s.disk.size);
  });
  t('úklid nechá 30 dní a z předešlých měsíců poslední den', ok => {
    const n = skript().coNechat(dny('2026-09-10', '2027-01-02'));
    ok(n.length === 33 && n.join() === [jmeno('2026-09-30'), jmeno('2026-10-31'), jmeno('2026-11-30'), ...dny('2026-12-04', '2027-01-02')].join(), n.join());
  });
  t('úklid: z měsíce bez zálohy v poslední den zůstane poslední dostupná, z jednoho dne ta poslední', ok => {
    const f = skript().coNechat, n = f([jmeno('2026-10-05'), jmeno('2026-10-28'), 'zaloha-2027-01-02_08-00-00.json', jmeno('2027-01-02')]);
    ok(n.join() === [jmeno('2026-10-28'), jmeno('2027-01-02')].join(), n.join()); ok(f([]).length === 0, 'prázdná složka');
  });
  t('denní provoz přes rok: nikdy nezmizí víc, než má; cizích souborů si nevšímá', ok => {
    let cas = Date.parse('2026-01-01T02:00:00Z'); const s = skript(() => cas); s.nastav(); s.disk.set('poznamka.txt', 'x');
    for (let i = 0; i < 365; i++) { posli(s, { kod: s.v.KOD, zaloha: obalka }); cas += DEN; s.uklid(); }
    const z = [...s.disk.keys()].filter(j => j !== 'poznamka.txt').map(j => j.slice(7, 17));
    ok(s.disk.has('poznamka.txt') && z.length === 41 && ['2026-01-31', '2026-02-28', '2026-11-30', '2026-12-02', '2026-12-31'].every(d => z.includes(d)) && !z.includes('2026-12-01'), z.join());
    ok(!s.posta.length, 'zbytečný e-mail');
  });
  t('když zálohy přestanou chodit, nic dalšího se nemaže a e-mail přijde po 3 pracovních dnech a pak jednou týdně', ok => {
    let cas = Date.parse('2027-01-08T02:00:00Z'); const s = skript(() => cas); s.nastav();   // pátek
    dny('2026-12-01', '2027-01-08').forEach(j => s.disk.set(j, 'x')); s.uklid(); const pred = s.disk.size, kdy = [];
    for (let i = 1; i <= 14; i++) { cas += DEN; s.uklid(); while (s.posta.length > kdy.length) kdy.push(new Date(cas).toISOString().slice(0, 10)); }
    ok(s.disk.size === pred, `soubory ${pred} → ${s.disk.size}`); ok(kdy.join() === '2027-01-14,2027-01-21', kdy.join());
  });
  t('používá jen povolené služby a oprávnění: jen vlastní soubory, žádné cizí adresy', ok => {
    const cisty = kod.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), sluzby = [...new Set(cisty.match(/\b[A-Z]\w*(?=\.\w)/g).filter(x => /[a-z]/.test(x)))].sort().join();
    ok(sluzby === 'Charset,ContentService,Date,DigestAlgorithm,Drive,Files,LockService,Logger,MailApp,MimeType,Object,PropertiesService,ScriptApp,Session,Utilities', sluzby);
    const volani = [...new Set(cisty.match(/Drive\.\w+\.\w+/g))].sort().join(); ok(volani === 'Drive.Files.create,Drive.Files.list,Drive.Files.update', volani);
    const m = JSON.parse(readFileSync(new URL('../nastroje/zalohy/appsscript.json', import.meta.url), 'utf8'));
    ok(m.oauthScopes.map(x => x.split('/').pop()).join() === 'drive.file,script.scriptapp,script.send_mail,userinfo.email', m.oauthScopes.join());
  });
  return res;
}
