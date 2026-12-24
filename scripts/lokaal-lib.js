// Lezen en opschonen van de officiële regelingenbank (CVDR). Zie scripts/lokaal.js.
import { readFileSync } from 'node:fs';
import { LOKALE_THEMAS } from '../src/calc/lokaal.js';
import { ontsnap } from './rss.js';

const veld = (b, n) => ontsnap(b.match(new RegExp(`<${n}(?:\\s[^>]*)?>([^<]*)</${n}>`))?.[1] || '').replace(/\s+/g, ' ').trim();

export function leesRecords(xml) {
  return (String(xml).match(/<recordData>[\s\S]*?<\/recordData>/g) || []).map((b) => ({
    id: b.match(/<dcterms:identifier>CVDR(\d+)_/)?.[1] || '',
    titel: veld(b, 'dcterms:title'),
    gemeente: b.match(/<dcterms:creator scheme="overheid:Gemeente">([^<]*)</) ? veld(b, 'dcterms:creator').replace(/\s*\([A-Z][a-z]{1,3}\)$/, '') : '',
    sinds: veld(b, 'overheidrg:inwerkingtredingDatum').slice(0, 10),
    tot: veld(b, 'overheidrg:uitwerkingtredingDatum').slice(0, 10),
  }));
}

// Interne stukken waar een inwoner niets aan heeft
const INTERN = /mandaat|delegatie|volmacht|aanwijzing|commissie|instellingsbesluit|archief|bedrijv|onderneme|bedrijfs|sportvereniging|maatschappelijk vastgoed|intrekking|ingetrokken|verhuurder|corporatie|privacy|nadere regels? subsidie (instelling|organisatie)|oekra|terug-? ?en invordering|bestuurlijke boete|handhaving|canon|erfpacht|leges|precario|beslistermijn|termijn tot het verlenen|begraaf|parkeer|agrari|landbouw|sportaccommodat|winkel|horeca|standplaats/i;
// Alleen gemeenten die nu bestaan (CBS); opgeheven gemeenten staan soms nog in de bank
const BESTAAT = new Set(JSON.parse(readFileSync(new URL('../data/postcodes.json', import.meta.url), 'utf8')).namen);
const MAX = 3;

// 'Besluit van het college van burgemeester en wethouders van de gemeente X
// houdende regels omtrent bijzondere bijstand' → 'Bijzondere bijstand'
export function korteTitel(t) {
  let k = t.replace(/^.*?\b(?:houdende|tot)\s+(?:de\s+)?(?:regels|vaststelling|bepalingen)\s+(?:omtrent|over|van|inzake|met betrekking tot)\s+(?:de\s+|het\s+)?/i, '');
  const haakjes = t.match(/\(([^()]{12,110})\)\s*$/); // de citeertitel staat vaak tussen haakjes
  if (haakjes && t.length > 110) k = haakjes[1];
  k = k.replace(/\s+/g, ' ').trim();
  k = k[0].toUpperCase() + k.slice(1);
  return k.length > 120 ? `${k.slice(0, 117).replace(/\s+\S*$/, '')}…` : k;
}

/** { thema: records } → { gemeente: { thema: [[titel, cvdr-nummer, sinds]] } } */
export function verwerk(per, vandaag) {
  const uit = {};
  for (const [thema, records] of Object.entries(per)) {
    const gezien = new Map();
    for (const r of records) {
      if (!r.id || !r.gemeente || !r.titel) continue;
      if (!LOKALE_THEMAS[thema].titel.test(r.titel) || INTERN.test(r.titel)) continue;
      if (r.tot && r.tot <= vandaag) continue;
      if (!BESTAAT.has(r.gemeente)) continue;
      // De energietoeslag van eerdere jaren kun je niet meer aanvragen
      if (/energietoeslag/i.test(r.titel) && !new RegExp(vandaag.slice(0, 4)).test(r.titel)) continue;
      const g = (gezien.get(r.gemeente) || gezien.set(r.gemeente, new Map()).get(r.gemeente));
      const oud = g.get(r.id);
      if (!oud || oud.sinds < r.sinds) g.set(r.id, r);
    }
    for (const [naam, m] of gezien) {
      const lijst = [...m.values()].sort((a, b) => b.sinds.localeCompare(a.sinds));
      const titels = new Set();
      const kort = [];
      for (const r of lijst) {
        const titel = korteTitel(r.titel);
        const sleutel = titel.toLowerCase().replace(/\d{4}|[^a-z]/g, '');
        if (titels.has(sleutel)) continue;
        titels.add(sleutel);
        kort.push([titel, r.id, r.sinds]);
        if (kort.length >= MAX) break;
      }
      (uit[naam] ||= {})[thema] = kort;
    }
  }
  return Object.fromEntries(Object.entries(uit).sort((a, b) => a[0].replace(/^'s-/, '').localeCompare(b[0].replace(/^'s-/, ''), 'nl')));
}

/** Vangnet: een halve oogst mag een goed bestand nooit overschrijven. */
export function controleer(nieuw, oud) {
  const n = Object.keys(nieuw.gemeenten).length;
  if (n < 320 || n > 350) return `onwaarschijnlijk aantal gemeenten (${n})`;
  const tel = (d) => Object.values(d.gemeenten).reduce((s, g) => s + Object.values(g).reduce((x, l) => x + l.length, 0), 0);
  if (oud && tel(nieuw) < tel(oud) * 0.7) return `veel minder regels dan vorige keer (${tel(nieuw)} tegen ${tel(oud)})`;
  return null;
}
