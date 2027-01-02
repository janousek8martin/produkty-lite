# Automatické zálohy přes Cloudflare – nastavení (správce)

Aplikace zálohu zašifruje tvým klíčem správce a pošle ji do tvého úložiště. Cloudflare ani nikdo jiný ji neotevře. Přes schránku nejde číst ani mazat, zálohy si stahuješ v administraci.

Názvy tlačítek se v administraci Cloudflare občas mění [O].

## 1. Účet
1. Založ účet na cloudflare.com a zapni **dvoufázové ověření**.
2. Při volbě adresy `….workers.dev` zvol **neutrální název**, bez firmy a jména. Adresa bude ve veřejném kódu aplikace.

## 2. Úložiště
1. **R2 Object Storage → Create bucket**, název `zalohy`. Veřejný přístup nezapínej.
2. Cloudflare může při prvním použití R2 chtít platební kartu, i když je využití v bezplatném limitu (10 GB).

## 3. Schránka
1. **Workers & Pages → Create → Worker**, název `zalohy`, vytvořit.
2. **Edit code:** smaž ukázku, vlož celý obsah souboru `nastroje/zalohy/worker.mjs`, ulož (**Deploy**).
3. **Settings → Bindings → R2 bucket:** jméno `ZALOHY`, úložiště `zalohy`.
4. **Settings → Variables and Secrets:**
   - `ORIGIN`, typ Text: `https://janousek8martin.github.io`
   - `KOD`, typ **Secret**: dlouhý náhodný kód, aspoň 24 znaků (nech si ho vygenerovat správcem hesel). Ulož si ho, nikam do projektu ani do chatu ho nepiš.

## 4. Zapojení do aplikace
1. Pošli adresu schránky (`https://zalohy.….workers.dev`) tomu, kdo upravuje aplikaci. Kód neposílej.
2. Programátor: adresa s `/zaloha` do `SCHRANKA.url` v `app/js/schranka.js` a doména do `connect-src` v `app/index.html`, testy, nasadit.
3. Na MacBooku zástupkyně: nejdřív klíč správce (`docs/navod.md`), potom **Více → Heslo a správce → Automatické zálohy** a zadat kód. Aplikace hned pošle první zálohu, nebo napíše chybu.

## Jak to běží
- Posílá se, když se něco změnilo, nejvýš jednou za hodinu a jen s otevřenou a odemčenou aplikací.
- Každý den má jeden soubor `zaloha-RRRR-MM-DD.json` s posledním stavem dne (den podle světového času).
- Když se odeslání tři dny nedaří, aplikace to zástupkyni ukáže.
- **Stažení:** R2 → `zalohy` → soubor → Download. Otevřeš ho v aplikaci přes **Více → Import** a tajný klíč.
- Jednou za měsíc zkontroluj, že soubory přibývají, a jeden zkus otevřít.
- Když zástupkyně odejde, změň `KOD`. Přestane tím posílat zálohy, data na jejím MacBooku zůstanou.
