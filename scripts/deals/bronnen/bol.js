// bol.com via de officiële Marketing Catalog API (gratis voor deelnemers aan
// het bol-partnerprogramma). bol.com wordt NOOIT gecrawld (zie winkels.json);
// dit is de enige manier waarop bol-prijzen in DealBuddy komen.
//
// Wat deze bron doet, per run (elk uur via verzamel.js):
//  1. Producten die al in de prijshistorie staan (met echte EAN) bij bol
//     nakijken: zo krijgt een product een extra winkel om mee te vergelijken.
//     Elke run een ander deel van de lijst, zodat alles binnen een dag rondgaat.
//  2. Eén of twee zoektermen (BOL_ZOEKTERMEN of de standaardlijst) om nieuwe
//     producten te vinden, ook elke run een andere.
// Links worden partnerlinks als BOL_SITE_ID is ingevuld (anders gewone links,
// dan verdien je niets maar zijn de prijzen er wel).
//
// Instellingen:
//   secrets.BOL_CLIENT_ID, secrets.BOL_CLIENT_SECRET  (API-sleutels uit het partnerdashboard)
//   vars.BOL_SITE_ID          (niet geheim: het site-ID uit het partnerprogramma)
//   vars.BOL_ZOEKTERMEN       (optioneel, komma's of regels)
//   vars.BOL_MAX_VERZOEKEN    (optioneel, standaard 40 per run)
//
//   node scripts/deals/bronnen/bol.js [--droog] [--zoek "airfryer"]
//   Altijd een proefdraai (--droog mag, verandert niets): toont wat de API
//   teruggeeft en schrijft nooit iets (verzamelen doet verzamel.js).
//
// Adressen: dezelfde als supabase/functions/deals-zoek (token via login.bol.com
// met client credentials, daarna api.bol.com/marketing/catalog/v1).
// Bewust NIET: opbrengsten of klikken opvragen of opslaan (de repo is openbaar).
// Geheimen nooit in de url, de logs of foutmeldingen.
import { dirname } from 'node:path';
import { gtin } from '../../../src/deals/aanbod.js';
import { leesHistorie } from '../opslag.js';

export const BOL = {
  token: 'https://login.bol.com/token?grant_type=client_credentials',
  api: 'https://api.bol.com/marketing/catalog/v1',
  partner: 'https://partner.bol.com/click/click',
};

// Producten die bij de doelgroep passen (dagelijkse spullen, geen luxe-gadgets
// als hoofdzaak). Elke run één of twee, zodat de API niet overvraagd wordt.
export const ZOEKTERMEN = [
  'eau de parfum', 'parfum heren', 'airfryer', 'stofzuiger', 'koffiezetapparaat',
  'waterkoker', 'koptelefoon', 'oordopjes bluetooth', 'powerbank', 'lego',
  'puzzel', 'babyfoon', 'luiers', 'tandenborstel elektrisch', 'scheerapparaat',
  'beddengoed', 'dekbed', 'fietsverlichting', 'fietsslot', 'sporttas',
];
// Nooit, net als bij de partneragents
const UITGESLOTEN = /casino|gokken|\bgok|lening|krediet|crypto|bitcoin|e-?sigaret|vape|erotiek|sexy|vuurwerk/i;

export const lijst = (w) =>
  String(w || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const getal = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};

export const isBolUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && (x.hostname === 'www.bol.com' || x.hostname === 'bol.com');
  } catch {
    return false;
  }
};

/**
 * Partnerlink van het bol-partnerprogramma om een bol-productlink heen.
 * Formaat zoals de 'Link maken'-knop van het partnerdashboard het maakt
 * (p=2, t=url, s=site-ID, f=TXL = tekstlink). Alleen voor https-links naar
 * bol.com en een numeriek site-ID; anders de gewone link.
 */
export function partnerLink(url, siteId, naam = '') {
  if (!isBolUrl(url)) return null;
  if (!/^\d{3,12}$/.test(String(siteId || ''))) return url;
  const q = new URLSearchParams({ p: '2', t: 'url', s: String(siteId), f: 'TXL', url, name: String(naam).slice(0, 80) });
  return `${BOL.partner}?${q}`;
}

