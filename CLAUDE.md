# Produkty lite – pravidla projektu

Samostatná aplikace pro obchodní zástupkyni (MacBook + iPhone): modelování palet s dopočtem materiálu, nacenění, uložení, tisk nebo export omezeného náhledu. **Cíl: aby mohla začít pracovat co nejdřív**, nezávisle na vývoji hlavního provozního systému.

Zadání: `docs/zadani.md`. Stav a další krok:

@docs/stav.md

## Komunikace
- S vlastníkem piš česky, stručně, strukturovaně. Vlastník není programátor: vysvětli, co volba znamená pro provoz, cenu a riziko.
- Odliš ověřený fakt [F] od odhadu [O]. Nevymýšlej nástroje, ceny ani vlastnosti produktů.

## Pravidla
- Plan mode. Každý krok nejdřív navrhni a počkej na schválení vlastníkem.
- `reference/prototyp/` je kopie prototypu z hlavního projektu, jen ke čtení. Aplikace z něj vychází, výsledky výpočtů neměň potichu: každou opravu ukaž na číslech před a po.
- Data zůstávají v zařízení uživatelky. Formát uložených dat a exportu má číslo verze a je stabilní, aby šel později načíst do hlavního systému.
- Repozitář je veřejný. Žádná reálná data firmy (název, zákazníci, ceny, adresy) v gitu ani v historii. Počáteční ceník a karty se načítají ze souboru, který uživatelka dostane mimo git.
- Hesla a klíče nikdy do gitu.
- Všechna rozhodnutí o funkcích se mohou podle praxe změnit. Navrhuj tak, aby změna byla levná.
- Na konci relace aktualizuj `docs/stav.md` (Kde jsme, Co dál, řádek do deníku), commitni a pushni na `main` tohoto repozitáře po schválení.
