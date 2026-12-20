# Aplikace Produkty lite

Statický web bez serveru: `index.html` + `css/` + `js/`. Data jsou v `localStorage` prohlížeče.

- **Otevření:** `app/index.html` v prohlížeči. Při vývoji stačí jakýkoli statický server (např. PowerShell `HttpListener`); Node ani Python se nevyžadují.
- **Testy výpočtů:** `tests/index.html` (zlatá čísla z prototypu, viz `docs/stav.md`).
- **Struktura:** `util.js` (pomocné) → `data.js` (karty, šablony) → `core.js` (geometrie, kusovník, hřebíky, výkresy) → `jig.js`, `plan.js` (přípravek) → `cenik.js` (ceník, cena karty) → `zaloha.js` (záloha, import, úložiště) → `validace.js` (kontrola karty, porovnání verzí) → `nosnost.js` (interní orientační nosnost) → `tisk.js` (výstup pro zákazníka) → `pwa.js` (plocha, offline) → `ui.js` (obrazovky, tisk, záloha) → `engine.js` (rozhraní pro testy) → `start.js`.
- **Původ:** zkopírováno z `reference/prototyp/src/` (core, jig, plan beze změn výpočtů); výroba, pila, doklady, uživatelé a odběratelé vynechány. Nosnost (`nosnost.js`) je převzatá s jedinou opravou (1490 → 1500 kg).
