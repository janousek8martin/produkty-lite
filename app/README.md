# Aplikace Produkty lite

Statický web bez serveru: `index.html` + `css/` + `js/`. Data jsou v `localStorage` prohlížeče.

- **Otevření:** `app/index.html` v prohlížeči. Při vývoji stačí jakýkoli statický server (např. PowerShell `HttpListener`); Node ani Python se nevyžadují.
- **Zabezpečení:** `sifra.js` (šifrování), `trezor.js` (uložení, heslo, klíč zařízení), `zabezpeceni.js` (klíč správce, zámek), `schranka.js` (automatické zálohy, prázdná adresa = vypnuto). Kvůli CSP nesmí být v HTML `onclick`: tlačítko nese `data-klik="akce"` a akce se zapíše do `AKCE` v `ui.js`.
- **Typy:** `npm run typy`, popis dat v `typy.d.ts`.
- **Testy:** `node tests/spust.mjs`, jen výpočty `tests/index.html` (zlatá čísla z prototypu, viz `docs/stav.md`).
- **Struktura:** `util.js` (pomocné) → `data.js` (karty, šablony) → `core.js` (geometrie, kusovník, hřebíky, výkresy) → `jig.js`, `plan.js` (přípravek) → `soubor.js` (přísná kontrola načtených souborů), `cenik.js` (ceník, cena karty) → `zaloha.js` (záloha, import, úložiště) → `validace.js` (kontrola karty, porovnání verzí) → `nosnost.js` (interní orientační nosnost) → `tisk.js` (výstup pro zákazníka) → `pwa.js` (plocha, offline) → `ui.js` (obrazovky, tisk, záloha) → `engine.js` (rozhraní pro testy) → `start.js`.
- **Původ:** zkopírováno z `reference/prototyp/src/` (core, jig, plan beze změn výpočtů); pila, doklady a uživatelé vynechány, odběratelé a výroba napsané znovu (`odberatele.js`, `vyroba.js`). Nosnost (`nosnost.js`) je převzatá s jedinou opravou (1490 → 1500 kg).
