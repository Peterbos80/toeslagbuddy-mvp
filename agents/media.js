// Meer redacties vinden: de agent haalt elke maand kranten, omroepen en nieuwssites op uit Wikidata (open data,
// CC0) en zet ze in de database. Of een redactie zelf om nieuws vraagt, leest agents/post.js daarna op de website.
//   node agents/media.js      alleen kijken: hoeveel redacties, en van hoeveel weten we het gebied
import { readFileSync } from 'node:fs';
import { domein } from './kern.js';
import { j } from './opslag.js';
import { gemeenteIn } from '../src/calc/lokaal.js';

const NAMEN = Object.keys(JSON.parse(readFileSync(new URL('../data/lokaal.json', import.meta.url), 'utf8')).gemeenten);
// Per soort een eigen, lichte vraag: alles in één keer is te zwaar voor Wikidata
// Geen losse tv- en radiozenders: dat is vooral muziek en amusement. Om dezelfde reden telt een omroep in Hilversum niet mee.
export const SOORTEN = { omroep: 'Q15265344', krant: 'Q11032', nieuwssite: 'Q17232649' };
export const vraag = (soort) => `SELECT DISTINCT ?i ?iLabel ?site ?plaatsLabel ?gebiedLabel WHERE {
  hint:Query hint:optimizer "None".
  ?t wdt:P279* wd:${soort}. ?i wdt:P31 ?t. ?i wdt:P17 wd:Q55. ?i wdt:P856 ?site.
  FILTER NOT EXISTS { ?i wdt:P576 ?e } FILTER NOT EXISTS { ?i wdt:P2669 ?s }
  OPTIONAL { ?i wdt:P159 ?plaats } OPTIONAL { ?i wdt:P131 ?gebied }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "nl,en". } } LIMIT 2000`;
const GEEN_REDACTIE = /(^|\.)(facebook|youtube|instagram|twitter|x|linkedin|wikipedia|archive|google|blogspot|wordpress)\.(com|org|nl)$/;

/** Antwoord van Wikidata → [{ sleutel, naam, website, gebied }]. Zonder gebied weten we niet welk nieuws past. */
export function leesMedia(antwoord, namen = NAMEN) {
  const uit = new Map(), w = (r, k) => String(r[k]?.value || '').trim();
  for (const r of antwoord?.results?.bindings || []) {
    let url; try { url = new URL(w(r, 'site')); } catch { continue; }
    const website = `https://${url.hostname}/`, sleutel = domein(website), naam = w(r, 'iLabel');
    if (!sleutel || GEEN_REDACTIE.test(url.hostname) || naam.length < 2 || naam.length > 120 || /^Q\d+$/.test(naam)) continue;
    const g = [w(r, 'gebiedLabel'), w(r, 'plaatsLabel')].map((x) => namen.find((n) => n.toLowerCase() === x.replace(/^gemeente /i, '').toLowerCase())).find(Boolean) || gemeenteIn(namen, naam) || null;
    const oud = uit.get(sleutel) || { sleutel, naam, website, gebied: [] };
    if (g && !oud.gebied.includes(g)) oud.gebied.push(g);
    uit.set(sleutel, oud);
  }
  return [...uit.values()].filter((m) => m.gebied.length && m.gebied.length <= 60 && !m.gebied.includes('Hilversum') && !/^(npo|rtl|sbs|net5|veronica|kindernet|bnnvara)\b/i.test(m.naam));
}

/** Alle soorten na elkaar; lukt er één niet, dan gaan de andere gewoon door. Lukt er geen enkele, dan is het een storing. */
export async function haalMedia(web = fetch, meld = () => {}) {
  const rijen = []; let gelukt = 0;
  for (const [naam, soort] of Object.entries(SOORTEN)) {
    try {
      const r = await web(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(vraag(soort))}`, { headers: { accept: 'application/sparql-results+json', 'user-agent': 'toeslagbuddy-agents/1.0 (https://www.toeslagbuddy.nl/pers/)' }, signal: AbortSignal.timeout(65000) });
      if (!r.ok) throw new Error(`antwoord ${r.status}`);
      const b = (await r.json()).results.bindings; rijen.push(...b); gelukt++; meld(`${naam}: ${b.length} regels`);
    } catch (e) { meld(`${naam}: niet gelukt (${e.message})`); }
  }
  if (!gelukt) throw new Error('Wikidata is niet bereikbaar');
  return leesMedia({ results: { bindings: rijen } });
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
  const l = await haalMedia(fetch, (r) => console.log(`• ${r}`));
  console.log(`✓ Wikidata: ${l.length} redacties met een bekend gebied, bijvoorbeeld ${l.slice(0, 12).map((m) => `${m.naam} (${m.gebied[0]})`).join(', ')}`);
}
