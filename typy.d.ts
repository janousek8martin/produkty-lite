/* Popis dat aplikace pro kontrolu typů (npm run typy). Aplikace tenhle soubor nenačítá.
   Kontrola hlídá, že změna na jednom místě nerozbije jiné; data ze souboru za běhu hlídá app/js/soubor.js. */

/** Rozměr v mm: číslo, nebo prázdné pole formuláře. */
type Rozmer = number | '';

interface Parametry {
  typ?: 'rezivo';
  L: Rozmer; W?: Rozmer; t?: Rozmer; w?: Rozmer;
  nohy?: number; kostek?: number; ruzne?: boolean; spodek?: string; rohy?: boolean; ispm?: boolean;
  spodni?: { t: Rozmer; wOut: Rozmer; wIn: Rozmer; wRam?: Rozmer; frez?: boolean };
  kostka?: { l: Rozmer; wOut: Rozmer; wIn: Rozmer; h: Rozmer };
  svlak?: { w: Rozmer; t: Rozmer };
  vrch?: { t: Rozmer; wS: Rozmer; wU: Rozmer; vzor: string };
  hreb?: Record<string, any>; nos?: Record<string, any>;
  jakost?: number; cenSk?: string; cenaM3?: number;
}
interface Verze {
  rev: number; nazev: string; kod: string; popis: string; poznamka: string; p: Parametry;
  od: number; ulozeno: number; zmeny?: { vety: string[]; pole: string[] }; arch?: boolean;
}
interface Karta {
  id: string; kod: string; kat: string; nazev: string; popis: string; poznamka: string;
  rev: number; p: Parametry; verze: Verze[]; created: number; updated: number; nova?: boolean;
}
interface Zakazka { id: string; karta: string; ks: number; odb: string; od: number; dotaz?: number }
interface Nabidka { karta: string; nazev: string; cena: number; od: number }
interface Odberatel {
  id: string; nazev: string; zkratka?: string; upraveno: number;
  polozky: { karta: string; cena: number | null }[]; nabidky?: Nabidka[];
}
interface Kapacita { pila?: number; vytez?: number; palety?: number }
interface Cenik { skupiny: { id: string; n: string; kc: number }[]; kapacita?: Kapacita }

interface Sifra { iv: string; data: string }
interface ObalHeslem extends Sifra { salt: string; iter: number }
interface SifrovanySoubor extends Sifra { format: string; verze: number; obsah: string; heslo?: ObalHeslem; spravce?: string }
interface Trezor {
  raw: Uint8Array<ArrayBuffer>; heslo: string; obal: Sifra; zar?: boolean; spravce?: string; data: Record<string, string>;
}

/* Prohlížeč: aplikace hledá prvky podle selektoru a ví, co jsou zač. */
interface Element {
  value: any; checked: boolean; disabled: boolean; files: FileList; type: string; placeholder: string; open: boolean;
  dataset: DOMStringMap; style: CSSStyleDeclaration; offsetHeight: number;
  onclick: (e: any) => any; onchange: (e: any) => any; oninput: (e: any) => any; onsubmit: (e: any) => any;
  addEventListener(typ: string, fn: (e: any) => any, volby?: any): void;
  focus(): void; setSelectionRange(a: number, b: number): void;
}
interface EventTarget { closest(s: string): Element | null; value: any; files: FileList }
interface Window { ENGINE: object }
interface Navigator { standalone?: boolean }
