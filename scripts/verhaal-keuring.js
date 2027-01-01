// Keurt de weekverhalen in data/verhalen.json (docs/verhalen.md) voordat ze online gaan.
// node scripts/verhaal-keuring.js  → fouten en code 1, of 'alles goed'
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { WEEKVERHALEN, verhalen, vulBedragen } from '../src/site/verhalen.js';
import { FOTOS } from '../src/site/fotos.js';

const VELDEN = ['id', 'datum', 'onderwerp', 'waarom', 'foto', 'wie', 'kop', 'tekst', 'gevolg', 'les', 'link'];
// Doen alsof het echt is gebeurd, de site aanprijzen of iets beloven: dat kan niet
const FOUT = /bekend bij de redactie|waargebeurd|waar gebeurd|echt gebeurd|gefingeerd|toeslagbuddy|gegarandeerd|je krijgt zeker|altijd recht op/i;
const woorden = (t) => t.toLowerCase().replace(/<[^>]+>/g, ' ').match(/[a-zà-ÿ]{4,}/g) || [];
const overlap = (a, b) => { const A = new Set(woorden(a)), B = new Set(woorden(b)); return [...A].filter((w) => B.has(w)).length / Math.min(A.size, B.size); };

/** Vaste controles: altijd hetzelfde antwoord, ook na een jaarwisseling. */
export function keurVerhaal(v, alle = []) {
  const f = [], t = [v.kop, v.wie, ...(v.tekst || []), ...(v.gevolg || []), v.les].join(' ');
  for (const k of VELDEN) if (!v[k] || !v[k].length) f.push(`veld ontbreekt: ${k}`);
  if (f.length) return f;
  if (!/^[a-z0-9-]+$/.test(v.id) || alle.filter((x) => x.id === v.id).length > 1) f.push('id ongeldig of dubbel');
  if (Number.isNaN(Date.parse(v.datum))) f.push('datum ongeldig');
  if (FOUT.test(t)) f.push(`mag niet: ${t.match(FOUT)[0]}`);
  const n = v.tekst.join(' ').split(/\s+/).length;
  if (v.tekst.length !== 3 || n < 110 || n > 230) f.push(`drie alinea's, samen 110 tot 230 woorden (nu ${v.tekst.length} en ${n})`);
  if (!FOTOS.some((x) => x.id === v.foto)) f.push(`foto bestaat niet: ${v.foto}`);
  if (!/^\/[a-z0-9/-]+\/$/.test(v.link[0])) f.push('link ongeldig');
  try { vulBedragen(t, v.reken); } catch (e) { f.push(e.message); }
  // Elk uitgeschreven bedrag staat in "vast": verzonnen, of met de pagina waar het staat
  for (const b of t.match(/€ [\d.]+\d/g) || []) if (!v.vast?.[b]) f.push(`bedrag zonder herkomst: ${b}`);
  return f;
}

/** Extra controles voor een nieuw verhaal: vergelijkt met de andere verhalen en met de gebouwde site. */
export function keurNieuw(v, alle = verhalen(), dist = new URL('../dist/', import.meta.url).pathname) {
  const f = [], rest = alle.filter((x) => x.id !== v.id), pagina = `${dist}${v.link[0].slice(1)}index.html`;
  for (const x of rest) if (overlap(v.tekst.join(' '), x.tekst.join(' ')) > 0.45) f.push(`lijkt te veel op ${x.id}`);
  if (rest.slice(0, 8).some((x) => x.foto === v.foto)) f.push('deze foto stond pas nog bij een verhaal');
  if (rest.slice(0, 6).some((x) => x.link[0] === v.link[0])) f.push('over dit onderwerp ging het pas nog');
  if (!existsSync(pagina)) return [...f, `pagina bestaat niet: ${v.link[0]} (draai eerst npm run build:test)`];
  for (const [b, bron] of Object.entries(v.vast || {})) {
    if (bron === 'verzonnen') continue;
    const p = `${dist}${bron.slice(1)}index.html`;
    if (!existsSync(p) || !readFileSync(p, 'utf8').replace(/&nbsp;|\u00a0/g, ' ').includes(b)) f.push(`${b} staat niet op ${bron}`);
  }
  return f;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const laatste = [...WEEKVERHALEN].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 2);
  let mis = 0;
  for (const v of WEEKVERHALEN) for (const x of [...keurVerhaal(v, WEEKVERHALEN), ...(laatste.includes(v) ? keurNieuw(v) : [])]) { mis++; console.log(`✗ ${v.id}: ${x}`); }
  console.log(mis ? `${mis} fout(en): niet plaatsen` : `✓ ${WEEKVERHALEN.length} weekverhalen goed; nieuwste: ${laatste.map((v) => v.id).join(', ')}`);
  process.exitCode = mis ? 1 : 0;
}
