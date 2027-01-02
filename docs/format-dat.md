# Formát souborů (stabilní, s číslem verze)

Aplikace používá dva typy souborů. Oba jsou JSON v UTF-8. Číslo `verze` se zvyšuje jen při nekompatibilní změně; starší verze se při načtení převedou. Soubor s vyšší verzí, než aplikace zná, se odmítne s hláškou.

## 1. Ceník: `produkty-lite-cenik`, verze 1
Tvoří ho vlastník v aplikaci (Ceník → „Uložit ceník do souboru“) a posílá ho zástupkyni mimo internet. **Do gitu nepatří** (obsahuje reálné ceny).

```json
{
  "format": "produkty-lite-cenik",
  "verze": 1,
  "exportovano": "2026-12-19T10:00:00.000Z",
  "skupiny": [
    { "id": "fosny",    "n": "Fošny",           "kc": 7000 },
    { "id": "stavebni", "n": "Stavební řezivo", "kc": 10500 }
  ]
}
```

| Pole | Význam |
|---|---|
| `skupiny[].id` | Stálé označení skupiny (text, v souboru jedinečné). Karty se na skupinu odkazují přes `id`. |
| `skupiny[].n` | Název pro zobrazení. |
| `skupiny[].kc` | Cena řeziva v Kč/m³ bez DPH (číslo ≥ 0). |

Cena hřebíku (0,10 Kč) a frézování (10 Kč na paletu) jsou od 22. 12. 2026 pevně v aplikaci; `hrebik` a `frez` ve starších souborech se ignorují.

Načtení **přepíše** celý ceník. Soubor se před načtením zkontroluje (aspoň jedna skupina, jedinečná `id`, neprázdný název, platná čísla). Karty, které odkazují na skupinu, jež v novém ceníku není, se označí varováním; ceny se tiše nemění.

## 2. Záloha: `produkty-lite`, verze 2
Uložení všech karet (a ceníku) do souboru tlačítkem „Záloha“; načtení tlačítkem „Import“.

```json
{
  "format": "produkty-lite",
  "verze": 2,
  "exportovano": "2026-12-19T10:00:00.000Z",
  "karty": [ { "id": "...", "kod": "P-001", "nazev": "EUR 1200×800", "kat": "paleta",
               "rev": 1, "p": { "...rozměry a parametry...": 0 }, "verze": [], "updated": 0 } ],
  "cenik": { "skupiny": [ ] },
  "odberatele": [ ],
  "zakazky": [ ]
}
```

- `karty[].id` je stálé; import podle něj přidá novou kartu nebo přepíše stávající, **jen pokud je importovaná novější** (`updated`).
- `karty[].p` jsou parametry produktu (rozměry, počet noh, vzor vrchních desek, hřebíky, jakost; pro řezivo `typ: "rezivo"`, `t`, `w`, `L`). `p.cenSk` je `id` skupiny řeziva, `p.cenaM3` volitelná vlastní cena za m³ (přepíše skupinu).
- `karty[].verze` jsou předchozí verze karty (revize).
- Klíč `cenik` je volitelný a má stejný tvar jako samostatný ceník.
- Verze 2 (2. 1. 2027) přidala `zakazky`. Zálohy verze 1 se načtou dál; starší aplikace verzi 2 odmítne, aby zakázky tiše neztratila.
- Import přijme i soubor z prototypu (verze 3): vezme z něj jen `karty` a `cenik`.

## 3. Šifrování (od 22. 12. 2026)
**Od 2. 1. 2027:** když je nastavený klíč správce, má obálka verzi 2, místo `heslo` pole `spravce` (náhodný klíč zabalený veřejným klíčem správce, RSA-OAEP 3072) a heslo uživatelky ji neotevře. Klíč správce je soubor `produkty-lite-klic` verze 1: `verejny` (JWK) a `soukromy` (obálka s heslem); do aplikace se vkládá soubor bez `soukromy`. Trezor v prohlížeči má `v: 2`, volitelně `spravce` a `zar` (obal s heslem navíc zašifrovaný klíčem zařízení z IndexedDB `produkty-lite`).

