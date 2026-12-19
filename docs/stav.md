# Stav projektu Produkty lite

## Kde jsme
Plán (`docs/plan.md`) je schválený 19. 12. 2026. Rozhodnutí vlastníka: vše ANO kromě nosnosti (nezaručujeme, v aplikaci nebude); cena z ceníku řeziva v Kč/m³; náhled pro zákazníka jen model, rozměry a výkresy; veřejné repo a GitHub Pages.

**Milník A, kroky 1 až 3 hotové.**
- Krok 1: zlaté testy v `tests/` (referenční čísla z prototypu pro 23 karet).
- Krok 3: opravy chyb (smazání skupiny ceníku s výběrem náhrady, jednotné zaokrouhlení na haléře), čísla před a po v `docs/opravy.md`. Testy 31/31.
- Krok 2: kostra aplikace v `app/` (viz `app/README.md`). Ověřeno: zlaté testy **23/23** na kódu aplikace; ručně projité: seznam karet, náhled, přepínač cen, úprava s uložením nové verze, ceník, plán přípravku, tisk, export a import zálohy (formát `produkty-lite`, verze 1).

Co kostra zatím je jen z prototypu a čeká na další kroky:
- Tisk (`printCard`) ještě obsahuje kusovník, hřebíky a poznámku pro výrobu. Podle rozhodnutí má mít jen model, rozměry a výkresy (krok 10).
- CSV export nabízí ceny a jakost, upraví se v kroku 10.
- `app/css/styl.css` je celé CSS prototypu včetně tříd vynechaných modulů. Vyčistit později.
- Soubor se ve skutečném prohlížeči (Chrome, Safari) otevře z disku [O: nezkoušeno, vestavěný prohlížeč zakazuje `localStorage` na `file://`]; testováno přes místní server.
- Uložení: klíče `produkty-lite-*` v `localStorage`. Data z prototypu se nepřebírají automaticky, jdou přes import zálohy.

## Co dál
1. Krok 4: ceny podle zadání: u každé karty skupina řeziva nebo vlastní cena za m³ (základ už je), kontrola použitelnosti na iPhonu, ceník ze souboru mimo git.
2. Dál podle `docs/plan.md` (krok 5: ukládání, záloha s připomínkou a export JSON).

## Jak spustit testy
Otevři `tests/index.html` (vedle složky `app/`). Očekávaný výsledek: „31 / 31 v pořádku“ (23 zlatých čísel + 8 testů pravidel).

## Deník (nejnovější nahoře)
| Datum | Co se stalo |
|---|---|
| 19. 12. 2026 | Krok 3: opravy ceníku a zaokrouhlení, testy 31/31, `docs/opravy.md`. Opraven můj překlep v komentáři `cenik.js` z kroku 2. |
| 19. 12. 2026 | Krok 2: kostra aplikace v `app/`, testy 23/23, ruční průchod obrazovek. |
| 19. 12. 2026 | Zlaté testy (`tests/zlate.js`, `tests/runner.js`, `tests/index.html`), ověřeno na prototypu. |
| 19. 12. 2026 | Plán schválen; rozhodnutí vlastníka (bez nosnosti, ceník z řeziva). |
| 19. 12. 2026 | Výběr funkcí; očištění od názvu firmy a reálných cen; repo veřejné; historie přepsána. |
| 19. 12. 2026 | Založení: zadání, pravidla, kopie prototypu. |
