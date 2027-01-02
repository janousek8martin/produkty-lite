# Revize návrhu aplikace (30. 12. 2026, doplněno 2. 1. 2027)

Výsledek kontroly architektury, použitelnosti, zabezpečení a kvality kódu. **Jsou to návrhy k rozhodnutí, ne schválené změny.** Výjimka: rozsah výroby v oddílu 6 zadal vlastník. Kroky 1 až 4 z oddílu 7 vlastník schválil 2. 1. 2027 a jsou naprogramované; oddíly 1 a 2 popisují stav před nimi.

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

### Kde jsou data (rozhodnutí vlastníka 2. 1. 2027)
Zůstává to, jak je: data zašifrovaná na MacBooku, bez serveru a bez automatického odesílání záloh. Zvažované úložiště na serveru by jako jediné umělo odebrat přístup na dálku; vrátit se k němu, jen kdyby to bylo potřeba.

### Balíček zabezpečení (návrh, neschváleno)
1. **Zálohu otevře jen správce** svým klíčem, stejným klíčem obnoví zapomenuté heslo. Dnes zálohu s heslem otevře kdokoli na jakémkoli počítači.
2. **Data vázaná na MacBook:** k odemčení je potřeba heslo i klíč uložený v prohlížeči tak, že nejde vyexportovat. Zkopírované úložiště jinde nepůjde otevřít. Na novém počítači data obnoví správce ze zálohy.
3. **Automatický zámek** po 10 minutách nečinnosti a změna hesla.
4. **Zákaz spojení na cizí adresy** přímo ve stránce aplikace (CSP).
5. **Zrušit CSV** seznam produktů.

Meze: kdo zná heslo a má odemčenou aplikaci, data uvidí a může je vyfotit. Umělá inteligence z fotek udělá tabulku a poradí i laikovi, jak data z otevřené stránky vytáhnout. Další zákazy kopírování proto nemají cenu. Pomáhá hlavně méně údajů (místo jmen odběratelů zkratky nebo čísla), firemní MacBook a smlouva.

## 6. Výroba a zakázky (zadání vlastníka 2. 1. 2027)
**Účel:** obchodní zástupkyně přibližně vidí, jak je pila a výroba vytížená a kolik práce jde ještě přibrat. Není to řízení výroby. Rozsah i podrobnosti vlastník schválil 2. 1. 2027. Naprogramováno v `app/js/vyroba.js`.

### Co bude umět
- **Víc zakázek na jeden produkt**, i pro různé odběratele. Tlačítko „Dát do výroby“ zůstane na kartě vždy.
- **Zakázka:** produkt, počet kusů, odběratel (nepovinně), datum zadání.
- **Nic se průběžně nepřepisuje** (vlastník 2. 1. 2027, „zbývá“ zrušeno jako příliš pracné). Zakázka se do vytížení počítá celá, dokud není hotová.
- **Hotovo** zakázku po potvrzení odstraní.
- **Ukazatel pily a výroby** zůstane jako dnes, jen s popisem „odhad podle zadaných zakázek“ a s volnými dny v měsíci.
- **Odhad při nacenění:** u ceny na kartě je pole „Počet kusů“. Ukáže „hotovo asi za X pracovních dní“, cenu celé zakázky ne (vlastník 2. 1. 2027). Nic se neukládá a zakázka nevznikne.

### Jak se odhad počítá
- Pila: m³ řeziva v zakázkách ÷ výtěžnost ÷ m³ kulatiny za den. Výroba: palety v zakázkách ÷ palet za den.
- Odhad při nacenění = zadané zakázky + nacenovaný počet. U palety platí pomalejší z obou (pila, výroba), u řeziva jen pila. Zaokrouhluje se na celé dny nahoru.
- Rozdělaná zakázka se počítá celá, ukazatel proto spíš ukáže víc práce, než ve skutečnosti zbývá.
- Zjednodušení: nová práce jde na konec fronty, pila a výroba běží souběžně, svátky se nepočítají. Skutečnost proto může být delší.
- Bez zadaných kapacit se odhad nezobrazí.

### Příklad (ukázkové kapacity, čísla spočítaná výpočty aplikace)
Kapacity: pila 5 m³ kulatiny denně, výtěžnost 60 %, výroba 40 palet denně. Ceny jsou ukázkové.

1. Zástupkyně zadá tři zakázky, dvě na stejný produkt:

| Zadáno | Produkt | Odběratel | Kusů | Pila (dny) | Výroba (dny) |
|---|---|---|---|---|---|
| 4. 1. | EUR 1200×800 | Odběratel A | 200 | 2,9 | 5,0 |
| 5. 1. | EUR 1200×800 | Odběratel B | 100 | 1,5 | 2,5 |
| 5. 1. | Fošna 50×150×4000 | neuvedeno | 100 | 1,0 | – |
| | | | **Celkem** | **5,4** | **7,5** |

