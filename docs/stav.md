# Stav projektu Produkty lite

## Předání (29. 12. 2026) – začni tady
**Živá aplikace:** https://janousek8martin.github.io/produkty-lite/ (v `main` je vše, další krok viz Co dál).

**Poslední práce (28. a 29. 12.):**
- Úprava karty v číslovaných oddílech; čelní a boční pohled ve stejném měřítku, upravené kóty; volba ISPM 15 (karta a výrobní plán, ne tisk pro odběratele).
- Na kartě „+ Odběratel“ a „Dát do výroby“. V seznamu produktů přehled výroby: pruhy pily a výroby z měsíční kapacity (21 pracovních dní), zakázky od nejstarší s tlačítkem „Odstranit“, dotaz „Ještě se vyrábí?“ (`app/js/vyroba.js`).
- Horní lišta: „+ Nová karta“ a nabídka „Více“ (Export produktů, Záloha, Import). Tlačítko „+ Základní produkty“ zrušeno.

**Poslední úpravy (2. 1. 2027):** vytížení se ukazuje i bez zakázek a je nižší; odběratele jde filtrovat podle výrobku a hledat i podle jeho názvu a kódu (výsledky dál jen zkratky, po 10); pohledy v kartě menší; cena materiálu v úpravě karty větší. Testy 100/100, typy v pořádku; vzhled ověřen jen na Windows.

**Další úpravy (2. 1. 2027):** po obnovení stránky se heslo 5 minut nechce (jen v tomtéž panelu, Zamknout to zruší); cena materiálu je nad kusovníkem; tlačítka a pole sjednocená; na kartě i v úpravě jeden velký náhled s přepínačem 3D / Čelo / Bok. Testy 101/101, typy v pořádku; vzhled ověřen jen na Windows.

**Oprava po zkoušce (2. 1. 2027, platí místo předchozího odstavce):** heslo se po obnovení stránky nechce, dokud by se aplikace sama nezamkla (30 minut); přepínač pohledů zrušen, 3D, čelní a boční pohled jsou vidět najednou. Testy 101/101.

**Ověřeno:** testy 70/70, průchod v prohlížeči na Windows v šířce počítače i telefonu.
**Neověřeno:** Safari, skutečný iPhone a MacBook (změny od 24. 12.); tisk pro odběratele po úpravě kót.

**Jak pokračovat na jiném počítači:** `git clone https://github.com/janousek8martin/produkty-lite` (nebo `git pull`), otevřít složku v Claude Code, AI si přečte `AGENTS.md`. Před prvním commitem nastavit neutrálního autora (viz `AGENTS.md`). Heslo, karty, ceny a kapacity gitem nechodí: v aplikaci **Více → Záloha** a na druhém zařízení **Více → Import**.

**Jak vlastník chce pracovat:** česky, stručně a prakticky; návrh vzhledu nebo varianty před větší změnou; nasazení až po jeho schválení; žádná zbytečná upozornění v aplikaci.

**Už rozhodnuto, znovu nenavrhovat:** měření používání a odesílání dat (odstraněno 24. 12.); automatické zálohy přes Cloudflare (naprogramováno a odstraněno 2. 1. 2027, nikdy nenasazeno; místo nich připraven Google skript); blokování snímků obrazovky (necháno být).

## Kde jsme
Plán (`docs/plan.md`) je schválený 19. 12. 2026. Rozhodnutí vlastníka: vše ANO; nosnost jen jako interní orientační údaj (nezaručujeme ji, zákazníkovi se netiskne); cena z ceníku řeziva v Kč/m³; náhled pro zákazníka jen model, rozměry a výkresy; veřejné repo a GitHub Pages.

