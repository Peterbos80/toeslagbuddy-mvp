// Leest elke week uit de officiële regels van gemeenten (lokaleregelgeving.overheid.nl)
// voor welke belastingen je kwijtschelding krijgt en tot welk inkomen de bijzondere
// bijstand volledig is. Schrijft data/gemeente-hulp.json.
//   node scripts/gemeente-hulp.js              alleen nieuwe of gewijzigde regels
//   node scripts/gemeente-hulp.js --map <map>  regels uit een map (CVDR-nummer.html)
// Rustig aan: één pagina per seconde en hoogstens MAX per keer. Is de oogst
// verdacht klein, dan blijft het vorige bestand staan.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { isBelastingregel, leesBijzonder, leesKwijtschelding } from './hulp-lib.js';

const ROOT = new URL('../', import.meta.url).pathname;
const DOEL = join(ROOT, 'data/gemeente-hulp.json');
const MAX = 150;
const mapArg = process.argv.indexOf('--map');
const map = mapArg > 0 ? process.argv[mapArg + 1] : null;
const { gemeenten } = JSON.parse(readFileSync(join(ROOT, 'data/lokaal.json'), 'utf8'));
const oud = existsSync(DOEL) ? JSON.parse(readFileSync(DOEL, 'utf8')) : { regels: {}, gemeenten: {} };

const regels = {};
let gehaald = 0;
let mislukt = 0;
async function lees(nr, sinds, lezer) {
  const bekend = oud.regels[nr];
  if (bekend && bekend.d === sinds && !map) return (regels[nr] = bekend);
  let html = null;
  if (map) html = existsSync(join(map, `${nr}.html`)) ? readFileSync(join(map, `${nr}.html`), 'utf8') : null;
  else if (gehaald < MAX) {
    gehaald++;
    html = await fetch(`https://lokaleregelgeving.overheid.nl/CVDR${nr}`, { headers: { 'user-agent': 'ToeslagBuddy-bronnencheck/1.0' }, signal: AbortSignal.timeout(30000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
    if (!html) mislukt++;
    await new Promise((k) => setTimeout(k, 1000));
  }
  if (html) return (regels[nr] = { d: sinds, ...lezer(html) });
  if (bekend) return (regels[nr] = bekend); // volgende week opnieuw
  return null;
}

const nieuwste = (l) => [...(l || [])].sort((a, b) => String(b[2] || '').localeCompare(String(a[2] || '')));
const uit = {};
for (const [g, t] of Object.entries(gemeenten)) {
  const r = {};
  for (const [, nr, sinds] of nieuwste(t.kwijtschelding).filter(([titel]) => isBelastingregel(titel))) {
    const x = await lees(nr, sinds, leesKwijtschelding);
    if (x && (x.b || x.spaar) && !r.k?.b) r.k = { n: nr, ...x };
  }
  for (const [, nr, sinds] of nieuwste(t.bijzonder)) {
    const x = await lees(nr, sinds, leesBijzonder);
    if (x?.g && !r.b) r.b = { n: nr, ...x };
  }
  if (r.k || r.b) uit[g] = r;
}
const tel = (o, f) => Object.values(o).filter(f).length;
for (const [naam, f] of [['kwijtschelding', (x) => x.k?.b], ['bijzondere bijstand', (x) => x.b]]) {
  const [was, nu] = [tel(oud.gemeenten, f), tel(uit, f)];
  if (nu < was * 0.9 || nu < 50) { console.error(`✗ Niet opgeslagen: ${naam} van ${was} naar ${nu} gemeenten`); process.exit(1); }
}
const perRegel = (o) => Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n');
writeFileSync(DOEL, `{"bijgewerkt":"${new Date().toISOString().slice(0, 10)}",\n"gemeenten":{\n${perRegel(uit)}\n},\n"regels":{\n${perRegel(regels)}\n}}\n`);
console.log(`✓ kwijtschelding bij ${tel(uit, (x) => x.k?.b)} gemeenten, bijzondere bijstand bij ${tel(uit, (x) => x.b)} (${Object.keys(regels).length} regels, ${gehaald} opgehaald, ${mislukt} mislukt)`);
