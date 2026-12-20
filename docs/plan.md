# Plán: Produkty lite (návrh k schválení)

Stav k 19. 12. 2026. [F] = ověřený fakt (z kódu prototypu nebo zadání), [O] = odhad.

## 1. Cíl a hlavní rozhodnutí
Obchodní zástupkyně má co nejdřív pracovat sama na MacBooku a iPhonu: namodelovat paletu, nacenit, uložit, vytisknout nebo exportovat náhled bez cen. Vybrány jsou všechny funkce ze `zadani.md`.

| Téma | Návrh | Proč |
|---|---|---|
| Technologie | Čisté HTML + JavaScript bez frameworku, jeden statický web, žádný server. | [F] Prototyp je takový. Nic se neinstaluje, data zůstávají v zařízení, změna je levná. |
| Základ | Převzít z prototypu jen: `core.js` (geometrie, kusovník, hřebíky), `app.js` + `app2.js` (karty, detail, tisk), `cenik.js`, `plan.js` + `jig.js` (přípravek), `head.html` (styly). Nosnost (`nosnost.js`) se nebere, viz rozhodnutí níže. | [F] Tyhle soubory obsahují výpočty a obrazovky, které potřebuje. |
| Vynechat | Výroba, pila, tok kulatiny, doklady, pokladna, provoz, pracovní režim, přihlášení a uživatelé, odběratelé, demo. | Zadání říká „bez odběratelů a dodavatelů“ a lite nemá řídit výrobu. |
| Prototyp | `reference/` zůstane jen ke čtení. Lite vzniká v nové složce `app/`. | Pravidlo projektu. Výsledky výpočtů se mění jen vědomě. |
| Hosting | GitHub Pages z veřejného repozitáře, zdarma [O, ověřit při nasazení]. | Repo je už veřejné. V repu nejsou reálná data, ta uživatelka dostane souborem. |
| Uživatelé | Jedna uživatelka, bez přihlášení. Přepínač „Zobrazit ceny / skrýt ceny“ nahradí systém rolí. | [F] V `app2.js` je jen 5 míst navázaných na výrobu a uživatele, v `cenik.js` 5 volání `vidiCeny()`. Odpojení je zvládnutelné. |

## 2. Formát dat (stabilní, s číslem verze)
- Uložená data i export: `{ "format": "produkty-lite", "verze": 1, "exportovano": "...", "karty": [...], "cenik": {...}, "nastaveni": {...} }`.
- Každá karta má stálé `id`, číslo revize a seznam starých verzí. Starší verze formátu se při načtení převedou (seznam migrací v kódu).
- Import přijme i export prototypu (jeho verze 3), ale vezme z něj jen karty a ceník.
- Úložiště: `localStorage` pod klíči s předponou `produkty-lite-` [F: prototyp používá `localStorage`]. Při zaplnění nebo chybě se uživatelka upozorní, žádné tiché zahazování.
- Proč to řeší „načtení do hlavního systému“: formát je dokumentovaný v `docs/format-dat.md` a nemění se bez zvýšení čísla verze.

### Rozhodnutí vlastníka 19. 12. 2026
- **Ceny:** cena se počítá z ceníku řeziva v Kč/m³ (skupiny, např. fošny 7 000, stavební 10 500). Ceník si vlastník i zástupkyně upraví v aplikaci. Zástupkyně může cenu za m³ přepsat i na konkrétní kartě (to prototyp umí). Maximální prodejní cena = cena za m³ řeziva.
- **Náhled pro zákazníka:** jen model palety, rozměry a výkresy. Žádné ceny, kusovník, hřebíky ani nosnost.
- **Nosnost (změna 20. 12. 2026):** v aplikaci je jako interní orientační údaj pro nás. Nezaručujeme ji, proto se nikdy netiskne zákazníkovi ani nejde do CSV. Oprava 1490 → 1500 kg se vrací.
- **Hosting:** veřejná adresa na GitHub Pages je v pořádku, aby aplikaci mohla používat zástupkyně.
- **Ceník a karty:** formát souboru navržen níže.

## 3. Pořadí práce (každý krok po tvém schválení)

