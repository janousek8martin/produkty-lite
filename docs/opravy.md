# Opravy oproti prototypu (čísla před a po)

Pravidlo projektu: výsledky výpočtů se nemění potichu. Každá změna je tu s čísly. Zlatá čísla v `tests/zlate.js` zůstala beze změny, protože `cenaKarty` počítá stejně; mění se jen zobrazení, zaokrouhlení a chování při mazání skupiny. Ukázkový ceník: stavební 10 000, paletové 6 000, fošny 8 000 Kč/m³, hřebík 0,10 Kč, frézování 10 Kč.

## 1. Smazání skupiny ceníku (cena skočí o desítky procent)
**Zjištění [F, ověřeno na prototypu]:** karta si pamatuje skupinu řeziva jen odkazem. Když skupina z ceníku zmizí, `skupina()` tiše vrátí první skupinu v seznamu. Tlačítko „Smazat“ prototyp u používané skupiny skrývá, takže k chybě dojde, když skupina zmizí jinak (např. nahráním jiného ceníku importem). Dotčeno 9 karet.

| Karta (ukázkový ceník) | Před (skupina existuje) | Po tiché záměně (prototyp) | Změna |
|---|---|---|---|
| EUR 1200×800 | 279,85 Kč (Paletové, 6 000) | 455,34 Kč (Stavební, 10 000), bez upozornění | +62,7 % |

**Oprava:**
- Smazání skupiny, kterou karty používají, se zeptá, čím ji nahradit. Dialog ukáže u každé karty cenu dnes, cenu po výměně a změnu v procentech (při jiném výběru se přepočítá). Karty se přepnou explicitně.
- Nepoužitou skupinu lze smazat hned. Poslední skupinu smazat nejde.
- Když skupina přesto chybí (import), cena se počítá podle první skupiny, ale karta zobrazí varování a import ho hlásí. Karty s vlastní cenou za m³ se nemění.

| Karta | Po smazání „Paletové“ s náhradou „Fošny“ | Po náhradě „Stavební“ |
|---|---|---|
| EUR 1200×800 | 367,60 Kč (+31,4 %; ostatní karty +31 až +33 %) | 455,34 Kč (+62,7 %) |

Test: `tests/pravidla.js` (smazání bez náhrady odmítnuto; s náhradou 279,85 → 455,34; chybějící skupina označena).

## 2. Zaokrouhlení haléřů
**Zjištění [F]:** obrazovka zaokrouhlovala nad 100 Kč na celé koruny (jinak na haléře), CSV vždy na haléře. Součet částí na obrazovce nedával celkem.

| Údaj (EUR 1200×800) | Před: obrazovka | Před: CSV | Po: všude |
|---|---|---|---|
| Dřevo | 263 Kč | 263,25 | 263,25 Kč |
| Hřebíky | 6,60 Kč | 6,60 | 6,60 Kč |
| Frézování | 10,00 Kč | 10,00 | 10,00 Kč |
| **Celkem** | **280 Kč** (části: 263 + 6,60 + 10,00 = 279,60) | 279,85 | **279,85 Kč** |

**Oprava:** jedno pravidlo `kcR` (zaokrouhlení na haléře), jedno zobrazení `kcF`, jeden CSV formát `kcCsv`. Celkem = součet zaokrouhlených částí, takže čísla na obrazovce vždy sedí. Tisk cenu zatím nezobrazuje (ceny v něm nebudou). Test: pro všech 23 karet obrazovka = CSV a součet částí = celkem.

## Nosnost: „unese 1490 kg“ místo 1500 (20. 12. 2026)
Rozhodnutí vlastníka 20. 12. 2026: nosnost v aplikaci **je** (jako interní orientační údaj, zákazníkovi se netiskne), takže se vrací i tato oprava.

| Případ | Prototyp | Aplikace |
|---|---|---|
| Referenční EUR paleta (EPAL 1) při své jmenovité nosnosti 1 500 kg, na zemi: využití nejvíc zatíženého dílu | 1,0000000000000002 | 1,0000000000000002 (stejně) |
| totéž: „Tahle paleta unese odhadem“ | **1 490 kg** | **1 500 kg** |
| EUR v regálu (jmenovitě 1 000 kg), obě uložení | 1 000 kg | 1 000 kg (beze změny) |

**Příčina:** výpočet „unese“ se zaokrouhluje dolů na desítky kg. Využití vyšlo o jednu miliardtinu procenta nad 100 % kvůli zaokrouhlení v počítači (16. desetinné místo), a tak se z 1 500 stalo 1 490. **Oprava:** přidána tolerance 1·10⁻⁹ před zaokrouhlením. Ostatních 14 testovaných případů (různé karty, uložení, zatížení, prostředí) dává stejná čísla jako prototyp, test porovnává využití každého dílu s přesností 10⁻⁹.