Odběratel má navíc `zkratka` (jedinečná, doplní se sama) a volitelně `nabidky: [{ karta, nazev, cena, od }]`; `od` = 0 znamená cenu z doby před historií. Verze zálohy zůstává 2, obě pole jsou nepovinná.

Automatická záloha je stejná obálka verze 2. Kód pro schránku leží jen v trezoru (`produkty-lite-schranka`), do zálohy se neukládá.

Bez klíče správce se záloha i ceník ukládají do obálky `produkty-lite-sifra` verze 1: `{"format","verze","obsah","heslo":{"salt","iter","iv","data"},"iv","data"}`. Obsah šifruje náhodný klíč (AES-GCM 256); ten je zabalený heslem (PBKDF2-SHA-256, 600 000 kol). Uvnitř jsou formáty z bodů 1 a 2, navíc volitelně `odberatele`. Ceník jde načíst jen zašifrovaný; starší nezašifrované zálohy se načtou. V zařízení je vše citlivé v jednom zašifrovaném klíči `produkty-lite-trezor`.

## Chování importu a zálohy
- **Kontrola:** každý záznam se složí znovu jen ze známých polí se správným typem (`app/js/soubor.js`); karta, odběratel nebo zakázka s neplatným `id` či číslem se přeskočí a započítá do hlášky.
- **Způsob načtení:** „Jen doplnit“ přidá chybějící a novější záznamy a ceník nechá být. „Obnovit vše“ nahradí karty, ceník, odběratele i zakázky obsahem zálohy; když v ní není žádná platná karta, data zůstanou beze změny.
- **Cizí soubor:** Soubor, který není ani záloha, ani ceník, se odmítne a data zůstanou beze změny. Záloha s vyšší `verze` než aplikace zná se odmítne.
- **Karty z prototypu** se při importu převedou: odstraní se schvalovací stavy (`stav`, `schvalil`, `revize`, `hist`), doplní se `verze: []`, spodek „bez“ se změní na „nohy“ a doplní se jakost. Vedlejší data (výroba, sklad, doklady, odběratelé) se ignorují.
- **Kódy produktů** (`P-001`…) se při importu nepřečíslovávají; po importu z jiného zařízení se mohou opakovat. Karty se rozlišují podle `id`, ne podle kódu.
- **Připomínka zálohy:** po `ZALOHA_DNY` = 5 dnech od poslední zálohy (nebo od prvního spuštění), jen když se data od zálohy změnila. Změnu pozná podle otisku karet a ceníku. Základní produkty načtené při prvním spuštění se za změnu nepočítají. Připomínku jde odložit o den. Záloha se označí v okamžiku stažení souboru; aplikace nepozná, jestli ho uživatelka v dialogu opravdu uložila.
- **Úložiště:** při selhání zápisu do prohlížeče (plno, zakázané) se zobrazí červený pruh a hláška. Od 80 % odhadované kapacity (5 milionů znaků [O]) se zobrazí varování. Aplikace při startu požádá prohlížeč o trvalé úložiště (`navigator.storage.persist`); ne každý prohlížeč vyhoví [O].
- **Neuložená úprava karty:** při zavření okna i při odchodu z úpravy (Zpět, odkaz) se aplikace zeptá. Nedokončená nová karta se neukládá ani nezálohuje.
- **Jedno okno:** aplikace běží jen v jednom okně (`navigator.locks`), druhé čeká na zavření prvního.

