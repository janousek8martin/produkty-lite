# Měsíční odesílání dat – nastavení (jednou, asi 10 minut)

Dělá správce. Aplikace pak při prvním otevření v novém měsíci (s internetem) pošle zašifrovaná data přes Google skript na e-mail účtu, pod kterým je skript nasazený.

## A. Google skript
1. Otevři https://script.google.com přihlášený účtem, kam mají data chodit. **Nový projekt**.
2. Smaž obsah a vlož celý soubor [`nastroje/google-skript.gs`](../nastroje/google-skript.gs). Ulož.
3. Nahoře vyber funkci `zkouska` a klikni **Spustit**. Google si vyžádá oprávnění (posílání e-mailu a tvoje adresa); povol. U vlastního skriptu může hlásit „neověřená aplikace“ → Rozšířené → Přejít na projekt. Zkontroluj, že přišel zkušební e-mail.
4. **Nasadit → Nové nasazení → Webová aplikace**. Spustit jako: **já**. Přístup: **kdokoli**. Zkopíruj adresu končící `/exec`.

## B. Klíč a nastavení
1. Otevři https://janousek8martin.github.io/produkty-lite/spravce.html
2. Do bodu 1 vlož adresu `/exec`, zvol heslo ke klíči, **Vytvořit**. Stáhnou se dva soubory:
   - `klic-spravce.json` – jediná možnost, jak data otevřít. Schovej ho na dvě místa. Nikomu neposílej, do gitu nepatří.
   - `nastaveni-odesilani.json` – nastavení pro aplikaci.
3. Ve své aplikaci: **Import** → `nastaveni-odesilani.json` → heslo ke klíči. Hned odejde první e-mail (tím ověříš, že to funguje).
4. **Ceník → Uložit ceník do souboru**, zvol heslo k souboru a soubor pošli zástupkyni (heslo jiným kanálem). Po načtení ceníku začne její aplikace odesílat.

## Otevření dat z e-mailu
`spravce.html`, bod 2: klíč, heslo, příloha. Stáhne se čitelný soubor, který jde v aplikaci načíst tlačítkem Import. Po použití ho smaž.

## Zapomenuté heslo zástupkyně
Na zamykací obrazovce **Zapomenuté heslo** → vybereš `klic-spravce.json`, zadáš heslo ke klíči a ona si nastaví nové. Funguje až po načtení ceníku s nastavením.

## Meze
- Aplikace nepozná, jestli e-mail opravdu došel. Když v novém měsíci nepřijde, zkontroluj skript.
- Když se aplikace v měsíci neotevře s internetem, data přijdou až při dalším otevření.
- Adresa skriptu není v repozitáři; v zařízení je uložená zašifrovaně. Kdo by ji získal, může ti posílat smetí (nejvýše 5 e-mailů denně), data přečíst nemůže.

## Po úpravách aplikace
Klíč, hesla i nastavení zůstávají. Znovu se nic nedělá. Když se změní Google skript: **Implementovat → Spravovat implementace → upravit → Nová verze** (adresa zůstane). Když se přece změní adresa, na stránce správce vyber stávající klíč a vytvoř jen nové nastavení.
