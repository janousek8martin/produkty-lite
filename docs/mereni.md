# Měření používání

Účel: zjistit, co se v aplikaci používá a kde se práce zadrhává, a podle toho ji zlepšovat. Ne hodnocení lidí.

## Text pro zaměstnance (předat před začátkem používání)

> Aplikace Produkty lite počítá, jak se používá, abychom ji mohli zlepšovat.
> **Zaznamenává se:** které obrazovky se otevírají a jak dlouho se na nich pracuje, stisky tlačítek, otevřené karty (kód a název), změny cen (kdy, z kolika na kolik), uložené a zrušené úpravy a chybové hlášky.
> **Nezaznamenává se:** pohyb myši ani poloha.
> Záznamy se drží nejvýše 180 dní. Jednou měsíčně se spolu s kartami, cenami a odběrateli zašifrovaně posílají správci. Měření je zapnuté od začátku; vypnout jde přes „Měření používání“ dole v seznamu produktů.
> Správce údajů: *(doplnit)*. Dotazy a námitky: *(doplnit)*.

Pozor: jde o sledování zaměstnanců (GDPR, § 316 zákoníku práce). Před nasazením si text a účel nechte potvrdit účetní nebo právníkem; tohle není právní rada.

## Jak se to chová
- Měří se od prvního spuštění (rozhodnutí vlastníka 22. 12. 2026), dokud ho uživatel nevypne. Informace o měření a odesílání je na obrazovce, kde se při prvním otevření nastavuje heslo.
- Aktivní čas se počítá po 5 sekundách, jen když je aplikace vidět a v poslední minutě se s ní pracovalo.
- Počítají se jen tlačítka ze seznamu v `app/js/stat.js` (`STAT_POPISKY`). Nové tlačítko se musí do seznamu přidat.

## Formát v záloze
Klíč `statistiky`: `{"od":"2026-12-22","dny":{"2026-12-22":{"obrazovky":{},"akce":{},"karty":{},"ceny":[{"kdy":"…","co":"…","z":8000,"na":8500}],"upravy":{},"hlasky":{}}}}`. `n` = počet otevření, `s` = aktivní sekundy.

## Co to neumí
- Kolik se vyrobilo (aplikace výrobu neeviduje).
- Potvrdit, že měsíční e-mail došel (viz `docs/odesilani.md`).
