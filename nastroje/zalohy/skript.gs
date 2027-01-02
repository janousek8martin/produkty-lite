/* Automatické zálohy Produkty lite: skript pro Google Apps Script ve vlastním účtu Google správce.
   Postup nastavení: docs/automaticke-zalohy.md. Spouští se funkce nastav(), jednou.

   doPost  přijme zašifrovanou zálohu z aplikace a uloží ji jako nový soubor. Nic nepřepisuje, číst ani mazat přes něj nejde.
   uklid   každou noc: nechá 30 dní po jedné záloze denně a ze starších poslední zálohu každého měsíce, zbytek dá do koše.
           Když zálohy přestanou chodit, pošle e-mail.
   Obsah záloh skript nepřečte, otevře je jen tajný klíč správce. Kód pro zápis je ve vlastnostech skriptu, ne tady. */
const SLOZKA = 'Zálohy Produkty lite';
const PASMO = 'Europe/Prague';
const DENNICH = 30;             // kolik dní zpět zůstává záloha z každého dne
const TICHO_DNI = 3;            // po kolika pracovních dnech bez zálohy přijde e-mail
const ZNOVU_DNI = 7;            // jak často se upozornění opakuje
const MAX_ZNAKU = 15000000;
const MAX_ZA_DEN = 40;
const JMENO = /^zaloha-(\d{4}-\d\d-\d\d)_\d\d-\d\d-\d\d\.json$/;

/* ---------- nastavení (spustit jednou ručně) ---------- */
function nastav() {
  const v = PropertiesService.getScriptProperties();
  if (!v.getProperty('SLOZKA')) v.setProperty('SLOZKA', DriveApp.createFolder(SLOZKA).getId());
  if (!v.getProperty('EMAIL')) v.setProperty('EMAIL', Session.getEffectiveUser().getEmail());
  if (!v.getProperty('KOD')) novyKod();
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'uklid').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('uklid').timeBased().everyDays(1).atHour(3).inTimezone(PASMO).create();
  Logger.log('Hotovo. Kód pro zálohy (zadá se v aplikaci, nikomu jinému ho nedávej): ' + v.getProperty('KOD'));
}
/* nový kód: starý hned přestane platit (odchod zástupkyně, podezření na únik) */
function novyKod() {
  const kod = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KOD', kod);
  Logger.log('Nový kód pro zálohy: ' + kod);
}

/* ---------- příjem ---------- */
function doPost(e) {
  let r;
  try { r = prijmi(e && e.postData && e.postData.contents || ''); } catch (x) { r = { ok: false, chyba: 'skript' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
function prijmi(text) {
  if (text.length > MAX_ZNAKU) return { ok: false, chyba: 'velikost' };
  let d; try { d = JSON.parse(text); } catch (x) { return { ok: false, chyba: 'obsah' }; }
  const v = PropertiesService.getScriptProperties(), kod = v.getProperty('KOD');
  if (!kod || !d || typeof d.kod !== 'string' || !stejne(d.kod, kod)) return { ok: false, chyba: 'kod' };
  if (!jeZaloha(d.zaloha)) return { ok: false, chyba: 'obsah' };
  const zamek = LockService.getScriptLock(); zamek.waitLock(20000);
  try {
    const slozka = DriveApp.getFolderById(v.getProperty('SLOZKA')), cas = Utilities.formatDate(new Date(), PASMO, 'yyyy-MM-dd_HH-mm-ss');
    const jmeno = 'zaloha-' + cas + '.json', mam = soubory(slozka).map(s => s.getName());
    if (mam.includes(jmeno) || mam.filter(j => j.startsWith('zaloha-' + cas.slice(0, 10))).length >= MAX_ZA_DEN) return { ok: false, chyba: 'pocet' };
    slozka.createFile(jmeno, JSON.stringify(d.zaloha), 'application/json');
    return { ok: true };
  } finally { zamek.releaseLock(); }
}
/* jen obálka, kterou otevře správce a neotevře heslo */
function jeZaloha(o) {
  return !!o && o.format === 'produkty-lite-sifra' && o.verze === 2 && o.obsah === 'zaloha' && !o.heslo && [o.spravce, o.iv, o.data].every(x => typeof x === 'string' && x);
}
/* porovnání otisků, doba neprozradí, kolik znaků sedí */
function stejne(a, b) {
  const o = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8), x = o(a), y = o(b);
  let r = 0; for (let i = 0; i < x.length; i++) r |= x[i] ^ y[i];
  return r === 0;
}
/* jen soubory pojmenované tímhle skriptem, ostatních ve složce si nevšímá */
function soubory(slozka) { const out = [], it = slozka.getFiles(); while (it.hasNext()) { const s = it.next(); if (JMENO.test(s.getName())) out.push(s); } return out; }

/* ---------- úklid a hlídání (každou noc) ---------- */
function uklid() {
  const v = PropertiesService.getScriptProperties(), vse = soubory(DriveApp.getFolderById(v.getProperty('SLOZKA')));
  const nechat = coNechat(vse.map(s => s.getName()));
  vse.filter(s => !nechat.includes(s.getName())).forEach(s => s.setTrashed(true));   // koš Disku, ne trvalé smazání
  hlidej(v, nechat);
}
/* Které soubory zůstanou. 30 dní se počítá od nejnovější zálohy, ne od dneška: když zálohy přestanou chodit, nic dalšího se nemaže. */
function coNechat(jmena) {
  const dny = {};
  jmena.slice().sort().forEach(j => { dny[JMENO.exec(j)[1]] = j; });   // z každého dne poslední
  const serazene = Object.keys(dny).sort(); if (!serazene.length) return [];
  const nejnovejsi = Date.parse(serazene[serazene.length - 1]), mesice = {};
  serazene.forEach(d => { mesice[d.slice(0, 7)] = d; });               // z každého měsíce poslední
  return serazene.filter(d => (nejnovejsi - Date.parse(d)) / 864e5 < DENNICH || mesice[d.slice(0, 7)] === d).map(d => dny[d]);
}
function pracovnichDni(od, po) { let n = 0; for (let t = Date.parse(od) + 864e5; t <= Date.parse(po); t += 864e5) if (new Date(t).getUTCDay() % 6) n++; return n; }
function hlidej(v, nechat) {
  const posledni = nechat.length ? JMENO.exec(nechat[nechat.length - 1])[1] : '', dnes = Utilities.formatDate(new Date(), PASMO, 'yyyy-MM-dd');
  if (!posledni) return;                                               // ještě se nezačalo
  /* úklid běží ve tři ráno, dnešek se proto nepočítá */
  const vcera = new Date(Date.parse(dnes) - 864e5).toISOString().slice(0, 10);
  if (pracovnichDni(posledni, vcera) < TICHO_DNI) { v.deleteProperty('UPOZORNENO'); return; }
  const naposled = v.getProperty('UPOZORNENO');
  if (naposled && (Date.parse(dnes) - Date.parse(naposled)) / 864e5 < ZNOVU_DNI) return;
  MailApp.sendEmail(v.getProperty('EMAIL'), 'Produkty lite: nechodí zálohy', 'Poslední automatická záloha je z ' + posledni + '. Buď se s aplikací nepracuje (dovolená), nebo se zálohy nedaří odeslat.');
  v.setProperty('UPOZORNENO', dnes);
}
