// Meer redacties vinden: de agent haalt elke maand kranten, omroepen en nieuwssites op uit Wikidata (open data,
// CC0) en zet ze in de database. Of een redactie zelf om nieuws vraagt, leest agents/post.js daarna op de website.
//   node agents/media.js      alleen kijken: hoeveel redacties, en van hoeveel weten we het gebied
import { readFileSync } from 'node:fs';
import { domein } from './kern.js';
import { j } from './opslag.js';
import { gemeenteIn } from '../src/calc/lokaal.js';

const NAMEN = Object.keys(JSON.parse(readFileSync(new URL('../data/lokaal.json', import.meta.url), 'utf8')).gemeenten);
// Omroep, krant, nieuwssite, tv-zender en radiozender, met alles wat daaronder valt, in Nederland en met een website
export const VRAAG = `SELECT DISTINCT ?i ?iLabel ?site ?plaatsLabel ?gebiedLabel ?bovenLabel WHERE {
  VALUES ?t { wd:Q15265344 wd:Q11032 wd:Q17232649 wd:Q1616075 wd:Q14350 wd:Q2305295 }
  ?i wdt:P17 wd:Q55; wdt:P856 ?site; wdt:P31/wdt:P279* ?t.
  FILTER NOT EXISTS { ?i wdt:P576 ?e } FILTER NOT EXISTS { ?i wdt:P2669 ?s }
  OPTIONAL { ?i wdt:P159 ?plaats. OPTIONAL { ?plaats wdt:P131 ?boven } } OPTIONAL { ?i wdt:P131 ?gebied }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "nl,en". } } LIMIT 3000`;
const GEEN_REDACTIE = /(^|\.)(facebook|youtube|instagram|twitter|x|linkedin|wikipedia|archive|google|blogspot|wordpress)\.(com|org|nl)$/;

/** Antwoord van Wikidata → [{ sleutel, naam, website, gebied }]. Zonder gebied weten we niet welk nieuws past. */
export function leesMedia(antwoord, namen = NAMEN) {
  const uit = new Map(), w = (r, k) => String(r[k]?.value || '').trim();
  for (const r of antwoord?.results?.bindings || []) {
    let url; try { url = new URL(w(r, 'site')); } catch { continue; }
    const website = `https://${url.hostname}/`, sleutel = domein(website), naam = w(r, 'iLabel');
    if (!sleutel || GEEN_REDACTIE.test(url.hostname) || naam.length < 2 || naam.length > 120 || /^Q\d+$/.test(naam)) continue;
    const g = [w(r, 'gebiedLabel'), w(r, 'plaatsLabel'), w(r, 'bovenLabel')].map((x) => namen.find((n) => n.toLowerCase() === x.replace(/^gemeente /i, '').toLowerCase())).find(Boolean) || gemeenteIn(namen, naam) || null;
    const oud = uit.get(sleutel) || { sleutel, naam, website, gebied: [] };
    if (g && !oud.gebied.includes(g)) oud.gebied.push(g);
    uit.set(sleutel, oud);
  }
  return [...uit.values()].filter((m) => m.gebied.length && m.gebied.length <= 60);
}

export async function haalMedia(web = fetch) {
  const r = await web(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(VRAAG)}`, { headers: { accept: 'application/sparql-results+json', 'user-agent': 'toeslagbuddy-agents/1.0 (https://www.toeslagbuddy.nl/pers/)' }, signal: AbortSignal.timeout(70000) });
  if (!r.ok) throw new Error(`Wikidata gaf ${r.status}`);
  return leesMedia(await r.json());
}

/** Eén keer per 30 dagen. Een storing bij Wikidata houdt de rest niet op. */
export async function aanvullen({ opslag, web = fetch, nu = new Date() }) {
  const vorige = await opslag.geheugen('media-bron');
  if (vorige?.op && nu - new Date(vorige.op) < 30 * 864e5) return null;
  let lijst; try { lijst = await haalMedia(web); } catch { return null; }
  if (lijst.length) await opslag.sql(`insert into agents.contacten (sleutel, naam, website, gebied) select sleutel, naam, website, array(select jsonb_array_elements_text(gebied)) from jsonb_to_recordset(${j(lijst)}) as x(sleutel text, naam text, website text, gebied jsonb)
    on conflict (sleutel) do update set gebied = coalesce(agents.contacten.gebied, excluded.gebied)`);
  await opslag.onthoud('media-bron', { op: nu.toISOString(), gevonden: lijst.length });
  return lijst.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const l = await haalMedia();
  console.log(`✓ Wikidata: ${l.length} redacties met een bekend gebied, bijvoorbeeld ${l.slice(0, 12).map((m) => `${m.naam} (${m.gebied[0]})`).join(', ')}`);
}
