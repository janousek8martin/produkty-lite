# Měření používání

Účel: zjistit, co se v aplikaci používá a kde se práce zadrhává, a podle toho ji zlepšovat. Ne hodnocení lidí.

## Text pro zaměstnance (předat před začátkem používání)

> Aplikace Produkty lite počítá, jak se používá, abychom ji mohli zlepšovat.
> **Zaznamenává se:** které obrazovky se otevírají a jak dlouho se na nich pracuje, stisky tlačítek, uložené a zrušené úpravy karet, chybové hlášky (bez čísel) a u souboru typ zařízení (telefon, tablet, počítač).
> **Nezaznamenává se:** psaný text, názvy a kódy karet, zákazníci, ceny, pohyb myši ani poloha.
> Záznamy zůstávají ve vašem zařízení (nejvýše 180 dní). Do firmy se dostanou jen tehdy, když je uložíte do souboru a pošlete. Co je zaznamenané, si kdykoli zobrazíte přes „Statistiky používání“ dole v seznamu produktů. Tamtéž jde měření vypnout nebo záznamy smazat.
> Správce údajů: *(doplnit)*. Dotazy a námitky: *(doplnit)*.

Pozor: jde o sledování zaměstnanců (GDPR, § 316 zákoníku práce). Před nasazením si text a účel nechte potvrdit účetní nebo právníkem; tohle není právní rada.

## Jak se to chová
- Dokud uživatel v aplikaci nepotvrdí oznámení tlačítkem „Rozumím“, nic se neměří.
- Aktivní čas se počítá po 5 sekundách, jen když je aplikace vidět a v poslední minutě se s ní pracovalo.
- Počítají se jen tlačítka ze seznamu v `app/js/stat.js` (`STAT_POPISKY`). Nové tlačítko se musí do seznamu přidat.

## Formát souboru (`produkty-statistiky-RRRR-MM-DD.json`)
```json
{"format":"produkty-lite-stat","verze":1,"exportovano":"…","zarizeni":"telefon","od":"2026-12-22",
 "dny":{"2026-12-22":{"obrazovky":{"ceník":{"n":1,"s":5}},"akce":{"Tisk":1},"upravy":{"uloženo":1},"hlasky":{}}}}
```
`n` = počet otevření, `s` = aktivní sekundy. Záloha karet tyto záznamy neobsahuje.

## Co to neumí
- Kolik se vyrobilo (aplikace výrobu neeviduje).
- Automatické odesílání: vyžadovalo by server nebo cizí službu; zatím se posílá soubor ručně.