## Verze karty a kontrola před uložením (kroky 7 a 8)
- `karty[].verze[]` je seznam předchozích stavů karty. Položka: `rev`, `nazev`, `kod`, `popis`, `poznamka`, `p`, `od`, `ulozeno` a od kroku 8 také `zmeny: { vety: [text…], pole: ["Délka: 1200 → 1300", …] }`, tedy co se změnilo při přechodu na další verzi. Pole `zmeny` je volitelné; starší zálohy ho nemají a čtou se dál beze změny (verze formátu zůstává 1).
- Kontrola karty (`validace.js`): **chyba** zablokuje uložení (prázdný název, chybějící nebo nulový rozměr, vrchní desky se nevejdou na šířku, překryv spodních desek, překryv kostek, záporná vlastní cena). **Varování** jen upozorní a uložit jde (rozměr mimo obvyklý rozsah, velká mezera mezi deskami, kostka širší než spodní deska, svlak užší než kostka).
- Obvyklé rozsahy [O: odhad, ne ověřený fakt]: paleta délka a šířka 300 až 2 500 mm, výška 60 až 400 mm; řezivo tloušťka 10 až 300 mm, šířka 20 až 500 mm, délka 50 až 8 000 mm. Najdeš je v `MEZE` v `app/js/validace.js`.

## Nosnost a výstup pro zákazníka (krok 10)
- `karty[].p.nos` (volitelné): `{ kg, uloz: "zem"|"regal_d"|"regal_s", zat: "rov"|"nerov", prost: "kryte"|"venku", rez: 0|10|25|50 }`. `kg` je v souboru text (z pole formuláře). Interní údaj, mění se jím verze karty jako jakýmkoli jiným polem.
- **Zákazník nedostane** ceny, hřebíky, nosnost, poznámku pro výrobu, popis, jakost ani číslo verze. Tisk obsahuje jen název, kód, kategorii, datum, 3D model, výkresy (čelní a boční pohled) a kusovník. CSV obsahuje jen kód, název, kategorii a rozměr. Hlídají to testy (zakázaná slova ve výstupu u všech 23 karet).

- `karty[].p.ispm` (volitelné, od 28. 12. 2026): `true` = tepelná úprava ISPM 15; bez úpravy pole v kartě není. Starší karty a zálohy se čtou beze změny (verze formátu zůstává 1).

## Výroba a kapacity (od 28. 12. 2026)
- `zakazky[]` (od 2. 1. 2027): `{ id, karta, ks, odb, od, dotaz? }` – id produktu, počet kusů, id odběratele (nebo prázdné), datum zadání a příštího dotazu (ms). Na jeden produkt jich může být víc.
- Dřívější `karty[].vyroba` (28. 12. 2026 až 2. 1. 2027) se při spuštění i importu převede na zakázku s `id` = „z“ + id karty.
- `cenik.kapacita` (volitelné): `{ pila, vytez, palety }` – m³ kulatiny za den, výtěžnost v %, palet za den. Je v záloze, v samostatném souboru ceníku ne.

## Aplikace na ploše a offline (krok 11)
- Soubory: `app/manifest.webmanifest`, `app/sw.js` (service worker), `app/icons/` (ikony 180, 192, 512 px), `app/js/pwa.js`.
- **Úložiště se nesdílí.** Aplikace v Safari a aplikace přidaná na plochu iPhonu mají **každá vlastní** `localStorage` [F pro iOS: web na ploše je samostatný kontejner]. Po přidání na plochu je proto potřeba udělat zálohu v Safari a načíst ji tlačítkem Import v aplikaci z plochy. Aplikace to na iPhonu a iPadu říká v pruhu nad seznamem produktů.
- Klíče `produkty-lite-*` v úložišti se nemění, tj. formát dat zůstává verze 1. Přibyl klíč `produkty-lite-instalace` (zavřená nápověda).
- **Aktualizace:** service worker má verzi (otisk commitu doplní nasazení do `sw.js` místo `__VERZE__`). Nová verze se stáhne na pozadí a zapne se až po klepnutí na „Obnovit“, aby nikdo nepřišel o rozpracovanou kartu. Aplikace hledá novou verzi při každém otevření a pak každou hodinu.
- Když přidáš nový soubor do `app/index.html`, přidej ho i do seznamu `SOUBORY` v `app/sw.js`; jinak by offline chyběl. Hlídá to `tests/index.html` (kontroly „PWA“, běží jen přes server).