**Milník A (kroky 1 až 6) a kroky 7, 8, 10 a 11 z Milníku B hotové, nosnost vrácena jako interní údaj. Aplikace běží na https://janousek8martin.github.io/produkty-lite/ (nasazení přes GitHub Actions z `app/`, při každém pushi do `main`, který mění `app/`).**
- Krok 11 (20. 12. 2026): aplikace jde přidat na plochu a funguje bez internetu (manifest, ikony, service worker s verzí a nabídkou „Obnovit“, nápověda pro iPhone s varováním o oddělených datech). Testy 66/66. **Ověřeno v Chromu na Windows (20. 12. 2026, nasazená adresa):** service worker se zaregistruje a aktivuje, předuloží všech 21 souborů (verze odpovídá poslednímu commitu), po obnovení stránky jde navigace i všech 17 souborů přes service worker s 0 přenesenými bajty. **Aktualizace ověřena:** po nasazení nového commitu se v otevřené stránce objevila nabídka „Je k dispozici nová verze aplikace“, po „Obnovit“ se přepnula nová verze, stará paměť se smazala a data zůstala. **Android (20. 12. 2026, emulátor Pixel s Androidem 14 a Chromem, nasazená adresa):** aplikace se načte, mobilní vzhled je v pořádku, karta se otevře, Chrome sám nabídne „Přidat na plochu“ (manifest je platný) a v režimu letadlo aplikace po zavření a novém otevření naběhne se všemi 23 kartami. Emulátor jede jen na softwarové grafice, proto byl pomalý; tisk, 3D dotykem a výrobní plán jsem v něm neprošel. **Safari (22. 12. 2026, GitHub Actions s macOS, spouští se ručně: `gh workflow run safari.yml`):** Safari 27.2 na macOS – testy 66/66, 23 karet, service worker s 21 soubory, ukládání, otevření karty a plánu přípravku, nic se nerozjíždí do šířky (snímky obrazovky z macOS ale vyšly prázdné, vzhled na Macu tedy ověřený není). Simulátor iPhone 17 Pro (iOS 26.2, ovládaný přes Appium) – testy 70/70, seznam, karta, plán, service worker a ukládání v pořádku; na Macu (runner Intel) už snímky vyšly a karta vypadá správně. V ceníku na iPhonu přesahovala tlačítka „Smazat“ mimo okraj; opraveno (ověřeno v šířce 375 a 320 px ve vestavěném prohlížeči, ne v Safari). **Neověřeno:** na iPhonu vzhled výkresů (test k nim neodscrolloval), 3D dotykem, instalace na plochu, režim letadlo a tisk.
- Krok 10 a nosnost (20. 12. 2026): tisk pro zákazníka má jen název, kód, datum, rozměr, 3D model a výkresy (`app/js/tisk.js`); CSV jen kód, název, kategorii a rozměr. Nosnost je zpět jako interní orientační údaj (formulář v úpravě palety, panel v náhledu s upozorněním, že ji nezaručujeme), v tisku ani CSV není. Převzatý výpočet souhlasí s prototypem v 14 případech, opravena chyba „unese 1490 kg“ na 1500 (čísla v `docs/opravy.md`). Testy 60/60, mj. kontrola zakázaných slov ve výstupu pro zákazníka u všech 23 karet.
- Kroky 7 a 8: kontrola karty před uložením (chyba zablokuje uložení, varování jen upozorní) a rozdíl oproti předchozí verzi v potvrzovacím okně („rozměr 1260×800×144 → 1300×800×144 mm · cena 238,91 → 243,13 Kč, +4,22 Kč (+1,8 %)“). Rozdíl se ukládá i do historie verzí karty. Chyby se ukazují červeně hned při úpravě. Testy 54/54. Meze „obvyklého rozměru“ jsou odhad [O], viz `docs/format-dat.md`.
- Krok 6: nasazení na GitHub Pages (`.github/workflows/pages.yml`). Ověřeno v prohlížeči na veřejné adrese: aplikace se načte, uloží změnu ceny a po obnovení stránky ji má; testy, dokumentace a prototyp se nepublikují (404); v kódu není název firmy. Na MacBooku a iPhonu zatím nezkoušeno.
- Krok 1: zlaté testy v `tests/` (referenční čísla z prototypu pro 23 karet).
- Krok 5: spolehlivé ukládání a záloha. Selhání zápisu do prohlížeče se hlásí (červený pruh, hláška), varování při zaplnění úložiště, připomínka zálohy po 5 dnech jen při změně dat (odložit lze o den), kontrolovaný import (přeskočí neplatné karty, odmítne cizí soubor a novější verzi, převede karty z prototypu), upozornění při zavření rozpracované úpravy. Testy 45/45. Chování popsáno v `docs/format-dat.md`.
- Krok 4: ceny podle zadání. V náhledu karty jde rychle změnit cenu za m³ (bez nové verze karty, tlačítko „Vrátit na skupinu“). Ceník jde uložit do souboru a načíst ze souboru s kontrolou (formát v `docs/format-dat.md`). Opraven prázdný výběr skupiny na kartě a skrytá navigace na telefonu. Testy 37/37.
- Krok 3: opravy chyb (smazání skupiny ceníku s výběrem náhrady, jednotné zaokrouhlení na haléře), čísla před a po v `docs/opravy.md`. Testy 31/31.
- Krok 2: kostra aplikace v `app/` (viz `app/README.md`). Ověřeno: zlaté testy **23/23** na kódu aplikace; ručně projité: seznam karet, náhled, přepínač cen, úprava s uložením nové verze, ceník, plán přípravku, tisk, export a import zálohy (formát `produkty-lite`, verze 1).

