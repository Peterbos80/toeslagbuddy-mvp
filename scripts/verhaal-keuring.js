// Keurt de verhalen in data/verhalen.json (docs/verhalen.md) voordat ze online gaan.
// node scripts/verhaal-keuring.js  → fouten en code 1, of 'alles goed'
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RUW, maakVerhaal, verhalen } from '../src/site/verhalen.js';
import { PORTRETTEN } from '../src/site/fotos.js';

const VELDEN = ['id', 'datum', 'vorm', 'onderwerp', 'waarom', 'foto', 'kop', 'onder', 'maand', 'gesprek', 'citaat', 'vraag', 'les', 'link'];
const praat = (v) => v.gesprek.map(([, a]) => a).join(' ');
// Doen alsof het echt is gebeurd, de site aanprijzen of iets beloven: dat kan niet
const FOUT = /bekend bij de redactie|waargebeurd|waar gebeurd|echt gebeurd|gefingeerd|toeslagbuddy|gegarandeerd|je krijgt zeker|altijd recht op/i;
const woorden = (t) => t.toLowerCase().replace(/<[^>]+>/g, ' ').match(/[a-zà-ÿ]{4,}/g) || [];
const overlap = (a, b) => { const A = new Set(woorden(a)), B = new Set(woorden(b)); return [...A].filter((w) => B.has(w)).length / Math.min(A.size, B.size); };

/** Vaste controles: altijd hetzelfde antwoord, ook na een jaarwisseling. */
export function keurVerhaal(v, alle = []) {
  const f = [], t = [v.kop, v.onder, ...(v.gesprek || []).flat(), v.les].join(' ');
  for (const k of VELDEN) if (!v[k] || v[k].length === 0) f.push(`veld ontbreekt: ${k}`);
  if (f.length) return f;
  if (!/^[a-z0-9-]+$/.test(v.id) || alle.filter((x) => x.id === v.id).length > 1) f.push('id ongeldig of dubbel');
  if (Number.isNaN(Date.parse(v.datum))) f.push('datum ongeldig');
  if (FOUT.test(t)) f.push(`mag niet: ${t.match(FOUT)[0]}`);
  const n = praat(v).split(/\s+/).length;
  if (v.gesprek.length < 3 || v.gesprek.length > 6 || n < 110 || n > 300) f.push(`3 tot 6 stukjes, samen 110 tot 300 woorden (nu ${v.gesprek.length} en ${n})`);
  if (!praat(v).includes(v.citaat) || v.citaat.length > 110) f.push('citaat is een letterlijke zin uit het gesprek, hoogstens 110 tekens');
  if (!/\?$/.test(v.vraag || '')) f.push('vraag is een vraag aan de lezer');
  if (v.feit && !(v.feit.getal && v.feit.tekst && v.feit.bron?.[0] && /^https:\/\//.test(v.feit.bron[1]))) f.push('feit heeft een getal, een tekst en een bron met link nodig');
  if (!['gesprek', 'dagboek'].includes(v.vorm)) f.push('vorm is gesprek of dagboek');
  // Het portret hoort bij deze persoon: naam en leeftijd moeten letterlijk in de regel onder de kop staan
  const foto = PORTRETTEN.find((x) => x.id === v.foto);
  if (!foto) f.push(`foto bestaat niet: ${v.foto}`);
  else if (!(foto.persoon.match(/[A-ZÀ-Ý][\wà-ÿ-]+ \(\d+\)/g) || ['?']).every((n) => v.onder.includes(n))) f.push(`foto hoort bij ${foto.persoon}`);
  if (alle.some((x) => x.id !== v.id && x.foto === v.foto)) f.push(`foto al gebruikt: ${v.foto}`);
  if (!/^\/[a-z0-9/-]+\/$/.test(v.link[0])) f.push('link ongeldig');
  try {
    const m = maakVerhaal(v).maand;
    if (m.over < 0 || m.over > 600) f.push(`huishoudboekje klopt niet: er blijft ${m.over} over`);
  } catch (e) { f.push(e.message); }
  // Elk uitgeschreven bedrag staat in "vast": verzonnen, of met de pagina waar het staat
  for (const b of t.match(/€ [\d.]+\d/g) || []) if (!v.vast?.[b]) f.push(`bedrag zonder herkomst: ${b}`);
  return f;
}

/** Extra controles voor een nieuw verhaal: vergelijkt met de andere verhalen en met de gebouwde site. */
export function keurNieuw(v, alle = verhalen(), dist = new URL('../dist/', import.meta.url).pathname) {
  const f = [], rest = alle.filter((x) => x.id !== v.id), pagina = `${dist}${v.link[0].slice(1)}index.html`;
  for (const x of rest) if (overlap(praat(v), praat(x)) > 0.45) f.push(`lijkt te veel op ${x.id}`);
  if (rest.slice(0, 6).some((x) => x.link[0] === v.link[0])) f.push('over dit onderwerp ging het pas nog');
  if (!existsSync(pagina)) return [...f, `pagina bestaat niet: ${v.link[0]} (draai eerst npm run build:test)`];
  for (const [b, bron] of Object.entries(v.vast || {})) {
    if (bron === 'verzonnen') continue;
    const p = `${dist}${bron.slice(1)}index.html`;
    if (!existsSync(p) || !readFileSync(p, 'utf8').replace(/&nbsp;|\u00a0/g, ' ').includes(b)) f.push(`${b} staat niet op ${bron}`);
  }
  return f;
}

/** Portretten die klaarstaan voor een volgend verhaal, en portretten die nog gemaakt of gekozen moeten worden. */
export function voorraad(alle = RUW) {
  const lijst = JSON.parse(readFileSync(new URL('../data/portretten.json', import.meta.url), 'utf8')).opdrachten, vrij = lijst.filter((x) => !alle.some((v) => v.foto === x.id));
  return { klaar: vrij.filter((x) => PORTRETTEN.some((p) => p.id === x.id)), wacht: vrij.filter((x) => !PORTRETTEN.some((p) => p.id === x.id)) };
}

if (process.argv.includes('--voorraad')) {
  const { klaar, wacht } = voorraad();
  console.log(`Klaar voor een verhaal (${klaar.length}):`); for (const x of klaar) console.log(`- ${x.id}: ${x.persoon}. ${x.alt}`);
  console.log(`Nog te maken of te kiezen (${wacht.length}): ${wacht.map((x) => x.id).join(', ') || 'geen'}`);
} else if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const laatste = [...RUW].reverse().sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 2);
  let mis = 0;
  for (const v of RUW) for (const x of [...keurVerhaal(v, RUW), ...(laatste.includes(v) ? keurNieuw(v) : [])]) { mis++; console.log(`✗ ${v.id}: ${x}`); }
  console.log(mis ? `${mis} fout(en): niet plaatsen` : `✓ ${RUW.length} verhalen goed; nieuwste: ${laatste.map((v) => v.id).join(', ')}`);
  process.exitCode = mis ? 1 : 0;
}
