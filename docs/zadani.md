# Zadání: Produkty lite

Stav k 19. 12. 2026.

## Pro koho a proč
Obchodní zástupkyně (MacBook + iPhone). Má začít pracovat co nejdřív, i kdyby hlavní provozní systém trval déle. Co tu vytvoří, půjde později načíst do hlavního systému.

## Musí umět
- Namodelovat paletu s dopočtem desek, hřebíků a dalšího materiálu.
- Nacenit. Zástupkyně ceny mění: zadá maximální prodejní cenu za m³ a z ní se spočítá cena produktu.
- Exportovat nebo vytisknout omezený náhled (bez cen a dalších vybraných detailů).
- Ukládat.

## Bez
- Seznam odběratelů a dodavatelů (data by nebyla chráněná). Může se změnit podle praxe.

## Funkce (vlastník 19. a 20. 12. 2026: vše ANO, nosnost jen interně; kdykoli lze změnit)
| Funkce | Co to znamená | Vybráno |
|---|---|---|
| Aplikace na ploše (PWA), offline | Otevře se z plochy iPhonu a Macu jako aplikace, funguje bez internetu. | **ANO** |
| Tlačítko „Zálohovat“ s připomínkou | Uloží data do souboru. iOS maže data webových aplikací, které nejsou na ploše, po 7 dnech bez otevření. | **ANO** |
| Export JSON s číslem verze | Soubor pro pozdější import do hlavního systému. | **ANO** |
| Opravy známých chyb prototypu | po smazání skupiny ceníku se potichu použije jiná a cena vyskočí o 69 %; haléře se na obrazovce, v exportu a na tisku zaokrouhlují různě. | **ANO** (bez nosnosti) |
| Neměnné verze karet | Úprava karty založí novou verzi, stará zůstane. Před uložením se ukáže rozdíl (např. „cena +12 Kč, o 2 desky víc“). | **ANO** |
| Validace karty | Chyba (překryv desek, nulový rozměr) zablokuje uložení, varování (neobvyklý rozměr) jen upozorní. | **ANO** |
| Nosnost s označením „orientační“ | Nosnost je odhad, ne závazná hodnota. | **ANO, jen interně** (vlastník 20. 12. 2026): v aplikaci pro nás, zákazníkovi se netiskne a není v CSV |
| 3D náhled, přípravek, návod | Jako v prototypu. | **ANO** |
| Tisk a CSV bez cen a vybraných detailů | Náhled pro zákazníka nebo výrobu. | **ANO** (jen model, rozměry, výkresy) |

## Upozornění
- Data zůstávají v zařízení. Mezi MacBookem a iPhonem se nesdílejí; přenos jen souborem (záloha / import).
- Hosting: repozitář je veřejný (rozhodl vlastník 19. 12. 2026), takže GitHub Pages zdarma jde použít [O, ověřit]. Kód i adresa jsou veřejné. Proto v gitu nesmí být název firmy, reálné ceny, zákazníci ani jiné interní údaje; ty uživatelka dostane souborem mimo git. Prototyp v `reference/` byl od názvu firmy a reálných cen očištěn.
- Všechny funkce musí jít kdykoli zapnout, vypnout nebo upravit i zpětně (levná změna).
