// Partneragent voor Daisycon: zoekt passende programma's, meldt de site
// (de 'media') daarvoor aan, en zet de links van goedgekeurde programma's in
// data/partners/daisycon.json. De site gebruikt die links in de partnerblokken
// (een link die je zelf in site.config.js zet, gaat altijd voor).
// Zelfde keuzeregels als de TradeTracker-agent (scripts/partners/tradetracker.js).
//
// Inloggen gaat met OAuth 2 + PKCE (zo werkt de Daisycon-API; er is geen
// variant zonder browser). Eén keer koppelen via de workflow 'Daisycon koppelen'
// (.github/workflows/daisycon-koppelen.yml). Daarna draait alles vanzelf.
//
// Daisycon geeft bij elke verversing een NIEUWE refresh token (de oude werkt
// dan niet meer; geldig 30 dagen). GitHub Actions kan zelf geen secrets
// bijwerken, dus bewaren we de refresh token VERSLEUTELD (AES-256-GCM) in
// data/partners/daisycon.token.enc en vervangen we hem na elke run.
// Zonder DAISYCON_SLEUTEL is dat bestand onleesbaar.
//
// Instellingen:
//   vars.DAISYCON_CLIENT_ID        (repo-variabele; een client-id is niet geheim)
//   secrets.DAISYCON_SLEUTEL       (zelfgekozen lang wachtwoord, min. 16 tekens)
//   secrets.DAISYCON_CLIENT_SECRET (optioneel: alleen als Daisycon er een gaf)
//   DAISYCON_PUBLISHER_ID, DAISYCON_MEDIA_ID (optioneel; anders automatisch)
//
//   node scripts/partners/daisycon.js [--droog] [--feeds]
//   node scripts/partners/daisycon.js --koppel-start     (stap 1: link maken)
//   DAISYCON_CODE=… node scripts/partners/daisycon.js --koppel-af   (stap 2)
//   --droog  alleen tonen wat het zou doen (niets aanmelden, geen links schrijven;
//            de nieuwe refresh token wordt wél bewaard, anders is de koppeling weg)
//   --feeds  de url's van productfeeds van goedgekeurde programma's afdrukken
//            (voor DealBuddy), één per regel. Leest alleen het versleutelde
//            bestand en ververst GEEN token (dus geen botsing met de dagelijkse run).
//
// Inkomsten: alleen een dagtotaal (commissie en aantal) gaat naar de privé-database van de
// agents (schema agents, zie docs/agents.md). Nooit bedragen of aantallen in logs of bestanden:
// de repository is openbaar. IP-adressen, leeftijd en andere klantgegevens uit de transacties
// gebruiken we niet. Geheimen komen nooit in logs of foutmeldingen.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, createHash, createCipheriv, createDecipheriv, scryptSync } from 'node:crypto';
import { ONDERWERPEN, UITGESLOTEN, UITGESLOTEN_TEKST, MAX_PER_ONDERWERP, MAX_AANMELDINGEN_PER_RUN, VERGELIJKER, maakLink, overzicht, veiligeLink } from './tradetracker.js';

export { ONDERWERPEN, UITGESLOTEN, veiligeLink };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const MAP = join(ROOT, 'data/partners');
const MAX_FEED_PROGRAMMAS = 25;

// ── Adressen van Daisycon ──
// Bron: officiële OAuth-client van Daisycon (npm @daisycon/oauth-cli-client, config.js)
// en de voorbeelden in github.com/DaisyconBV/oauth-examples.
export const DAISYCON = {
  autoriseer: 'https://login.daisycon.com/oauth/authorize',
  token: 'https://login.daisycon.com/oauth/access-token',
  // Daisycon toont na inloggen de code op deze pagina (bedoeld voor 'CLI'-gebruik).
  // Deze redirect-URI moet je bij het aanmaken van de OAuth-app opgeven.
  terug: 'https://login.daisycon.com/oauth/cli',
  // REST-API; bron: officiële Swagger-export (services.daisycon.com/docs/api/?resources=publishers)
  api: 'https://services.daisycon.com',
};

