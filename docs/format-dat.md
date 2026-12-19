# Formát souborů (stabilní, s číslem verze)

Aplikace používá dva typy souborů. Oba jsou JSON v UTF-8. Číslo `verze` se zvyšuje jen při nekompatibilní změně; starší verze se při načtení převedou. Soubor s vyšší verzí, než aplikace zná, se odmítne s hláškou.

## 1. Ceník: `produkty-lite-cenik`, verze 1
Tvoří ho vlastník v aplikaci (Ceník → „Uložit ceník do souboru“) a posílá ho zástupkyni mimo internet. **Do gitu nepatří** (obsahuje reálné ceny).

```json
{
  "format": "produkty-lite-cenik",
  "verze": 1,
  "exportovano": "2026-12-19T10:00:00.000Z",
  "skupiny": [
    { "id": "fosny",    "n": "Fošny",           "kc": 7000 },
    { "id": "stavebni", "n": "Stavební řezivo", "kc": 10500 }
  ],
  "hrebik": 0.1,
  "frez": 10
}
```

| Pole | Význam |
|---|---|
| `skupiny[].id` | Stálé označení skupiny (text, v souboru jedinečné). Karty se na skupinu odkazují přes `id`. |
| `skupiny[].n` | Název pro zobrazení. |
| `skupiny[].kc` | Cena řeziva v Kč/m³ bez DPH (číslo ≥ 0). |
| `hrebik` | Cena jednoho hřebíku v Kč (číslo ≥ 0, výchozí 0,10). |
| `frez` | Příplatek za frézování spodních desek v Kč na paletu (číslo ≥ 0, výchozí 10). |

Načtení **přepíše** celý ceník. Soubor se před načtením zkontroluje (aspoň jedna skupina, jedinečná `id`, neprázdný název, platná čísla). Karty, které odkazují na skupinu, jež v novém ceníku není, se označí varováním; ceny se tiše nemění.

## 2. Záloha: `produkty-lite`, verze 1
Uložení všech karet (a ceníku) do souboru tlačítkem „Záloha“; načtení tlačítkem „Import“.

```json
{
  "format": "produkty-lite",
  "verze": 1,
  "exportovano": "2026-12-19T10:00:00.000Z",
  "karty": [ { "id": "...", "kod": "P-001", "nazev": "EUR 1200×800", "kat": "paleta",
               "rev": 1, "p": { "...rozměry a parametry...": 0 }, "verze": [], "updated": 0 } ],
  "cenik": { "skupiny": [ ], "hrebik": 0.1, "frez": 10 }
}
```

- `karty[].id` je stálé; import podle něj přidá novou kartu nebo přepíše stávající, **jen pokud je importovaná novější** (`updated`).
- `karty[].p` jsou parametry produktu (rozměry, počet noh, vzor vrchních desek, hřebíky, jakost; pro řezivo `typ: "rezivo"`, `t`, `w`, `L`). `p.cenSk` je `id` skupiny řeziva, `p.cenaM3` volitelná vlastní cena za m³ (přepíše skupinu).
- `karty[].verze` jsou předchozí verze karty (revize).
- Klíč `cenik` je volitelný a má stejný tvar jako samostatný ceník.
- Import přijme i soubor z prototypu (verze 3): vezme z něj jen `karty` a `cenik`.
