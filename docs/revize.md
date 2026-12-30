# Revize návrhu aplikace (30. 12. 2026)

Výsledek kontroly architektury, použitelnosti, zabezpečení a kvality kódu. **Jsou to návrhy k rozhodnutí, ne schválené změny.** Kód aplikace se při revizi neměnil.

Ověřeno: přečtený kód, testy 70/70, krajní situace vyzkoušené na místní kopii v prohlížeči na Windows. Neověřeno: Safari, skutečný MacBook a iPhone.
[F] = ověřeno v kódu nebo vyzkoušeno, [O] = odhad nebo obecná znalost, před rozhodnutím ověřit.

## 1. Jak je aplikace postavená
- [F] Statický web bez serveru, asi 2 200 řádků JavaScriptu v 18 souborech, bez frameworku a sestavování. Data drží prohlížeč v jednom zašifrovaném bloku.
- [F] Všechny výsledky vycházejí z jednoho řetězce: rozměry → geometrie → kusovník → hřebíky → cena. Výkresy, kusovník a cena si proto neodporují.
- [F] Cena je jen materiál: dřevo + hřebíky + frézování. Bez práce, odpadu a marže.
- [F] Cena pro odběratele nemá datum ani historii, záznam nabídky neexistuje.

## 2. Chování, které stojí za opravu
| Situace | Dnes [F] | Návrh |
|---|---|---|
| Dvě otevřené záložky | Pozdější uložení přepíše dřívější | Povolit jen jednu, nebo upozornit |
| Zpět v prohlížeči při úpravě | Změny se bez dotazu ztratí | Zeptat se |
| Zrušení nové vyplněné karty | Ztratí se bez dotazu | Zeptat se |
| Odchod z nové karty jinou cestou | Zůstane nedokončená karta | Zeptat se, nebo ji uklidit |
| Import starší zálohy | Vrátí starý ceník a smazané karty | Obnova celé zálohy s jasným potvrzením |
| Uložení beze změny | Karta se počítá jako novější | Neměnit čas úpravy |
| Import souboru | Kontroluje se jen základní tvar | Přísně kontrolovat všechna pole |

## 3. Technologie
- **TypeScript a moduly: doporučeno.** Hlídá, že změna na jednom místě nerozbije jiné. Import musí data kontrolovat zvlášť, typy za běhu neexistují.
- **React: možný druhý krok, postupně po obrazovkách.** Zpřehlední obrazovky, výpočtů se skoro nedotkne. Nepřepisovat vše najednou.
- Současné testy výpočtů při převodu zachovat. Doplnit testy ukládání, odemykání a přípravku.

## 4. Zařízení a hosting
- **Jen notebook, telefon jako bonus.** Hlavní přínos je jediná kopie dat a jednodušší import.
- [O] Safari může data webu po 7 dnech používání bez návštěvy smazat i na Macu; aplikace v Docku má výjimku. Instalaci do Docku ověřit a brát jako povinnou.
- **Statický web ponechat, na vlastní adrese.** [O] Weby na GitHub Pages pod jedním účtem sdílejí úložiště prohlížeče.
- Nejcitlivější místo jsou aktualizace: dvoufázové ověření účtu, testy před každým nasazením (dnes se nespouštějí [F]), zákaz odesílání dat na cizí adresy.
- Desktopová aplikace (data v souboru) i server s přihlášením jsou možné, ale složitější. Jen server umí odebrat přístup na dálku.

## 5. Heslo, správce a zálohy
- [F] Zapomenuté heslo dnes nejde obnovit a heslo nejde změnit. Zálohy používají stejné heslo.
- **Správce jako držitel druhého klíče**, ne jako uživatelský účet. Data otevře uživatel svým heslem, nebo správce svým klíčem.
- [F] Šifrovací část už existovala (commit `96005d1`) a zmizela spolu s měřením (`03272ce`). Jde vrátit **bez měření a odesílání dat**. Místo uložení nezašifrovaných dat má správce nastavit nové heslo.
- **Zálohu otevře jen správce.** Klíč nenahrazuje zálohu, při ztrátě notebooku jsou potřeba obě věci.
- CSV omezit nebo zrušit. Neukládat údaje, které k práci nejsou nutné.
- Úplně zabránit vynesení údajů, které člověk při práci vidí, žádná aplikace neumí.

## 6. Výroba a zakázky
- [F] Karta má na výrobu jediné místo, takže stejný produkt nemůže mít dvě zakázky zároveň. Ukončením se záznam smaže.
- Pokud výroba do aplikace patří: samostatný seznam zakázek, každá s odkazem na produkt a jeho verzi.
- Pokud ne: z první verze ji vynechat. Původní plán ji neobsahoval.

## 7. Navržené pořadí
1. Před ostrými daty: klíč správce, změna hesla, nové zálohy, kontrola importu, ochrana proti dvěma záložkám a ztrátě rozepsané práce.
2. Zároveň: vlastní adresa, testy před nasazením, zkouška na skutečném MacBooku.
3. Potom: TypeScript a postupně React.
4. Podle potřeby: historie nabídek a zakázky.

## 8. Čeká na rozhodnutí vlastníka
1. Patří evidence výroby do první verze?
2. Kdo bude správce a smí vidět všechny ceny a odběratele?
3. Stačí notebook?
4. Stačí k nacenění cena materiálu a cena bez historie?