// ── Paden in de REST-API ──
// Bron: officiële Swagger-export (2016, via apis.guru / npm @datafire/daisycon) en
// de actief onderhouden client github.com/fredzj/cpa_network_daisycon (2026).
// ⚠ ONZEKER (niet live te controleren vanuit de ontwikkelomgeving): 'commissies',
// 'categorieen' en 'feedsV1' komen alleen uit oudere bronnen. De agent werkt ook
// als die mislukken (dan zonder vergoeding/categorie of zonder feeds).
// Klopt een pad niet meer? Pas het hier aan; de rest van het script hoeft niet mee.
export const PADEN = {
  publishers: () => '/publishers',
  media: (pub) => `/publishers/${pub}/media`,
  programmas: (pub) => `/publishers/${pub}/programs`,
  abonnementen: (pub, media) => `/publishers/${pub}/media/${media}/subscriptions`,
  aanmelden: (pub, programma, media) => `/publishers/${pub}/programs/${programma}/subscriptions/${media}`,
  commissies: (pub, media) => `/publishers/${pub}/media/${media}/commissions`,
  categorieen: () => '/categories',
  // Swagger: start en end verplicht; status zit per onderdeel (open, approved, disapproved)
  transacties: (pub) => `/publishers/${pub}/transactions`,
  feeds: (pub) => `/publishers/${pub}/productfeeds.v2/program`,
  feedsV1: (pub) => `/publishers/${pub}/productfeeds`,
};

// ── Bestanden (alleen versleuteld; .enc zodat src/site/partners.js ze negeert) ──
export const bestanden = (map = MAP) => ({
  uit: join(map, 'daisycon.json'),
  staat: join(map, 'daisycon.token.enc'),
  koppel: join(map, 'daisycon.koppel.enc'),
});