Co kostra zatím je jen z prototypu a čeká na další kroky:
- CSS vyčištěno (20. 12. 2026): odstraněno ~180 pravidel pro třídy, které aplikace nikde nepoužívá (soubor 39 → 18 kB). Vzhled ověřen na seznamu, kartě a plánu přípravku.
- Soubor se ve skutečném prohlížeči (Chrome, Safari) otevře z disku [O: nezkoušeno, vestavěný prohlížeč zakazuje `localStorage` na `file://`]; testováno přes místní server.
- Uložení: klíče `produkty-lite-*` v `localStorage`. Data z prototypu se nepřebírají automaticky, jdou přes import zálohy.

## Co dál
**Nejdřív:** zabezpečení, zkratky odběratelů, historie nabídek a kontrola typů jsou nasazené (`docs/revize.md` oddíly 5, 7 a 8). Rozhodnout o adrese aplikace. Export do CSV zůstává (vlastník 2. 1. 2027). Vlastník si jako správce vytvoří klíč (`docs/navod.md`, oddíl Správce), vyzkouší obnovu a teprve pak ostrá data.

1. Zástupkyně nebo vlastník vyzkouší výrobu: v aplikaci „Obnovit“, v přehledu výroby „Nastavit kapacity“ (kulatina za den, výtěžnost, palety za den).
2. Vlastník doplní skutečné ceny a pošle zástupkyni ceník s heslem (záložka Ceník). Cena hřebíku a frézování je v `app/js/cenik.js` (0,10 a 10 Kč, ukázkové).
3. Zkouška na MacBooku, potom krok 12. iPhone se používat nebude (vlastník 2. 1. 2027), nezkoušet a neopravovat pro něj nic.
4. Odloženo, čeká na vlastníka: posílání nabídky e-mailem (návrh: koncept zprávy s PDF, šablona „Dobrý den…“, popis a cena produktu, u ISPM 15 věta o úpravě, podpis) a klíč pro obnovu zapomenutého hesla.
5. Automatické zálohy přes Google: správce skript nastavil ve svém současném účtu Google, adresa je v nasazené aplikaci. Teď zkusit s kódem uložení na Disk (ukázková data) a Safari. Zapínají se v **Více → Heslo a správce → Automatické zálohy** po nastavení klíče správce.

## Jak spustit testy
Otevři `tests/index.html` (vedle složky `app/`). Všechny testy včetně průchodu obrazovkami spustí `node tests/spust.mjs` (v Chromu bez okna; když Chrome není, vypíše adresu k otevření). Očekávaný výsledek: „100 / 100 v pořádku“. Kontrola typů: `npm ci --ignore-scripts` a `npm run typy`. Při otevření stránky bez spouštěče se testy obrazovek přeskočí. Stejné testy běží před každým nasazením, při chybě se nic nenasadí.

