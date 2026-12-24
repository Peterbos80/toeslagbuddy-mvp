// Haalt dagelijks nieuws over toeslagen en inkomen op uit officiële RSS-feeds
// en schrijft data/nieuws.json. Draait in GitHub Actions vóór elke build.
//   node scripts/nieuws.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { leesFeed, leesNieuwsSitemap, filter, samenvoegen, TREFWOORDEN, STRENG } from './rss.js';
import { themaVan } from '../src/calc/nieuwsthemas.js';

// Feeds van de Rijksoverheid per onderwerp. Een feed die niet (meer) werkt,
// wordt overgeslagen en in het logboek gemeld.
// [bron, url, filter] – filter: false (alles), true (trefwoorden), 'streng' of 'thema'
// (past bij een onderwerp uit src/calc/nieuwsthemas.js).
// Een feed die niet (meer) werkt, wordt overgeslagen en in het logboek gemeld.
// Let op: feeds.rijksoverheid.nl bestaat sinds de vernieuwing van Rijksoverheid.nl niet meer.
export const FEEDS = [
  ['Google Nieuws', 'https://news.google.com/rss/search?q=toeslagen+OR+zorgtoeslag+OR+huurtoeslag+OR+kinderopvangtoeslag+OR+%22kindgebonden+budget%22&hl=nl&gl=NL&ceid=NL:nl', 'streng'],
  // Energie, warmte, subsidies en gemeente: alleen berichten die bij een thema van de site passen
  ['Google Nieuws', 'https://news.google.com/rss/search?q=warmtenet+OR+stadsverwarming+OR+%22noodfonds+energie%22+OR+%22energierekening%22+OR+isolatiesubsidie+OR+ISDE+OR+%22thuis+laden%22+vergoeding&hl=nl&gl=NL&ceid=NL:nl', 'thema'],
  ['Google Nieuws', 'https://news.google.com/rss/search?q=%22bijzondere+bijstand%22+OR+inkomenstoeslag+OR+kwijtschelding+gemeente+OR+%22pensioen+omhoog%22+OR+%22hoger+pensioen%22&hl=nl&gl=NL&ceid=NL:nl', 'thema'],
  ['Rijksoverheid', 'https://www.rijksoverheid.nl/news/sitemap.xml', 'thema'],
  ['NOS', 'https://feeds.nos.nl/nosnieuwsbinnenland', 'streng'],
  ['NOS', 'https://feeds.nos.nl/nosnieuwseconomie', 'streng'],
  ['NU.nl', 'https://www.nu.nl/rss/Economie', 'streng'],
];

const BESTAND = join(import.meta.dirname, '../data/nieuws.json');

const kandidaten = [];
const GELD = /subsidie|tegemoetkoming|vergoeding|compensatie|uitkering|huishoudens|lage inkomens|steunfonds|energiekosten|eigen bijdrage|\bkorting\b/i;

async function haal([bron, url, filteren]) {
  let res;
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(20000),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ToeslagBuddy-nieuws/1.0; +https://www.toeslagbuddy.nl)', Accept: 'application/rss+xml, application/xml, text/xml, */*' },
    });
  } catch (e) {
    // Toon de echte oorzaak (DNS, TLS, verbinding geweigerd) in het logboek
    throw new Error(`${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const items = url.endsWith('sitemap.xml') ? leesNieuwsSitemap(xml, bron) : leesFeed(xml, bron);
  if (!filteren) return items;
  // De titel moet passen; een los woord in de samenvatting is niet genoeg
  if (filteren === 'thema') {
    // Gaat het over geld voor huishoudens, maar past er geen thema bij? Dan is
    // het een gat op de site: naar de behoeftescanner, niet op de nieuwspagina.
    kandidaten.push(...items.filter((i) => !themaVan({ titel: i.titel }) && GELD.test(i.titel)));
    return items.filter((i) => themaVan({ titel: i.titel }));
  }
  return filter(items, filteren === 'streng' ? STRENG : TREFWOORDEN);
}

const oud = existsSync(BESTAND) ? JSON.parse(readFileSync(BESTAND, 'utf8')).items || [] : [];
const resultaten = await Promise.allSettled(FEEDS.map(haal));
let nieuw = [];
resultaten.forEach((r, i) => {
  if (r.status === 'fulfilled') {
    console.log(`✓ ${FEEDS[i][1]} – ${r.value.length} berichten`);
    nieuw = nieuw.concat(r.value);
  } else {
    console.warn(`✗ ${FEEDS[i][1]} – ${r.reason.message}`);
  }
});

if (!resultaten.some((r) => r.status === 'fulfilled')) {
  console.warn('Geen enkele feed bereikbaar; het bestaande nieuws blijft staan.');
  process.exit(0);
}

const items = samenvoegen(nieuw, oud);
writeFileSync(BESTAND, JSON.stringify({ bijgewerkt: new Date().toISOString(), items, kandidaten: samenvoegen(kandidaten, [], 25) }, null, 2) + '\n');
console.log(`✓ ${items.length} nieuwsberichten opgeslagen`);
