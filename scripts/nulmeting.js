// Nulmeting en vergelijking van alles wat behouden moet blijven: adressen en beeldmateriaal.
//   node scripts/nulmeting.js            meet dist/ en de repository, schrijft docs/optimalisatie/nulmeting.json
//   node scripts/nulmeting.js --vergelijk  vergelijkt de stand van nu met de nulmeting (verandert niets)
// test/behoud.test.js bewaakt hetzelfde bij elke publicatie.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

export const BESTAND = 'docs/optimalisatie/nulmeting.json';
const MEDIA = /\.(avif|gif|ico|jpe?g|mp3|mp4|ogg|png|svg|vtt|webm|webp|woff2?|ttf)$/i;
const pak = (s, r) => (s.match(r) || [])[1]?.replace(/\s+/g, ' ').trim() || '';

export function paginas(map = 'dist') {
  const uit = {};
  const loop = (d) => {
    for (const x of readdirSync(join(map, d), { withFileTypes: true })) {
      if (x.isDirectory()) loop(join(d, x.name));
      else if (x.name === 'index.html') {
        const s = readFileSync(join(map, d, x.name), 'utf8');
        uit[`/${d ? `${d.replaceAll('\\', '/')}/` : ''}`] = {
          titel: pak(s, /<title>([^<]*)/), omschrijving: pak(s, /<meta name="description" content="([^"]*)/), canonical: pak(s, /<link rel="canonical" href="([^"]*)/),
          robots: pak(s, /<meta name="robots" content="([^"]*)/), naar: pak(s, /http-equiv="refresh" content="[^"]*url=([^"]*)/i),
          gegevens: [...new Set([...s.matchAll(/"@type":"([A-Za-z]+)"/g)].map((m) => m[1]))].sort(),
        };
      }
    }
  };
  loop('');
  return uit;
}

export function media() {
  const uit = {};
  for (const r of execSync('git ls-files -s', { maxBuffer: 5e7 }).toString().split('\n')) {
    const [, hash, pad] = r.match(/^\d+ ([0-9a-f]+) \d+\t(.+)$/) || [];
    if (pad && MEDIA.test(pad)) uit[pad.replace(/^"|"$/g, '')] = hash.slice(0, 12);
  }
  return uit;
}

export function vergelijk(oud, nu) {
  const p = Object.keys(oud.paginas), m = Object.keys(oud.media);
  return {
    paginas_weg: p.filter((u) => !nu.paginas[u]), paginas_nieuw: Object.keys(nu.paginas).filter((u) => !oud.paginas[u]),
    paginas_niet_meer_vindbaar: p.filter((u) => nu.paginas[u] && !oud.paginas[u].naar && !/noindex/.test(oud.paginas[u].robots) && (nu.paginas[u].naar || /noindex/.test(nu.paginas[u].robots))),
    gegevens_weg: p.filter((u) => nu.paginas[u] && !nu.paginas[u].naar).map((u) => [u, oud.paginas[u].gegevens.filter((g) => !nu.paginas[u].gegevens.includes(g))]).filter(([, l]) => l.length),
    media_weg: m.filter((f) => !existsSync(f)), media_gewijzigd: m.filter((f) => nu.media[f] && nu.media[f] !== oud.media[f]), media_nieuw: Object.keys(nu.media).filter((f) => !oud.media[f]),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const nu = { paginas: paginas(), media: media() };
  if (process.argv.includes('--vergelijk')) {
    for (const [k, l] of Object.entries(vergelijk(JSON.parse(readFileSync(BESTAND, 'utf8')), nu))) console.log(`${k}: ${l.length}${l.length ? ` ${JSON.stringify(l.slice(0, 12))}` : ''}`);
  } else {
    writeFileSync(BESTAND, `${JSON.stringify({ gemaakt: new Date().toISOString().slice(0, 10), commit: execSync('git rev-parse --short HEAD').toString().trim(), ...nu }, null, 1)}\n`);
    console.log(`${Object.keys(nu.paginas).length} pagina's en ${Object.keys(nu.media).length} mediabestanden vastgelegd`);
  }
}
