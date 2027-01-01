// Bezoekcijfers voor de eigenaar, zonder dat ze in het openbare logboek leesbaar zijn.
//   LEES_SLEUTEL=<openbare RSA-sleutel, base64 (spki/der)> node agents/bezoek.js
// De uitkomst wordt versleuteld met die sleutel; alleen wie de geheime helft heeft
// (de werksessie die erom vroeg) kan hem openen. Zonder geldige sleutel: geen cijfers.
// Leest de eigen teller en, met WAT=bedrijf, totalen van de organisatie (agents/bedrijf.js). Nooit namen of personen.
import { readFileSync } from 'node:fs';
import { constants, createCipheriv, createDecipheriv, createPublicKey, privateDecrypt, publicEncrypt, randomBytes } from 'node:crypto';
import { maakApi } from '../scripts/supabase-installeren.js';
import { maakOpslag } from './opslag.js';
import { VRAAG_BEDRIJF } from './bedrijf.js';
import { VRAAG_RIJEN, dagen, gedragTekst, oordelen, reizen } from './gedrag.js';

const DAG = `(now() at time zone 'Europe/Amsterdam')::date`;
const som = (soort, waar) => `coalesce(sum(aantal) filter (where soort = '${soort}' and ${waar}), 0)::int`;
const top = (soort) => `(select coalesce(jsonb_agg(jsonb_build_array(naam, n) order by n desc, naam), '[]') from (select naam, sum(aantal)::int as n from agents.teller where soort = '${soort}' and dag = ${DAG} group by naam order by n desc, naam limit 8) x)`;
export const VRAAG = `select to_char(now() at time zone 'Europe/Amsterdam', 'YYYY-MM-DD HH24:MI') as op, min(dag)::text as sinds,
  jsonb_build_object('vandaag', ${som('bron', `dag = ${DAG}`)}, 'gisteren', ${som('bron', `dag = ${DAG} - 1`)}, 'week', ${som('bron', `dag > ${DAG} - 7`)}) as bezoeken,
  jsonb_build_object('vandaag', ${som('pagina', `dag = ${DAG}`)}, 'gisteren', ${som('pagina', `dag = ${DAG} - 1`)}, 'week', ${som('pagina', `dag > ${DAG} - 7`)}) as weergaven,
  -- Tekenen van echte mensen: verder lezen, een rekenhulp beginnen, een tweede pagina openen
  jsonb_build_object('verschillende_paginas', (select count(distinct naam)::int from agents.teller where soort = 'pagina' and dag = ${DAG}), 'gelezen', ${som('gebeurtenis', `naam = 'gelezen' and dag = ${DAG}`)},
    'rekenhulp_begonnen', ${som('gebeurtenis', `naam like 'start-%' and dag = ${DAG}`)}, 'gebeurtenissen', ${top('gebeurtenis')}, 'apparaten', ${top('apparaat')}) as signalen,
  -- Fouten in onze eigen code, per pagina: zo is te zien of het één bezoeker is of een kapotte pagina
  (select coalesce(jsonb_agg(jsonb_build_array(dag, pagina, n) order by dag desc, n desc, pagina), '[]') from (select dag::text as dag, pagina, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam = 'fout-script' and dag > ${DAG} - 3 group by 1, 2 order by 1 desc, 3 desc, 2 limit 30) f) as fouten,
  -- Welk bericht op Facebook of Pinterest leverde bezoek op?
  (select coalesce(jsonb_agg(jsonb_build_array(naam, n) order by n desc, naam), '[]') from (select substr(naam, 9) as naam, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam like 'bericht-%' and dag > ${DAG} - 28 group by 1 order by 2 desc, 1 limit 10) q) as per_post,
  ${top('pagina')} as paginas, ${top('bron')} as bronnen from agents.teller`;

/** Alles over gedrag in één keer: routes, oordelen en de drukste pagina's en daden van 28 dagen. */
async function gedrag(opslag) {
  const def = JSON.parse(readFileSync(new URL('../data/agents/reizen.json', import.meta.url), 'utf8')).reizen, rijen = await opslag.sql(VRAAG_RIJEN);
  const vandaag = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }), van = dagen(vandaag, -27), t = {};
  for (const r of rijen) if (r.dag >= van) { const k = `${r.soort === 'pagina' ? 'p' : r.soort === 'bron' ? 'b' : 'g'} ${r.naam}${r.soort === 'gebeurtenis' ? ` ${r.pagina}` : ''}`; t[k] = (t[k] || 0) + Number(r.aantal); }
  return { gedrag: { ...gedragTekst(def, rijen, vandaag), reizen28: reizen(def, rijen, van, vandaag), oordelen: oordelen(def, rijen, vandaag).map(({ reis, naar, k, n, doel, uitkomst, zeker, voor }) => ({ reis, naar, k, n, doel, uitkomst, zeker, voor })), top: Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 150) } };
}

const oaep = (key) => ({ key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' });

export function versleutel(gegevens, sleutel) {
  const publiek = createPublicKey({ key: Buffer.from(String(sleutel || ''), 'base64'), format: 'der', type: 'spki' });
  if (publiek.asymmetricKeyType !== 'rsa' || publiek.asymmetricKeyDetails.modulusLength < 2048) throw new Error('sleutel te zwak');
  const k = randomBytes(32), iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv);
  // Vaste lengte: anders verraadt de lengte van de tekst hoe groot de getallen zijn
  const tekst = Buffer.concat([c.update(JSON.stringify(gegevens).padEnd(16384), 'utf8'), c.final()]);
  return [publicEncrypt(oaep(publiek), k), iv, c.getAuthTag(), tekst].map((b) => b.toString('base64')).join('.');
}

export function ontsleutel(regel, geheim) {
  const [k, iv, tag, tekst] = regel.split('.').map((x) => Buffer.from(x, 'base64'));
  const d = createDecipheriv('aes-256-gcm', privateDecrypt(oaep(geheim), k), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(tekst), d.final()]).toString('utf8'));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    versleutel({}, process.env.LEES_SLEUTEL); // eerst de sleutel, dan pas de cijfers
  } catch { console.log('Geen geldige leessleutel: er worden geen cijfers getoond.'); process.exit(1); }
  const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
  const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
  console.log(`VERSLEUTELD ${versleutel({ ...(await opslag.sql(VRAAG))[0], ...(process.env.WAT === 'bedrijf' ? (await opslag.sql(VRAAG_BEDRIJF))[0] : process.env.WAT === 'gedrag' ? await gedrag(opslag) : {}) }, process.env.LEES_SLEUTEL)}`);
}