### Milník A: „Dá se s tím pracovat“ [O: 4–5 pracovních relací]
1. **Zlaté testy.** Z prototypu zapíšu referenční čísla (rozměry, kusovník, hřebíky, objem, cena) pro základní karty do `tests/zlate.json` a testovací stránku `tests/index.html`, která se otevře v prohlížeči. Node.js tu není, nic se neinstaluje. Bez toho nejde říct, že se výpočty „nezměnily potichu“.
2. **Kostra aplikace** (`app/`): sestavení z vybraných souborů, odpojení výroby, uživatelů a odběratelů. Test: čísla se shodují se zlatými.
3. **Opravy známých chyb**, každá zvlášť s čísly před a po:
   - nosnost europalety 1490 → 1500 kg (provedeno 20. 12. 2026 spolu s návratem nosnosti),
   - smazání skupiny ceníku: místo tichého použití jiné skupiny (cena +69 %) se smazání zablokuje, dokud ji karty používají, nebo se vyžádá výběr náhrady,
   - jedna sdílená funkce na zaokrouhlení haléřů pro obrazovku, export i tisk.
4. **Ceny podle zadání:** zástupkyně zadá maximální prodejní cenu za m³ a z ní se spočítá cena produktu. Ceník se načítá ze souboru mimo git.
5. **Ukládání, záloha a export JSON** s číslem verze, import, tlačítko „Zálohovat“ s připomínkou (např. po 7 dnech bez zálohy, protože iOS maže data webových aplikací mimo plochu po 7 dnech).
6. **Nasazení na GitHub Pages** a ověření na MacBooku a iPhonu.

### Milník B: „Bezpečné a hotové“ [O: 3–4 relace]
7. **Validace karty:** chyba (překryv desek, nulový rozměr) zablokuje uložení, varování (neobvyklý rozměr) jen upozorní.
8. **Neměnné verze karet + rozdíl před uložením** (např. „cena +12 Kč, o 2 desky víc“). Prototyp verze už má, doplní se přehled změn.
9. **Nosnost jako interní orientační údaj** (vráceno 20. 12. 2026): výpočet z prototypu, jen na obrazovce, nikdy v tisku a CSV.
10. **Náhled a tisk pro zákazníka:** model palety, rozměry a výkresy, nic jiného. CSV (seznam produktů) jen s rozměry, bez cen.
11. **PWA:** `manifest`, `service worker` pro offline, ikona, postup „Přidat na plochu“ pro iPhone a Mac. Požadavek na trvalé úložiště.
12. **3D náhled, přípravek a návod** převzaté z prototypu včetně kontroly na iPhonu.

### Průběžně
Po každé relaci aktualizuji `docs/stav.md`, commitnu a pushnu po schválení. Všechny funkce půjdou kdykoli vypnout nebo změnit (nastavení ve zvláštním objektu, ne rozeseté v kódu).

## 4. Rizika
| Riziko | Dopad | Opatření |
|---|---|---|
| iOS smaže data webové aplikace, která není na ploše (po 7 dnech) | Ztráta karet a ceníku | PWA na ploše, připomínka zálohy, snadný import |
| Data jsou jen v jednom zařízení | MacBook a iPhone se nesdílejí | Přenos jen souborem; vlastník to ví ze zadání |
| Změna výpočtů prototypu | Jiné ceny, než zástupkyně znala | Zlaté testy, každá oprava s čísly před a po |
| Veřejný kód a adresa | Kdokoli vidí aplikaci | V repu žádná reálná data; aplikace je prázdná, dokud se nenačte ceník |
| Offline cache (service worker) drží starou verzi | Uživatelka nevidí opravu | Číslo verze aplikace v patičce, tlačítko „Obnovit“ |
| `localStorage` má omezenou velikost (cca 5 MB [O]) | Plné úložiště | Kontrola využití, upozornění; případně pozdější přechod na IndexedDB |

## 5. Formát souboru s ceníkem a kartami (návrh)

Prototyp už drží ceník jako skupiny řeziva (název, Kč/m³) a hřebík a frézování zvlášť [F]. Navrhuji ho nechat beze změny významu a dát mu číslo verze. Soubor `cenik.json` (dostane ho uživatelka mimo git, vyrobí ho vlastník v aplikaci tlačítkem Export):

```json
{
  "format": "produkty-lite-cenik",
  "verze": 1,
  "skupiny": [
    { "id": "fosny",    "n": "Fošny",            "kc": 7000 },
    { "id": "stavebni", "n": "Stavební řezivo",  "kc": 10500 }
  ],
  "hrebik": 0.10,
  "frez": 10
}
```

- Karty se přenáší stejným exportem JSON (`karty`), ceník se dá posílat zvlášť nebo spolu s kartami. Import ceníku přepíše ceník, import karet nikdy nemaže existující karty se stejným `id` novější verze.
- Vlastník si ceník udělá sám v aplikaci (Nastavení → Ceník), exportuje a pošle zástupkyni, ta ho nahraje. Pak si ceny může měnit sama.
- Pro rychlý start nepotřebujete nic psát ručně: obecné ukázkové karty (EUR, fošny, hranoly...) už jsou v prototypu a jsou veřejné bez problémů.
