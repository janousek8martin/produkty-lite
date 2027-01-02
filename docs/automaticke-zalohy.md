# Automatické zálohy přes Google – nastavení (správce)

**Stav (2. 1. 2027):** skript běží v účtu správce a adresa je v aplikaci, nenasazeno. Uložení na Disk se správným kódem, noční úklid a Safari zatím nezkoušeny.

Aplikace zálohu zašifruje klíčem správce a pošle ji skriptu ve tvém účtu Google. Skript ji uloží na tvůj Disk. Google vidí jen název, čas a velikost, obsah otevře jen tajný klíč.

Názvy tlačítek se u Googlu občas mění [O].

## 1. Účet
1. Použije se současný účet Google správce (rozhodnutí vlastníka 2. 1. 2027). Skript na Disku vidí jen soubory, které sám vytvořil. Hlídá to Google podle `appsscript.json`.
2. Zapni **dvoufázové ověření**.
3. Tajný klíč správce na tenhle Disk nikdy nedávej.

## 2. Skript
1. Přihlášený svým účtem otevři script.google.com a založ nový projekt, název `Produkty lite – zálohy`.
2. Smaž ukázku, vlož celý obsah `nastroje/zalohy/skript.gs` a ulož.
3. **Nastavení projektu → zaškrtni „Zobrazit soubor manifestu appsscript.json v editoru“.** V editoru otevři `appsscript.json`, nahraď ho celým obsahem `nastroje/zalohy/appsscript.json` a ulož. Tím se omezí oprávnění.
4. Vyber funkci **nastav** a spusť ji. V dotazu na oprávnění smí být jen: soubory na Disku **vytvořené touto aplikací**, odesílání e-mailu, spouštění v čase a tvoje e-mailová adresa. Kdyby chtěl přístup ke **všem** souborům na Disku, nepovoluj to, manifest není vložený.
5. V záznamu spuštění se ukáže **kód pro zálohy**. Ulož si ho do správce hesel. Nepiš ho do projektu ani do chatu.
6. Upozornění chodí na e-mail tohoto účtu, nic nenastavuj. Jiný by se zadal v **Nastavení projektu → Vlastnosti skriptu → EMAIL**.

## 3. Zveřejnění adresy
1. **Nasadit → Nové nasazení → Webová aplikace.**
2. Spouštět jako: **já**. Přístup: **kdokoli** (ne „kdokoli s účtem Google“). Zástupkyně se k Googlu nepřihlašuje, zápis chrání kód.
3. Zkopíruj adresu končící `/exec`. Zkouška: v anonymním okně se po jejím otevření nesmí objevit přihlášení (chyba „funkce doGet nenalezena“ je v pořádku).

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

## Co skript smí a jak to zkontrolovat
| Co | Smí? | Kdo to hlídá |
|---|---|---|
| Soubory na Disku, které sám vytvořil | ano | |
| Ostatní soubory na Disku | **ne** | Google (oprávnění `drive.file`) |
| Číst e-maily | **ne** | Google (oprávnění chybí) |
| Připojit se k cizí adrese | **ne** | Google (oprávnění chybí) |
| Poslat e-mail | ano, kód ho posílá jen na `EMAIL` | jen kód skriptu |

- **Skript se sám nemění.** Změnit ho může jen ten, kdo se dostane do tvého účtu Google. Projekt s nikým nesdílej. Změna v tomhle repozitáři se do Googlu nepřenese.
- Adresa `/exec` používá uzamčenou verzi z nasazení. Noční úklid nejspíš používá naposledy uložený kód [O], proto v editoru nic neupravuj.
- **Kontrola kódu:** v editoru Ctrl+A, Ctrl+C a v PowerShellu ve složce projektu spusť příkaz níže. Má vypsat `SHODUJE SE`.
- **Kontrola oprávnění:** v účtu Google v části Zabezpečení, seznam aplikací s přístupem k účtu.
- **Kontrola běhu:** ve skriptu **Spuštění** (co a kdy běželo) a **Spouštěče** (má tam být jen `uklid`).

```powershell
if (((Get-Clipboard -Raw) -replace "\r","").Trim() -ceq ((Get-Content -Raw -Encoding UTF8 "nastroje/zalohy/skript.gs") -replace "\r","").Trim()) { "SHODUJE SE" } else { "LISI SE" }
```

## Když unikne kód nebo zástupkyně odejde
Spusť ve skriptu funkci **novyKod**, starý kód hned přestane platit. S uniklým kódem nejde zálohy číst ani mazat, jde ale posílat falešné. Falešná záloha může při úklidu nahradit skutečnou z téhož dne, ta pak zůstává v koši 30 dní.
