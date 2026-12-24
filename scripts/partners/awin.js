// Partneragent voor Awin: kiest uit de programma's waar de site al bij is
// aangesloten de best passende per partnerblok (zorgverzekering, energie,
// internet, kinderopvang, boekhouden, aangifte), maakt er via de Link
// Builder-API een trackinglink voor en zet die in data/partners/awin.json.
// De site gebruikt die links in de partnerblokken (een link die je zelf in
// site.config.js zet, gaat altijd voor). Zelfde keuzeregels als de
// TradeTracker-agent (scripts/partners/tradetracker.js).
//
// Let op: Awin kent (anders dan TradeTracker en Daisycon) geen API om je
// voor een programma AAN TE MELDEN. De agent zet passende programma's waar je
// nog niet bij zit in de log ('vraag deelname aan bij …'); aanmelden doe je
// met één klik in ui.awin.com. Daarna gaat de rest vanzelf.
//
// Officiële publisher-API (https://api.awin.com, Bearer-token):
//   GET  /accounts?type=publisher
//   GET  /publishers/{id}/programmes?relationship=joined|notjoined&countryCode=NL
//   GET  /publishers/{id}/programmedetails?advertiserId=…&relationship=joined
//   POST /publishers/{id}/linkbuilder/generate
// Productfeeds (optioneel): https://productdata.awin.com/datafeed/list/apikey/{sleutel}
// (komma's in de kolomlijst als %2C: AWIN_FEED_URLS splitst op komma's)
//
// Instellingen:
//   secrets.AWIN_API_TOKEN      (ui.awin.com/awin-api → token; geheim)
//   vars.AWIN_PUBLISHER_ID      (optioneel; anders het eerste publisher-account)
//   secrets.AWIN_FEED_SLEUTEL   (optioneel; Toolbox → Create-a-Feed → API-sleutel, voor --feeds)
//
//   node scripts/partners/awin.js [--droog] [--feeds]
//   --droog  alleen tonen wat het zou doen (geen links schrijven)
//   --feeds  de download-url's van productfeeds van aangesloten adverteerders
//            afdrukken (voor DealBuddy, AWIN_FEED_URLS), één per regel
//
// Bewust NIET: opbrengsten of transacties opvragen of opslaan (de repository
// is openbaar). Geheimen komen nooit in logs of foutmeldingen.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ONDERWERPEN, UITGESLOTEN, veiligeLink } from './tradetracker.js';
import { parseCsv } from '../deals/csv.js';

export { ONDERWERPEN, UITGESLOTEN };
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const UIT = join(ROOT, 'data/partners/awin.json');
export const AWIN = { api: 'https://api.awin.com', feeds: 'https://productdata.awin.com/datafeed' };
const MAX_DETAILS = 12; // details opvragen kost een verzoek per programma (limiet ± 20 per minuut)
const MAX_FEEDS = 25;
// Kolommen die scripts/deals/bronnen/awin.js leest
export const FEED_KOLOMMEN = ['aw_deep_link', 'product_name', 'merchant_name', 'search_price', 'store_price', 'rrp_price', 'delivery_cost', 'currency', 'ean', 'product_GTIN', 'brand_name', 'category_name', 'merchant_category', 'aw_image_url', 'merchant_image_url', 'merchant_deep_link', 'in_stock'];

export function schoon(tekst, geheimen = []) {
  let t = String(tekst ?? '');
  for (const g of geheimen) if (g && String(g).length >= 4) t = t.split(String(g)).join('…');
  return t.replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '…');
}

