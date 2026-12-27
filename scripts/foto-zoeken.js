// Zoekt gratis stockfoto's per doelgroep en situatie (docs/beeldstrategie.md) en zet ze op
// overzichtsvellen, zodat er eerst iemand kijkt voordat een foto op de site komt.
//   PIXABAY_API_KEY=… [PEXELS_API_KEY=…] node scripts/foto-zoeken.js <uitvoermap> [serie]
// Bronnen: Pexels en Pixabay (gratis, ook commercieel) en StockSnap via Openverse (CC0, zonder sleutel).
// Er komt hier niets vanzelf op de site: de keuze staat in data/fotos.json.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

export const SERIES = {
  gezin: ['family kitchen table laptop', 'family budget bills home', 'parents children laptop kitchen', 'couple bills laptop table', 'couple calculator documents home', 'parents child living room tablet'],
  eenouder: ['mother child laptop home', 'single mother working home child', 'father child laptop home', 'mother daughter kitchen table', 'father son kitchen table homework', 'mother baby laptop'],
  starters: ['young couple moving apartment', 'student laptop home', 'young woman smartphone kitchen', 'young man laptop apartment', 'young couple laptop couch', 'roommates kitchen table'],
  huurders: ['woman documents laptop home', 'man paperwork table home', 'woman calculator bills', 'senior woman laptop home', 'senior couple documents laptop', 'man reading letter home'],
  werkenden: ['nurse smartphone break', 'worker smartphone break', 'freelancer laptop home receipts', 'waitress cafe smartphone', 'courier bicycle smartphone', 'warehouse worker tablet'],
};
const PER_ZOEKTERM = 12;

const json = async (url, opties) => { const r = await fetch(url, opties); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return r.json(); };
export const BRONNEN = {
  pexels: {
    sleutel: 'PEXELS_API_KEY',
    zoek: async (q, k) => (await json(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=landscape&per_page=${PER_ZOEKTERM}`, { headers: { Authorization: k } })).photos.map((p) => ({ id: `pexels:${p.id}`, klein: p.src.medium, groot: p.src.original, b: p.width, h: p.height, maker: p.photographer, makerUrl: p.photographer_url, url: p.url, wat: p.alt || '' })),
  },
  pixabay: {
    sleutel: 'PIXABAY_API_KEY',
    zoek: async (q, k) => (await json(`https://pixabay.com/api/?key=${encodeURIComponent(k)}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&min_width=1600&safesearch=true&per_page=${PER_ZOEKTERM + 8}`)).hits.filter((p) => !p.isAiGenerated && !/ai generated|ai-generated/i.test(p.tags)).slice(0, PER_ZOEKTERM).map((p) => ({ id: `pixabay:${p.id}`, klein: p.webformatURL, groot: p.largeImageURL, b: p.imageWidth, h: p.imageHeight, maker: p.user, makerUrl: `https://pixabay.com/users/${encodeURIComponent(p.user)}-${p.user_id}/`, url: p.pageURL, wat: p.tags })),
  },
  stocksnap: {
    zoek: async (q) => (await json(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&source=stocksnap&license=cc0&page_size=${PER_ZOEKTERM}`)).results.map((p) => ({ id: `stocksnap:${p.id}`, klein: p.thumbnail || p.url, groot: p.url, b: p.width, h: p.height, maker: p.creator || 'StockSnap', makerUrl: p.creator_url || 'https://stocksnap.io', url: p.foreign_landing_url, wat: p.title || '' })),
  },
};

async function main() {
  const uit = process.argv[2], alleen = process.argv[3];
  if (!uit) throw new Error('Geef een uitvoermap op');
  mkdirSync(join(uit, 'klein'), { recursive: true });
  const afgekeurd = new Set(existsSync('data/fotos.json') ? JSON.parse(readFileSync('data/fotos.json', 'utf8')).afgekeurd || [] : []);
  const alles = {}, gezien = new Set();
  for (const [naam, b] of Object.entries(BRONNEN)) console.log(`${naam}: ${b.sleutel ? (process.env[b.sleutel] ? 'sleutel aanwezig' : 'geen sleutel, overgeslagen') : 'zonder sleutel'}`);
  for (const [serie, termen] of Object.entries(SERIES)) {
    if (alleen && alleen !== serie) continue;
    const lijst = [];
    for (const [naam, b] of Object.entries(BRONNEN)) {
      if (b.sleutel && !process.env[b.sleutel]) continue;
      for (const q of termen) {
        try { for (const f of await b.zoek(q, process.env[b.sleutel])) if (!gezien.has(f.id) && !afgekeurd.has(f.id) && f.b > f.h) { gezien.add(f.id); lijst.push({ ...f, q }); } } catch (e) { console.log(`✗ ${naam} "${q}": ${e.message}`); }
        await new Promise((r) => setTimeout(r, 700));
      }
    }
    // Voorbeelden ophalen en genummerd op vellen van 5 × 5 zetten
    await Promise.all(Array.from({ length: 6 }, async (_, w) => { for (let i = w; i < lijst.length; i += 6) { try { const r = await fetch(lijst[i].klein); if (r.ok) writeFileSync(join(uit, 'klein', `${serie}-${i}.jpg`), Buffer.from(await r.arrayBuffer())); } catch { /* overslaan */ } } }));
    const er = lijst.map((f, i) => ({ ...f, nr: i })).filter((f) => existsSync(join(uit, 'klein', `${serie}-${f.nr}.jpg`)));
    for (let v = 0; v * 25 < er.length; v++) {
      const deel = er.slice(v * 25, v * 25 + 25);
      const r = spawnSync('montage', [...deel.flatMap((f) => ['-label', String(f.nr), join(uit, 'klein', `${serie}-${f.nr}.jpg[0]`)]), '-resize', '380x254^', '-gravity', 'center', '-extent', '380x254', '-tile', '5x', '-geometry', '+6+4', '-pointsize', '22', '-quality', '82', join(uit, `${serie}-${v + 1}.jpg`)]);
      if (r.status !== 0) console.log('✗ montage', String(r.stderr).slice(0, 200));
    }
    alles[serie] = er; console.log(`${serie}: ${er.length} foto's`);
  }
  writeFileSync(join(uit, 'kandidaten.json'), JSON.stringify(alles, null, 1));
}
if (import.meta.url === `file://${process.argv[1]}`) await main();