## Deník (nejnovější nahoře)
| Datum | Co se stalo |
|---|---|
| 2. 1. 2027 | Claude Code: sjednocená velikost a popisky tlačítek (Přidat odběratele, bez plusů), hledání u odběratelů na celou šířku. Testy 101/101 (po nich už jen úprava CSS), typy v pořádku. Nasazeno po schválení vlastníka. |
| 2. 1. 2027 | Claude Code: přihlášení po F5 prodlouženo z 5 na 30 minut; místo přepínače všechny tři pohledy najednou. Testy 101/101, typy v pořádku. Neověřeno: Safari, MacBook. Nasazeno po schválení vlastníka. |
| 2. 1. 2027 | Claude Code: přihlášení přežije F5 (5 minut), cena nad kusovníkem, jednotná tlačítka, jeden náhled s přepínačem 3D/Čelo/Bok. Testy 101/101, typy v pořádku. Neověřeno: Safari, MacBook. Nasazeno po schválení vlastníka. |
| 2. 1. 2027 | Claude Code: vytížení vždy viditelné a kompaktní, filtr odběratelů podle výrobku, menší pohledy v kartě, větší cena materiálu. Testy 100/100, typy v pořádku. Neověřeno: Safari, MacBook. Nasazeno po schválení vlastníka. |
| 2. 1. 2027 | Claude Code: doplněna adresa Google skriptu. Skript z aplikace odpovídá a špatný kód odmítá, jiné skripty a adresy aplikace blokuje (vestavěný prohlížeč, Windows). Testy 100/100. Neověřeno: uložení na Disk se správným kódem, noční úklid, Safari. Nasazeno po schválení vlastníka. |
| 2. 1. 2027 | Claude Code: Google skript omezen přes `appsscript.json` jen na soubory, které sám vytvořil, bez přístupu k cizím adresám; návod ke kontrole. První nasazení správce pouštělo jen přihlášené (401), nastaví se znovu. |
| 2. 1. 2027 | Claude Code: připraven Google skript pro automatické zálohy (příjem, úklid 30 denních a měsíční, e-mail při výpadku) a odesílání z aplikace, vypnuté a nenasazené. Testy 99/99 ve vestavěném prohlížeči na Windows, služby Googlu v nich jen napodobené. Neověřeno na skutečném účtu Google ani v Safari. |
| 2. 1. 2027 | Claude Code: automatické zálohy přes Cloudflare na přání vlastníka odstraněny ještě před nasazením, zálohuje se ručně do souboru. Zkouška nasazené verze v Safari na macOS bez chyby (77/77). |
| 2. 1. 2027 | Claude Code: klíč správce (záloha a ceník jen pro něj, obnova hesla), vazba dat na prohlížeč, zámek po 30 minutách, změna hesla, zákaz cizích adres, zkratky odběratelů, historie nabídek, kontrola typů před nasazením. Testy 92/92 ve vestavěném prohlížeči na Windows. Nasazeno. Neověřeno v Safari a na skutečných zařízeních. |
| 2. 1. 2027 | Claude Code: kroky 1 až 4 nasazené, testy 82/82 prošly i na GitHubu (Chrome bez okna), zkouška v Safari (macOS, simulátor iPhonu) bez chyby, testy obrazovek se v ní přeskakují. |
| 2. 1. 2027 | Claude Code: naprogramovány kroky 1 až 4 revize: testy před nasazením, jen jedno okno, dotaz před zahozením úprav, víc zakázek na produkt (bez přepisování zbývajících kusů), odhad termínu (bez ceny celé zakázky), doplnění nebo obnova ze zálohy, přísný import, záloha verze 2. Testy 82/82 ve vestavěném prohlížeči na Windows. Neověřeno v Safari, na skutečných zařízeních ani spuštění testů na GitHubu. Nenasazeno. |
| 2. 1. 2027 | Claude Code: do `docs/revize.md` zapracováno zadání výroby (víc zakázek, odhad termínu) s příkladem a novým pořadím prací. Kód beze změny. |
| 30. 12. 2026 | Claude Code: revize architektury, použitelnosti a zabezpečení, závěry v `docs/revize.md`. Kód beze změny, testy 70/70. Neověřeno v Safari a na skutečných zařízeních. |
| 29. 12. 2026 | Claude Code: nasazeno a doplněn předávací zápis. Neověřeno v Safari a na skutečných zařízeních. |
| 29. 12. 2026 | Claude Code: pruhy pily a výroby z měsíční kapacity (21 dní), v přehledu výroby datum a tlačítko Odstranit, v liště jen „+ Nová karta“ a nabídka „Více“, sjednocená tlačítka, zrušeno tlačítko „+ Základní produkty“. |
| 28. 12. 2026 | Claude Code: na kartě „+ Odběratel“ a „Dát do výroby“, štítek „Vyrábí se“, ukazatele vytížení pily a výroby, dotaz „Ještě se vyrábí?“. Kapacity se zadávají v aplikaci (nejsou v kódu). |
| 28. 12. 2026 | Claude Code: kóty sedí na čáře a nepřekrývají se, čelní a boční pohled jsou stejně vysoké a zarovnané s horní řadou; „bez rámu“ a „a lepší“ se už nevypisuje. |
| 28. 12. 2026 | Claude Code: čelní a boční pohled ve stejném měřítku (v náhledu vedle sebe, v úpravě pod sebou), údaje o produktu zhuštěné (bez názvu a kódu, ty jsou v liště), 3D model v náhledu větší. |
| 28. 12. 2026 | Claude Code: čelní a boční pohled zvětšeny na úkor 3D modelu; nová volba tepelné úpravy ISPM 15 (karta a výrobní plán, ne tisk pro odběratele). Volitelné pole `p.ispm`, verze formátu beze změny. |
| 28. 12. 2026 | Claude Code: úprava karty přepracována na číslované oddíly se souhrnem, cena v horní liště, kusovník a hřebíky sbalovací, lepší pořadí na mobilu. Výpočty a formát dat beze změny, testy 68/68. |
| 24. 12. 2026 | Přidán `AGENTS.md`: předávání práce mezi různými AI a počítači (Claude Code). Aplikace beze změny, testy 74/74 na dalším počítači s Windows. |
| 24. 12. 2026 | Na přání vlastníka odstraněno měření používání, měsíční odesílání, Google skript a stránka správce (tím i obnova zapomenutého hesla). Odběratelé: nejvýš 10 jmen najednou, zakázané kopírování. |
| 23. 12. 2026 | Zkouška v Safari (macOS a simulátor iPhonu) prošla celá; opraveno přiblížení stránky na iPhonu po zadání hesla. |
| 23. 12. 2026 | Stránka Odběratelé přepracovaná (seznam a detail, netiskne se, nejde kopírovat), zvýraznění odběratelů na kartě, hláška o nové verzi nahoře, tisk bez tlusté čáry, v seznamu bez počtu noh. Testy 74/74. |
| 22. 12. 2026 | Heslo a šifrování v zařízení, zašifrovaná záloha a ceník, záložka Odběratelé, měsíční odesílání přes Google skript (`nastroje/`), stránka správce `spravce.html`. Testy 74/74. |
| 22. 12. 2026 | Úpravy podle vlastníka: jedna horní lišta, bez skrývání cen, pevná cena hřebíku a frézování, „Tisk pro odběratele“ s kusovníkem, titulní strana výrobního plánu, měření zapnuté od začátku (i karty a ceny, součást zálohy). Testy 70/70. |
| 22. 12. 2026 | Návod pro zástupkyni `docs/navod.md`; upřesněno oznámení o měření (netýká se ukládání cen). |
| 22. 12. 2026 | Opraven přesah tabulky ceníku na telefonu. |
| 22. 12. 2026 | Zkouška v Safari prošla i na iPhonu v simulátoru (hotová WebDriverAgent); nalezen přesah tabulky ceníku na úzkém displeji. |
| 22. 12. 2026 | Měření používání (jen v zařízení, po potvrzení oznámení, export do souboru), `docs/mereni.md`, testy 70/70. Před nasazením doplnit správce údajů v textu pro zaměstnance a nechat ověřit právně. |
| 22. 12. 2026 | Zkouška v Safari přes GitHub Actions (`tests/safari/`): macOS vše v pořádku, iPhone v simulátoru seznam a testy. |
| 20. 12. 2026 | Android: emulátor (Pixel, Android 14, Chrome), aplikace funguje, nabízí instalaci, běží v režimu letadlo. |
| 20. 12. 2026 | Ověření v Chromu (offline, aktualizace) a postup zkoušky pro iPhone `docs/zkouska-iphone.md`. |
| 20. 12. 2026 | Úklid CSS: odstraněny nepoužité styly z prototypu (39 → 18 kB), testy 66/66, vzhled ověřen. |
| 20. 12. 2026 | Krok 11: aplikace na plochu a offline (manifest, ikony, service worker, aktualizace, nápověda), testy 66/66. |
| 20. 12. 2026 | Krok 10: zákaznický tisk a CSV bez interních údajů; nosnost vrácena jako interní údaj, oprava 1490 → 1500 kg, testy 60/60. |
| 19. 12. 2026 | Kroky 7 a 8: kontrola karty, rozdíl před uložením, testy 54/54. |
| 19. 12. 2026 | Krok 6: nasazení na GitHub Pages, ověřeno v prohlížeči na veřejné adrese. |
| 19. 12. 2026 | Krok 5: záloha s připomínkou, hlídání úložiště, kontrolovaný import, testy 45/45. |
| 19. 12. 2026 | Krok 4: rychlá cena za m³, ceník do souboru, oprava mobilní navigace, testy 37/37, `docs/format-dat.md`. |
| 19. 12. 2026 | Krok 3: opravy ceníku a zaokrouhlení, testy 31/31, `docs/opravy.md`. Opraven můj překlep v komentáři `cenik.js` z kroku 2. |
| 19. 12. 2026 | Krok 2: kostra aplikace v `app/`, testy 23/23, ruční průchod obrazovek. |
| 19. 12. 2026 | Zlaté testy (`tests/zlate.js`, `tests/runner.js`, `tests/index.html`), ověřeno na prototypu. |
| 19. 12. 2026 | Plán schválen; rozhodnutí vlastníka (bez nosnosti, ceník z řeziva). |
| 19. 12. 2026 | Výběr funkcí; očištění od názvu firmy a reálných cen; repo veřejné; historie přepsána. |
| 19. 12. 2026 | Založení: zadání, pravidla, kopie prototypu. |