// ── PKCE (RFC 7636, methode S256) ──
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const maakVerifier = () => b64url(randomBytes(48)); // 64 tekens, binnen 43–128
export const maakChallenge = (verifier) => b64url(createHash('sha256').update(String(verifier), 'ascii').digest());
export function autorisatieUrl({ clientId, challenge, terug = DAISYCON.terug }) {
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: terug, code_challenge: challenge, code_challenge_method: 'S256' });
  return `${DAISYCON.autoriseer}?${q}`;
}
// Voor in het GitHub-log: de client-id is openbaar (staat in elke inloglink), maar als
// hij als secret is opgeslagen vervangt GitHub hem door ***. Elk teken procent-coderen
// geeft dezelfde link voor de browser, zonder dat GitHub hem wegstreept.
export function zichtbareUrl(url, clientId) {
  if (!clientId) return url;
  const gecodeerd = [...Buffer.from(String(clientId), 'utf8')].map((b) => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
  return url.replace(`client_id=${encodeURIComponent(clientId)}`, `client_id=${gecodeerd}`);
}

// ── Versleuteling (AES-256-GCM, sleutel via scrypt uit DAISYCON_SLEUTEL) ──
// 'doel' gaat mee als extra controle (AAD): een koppelbestand kan nooit als tokenbestand gelezen worden.
const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
function controleerSleutel(sleutel) {
  if (typeof sleutel !== 'string' || sleutel.length < 16) throw new Error('DAISYCON_SLEUTEL ontbreekt of is te kort (minimaal 16 tekens).');
}
export function versleutel(gegevens, sleutel, doel) {
  controleerSleutel(sleutel);
  const zout = randomBytes(16);
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', scryptSync(sleutel, zout, 32, SCRYPT), iv);
  c.setAAD(Buffer.from(`toeslagbuddy-daisycon-${doel}-v1`));
  const data = Buffer.concat([c.update(JSON.stringify(gegevens), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, doel, zout: zout.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') }) + '\n';
}
export function ontsleutel(tekst, sleutel, doel) {
  controleerSleutel(sleutel);
  try {
    const o = JSON.parse(tekst);
    if (o.v !== 1 || o.doel !== doel) throw new Error('soort');
    const d = createDecipheriv('aes-256-gcm', scryptSync(sleutel, Buffer.from(o.zout, 'base64'), 32, SCRYPT), Buffer.from(o.iv, 'base64'));
    d.setAAD(Buffer.from(`toeslagbuddy-daisycon-${doel}-v1`));
    d.setAuthTag(Buffer.from(o.tag, 'base64'));
    return JSON.parse(Buffer.concat([d.update(Buffer.from(o.data, 'base64')), d.final()]).toString('utf8'));
  } catch {
    throw new Error(`Kan ${doel === 'token' ? 'data/partners/daisycon.token.enc' : 'het koppelbestand'} niet lezen. Klopt DAISYCON_SLEUTEL nog? Zo nee: koppel Daisycon opnieuw.`);
  }
}

// ── Geheimen nooit in meldingen ──
const IP = /\b\d{1,3}(?:\.\d{1,3}){3}\b|\b(?:[0-9a-f]{1,4}:){4,7}[0-9a-f]{1,4}\b/gi;
export function schoon(tekst, geheimen = []) {
  let t = String(tekst ?? '');
  for (const g of geheimen) if (g && String(g).length >= 4) t = t.split(String(g)).join('…');
  return t.replace(IP, '…');
}

// ── Client ──
export function maakClient({ clientId, clientSecret = '', terug = DAISYCON.terug, haal = fetch, wacht = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const geheimen = new Set([clientSecret].filter(Boolean));
  let toegang = '';
  const fout = (tekst) => new Error(schoon(tekst, [...geheimen]));

  // Token-endpoint: form-urlencoded, zoals de officiële PHP- en PowerShell-voorbeelden
  async function tokenVraag(velden) {
    for (const v of [velden.code, velden.code_verifier, velden.refresh_token]) if (v) geheimen.add(v);
    const body = new URLSearchParams({ ...velden, client_id: clientId, redirect_uri: terug, ...(clientSecret ? { client_secret: clientSecret } : {}) });
    let r;
    try {
      r = await haal(DAISYCON.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: body.toString() });
    } catch (e) {
      throw fout(`Daisycon-login niet bereikbaar: ${e?.message || e}`);
    }
    const tekst = await r.text();
    let j = {};
    try { j = JSON.parse(tekst); } catch { /* geen json */ }
    if (!r.ok || !j.access_token) {
      const soort = j.error || `HTTP ${r.status}`;
      if (soort === 'invalid_grant') throw fout(velden.grant_type === 'refresh_token'
        ? 'Daisycon-koppeling verlopen of al gebruikt (invalid_grant). Draai de workflow "Daisycon koppelen" opnieuw.'
        : 'Daisycon wees de code af (invalid_grant): verlopen, al gebruikt, of niet van deze koppelpoging. Begin opnieuw bij stap 1.');
      throw fout(`Daisycon-login mislukt: ${soort}${j.error_description ? ` – ${String(j.error_description).slice(0, 200)}` : ''}`);
    }
    toegang = j.access_token;
    geheimen.add(j.access_token);
    if (j.refresh_token) geheimen.add(j.refresh_token);
    return { refreshToken: j.refresh_token || velden.refresh_token || '', verlooptIn: Number(j.expires_in) || 0 };
  }

  async function roep(methode, pad, { query = {}, poging = 1 } = {}) {
    if (!toegang) throw new Error('Niet ingelogd bij Daisycon.');
    const q = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    const url = `${DAISYCON.api}${pad}${q ? `?${q}` : ''}`;
    let r;
    try {
      r = await haal(url, { method: methode, headers: { Authorization: `Bearer ${toegang}`, Accept: 'application/json' } });
    } catch (e) {
      throw fout(`Daisycon ${methode} ${pad}: niet bereikbaar (${e?.message || e})`);
    }
    if (r.status === 429 && poging < 3) {
      await wacht(60_000); // Daisycon staat ongeveer 50 verzoeken per minuut toe
      return roep(methode, pad, { query, poging: poging + 1 });
    }
    if (r.status >= 500 && poging < 3) {
      await wacht(3_000 * poging);
      return roep(methode, pad, { query, poging: poging + 1 });
    }
    const tekst = r.status === 204 ? '' : await r.text();
    if (!r.ok) {
      let uitleg = '';
      try { const j = JSON.parse(tekst); uitleg = j.error_description || j.message || j.error || ''; } catch { uitleg = tekst; }
      throw fout(`Daisycon ${methode} ${pad}: HTTP ${r.status}${uitleg ? ` – ${String(uitleg).slice(0, 200)}` : ''}`);
    }
    let data = null;
    try { data = tekst ? JSON.parse(tekst) : null; } catch { data = null; }
    return { data, totaal: Number(r.headers?.get?.('x-total-count')) || 0 };
  }

  // Lijsten komen per pagina (max 1000); x-total-count zegt hoeveel er zijn
  async function alles(pad, query = {}) {
    const uit = [];
    for (let page = 1; page <= 20; page++) {
      const { data, totaal } = await roep('GET', pad, { query: { ...query, page, per_page: 1000 } });
      const items = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
      uit.push(...items);
      if (items.length < 1000 || (totaal && uit.length >= totaal)) break;
    }
    return uit;
  }

  return {
    metCode: (code, verifier) => tokenVraag({ grant_type: 'authorization_code', code, code_verifier: verifier }),
    ververs: (refreshToken) => tokenVraag({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    publishers: () => alles(PADEN.publishers()),
    media: (pub) => alles(PADEN.media(pub)),
    programmas: (pub, media) => alles(PADEN.programmas(pub), { placeholder_media_id: media }),
    abonnementen: (pub, media) => alles(PADEN.abonnementen(pub, media)),
    commissies: (pub, media) => alles(PADEN.commissies(pub, media)),
    categorieen: () => alles(PADEN.categorieen()),
    aanmelden: (pub, programma, media) => roep('POST', PADEN.aanmelden(pub, programma, media)),
    transacties: (pub, van, tot) => alles(PADEN.transacties(pub), { start: `${van} 00:00:00`, end: `${tot} 23:59:59` }),
    feeds: (pub, programma) => alles(PADEN.feeds(pub), { program_id: programma }),
    feedsV1: (pub, media) => alles(PADEN.feedsV1(pub), { media_id: media, placeholder_media_id: media }),
  };
}

// ── Gegevens van Daisycon omzetten ──
const getal = (x) => Number(String(x ?? '').replace(',', '.')) || 0;
const datum = (x) => {
  if (!x || /^0000/.test(String(x))) return null;
  const d = new Date(String(x).replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Trackinglink netjes maken: plaatshouders invullen, altijd https. */
export function trackingLink(url, mediaId) {
  let u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('//')) u = `https:${u}`;
  // ⚠ Aanname: Daisycon-trackingdomeinen werken ook via https (de site toont alleen https)
  u = u.replace(/^http:\/\//i, 'https://');
  u = u.replaceAll('#MEDIA_ID#', String(mediaId ?? '')).replace(/#[A-Z_]+#/g, '');
  return veiligeLink(u) ? u : '';
}

/** Feed-url: plaatshouders invullen en XML vragen (het formaat dat scripts/deals/bronnen/daisycon.js leest). */
export function feedLink(url, mediaId) {
  let u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('//')) u = `https:${u}`;
  u = u.replace(/^http:\/\//i, 'https://').replaceAll('#MEDIA_ID#', String(mediaId ?? '')).replace(/#[A-Z_]+#/g, '');
  // Parameters zoals in github.com/fredzj/cpa_network_daisycon (feed-bestanden downloaden)
  if (!/[?&]type=/.test(u)) u += `${u.includes('?') ? '&' : '?'}type=xml&encoding=utf8&html_transform=none`;
  return veiligeLink(u) ? u : '';
}

/** Hoogste vergoeding per programma: vaste vergoeding telt het zwaarst, een percentage als € 1 per procent (zoals TradeTracker). */
export function vergoedingen(commissies = []) {
  const uit = new Map();
  for (const c of commissies || []) {
    const hoogste = Math.max(0, ...(c?.compensations || []).map((r) => Math.max(getal(r?.amount), getal(r?.percentage))));
    const id = String(c?.program_id ?? '');
    if (id) uit.set(id, Math.max(uit.get(id) || 0, hoogste));
  }
  return uit;
}

/** Status per programma voor deze media: 'approved', 'open' (wacht), 'disapproved', 'canceled', of niets. */
export function statussen(abonnementen = []) {
  const uit = new Map();
  for (const a of abonnementen || []) {
    const ids = a?.program_ids ?? (a?.program_id !== undefined ? [a.program_id] : []);
    for (const id of ids) uit.set(String(id), String(a.status || ''));
  }
  return uit;
}

/** Programma's van Daisycon → het eenvoudige formaat van de keuzelogica. */
export function normaliseer(programmas, { abonnementen = [], commissies = [], categorieen = [], mediaId } = {}) {
  const status = statussen(abonnementen);
  const geld = vergoedingen(commissies);
  const cat = new Map((categorieen || []).map((c) => [String(c?.id), c?.name || c?.title || '']));
  return (programmas || []).filter((p) => p && p.id !== undefined).map((p) => {
    const omschrijving = (p.descriptions || []).map((d) => [d?.description, d?.compensationgroup_description].filter(Boolean).join(' ')).join(' ');
    const categorie = [p.primary_category_id, ...(p.category_ids || [])].map((id) => cat.get(String(id))).filter(Boolean).join(' ');
    return {
      id: Number(p.id),
      naam: String(p.name || ''),
      kern: [p.name, p.display_url, categorie].filter(Boolean).join(' '),
      categorie,
      tekst: [p.name, p.display_url, omschrijving, categorie].filter(Boolean).join(' '),
      status: status.get(String(p.id)) || '',
      url: trackingLink(p.url, mediaId),
      vergoeding: geld.get(String(p.id)) || 0,
      programmaStatus: String(p.status || ''),
      start: p.startdate,
      eind: p.enddate,
      feed: p.productfeed === true || String(p.productfeed) === 'true',
    };
  });
}

// Namen van de vergelijkers van Daisycon zelf
export const TOOLS = {
  zorgverzekering: /^daisycon:.*zorg/i,
  energie: /^daisycon:.*energie/i,
  internet: /^daisycon:.*(alles[- ]?in[- ]?(één|een|1)|all[- ]?in[- ]?one|internet)/i,
  mobiel: /^daisycon:.*sim[- ]?only/i,
};

// ── Keuze (zelfde regels als TradeTracker) ──
export function actief(p, vandaag = new Date()) {
  if (p.programmaStatus && p.programmaStatus !== 'active') return false;
  const start = datum(p.start);
  const eind = datum(p.eind);
  return (!start || start <= vandaag) && (!eind || eind >= vandaag);
}

// Alleen Nederlandse campagnes: de site is voor mensen in Nederland
const ANDER_LAND_CODE = /(^|[\s\-–(/])(BE|DE|AT|CH|FR|UK|GB|ES|IT|PL|DK|SE|NO|FI)($|[\s\-–)/])/;
const ANDER_LAND = /\b(belgi[eë]|belgique|belgium|vlaanderen|wallonie|deutschland|duitsland|österreich|france|frankrijk|espa[nñ]a|united kingdom)\b|\.(be|de|fr|at|ch|es|it|co\.uk|pl|dk|se)(\/|\s|$)/i;
export const nederlands = (p) => !ANDER_LAND_CODE.test(p.naam || '') && !ANDER_LAND.test(p.tekst || '');

// Naam, webadres of categorie telt; staat het alleen in de omschrijving, dan moet de branche kloppen
const pastBij = (p, o) => !o.niet?.test(p.kern ?? p.tekst) && (o.past.test(p.kern ?? p.tekst) || (o.past.test(p.tekst) && !!o.branche && o.branche.test(p.categorie || '')));

/** Per onderwerp de beste programma's: passend, Nederlands, niet uitgesloten, actief, hoogste vergoeding eerst. */
export function kies(programmas, onderwerp, vandaag = new Date()) {
  const o = ONDERWERPEN[onderwerp];
  return programmas
    .filter((p) => p && p.id && pastBij(p, o) && !UITGESLOTEN.test(p.kern ?? p.tekst) && !UITGESLOTEN_TEKST.test(p.tekst) && nederlands(p) && actief(p, vandaag))
    .sort((a, b) => b.vergoeding - a.vergoeding || a.naam.localeCompare(b.naam));
}

/** Wat te doen: welke aanmelden, en welke link per onderwerp (goedgekeurd, hoogste vergoeding). */
export function plan(programmas, vandaag = new Date()) {
  const aanmelden = [];
  const links = {};
  const stand = {};
  for (const onderwerp of Object.keys(ONDERWERPEN)) {
    const passend = kies(programmas, onderwerp, vandaag);
    const goed = passend.filter((p) => p.status === 'approved' && p.url);
    const link = maakLink(goed);
    if (link) links[onderwerp] = link;
    const telt = (...st) => passend.filter((x) => st.includes(x.status)).length;
    stand[onderwerp] = { passend: passend.length, goed: telt('approved'), wacht: telt('open'), af: telt('disapproved', 'canceled'), nieuw: telt('') };
    const lopend = passend.filter((p) => ['approved', 'open'].includes(p.status)).length;
    // Afgewezen of opgezegd: niet opnieuw aanmelden (respecteer de keuze van de adverteerder)
    // (vergelijkers eerst: die werken ook als vergelijker op onze eigen pagina's)
    for (const p of passend.filter((x) => !x.status).sort((a, b) => VERGELIJKER.test(b.naam) - VERGELIJKER.test(a.naam)).slice(0, Math.max(0, MAX_PER_ONDERWERP - lopend))) {
      if (!aanmelden.some((a) => a.id === p.id)) aanmelden.push({ id: p.id, naam: p.naam, onderwerp });
    }
  }
  // Vergelijkers van Daisycon zelf die op onze eigen pagina kunnen staan (src/site/vergelijkers.js):
  // alleen tonen als het programma is goedgekeurd, anders levert een overstap niets op
  const tools = {};
  for (const [k, re] of Object.entries(TOOLS)) {
    const t = programmas.find((p) => re.test(p.naam) && nederlands(p) && actief(p, vandaag) && p.status === 'approved');
    if (t) tools[k] = Number(t.id);
  }
  return { aanmelden: aanmelden.slice(0, MAX_AANMELDINGEN_PER_RUN), links, stand, tools };
}

/** De media (website) kiezen: actief en goedgekeurd, bij voorkeur toeslagbuddy.nl. */
export function kiesMedia(media = []) {
  const ok = (media || []).filter((m) => (!m.status || m.status === 'active') && (!m.approval_status || m.approval_status === 'approved'));
  const lijst = ok.length ? ok : media || [];
  return lijst.find((m) => /toeslagbuddy/i.test(`${m.location || ''} ${m.name || ''}`)) || lijst[0] || null;
}

// ── Uitvoeren ──
const lees = (pad) => (existsSync(pad) ? readFileSync(pad, 'utf8') : null);
const schrijf = (pad, tekst) => {
  mkdirSync(dirname(pad), { recursive: true });
  writeFileSync(pad, tekst);
};

/** Dagtotalen uit de transacties van onze website. Een afgekeurde dag wordt 0, zodat een oud bedrag nooit blijft staan. */
export function inkomsten(transacties, mediaId, vandaag) {
  const per = {}, onderwerp = {};
  for (const t of transacties || []) for (const d of t?.parts || []) {
    if (d.media_id && Number(d.media_id) !== Number(mediaId)) continue;
    const dag = String(d.date || t.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dag)) continue;
    const x = (per[dag] ||= { som: 0, n: 0, goed: 0 });
    if (d.status === 'disapproved') continue;
    if (d.status === 'approved') x.goed += Number(d.commission) || 0;
    x.som += Number(d.commission) || 0;
    x.n++;
    // Onze vergelijkers sturen alleen het onderwerp mee (energie, internet …), nooit iets over de bezoeker
    const o = [d.subid, d.sub_id, t.subid, t.sub_id].find((v) => /^[a-z][a-z-]{2,29}$/.test(String(v || '')));
    if (o) onderwerp[`${dag}|${o}`] = (onderwerp[`${dag}|${o}`] || 0) + (Number(d.commission) || 0);
  }
  const rij = (dag, maat, waarde) => ({ dag, maat, kanaal: 'daisycon', waarde, bron: 'Daisycon', soort: 'meting' });
  return [...Object.entries(per).flatMap(([dag, x]) => [rij(dag, 'commissie', Math.round(x.som * 100) / 100), rij(dag, 'conversies', x.n), rij(dag, 'commissie_goed', Math.round(x.goed * 100) / 100)]), rij(vandaag, 'omzetbron', 1), ...Object.entries(onderwerp).map(([s, som]) => { const [dag, o] = s.split('|'); return { ...rij(dag, 'commissie_onderwerp', Math.round(som * 100) / 100), kanaal: o }; })];
}

export async function voerUit({ argv = process.argv.slice(2), env = process.env, haal = fetch, map = MAP, log = console.log, vandaag = new Date(), wacht, meet = null } = {}) {
  const vlag = (v) => argv.includes(v);
  const f = bestanden(map);
  const { DAISYCON_CLIENT_ID: clientId, DAISYCON_CLIENT_SECRET: clientSecret = '', DAISYCON_SLEUTEL: sleutel } = env;
  const terug = env.DAISYCON_REDIRECT_URI || DAISYCON.terug;

  // Stap 1 van koppelen: geheime PKCE-verifier maken, versleuteld bewaren, link tonen
  if (vlag('--koppel-start')) {
    if (!clientId || !sleutel) throw new Error('Zet eerst repo-variabele DAISYCON_CLIENT_ID en secret DAISYCON_SLEUTEL (zie de uitleg bovenaan de workflow).');
    const verifier = maakVerifier();
    schrijf(f.koppel, versleutel({ verifier, gemaakt: new Date().toISOString() }, sleutel, 'koppel'));
    const url = zichtbareUrl(autorisatieUrl({ clientId, challenge: maakChallenge(verifier), terug }), clientId);
    log('Open deze link, log in bij Daisycon en geef toestemming. Kopieer daarna de code die Daisycon laat zien:');
    log(url);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `## Daisycon koppelen – stap 1 klaar\n\n1. **[Open deze link en log in bij Daisycon](${url})**\n2. Geef toestemming. Daisycon laat dan een **code** zien: kopieer die.\n3. Ga terug naar *Actions → Daisycon koppelen → Run workflow*, plak de code in het veld **code** en start opnieuw. Doe dit binnen een paar minuten: de code verloopt snel.\n`);
    return { stap: 'start' };
  }

  // Stap 2 van koppelen: code + verifier inwisselen, refresh token versleuteld bewaren
  if (vlag('--koppel-af')) {
    const code = String(env.DAISYCON_CODE || '').trim();
    if (!clientId || !sleutel) throw new Error('DAISYCON_CLIENT_ID of DAISYCON_SLEUTEL ontbreekt.');
    if (!code) throw new Error('Geen code ingevuld.');
    const koppelTekst = lees(f.koppel);
    if (!koppelTekst) throw new Error('Geen lopende koppelpoging gevonden. Draai eerst stap 1 (de workflow zonder code).');
    const { verifier } = ontsleutel(koppelTekst, sleutel, 'koppel');
    const dc = maakClient({ clientId, clientSecret, terug, haal, wacht });
    const { refreshToken } = await dc.metCode(code, verifier);
    if (!refreshToken) throw new Error('Daisycon gaf geen refresh token terug.');
    schrijf(f.staat, versleutel({ refresh_token: refreshToken, bijgewerkt: vandaag.toISOString().slice(0, 10), feeds: [] }, sleutel, 'token'));
    rmSync(f.koppel, { force: true });
    log('✓ Daisycon gekoppeld. De partneragent draait voortaan elke dag vanzelf.');
    return { stap: 'af' };
  }

  const staatTekst = lees(f.staat);

  // Feeds voor DealBuddy: alleen het versleutelde bestand lezen, nooit een token verversen
  if (vlag('--feeds')) {
    if (!sleutel || !staatTekst) return { feeds: [] };
    const feeds = (ontsleutel(staatTekst, sleutel, 'token').feeds || []).filter(veiligeLink);
    for (const u of feeds) log(u);
    return { feeds };
  }

  const droog = vlag('--droog');
  if (!clientId || !sleutel || !staatTekst) {
    log('Daisycon nog niet gekoppeld (DAISYCON_CLIENT_ID, DAISYCON_SLEUTEL of data/partners/daisycon.token.enc ontbreekt): niets gedaan.');
    return { gedaan: false };
  }

  const staat = ontsleutel(staatTekst, sleutel, 'token');
  const dc = maakClient({ clientId, clientSecret, terug, haal, wacht });
  const { refreshToken } = await dc.ververs(staat.refresh_token);
  // Meteen bewaren: de oude refresh token werkt vanaf nu niet meer
  const bewaar = (extra = {}) => {
    Object.assign(staat, { refresh_token: refreshToken, bijgewerkt: vandaag.toISOString().slice(0, 10) }, extra);
    schrijf(f.staat, versleutel(staat, sleutel, 'token'));
  };
  bewaar();

  const pub = Number(env.DAISYCON_PUBLISHER_ID) || Number(staat.publisher) || Number((await dc.publishers())[0]?.id);
  if (!pub) throw new Error('Geen publisher gevonden bij Daisycon.');
  let media = Number(env.DAISYCON_MEDIA_ID) || 0;
  if (!media) {
    const m = kiesMedia(await dc.media(pub));
    media = Number(m?.id);
  }
  if (!media) throw new Error('Geen media (website) gevonden in Daisycon. Is toeslagbuddy.nl al toegevoegd en goedgekeurd?');
  bewaar({ publisher: pub, media });

  // Commissies worden later goed- of afgekeurd: steeds de laatste 120 dagen opnieuw
  if (meet && !droog) {
    try {
      const dag = (d) => d.toISOString().slice(0, 10);
      await meet(inkomsten(await dc.transacties(pub, dag(new Date(vandaag - 120 * 86400000)), dag(vandaag)), media, dag(vandaag)));
      log('✓ Inkomsten bijgewerkt in de privé-database');
    } catch (e) {
      // Alleen het soort fout: een databasefout kan bedragen bevatten
      log(`(inkomsten niet bijgewerkt: ${/HTTP \d{3}/.exec(e?.message || '')?.[0] || 'fout'})`);
    }
  }

  const ruw = await dc.programmas(pub, media);
  const abonnementen = await dc.abonnementen(pub, media);
  // Vergoedingen en categorieën zijn 'mooi meegenomen': mislukt het, dan kiezen we op naam
  const commissies = await dc.commissies(pub, media).catch((e) => (log(`(vergoedingen niet opgehaald: ${e.message})`), []));
  const categorieen = await dc.categorieen().catch(() => []);
  const programmas = normaliseer(ruw, { abonnementen, commissies, categorieen, mediaId: media });
  const p = plan(programmas, vandaag);
  log(`${programmas.length} programma's bekeken voor media ${media}`);
  for (const r of overzicht(p.stand)) log(`· ${r}`);

  for (const a of p.aanmelden) {
    if (droog) {
      log(`(droog) zou aanmelden: ${a.naam} [${a.onderwerp}]`);
      continue;
    }
    try {
      await dc.aanmelden(pub, a.id, media);
      log(`✓ Aangemeld: ${a.naam} [${a.onderwerp}]`);
    } catch (e) {
      log(`✗ ${a.naam}: ${e.message}`);
    }
  }

  const links = Object.fromEntries(Object.entries(p.links).filter(([, l]) => veiligeLink(l.url)));
  for (const [k, l] of Object.entries(links)) log(`→ ${k}: ${l.campagne}`);

  // Productfeeds van goedgekeurde programma's (voor DealBuddy), versleuteld bewaard
  const metFeed = programmas.filter((x) => x.status === 'approved' && x.feed && actief(x, vandaag)).slice(0, MAX_FEED_PROGRAMMAS);
  const feeds = new Set();
  try {
    for (const x of metFeed) {
      for (const fd of await dc.feeds(pub, x.id)) {
        if (fd?.language_code && !/^nl/i.test(fd.language_code)) continue;
        const u = feedLink(fd?.url, media);
        if (u) feeds.add(u);
      }
    }
  } catch (e) {
    log(`(productfeeds via v2 mislukt, probeer oude lijst: ${e.message})`);
    try {
      const goed = new Set(metFeed.map((x) => x.id));
      for (const fd of await dc.feedsV1(pub, media)) if (goed.has(Number(fd?.program_id))) {
        const u = feedLink(fd?.feed_link_xml, media);
        if (u) feeds.add(u);
      }
    } catch (e2) {
      log(`(productfeeds niet opgehaald: ${e2.message})`);
    }
  }
  bewaar({ feeds: [...feeds].sort() });
  log(`${feeds.size} productfeed(s) bewaard voor DealBuddy`);

  if (droog) return { gedaan: true, plan: p, links };
  const oud = lees(f.uit) ? JSON.parse(lees(f.uit)) : {};
  // media en tools: voor de vergelijkers op onze eigen pagina's (het media-ID staat ook in elke link)
  const nieuw = { links, media, tools: p.tools };
  if (JSON.stringify({ links: oud.links || {}, media: oud.media, tools: oud.tools }) === JSON.stringify(nieuw)) {
    log('Links ongewijzigd.');
    return { gedaan: true, plan: p, links };
  }
  schrijf(f.uit, JSON.stringify({ bijgewerkt: vandaag.toISOString().slice(0, 10), ...nieuw }, null, 1) + '\n');
  log('✓ data/partners/daisycon.json bijgewerkt');
  return { gedaan: true, plan: p, links };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref } = process.env;
    let meet = null;
    if (token && ref) {
      const { maakApi } = await import('../supabase-installeren.js');
      const { maakOpslag } = await import('../../agents/opslag.js');
      const api = maakApi({ token, ref });
      meet = (lijst) => maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; }).meet(lijst);
    }
    await voerUit({ meet });
  } catch (e) {
    // Meldingen zijn al geschoond in de client; voor de zekerheid nogmaals
    const env = process.env;
    console.error(`✗ ${schoon(e?.message || e, [env.DAISYCON_SLEUTEL, env.DAISYCON_CLIENT_SECRET, env.DAISYCON_CODE])}`);
    process.exit(1);
  }
}
