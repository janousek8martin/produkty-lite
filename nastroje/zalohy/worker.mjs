/* Schránka na automatické zálohy (Cloudflare Worker + úložiště R2). Postup nastavení: docs/automaticke-zalohy.md.
   Umí jedinou věc: přijmout zašifrovanou zálohu a uložit ji pod dnešním datem. Číst ani mazat přes ni nejde,
   zálohy stahuje správce v administraci Cloudflare a otevře je jen svým tajným klíčem.
   Nastavení: ZALOHY = úložiště R2, KOD = tajný kód pro zápis (Secret), ORIGIN = adresa aplikace bez cesty. */
const MAX_BAJTU = 10_000_000;

const otisk = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
/* porovnání, které neprozradí, kolik znaků sedí */
async function stejne(a, b) { const [x, y] = await Promise.all([otisk(a), otisk(b)]); let r = 0; x.forEach((v, i) => { r |= v ^ y[i]; }); return r === 0; }

/* přijme jen obálku, kterou otevře správce a neotevře heslo */
function jeZaloha(text) {
  try { const o = JSON.parse(text); return o.format === 'produkty-lite-sifra' && o.verze === 2 && o.obsah === 'zaloha' && !o.heslo && [o.spravce, o.iv, o.data].every(x => typeof x === 'string' && x); }
  catch { return false; }
}

export default {
  async fetch(q, env) {
    const hlavicky = { 'Access-Control-Allow-Origin': env.ORIGIN, 'Access-Control-Allow-Methods': 'PUT', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
    const odpovez = (stav, text = '') => new Response(stav === 204 ? null : text, { status: stav, headers: hlavicky });
    if (q.method === 'OPTIONS') return odpovez(204);
    if (q.method !== 'PUT' || new URL(q.url).pathname !== '/zaloha') return odpovez(404, 'nic tu neni');
    if (!env.KOD || env.KOD.length < 24 || !await stejne(q.headers.get('Authorization') || '', 'Bearer ' + env.KOD)) return odpovez(401, 'spatny kod');
    if (+(q.headers.get('Content-Length') || 0) > MAX_BAJTU) return odpovez(413, 'moc velke');
    const text = await q.text();
    if (text.length > MAX_BAJTU) return odpovez(413, 'moc velke');
    if (!jeZaloha(text)) return odpovez(400, 'neni zaloha pro spravce');
    /* jeden soubor na den: další záloha téhož dne přepíše dnešní, starší dny zůstanou */
    await env.ZALOHY.put(`zaloha-${new Date().toISOString().slice(0, 10)}.json`, text, { httpMetadata: { contentType: 'application/json' } });
    return odpovez(204);
  }
};