// Eén zoekresultaat of productantwoord → ruw aanbod (verdedigend gelezen: de
// API zet het aanbod soms naast, soms in het product).
export function bolNaarAanbod(r, { nu, siteId } = {}) {
  const p = r?.product ?? r;
  if (!p || typeof p !== 'object') return null;
  const o = r?.offer ?? p.offer ?? p.bestOffer ?? p.offerData?.offers?.[0] ?? null;
  if (!o) return null;
  if (o.condition && !/^new$/i.test(String(o.condition))) return null; // geen tweedehands
  if (o.available === false || o.isAvailable === false) return null;
  const prijs = getal(o.price ?? o.sellingPrice ?? o.prijs);
  const titel = String(p.title ?? p.titel ?? '').trim();
  if (!prijs || !titel || UITGESLOTEN.test(titel)) return null;
  const ean = gtin(p.ean);
  const url = isBolUrl(p.url) ? p.url : isBolUrl(o.url) ? o.url : null;
  const verzend = o.deliveryCosts ?? o.shippingCosts ?? o.shippingCost;
  const afbeelding = [p.image?.url, p.images?.[0]?.url, p.mainImage?.url, typeof p.image === 'string' ? p.image : null].find((u) => /^https:\/\//.test(u || '')) || null;
  const categorie = p.categories?.[0]?.name ?? p.category?.name ?? p.categoryName ?? null;
  return {
    product: ean || undefined,
    ean: ean || undefined,
    titel,
    merk: [p.brand?.name, p.brand, p.specsTag].find((m) => typeof m === 'string' && m.trim()) || undefined,
    categorie: categorie || undefined,
    winkel: 'bol',
    prijs,
    vanPrijs: getal(o.strikethroughPrice ?? o.listPrice ?? o.oldPrice) ?? undefined,
    // Onbekend = null: DealBuddy toont dan 'verzending onbekend' i.p.v. te raden
    verzendkosten: verzend === undefined || verzend === null ? null : getal(verzend) ?? 0,
    valuta: 'EUR',
    url: url ? partnerLink(url, siteId, titel) : null,
    afbeelding,
    bron: 'bol',
    affiliate: !!(url && /^\d{3,12}$/.test(String(siteId || ''))),
    tijd: nu,
  };
}

export function parseBolZoek(json, opties = {}) {
  const rij = json?.results ?? json?.products ?? [];
  return (Array.isArray(rij) ? rij : []).map((r) => bolNaarAanbod(r, opties)).filter(Boolean);
}

// Echte EAN's uit de historie (geen demo, geen winkel-interne 2xxxxxxxxxxxx-codes)
export function bekendeEans(historie) {
  const uit = [];
  for (const r of historie?.producten?.values?.() || []) {
    if (r.demo) continue;
    const e = gtin(r.id);
    if (e && e.length === 13 && !e.startsWith('2')) uit.push(e);
  }
  return [...new Set(uit)].sort();
}

// Elke run een ander stuk van de lijst (op het uur), zodat alles rondgaat
export function deel(rij, aantal, nu) {
  if (!rij.length || aantal <= 0) return [];
  if (rij.length <= aantal) return [...rij];
  const uur = Math.floor(new Date(nu || Date.now()).getTime() / 3600000);
  const start = (uur * aantal) % rij.length;
  return Array.from({ length: aantal }, (_, i) => rij[(start + i) % rij.length]);
}

export function maakClient({ clientId, clientSecret, haal = globalThis.fetch, wacht = (ms) => new Promise((r) => setTimeout(r, ms)), pauze = 300 }) {
  let token = null;
  let tot = 0;
  const schoon = (t) => [clientId, clientSecret].reduce((s, g) => (g && String(g).length >= 4 ? s.split(String(g)).join('…') : s), String(t));
  async function zorgVoorToken() {
    if (token && tot > Date.now()) return token;
    const basis = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const r = await haal(BOL.token, { method: 'POST', headers: { Authorization: `Basic ${basis}`, Accept: 'application/json' } });
    if (!r.ok) throw new Error(`bol inloggen mislukt (HTTP ${r.status}). Kloppen BOL_CLIENT_ID en BOL_CLIENT_SECRET?`);
    const j = await r.json().catch(() => ({}));
    if (!j.access_token) throw new Error('bol inloggen: geen token ontvangen');
    token = j.access_token;
    tot = Date.now() + Math.max(60, Number(j.expires_in) || 300) * 1000 - 30000; // hergebruiken, niet per verzoek een nieuwe
    return token;
  }
  async function get(pad, params) {
    const t = await zorgVoorToken();
    const url = `${BOL.api}${pad}?${new URLSearchParams(params)}`;
    let r = await haal(url, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json', 'Accept-Language': 'nl' } });
    if (r.status === 401) {
      token = null; // verlopen: één keer opnieuw
      r = await haal(url, { headers: { Authorization: `Bearer ${await zorgVoorToken()}`, Accept: 'application/json', 'Accept-Language': 'nl' } });
    }
    if (r.status === 429) {
      const na = Number(r.headers?.get?.('retry-after')) || 0;
      throw Object.assign(new Error(`bol: te veel verzoeken${na ? ` (wacht ${na} s)` : ''}`), { stop: true });
    }
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(schoon(`bol ${pad.split('/')[1] || ''}: HTTP ${r.status}`));
    if (pauze) await wacht(pauze);
    return r.json();
  }
  return {
    zoek: (term, { pagina = 1, aantal = 24 } = {}) => get('/products/search', { 'search-term': term, 'country-code': 'NL', page: String(pagina), 'page-size': String(aantal), 'include-offer': 'true', 'include-image': 'true', 'include-categories': 'true' }),
    product: (ean) => get(`/products/${encodeURIComponent(ean)}`, { 'country-code': 'NL', 'include-offer': 'true', 'include-image': 'true', 'include-categories': 'true' }),
  };
}

// Kaart van de historie zoeken: verzamel.js geeft het pad van jsonld-winkels.json
// mee (die staat in dezelfde map als de historie).
function eansVoor(context) {
  if (Array.isArray(context.bekendeEans)) return context.bekendeEans;
  if (!context.jsonldPad) return [];
  try {
    return bekendeEans(leesHistorie(dirname(context.jsonldPad)));
  } catch {
    return [];
  }
}

export async function haalBol(context) {
  const env = context.env || {};
  const log = context.log || (() => {});
  const bol = maakClient({ clientId: env.BOL_CLIENT_ID, clientSecret: env.BOL_CLIENT_SECRET, haal: context.fetch || globalThis.fetch, wacht: context.wacht, pauze: context.pauze });
  const max = Math.max(1, Math.min(200, Number(env.BOL_MAX_VERZOEKEN) || 40));
  const opties = { nu: context.nu, siteId: env.BOL_SITE_ID };
  const termen = context.zoektermen || (lijst(env.BOL_ZOEKTERMEN).length ? lijst(env.BOL_ZOEKTERMEN) : ZOEKTERMEN);
  const zoekNu = deel(termen, Math.min(2, Math.max(1, Math.floor(max / 10))), context.nu);
  const eans = deel(eansVoor(context), Math.max(0, max - zoekNu.length), context.nu);
  const uit = [];
  let fouten = 0;
  const probeer = async (wat, taak) => {
    try {
      return await taak();
    } catch (e) {
      fouten++;
      log(`bol ${wat}: ${e.message}`);
      if (e.stop) throw e;
      return null;
    }
  };
  try {
    for (const term of zoekNu) {
      const j = await probeer(`zoeken '${term}'`, () => bol.zoek(term));
      if (j) uit.push(...parseBolZoek(j, opties));
    }
    for (const ean of eans) {
      const j = await probeer(`product ${ean}`, () => bol.product(ean));
      if (!j) continue;
      const a = bolNaarAanbod(j, opties);
      if (a) uit.push({ ...a, product: a.product || ean, ean: a.ean || ean });
    }
  } catch {
    /* 429: stoppen voor deze ronde, wat we hebben houden */
  }
  // Alles mislukt (bijv. verkeerde sleutels): als fout melden in status.json
  if (!uit.length && fouten && fouten >= zoekNu.length + eans.length) throw new Error('bol: geen enkel verzoek gelukt');
  return uit;
}

export const bron = {
  naam: 'bol',
  label: 'bol.com (partner-API)',
  soort: 'api',
  actief: (env) => !!(env.BOL_CLIENT_ID && env.BOL_CLIENT_SECRET),
  haal: haalBol,
};

async function main() {
  const env = process.env;
  if (!bron.actief(env)) {
    console.log('Geen BOL_CLIENT_ID/BOL_CLIENT_SECRET: niets gedaan.');
    return;
  }
  const i = process.argv.indexOf('--zoek');
  const term = i > 0 ? process.argv[i + 1] : null;
  const aanbod = await haalBol({ env, nu: Date.now(), log: console.log, zoektermen: term ? [term] : undefined, bekendeEans: term ? [] : undefined });
  console.log(`(droog) ${aanbod.length} aanbiedingen van bol; er wordt niets geschreven.`);
  for (const a of aanbod.slice(0, 10)) console.log(`  € ${a.prijs.toFixed(2)}  ${a.titel.slice(0, 70)}${a.affiliate ? '' : '  (geen partnerlink: BOL_SITE_ID ontbreekt)'}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await main();
  } catch (e) {
    const env = process.env;
    console.error(`✗ ${[env.BOL_CLIENT_ID, env.BOL_CLIENT_SECRET].reduce((s, g) => (g && g.length >= 4 ? s.split(g).join('…') : s), String(e?.message || e))}`);
    process.exit(1);
  }
}