export function maakClient({ token, haal = globalThis.fetch, wacht = (ms) => new Promise((r) => setTimeout(r, ms)), pauze = 3100 }) {
  let eerste = true;
  async function roep(methode, pad, { query, body } = {}) {
    if (!eerste && pauze) await wacht(pauze); // Awin staat ± 20 verzoeken per minuut toe
    eerste = false;
    const url = `${AWIN.api}${pad}${query ? `?${new URLSearchParams(query)}` : ''}`;
    const r = await haal(url, {
      method: methode,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const tekst = await r.text();
    if (!r.ok) {
      const uitleg = r.status === 401 || r.status === 403 ? ' (klopt AWIN_API_TOKEN?)' : r.status === 429 ? ' (te veel verzoeken)' : '';
      throw new Error(schoon(`Awin ${pad.replace(/\/publishers\/\d+/, '/publishers/…')}: HTTP ${r.status}${uitleg}`, [token]));
    }
    try {
      return tekst ? JSON.parse(tekst) : null;
    } catch {
      throw new Error(`Awin ${pad}: geen geldige JSON`);
    }
  }
  return {
    accounts: () => roep('GET', '/accounts', { query: { type: 'publisher' } }),
    programmas: (pid, relatie) => roep('GET', `/publishers/${pid}/programmes`, { query: { relationship: relatie, countryCode: 'NL' } }),
    details: (pid, advertiserId) => roep('GET', `/publishers/${pid}/programmedetails`, { query: { advertiserId: String(advertiserId), relationship: 'joined' } }),
    link: (pid, advertiserId) => roep('POST', `/publishers/${pid}/linkbuilder/generate`, { body: { advertiserId: Number(advertiserId), shorten: false } }),
  };
}

// ── Keuze ──
const tekstVan = (p) => [p.name, p.displayUrl, p.description, p.primarySector, ...(p.validDomains || []).map((d) => d?.domain || d)].filter((x) => typeof x === 'string').join(' ');

// Vaste vergoeding telt het zwaarst; een percentage telt als € 1 per procent (zoals bij TradeTracker)
export function vergoeding(details) {
  let hoogste = 0;
  for (const c of details?.commissionRange || []) {
    const v = Number(c?.max ?? c?.min) || 0;
    hoogste = Math.max(hoogste, v);
  }
  return hoogste;
}

export function kies(programmas, onderwerp) {
  const o = ONDERWERPEN[onderwerp];
  return (programmas || []).filter((p) => p && p.id && o.past.test(tekstVan(p)) && !o.niet?.test(tekstVan(p)) && !UITGESLOTEN.test(tekstVan(p)) && (!p.status || /active|live/i.test(p.status)));
}

/** Per onderwerp het aangesloten programma met de hoogste vergoeding, en tips om aan te melden. */
export function plan(aangesloten, nietAangesloten = [], vergoedingen = {}) {
  const keuze = {};
  const tips = [];
  for (const onderwerp of Object.keys(ONDERWERPEN)) {
    const lijst = kies(aangesloten, onderwerp).sort((a, b) => (vergoedingen[b.id] || 0) - (vergoedingen[a.id] || 0) || String(a.name).localeCompare(String(b.name)));
    if (lijst.length) keuze[onderwerp] = lijst[0];
    else for (const p of kies(nietAangesloten, onderwerp).slice(0, 2)) if (!tips.some((t) => t.id === p.id)) tips.push({ id: p.id, naam: p.name, onderwerp });
  }
  return { keuze, tips };
}

// Alleen https-trackinglinks van Awin zelf (awin1.com / tidd.ly); http wordt https
export function veiligeAwinLink(u) {
  const s = String(u || '').replace(/^http:\/\/(www\.)?awin1\.com\//i, 'https://www.awin1.com/');
  if (!veiligeLink(s)) return null;
  try {
    const h = new URL(s).hostname.toLowerCase();
    return h === 'www.awin1.com' || h === 'awin1.com' || h === 'tidd.ly' ? s : null;
  } catch {
    return null;
  }
}

// Standaard Awin-trackinglink als terugval (zelfde vorm als de Link Builder geeft)
export const standaardLink = (advertiserId, publisherId) => (/^\d+$/.test(String(advertiserId)) && /^\d+$/.test(String(publisherId)) ? `https://www.awin1.com/cread.php?awinmid=${advertiserId}&awinaffid=${publisherId}` : null);

// ── Productfeeds ──
export function feedUrls(csv, sleutel) {
  const rijen = parseCsv(csv);
  const uit = [];
  for (const r of rijen) {
    const fid = r['feed id'];
    const status = (r['membership status'] || '').toLowerCase();
    if (!/^\d+$/.test(fid || '') || !/^(active|joined)$/.test(status)) continue;
    if (UITGESLOTEN.test(`${r['advertiser name'] || ''} ${r['feed name'] || ''} ${r.vertical || ''}`)) continue;
    if (r['primary region'] && !/^(nl|netherlands|nederland)$/i.test(r['primary region'].trim())) continue;
    const naam = String(r['advertiser name'] || '').replace(/[=,\n]/g, ' ').trim().slice(0, 60);
    const url = `${AWIN.feeds}/download/apikey/${encodeURIComponent(sleutel)}/language/nl/fid/${fid}/columns/${FEED_KOLOMMEN.join('%2C')}/format/csv/delimiter/%2C/`;
    uit.push(naam ? `${naam}=${url}` : url);
    if (uit.length >= MAX_FEEDS) break;
  }
  return uit;
}

export async function voerUit({ argv = process.argv.slice(2), env = process.env, haal = globalThis.fetch, uit = UIT, log = console.log, vandaag = new Date(), wacht, pauze } = {}) {
  const droog = argv.includes('--droog');
  const alleenFeeds = argv.includes('--feeds');

  if (alleenFeeds) {
    const sleutel = env.AWIN_FEED_SLEUTEL;
    if (!sleutel) return { feeds: [] };
    const r = await haal(`${AWIN.feeds}/list/apikey/${encodeURIComponent(sleutel)}`, { headers: { Accept: 'text/csv' } });
    if (!r.ok) throw new Error(`Awin-feedlijst: HTTP ${r.status}`);
    const feeds = feedUrls(await r.text(), sleutel);
    for (const f of feeds) log(f);
    return { feeds };
  }

  const token = env.AWIN_API_TOKEN;
  if (!token) {
    log('Geen AWIN_API_TOKEN: niets gedaan.');
    return { gedaan: false };
  }
  const aw = maakClient({ token, haal, wacht, pauze });
  let pid = String(env.AWIN_PUBLISHER_ID || '').trim();
  if (!pid) {
    const acc = await aw.accounts();
    pid = String((acc?.accounts || []).find((a) => /publisher/i.test(a.accountType || 'publisher'))?.accountId || '');
  }
  if (!/^\d+$/.test(pid)) throw new Error('Geen publisher-account gevonden bij Awin. Is je aanmelding als publisher al goedgekeurd?');

  const aangesloten = (await aw.programmas(pid, 'joined')) || [];
  const niet = await aw.programmas(pid, 'notjoined').catch(() => []);
  log(`${aangesloten.length} aangesloten programma's bekeken`);

  // Vergoeding alleen opvragen voor programma's die ergens bij passen
  const passend = [...new Map(Object.keys(ONDERWERPEN).flatMap((o) => kies(aangesloten, o)).map((p) => [p.id, p])).values()].slice(0, MAX_DETAILS);
  const vergoedingen = {};
  for (const p of passend) {
    try {
      vergoedingen[p.id] = vergoeding(await aw.details(pid, p.id));
    } catch (e) {
      log(`✗ details ${p.name}: ${e.message}`);
    }
  }
  const p = plan(aangesloten, niet || [], vergoedingen);
  for (const t of p.tips) log(`Tip: vraag deelname aan bij ${t.naam} [${t.onderwerp}] via https://ui.awin.com/merchant-profile/${t.id}`);

  const links = {};
  for (const [onderwerp, prog] of Object.entries(p.keuze)) {
    let url = null;
    try {
      const r = await aw.link(pid, prog.id);
      url = veiligeAwinLink(r?.url);
    } catch (e) {
      log(`✗ link ${prog.name}: ${e.message}`);
    }
    url ||= veiligeAwinLink(prog.clickThroughUrl) || standaardLink(prog.id, pid);
    if (!url) continue;
    links[onderwerp] = { url, campagne: String(prog.name || '').slice(0, 80), id: Number(prog.id) };
    log(`→ ${onderwerp}: ${links[onderwerp].campagne}`);
  }
  if (droog) {
    log('(droog) niets geschreven');
    return { gedaan: false, plan: p, links };
  }
  const oud = existsSync(uit) ? JSON.parse(readFileSync(uit, 'utf8')) : {};
  if (JSON.stringify(oud.links || {}) === JSON.stringify(links)) {
    log('Links ongewijzigd.');
    return { gedaan: false, plan: p, links };
  }
  mkdirSync(dirname(uit), { recursive: true });
  writeFileSync(uit, JSON.stringify({ bijgewerkt: vandaag.toISOString().slice(0, 10), links }, null, 1) + '\n');
  log('✓ data/partners/awin.json bijgewerkt');
  return { gedaan: true, plan: p, links };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await voerUit();
  } catch (e) {
    const env = process.env;
    console.error(`✗ ${schoon(e?.message || e, [env.AWIN_API_TOKEN, env.AWIN_FEED_SLEUTEL])}`);
    process.exit(1);
  }
}
