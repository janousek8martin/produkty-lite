# Stav projektu Produkty lite

## Kde jsme
Plán (`docs/plan.md`) je schválený 19. 12. 2026. Rozhodnutí vlastníka: vše ANO kromě nosnosti (nezaručujeme, v aplikaci nebude); cena z ceníku řeziva v Kč/m³; náhled pro zákazníka jen model, rozměry a výkresy; veřejné repo a GitHub Pages.

Milník A, krok 1 hotový: zlaté testy v `tests/`. Obsahují referenční čísla z prototypu pro 23 základních karet (rozměry, kusovník, hřebíky, cena, varování) při ukázkovém ceníku. Ověřeno: spouštěč dává na prototypu 23/23 a při změně ceníku správně selže.

## Co dál
1. Krok 2: kostka aplikace v `app/` (převzít z prototypu `core.js`, `app.js`, `app2.js`, `cenik.js`, `plan.js`, `jig.js`, `head.html`; odpojit výrobu, uživatele a odběratele; vystavit `window.ENGINE` pro testy). Test: 23/23 shoda se zlatými čísly.
2. Krok 3: opravy chyb (smazání skupiny ceníku, zaokrouhlování haléřů) s čísly před a po.
3. Dál podle `docs/plan.md`.

## Jak spustit testy
Otevři `tests/index.html` v prohlížeči. Dokud neexistuje aplikace, hlásí, že chybí `window.ENGINE`.

## Deník (nejnovější nahoře)
| Datum | Co se stalo |
|---|---|
| 19. 12. 2026 | Zlaté testy (`tests/zlate.js`, `tests/runner.js`, `tests/index.html`), ověřeno na prototypu. |
| 19. 12. 2026 | Plán schválen; rozhodnutí vlastníka (bez nosnosti, ceník z řeziva). |
| 19. 12. 2026 | Výběr funkcí; očištění od názvu firmy a reálných cen; repo veřejné; historie přepsána. |
| 19. 12. 2026 | Založení: zadání, pravidla, kopie prototypu. |
