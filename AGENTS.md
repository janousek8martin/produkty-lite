# Pro každou AI, která tu pracuje (Claude, Codex, Cursor, …)

Jen rozcestník a předávání práce. Pravidla ani stav sem nekopíruj, mají jediné místo:

| Co | Kde |
|---|---|
| Pravidla | `CLAUDE.md` |
| **Kde jsme, co dál, deník** | `docs/stav.md` |
| Zadání a pořadí kroků | `docs/zadani.md`, `docs/plan.md` |
| Formát dat (stabilní, s číslem verze) | `docs/format-dat.md` |

**Repozitář je veřejný.** Žádný název firmy, zákazníci, skutečné ceny, jména lidí ani hesla, a to ani v deníku a popisech commitů.

**Autor commitů je neutrální** (`Claude <noreply@anthropic.com>`, jako v celé historii). Před prvním commitem na novém počítači zkontroluj `git config user.name` a `user.email`, jinak se zveřejní jméno a e-mail vlastníka.

**Push do `main`, který mění `app/`, hned nasadí ostrou aplikaci.**

## Na začátku práce
1. `git status` a `git pull --ff-only`. Neuložené změny nebo rozcházející se historii nejdřív ukaž vlastníkovi, nic nezahazuj.
2. Přečti soubory z tabulky a poslední commity (`git log --oneline -10`).
3. Napiš vlastníkovi 3 věty: kde jsme, co je další krok, co čeká na něj. Pak navrhni plán a počkej na schválení.

## Na konci práce
1. Spusť `npm run typy` (poprvé `npm ci --ignore-scripts`) a testy (`node tests/spust.mjs`) a napiš skutečný výsledek.
2. V `docs/stav.md` přepiš „Kde jsme“ a „Co dál“ a přidej řádek do deníku: datum, co se stalo, **která AI**, co zůstalo rozdělané nebo neověřené.
3. Commit a push na `main` po schválení vlastníkem. Bez pushe další AI ani druhý počítač o práci neví.

Na jednom projektu pracuje vždy jen jedna AI najednou.

## Místní spuštění
Ve složce projektu `python -m http.server 8090 --bind 127.0.0.1`, pak `http://127.0.0.1:8090/app/` a testy `http://127.0.0.1:8090/tests/`. Karty uložené v prohlížeči se gitem nepřenášejí, jen přes Záloha a Import.
