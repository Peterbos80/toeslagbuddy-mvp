// Leest elke week de bedragen van de individuele inkomenstoeslag uit de officiële
// regels van gemeenten (lokaleregelgeving.overheid.nl) en de bijstandsnorm van
// Rijksoverheid.nl. Schrijft data/gemeente-feiten.json.
//   node scripts/gemeente-feiten.js              alleen nieuwe of gewijzigde regels
//   node scripts/gemeente-feiten.js --map <map>  regels uit een map (CVDR-nummer.html)
// Rustig aan: één pagina per seconde en hoogstens MAX per keer. Is de oogst
// verdacht, dan blijft het vorige bestand staan.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { leesDetails } from './verordening-details.js';
import { leesInkomenstoeslag, leesNorm, voegSamen, controleerFeiten } from './verordening-lib.js';

const ROOT = new URL('../', import.meta.url).pathname;
const DOEL = join(ROOT, 'data/gemeente-feiten.json');
const DETAILS = join(ROOT, 'data/gemeente-details.json');
const NORM_URL = 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/bijstand/hoe-hoog-is-mijn-bijstandsuitkering';
const MAX = 120;
const vandaag = new Date().toISOString().slice(0, 10);
const mapArg = process.argv.indexOf('--map');
const map = mapArg > 0 ? process.argv[mapArg + 1] : null;

async function haal(url) {
  for (let poging = 1; ; poging++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'ToeslagBuddy-bronnencheck/1.0' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (poging >= 3) throw e;
      await new Promise((k) => setTimeout(k, poging * 3000));
    }
  }
}

const { gemeenten } = JSON.parse(readFileSync(join(ROOT, 'data/lokaal.json'), 'utf8'));
const oud = existsSync(DOEL) ? JSON.parse(readFileSync(DOEL, 'utf8')) : { regels: {} };
const regels = {};
const details = existsSync(DETAILS) ? JSON.parse(readFileSync(DETAILS, 'utf8')) : {};
let gehaald = 0;
let mislukt = 0;
for (const g of Object.values(gemeenten)) {
  for (const [, nr, sinds] of g.inkomenstoeslag || []) {
    const bekend = oud.regels[nr];
    if (bekend && bekend.d === sinds && !map) { regels[nr] = bekend; continue; }
    let html = null;
    if (map) html = existsSync(join(map, `${nr}.html`)) ? readFileSync(join(map, `${nr}.html`), 'utf8') : null;
    else if (gehaald < MAX) {
      gehaald++;
      html = await haal(`https://lokaleregelgeving.overheid.nl/CVDR${nr}`).catch(() => (mislukt++, null));
      await new Promise((k) => setTimeout(k, 1000));
    }
    if (html) { regels[nr] = { d: sinds, ...leesInkomenstoeslag(html) }; details[nr] = leesDetails(html); }
    else if (bekend) regels[nr] = bekend; // volgende week opnieuw
  }
}

let norm = oud.norm || null;
try { norm = leesNorm(await haal(NORM_URL), vandaag) || norm; } catch (e) { console.log(`! bijstandsnorm niet gelezen: ${e.message}`); }
if (!norm) { console.error('✗ Geen bijstandsnorm bekend'); process.exit(1); }

const nieuw = { bijgewerkt: vandaag, norm: { ...norm, bron: NORM_URL }, regels, gemeenten: voegSamen(gemeenten, regels) };
const fout = controleerFeiten(nieuw, oud);
if (fout) { console.error(`✗ Niet opgeslagen: ${fout}`); process.exit(1); }
const perRegel = (o) => Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
writeFileSync(DOEL, `{"bijgewerkt":"${nieuw.bijgewerkt}","norm":${JSON.stringify(nieuw.norm)},\n"gemeenten":{\n${perRegel(nieuw.gemeenten)}\n},\n"regels":{\n${perRegel(regels)}\n}}\n`);
const inGebruik = new Set(Object.values(nieuw.gemeenten).map((f) => f.n));
writeFileSync(DETAILS, `{\n${perRegel(Object.fromEntries(Object.entries(details).filter(([nr]) => inGebruik.has(nr)).sort(([a], [b]) => a - b)))}\n}\n`);
const met = Object.values(nieuw.gemeenten);
console.log(`✓ ${met.filter((f) => f.b).length} gemeenten met bedrag, ${met.filter((f) => f.g).length} met inkomensgrens (${Object.keys(regels).length} regels, ${gehaald} opgehaald, ${mislukt} mislukt); norm vanaf ${norm.vanaf}: ${norm.alleen} / ${norm.samen}`);
