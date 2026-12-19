# Prototyp – jen ke čtení

Tato složka je referenční materiál: klikací prototyp v prohlížeči (vanilla JS, data v localStorage) a jeho zdrojáky.

- Nic tu neměň a nestav na tomto kódu. Nová aplikace vzniká jinde podle schválené architektury.
- Prototyp je hrubý nástřel. Funkce a postupy se mohou změnit (viz docs/BRIEF.md).
- Hodnota prototypu: popis potřeb a **referenční výsledky výpočtů**. Výpočty jsou hlavně v `src/core.js` (geometrie, kusovník, hřebíky), `src/pila.js` (objem kulatiny, plán řezu), `src/nosnost.js`, `src/cenik.js`, `src/tok.js` (vytížení pily, sklad), `src/doklady.js` (dodací listy, pokladna).
- `src/build.sh` spojí zdrojáky do `karty-produktu.html` a `demo-system-vyroby.html` (demo = + `demo.js`). Pořadí souborů v build.sh je důležité.
- Demo se otevře v prohlížeči. Průvodce je vpravo dole, data jsou smyšlená.
