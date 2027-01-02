# Automatické zálohy přes Google – nastavení (správce)

**Stav: připraveno, vypnuto, nenasazeno.** Na skutečném účtu Google ani v Safari zatím nezkoušeno.

Aplikace zálohu zašifruje klíčem správce a pošle ji skriptu ve tvém účtu Google. Skript ji uloží na tvůj Disk. Google vidí jen název, čas a velikost, obsah otevře jen tajný klíč.

Názvy tlačítek se u Googlu občas mění [O].

## 1. Účet
1. Použije se současný účet Google správce (rozhodnutí vlastníka 2. 1. 2027). Skript dostane přístup k celému Disku a k odesílání e-mailů z něj, pracuje ale jen se svou složkou.
2. Zapni **dvoufázové ověření**.
3. Tajný klíč správce na tenhle Disk nikdy nedávej.

## 2. Skript
1. Přihlášený svým účtem otevři script.google.com a založ nový projekt, název `Produkty lite – zálohy`.
2. Smaž ukázku, vlož celý obsah `nastroje/zalohy/skript.gs` a ulož.
3. Vyber funkci **nastav** a spusť ji. Google se zeptá na oprávnění (Disk, odesílání e-mailu, pravidelné spouštění) a upozorní, že aplikaci neověřil. Je to tvůj vlastní skript, proto je to v pořádku.
4. V záznamu spuštění se ukáže **kód pro zálohy**. Ulož si ho do správce hesel. Nepiš ho do projektu ani do chatu.
5. Upozornění chodí na e-mail tohoto účtu, nic nenastavuj. Jiný by se zadal v **Nastavení projektu → Vlastnosti skriptu → EMAIL**.

## 3. Zveřejnění adresy
1. **Nasadit → Nové nasazení → Webová aplikace.**
2. Spouštět jako: **já**. Přístup: **kdokoli** (i bez přihlášení). Zástupkyně se k Googlu nepřihlašuje, zápis chrání kód.
3. Zkopíruj adresu končící `/exec`.

Po pozdější úpravě skriptu: **Nasadit → Spravovat nasazení → upravit → Nová verze**. Adresa zůstane stejná.

## 4. Zapojení do aplikace
1. Pošli adresu `/exec` tomu, kdo upravuje aplikaci. Kód neposílej. Adresa bude ve veřejném kódu, bez kódu do ní nejde nic uložit.
2. Programátor: adresa do `SCHRANKA.url` v `app/js/schranka.js`; celá adresa a `https://script.googleusercontent.com` do `connect-src` v `app/index.html`; testy; nasadit po schválení.
3. Na MacBooku zástupkyně: nejdřív klíč správce (`docs/navod.md`), potom **Více → Heslo a správce → Automatické zálohy** a zadat kód. Aplikace hned pošle první zálohu, nebo napíše chybu.

## Jak to běží
- **Odesílání:** jednou každý den, kdy se aplikace otevře a odemkne, a potom po změně nejvýš jednou za hodinu. Každá záloha je nový soubor, nic se nepřepisuje.
- **Úklid každou noc:** za posledních 30 dní zůstává z každého dne poslední záloha. Ze starších měsíců zůstává záloha z posledního dne měsíce, nebo poslední dostupná. Ostatní jde do koše Disku.
- **Když zálohy přestanou chodit**, nic dalšího se nemaže. Po 3 pracovních dnech přijde e-mail a pak jednou týdně, i při dovolené. Zástupkyni aplikace napíše, když se odesílání 3 dny nedaří.
- **Obnova:** soubor z Disku stáhni a v aplikaci otevři přes **Více → Import** tajným klíčem.
- **Jednou za měsíc** jednu zálohu zkus otevřít. Skript nepozná, že je obsah poškozený nebo falešný.

## Když unikne kód nebo zástupkyně odejde
Spusť ve skriptu funkci **novyKod**, starý kód hned přestane platit. S uniklým kódem nejde zálohy číst ani mazat, jde ale posílat falešné. Falešná záloha může při úklidu nahradit skutečnou z téhož dne, ta pak zůstává v koši 30 dní.
