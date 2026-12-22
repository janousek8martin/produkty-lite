/* Produkty lite – příjem měsíčních dat. Vlož do https://script.google.com, nasaď jako webovou aplikaci
   (Spustit jako: já; Přístup: kdokoli). E-mail jde na účet, pod kterým je skript nasazený; adresa tu proto není.
   Data jsou zašifrovaná, skript je nečte. */
var MAX_ZA_DEN = 5;            // pojistka proti zahlcení schránky
var MAX_ZNAKU = 8000000;

function doPost(e) {
  var t = e && e.postData && e.postData.contents;
  if (!t || t.length > MAX_ZNAKU) return odpoved(false);
  var d;
  try { d = JSON.parse(t); } catch (err) { return odpoved(false); }
  if (!d || d.format !== 'produkty-lite-sifra' || !d.spravce || !d.data) return odpoved(false);

  var den = Utilities.formatDate(new Date(), 'Europe/Prague', 'yyyy-MM-dd');
  var zamek = LockService.getScriptLock();
  zamek.waitLock(10000);
  var vlastnosti = PropertiesService.getScriptProperties();
  var pocet = Number(vlastnosti.getProperty(den) || 0);
  if (pocet >= MAX_ZA_DEN) { zamek.releaseLock(); return odpoved(false); }
  vlastnosti.setProperty(den, String(pocet + 1));
  zamek.releaseLock();

  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    'Produkty lite – data ' + den,
    'V příloze jsou zašifrovaná data z aplikace. Otevřeš je na stránce správce svým klíčem.',
    { attachments: [Utilities.newBlob(t, 'application/json', 'produkty-lite-data-' + den + '.json')] }
  );
  return odpoved(true);
}

function odpoved(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}

/* Spusť jednou ručně v editoru: vyžádá oprávnění a pošle zkušební e-mail. */
function zkouska() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Produkty lite – zkouška', 'Odesílání funguje.');
}