2. Z 21 pracovních dnů v měsíci zbývá ve výrobě asi 13 volných.
3. Volá nový zájemce o 250 kusů Palety 1200×1000. Na kartě zadá 250 a uvidí **hotovo asi za 14 pracovních dní**: výroba 7,5 + 6,25 = 13,75 dne, pila jen 9,7 dne.
4. Zájemce si to rozmyslí: není co mazat, nic nevzniklo. Objedná-li, klepne na „Dát do výroby“.
5. Zakázka A je hotová: „Hotovo“ → potvrdit → zmizí. Zakázka B na stejný produkt zůstane.

### Zvolená zjednodušení
- **Zakázka počítá s aktuální podobou karty**, ne s verzí při zadání. Po změně rozměrů se odhad přepočítá. Ukládání verze (dřívější návrh) by nic podstatného nepřineslo.
- **Dotaz „Ještě se vyrábí?“ zůstává a je výrazný** (vlastník 2. 1. 2027). Objeví se, když by zakázka měla být podle odhadu hotová. Tlačítka: Ano (zeptá se znovu za 2 pracovní dny) a Ne, hotovo. Termín dotazu se určí při zadání zakázky.
- **Smazání produktu s otevřenou zakázkou** se odmítne, dokud zakázka trvá. Po smazání odběratele zakázka zůstane bez jména.
- Nic ze zadání návrh výrazně nekomplikuje.

### Dopad na data
- [F] Dnes je zakázka jediný údaj `karta.vyroba`, proto jde jen jedna. Nově samostatný seznam: `zakazky: [{ id, karta, ks, odb, od, dotaz? }]`.
- Stávající zakázky se při prvním spuštění převedou, starší zálohy také.
- Seznam patří mezi šifrovaná data, do zálohy a do otisku pro připomínku zálohy.
- Formát zálohy se zvýší na verzi 2, aby ji starší verze aplikace odmítla a zakázky tiše neztratila.

### Nebude
Práce nezadaná v aplikaci (ani pole pro ni), plánování po dnech, směny, sklad, stavy výroby, pořadí a priority zakázek, historie hotových zakázek.

## 7. Navržené pořadí
Cílem je, aby zástupkyně začala pracovat co nejdřív. Kroky 1 až 4 jsou hotové (2. 1. 2027, nenasazené), další čekají na rozhodnutí v oddílu 8.

| Krok | Obsah | Hotovo, když |
|---|---|---|
| 1 | Testy před každým nasazením | Nasazení se při chybě v testech zastaví |
| 2 | Ochrana rozepsané práce a dvě záložky (oddíl 2) | Situace z tabulky v oddílu 2 už data neztratí |
| 3 | Zakázky, vytížení (oddíl 6), formát 2 a přísná kontrola importu | Příklad z oddílu 6 vyjde stejně, staré zakázky se převedou |
| 4 | Odhad termínu při nacenění | 250 palet z příkladu ukáže 14 dní |
| | **→ Zkouška s ukázkovými daty na jejím MacBooku** | Instalace do Docku, tisk, záloha a obnova projdou |
| 5 | Změna hesla, obnova druhým klíčem, zálohy a zabezpečení (oddíl 5) | Zapomenuté heslo jde vyřešit bez ztráty dat |
| 6 | Rozhodnutí o adrese a její případná změna (oddíl 4) | Musí být před ostrými daty: data se s adresou nepřenesou, jen zálohou |
| | **→ Ostrá data** | |
| 7 | TypeScript, potom případně React | Testy dávají stejná čísla |
| 8 | Podle praxe: historie nabídek | |

Kroky 1 až 4 se dělají ve stávajícím kódu. TypeScript napřed by začátek práce oddálil.

## 8. Rozhodnutí vlastníka
**Rozhodnuto 2. 1. 2027:** přehled výroby patří do první verze v rozsahu oddílu 6. Kroky 1 až 4 schválené a naprogramované.

**Ke schválení teď:** nasazení kroků 1 až 4.

**Před krokem 5 a ostrými daty:**
| Otázka | Doporučení |
|---|---|
| Kdo bude správce a co smí vidět? | Otevřené, záměrně bez doporučení. Držitel druhého klíče technicky otevře všechna data. |
| Smí zálohu otevřít jen správce? | Ano, jinak ji uživatel otevře kdekoli. Obnova pak ale vždy potřebuje správce. |
| Stačí notebook? | Ano, telefon jen jako bonus bez přenášení dat. |
| Vlastní adresa místo GitHub Pages? | Ano. |
| CSV seznam produktů? | Zrušit, pokud ho nikdo nepotřebuje. |

**Může počkat na praxi:** TypeScript a React, historie nabídek, práce a marže v ceně.
