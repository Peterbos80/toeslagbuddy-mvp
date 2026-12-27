// Zoekcijfers uit Google Search Console en Bing Webmaster Tools. Alleen lezen, gratis.
// Zonder sleutel geeft een lezer null: dan heet de bron 'ontbreekt', nooit 'nul'.
//   GSC_SERVICE_ACCOUNT  JSON-sleutel van een serviceaccount (recht 'Beperkt' in Search Console)
//   BING_API_KEY         Bing Webmaster Tools → Instellingen → API-toegang
// Niets van deze cijfers komt in een log of in de openbare repository.
// Bronnen: developers.google.com/webmaster-tools/v1/searchanalytics/query,
// developers.google.com/webmaster-tools/v1/urlInspection.index/inspect,
// learn.microsoft.com/bingwebmaster (JSON-methoden).
import { createSign } from 'node:crypto';

export const SITE = 'https://www.toeslagbuddy.nl/';
const DAG = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const rond = (n, d = 1) => Math.round(Number(n || 0) * 10 ** d) / 10 ** d;
// Zoekvragen kunnen een naam, mailadres of nummer bevatten: die bewaren we niet
export const schoneVraag = (q) => { const t = String(q || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 120); return !t || /@|\d{6,}/.test(t) ? null : t; };
const pad = (u) => { try { const x = new URL(u); return x.hostname.endsWith('toeslagbuddy.nl') ? x.pathname.toLowerCase() : null; } catch { return null; } };

export function leesSleutel(tekst) {
  // Ook goed: het hele bestand als één doorlopende regel (base64), dan valt er niets half te kopiëren
  const regel = String(tekst || '').replace(/\s+/g, '');
  if (/^e[wy][A-Za-z0-9+/=]{200,}$/.test(regel)) tekst = Buffer.from(regel, 'base64').toString('utf8');
  try { const s = JSON.parse(tekst); if (s.client_email && /BEGIN PRIVATE KEY/.test(s.private_key || '')) return s; } catch { /* half geplakt: hieronder redden wat kan */ }
  const mail = String(tekst).match(/[a-z0-9-]+@[a-z0-9.-]+\.iam\.gserviceaccount\.com/i), sleutel = String(tekst).match(/-----BEGIN PRIVATE KEY-----[\s\S]+?-----END PRIVATE KEY-----/);
  return mail && sleutel ? { client_email: mail[0], private_key: `${sleutel[0].replace(/\\n/g, '\n')}\n` } : null;
}

/** Waarom werkt de geplakte sleutel niet? Alleen de soort fout; nooit iets uit de sleutel zelf. */
export function sleutelFout(tekst) {
  const t = String(tekst || '').trim();
  if (!t || leesSleutel(t)) return '';
  if (/"(installed|web)"\s*:/.test(t)) return 'dit is een OAuth-bestand, niet het bestand van het serviceaccount';
  if (/BEGIN PRIVATE KEY/.test(t)) return /END PRIVATE KEY/.test(t) ? 'het e-mailadres van het serviceaccount ontbreekt; plak het hele bestand' : 'de sleutel is halverwege afgebroken; plak het hele bestand';
  if (/^[^\s@]+@[^\s@]+$/.test(t)) return 'er staat een e-mailadres in plaats van de inhoud van het bestand';
  if (/^AIza/.test(t)) return 'er staat een gewone API-sleutel in plaats van de inhoud van het bestand';
  if (/^[0-9a-f]{40}$/i.test(t) || /^"?private_key_id/.test(t)) return 'er staat alleen het nummer van de sleutel (key ID) in plaats van de inhoud van het bestand';
  if (/^https?:/i.test(t)) return 'er staat een link in plaats van de inhoud van het bestand';
  if (/\.(json|txt)$/i.test(t)) return 'er staat een bestandsnaam in plaats van de inhoud van het bestand';
  return t.startsWith('{') ? 'het begin van een bestand, maar zonder de sleutel erin; plak het hele bestand'
    : t.length < 60 ? 'er staat een kort stukje tekst in plaats van de inhoud van het bestand'
      : /^[A-Za-z0-9+/=\\\s]+$/.test(t) ? 'er staat alleen een stuk uit het midden van de sleutel; plak het hele bestand' : 'er staat een lange tekst, maar niet de inhoud van het bestand';
}

export async function googleToken(sa, { haalOp = fetch, nu = Date.now() } = {}) {
  const t = Math.floor(nu / 1000);
  const kop = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`;
  const jwt = `${kop}.${createSign('RSA-SHA256').update(kop).sign(sa.private_key).toString('base64url')}`;
  const r = await haalOp('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString(), signal: AbortSignal.timeout(20000) });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) throw new Error(`Google gaf geen toegang (HTTP ${r.status})`);
  return d.access_token;
}

/** Huidige en vorige periode samenvoegen: per zoekvraag en pagina, met wat het hiervoor was. */
export function voegPeriodesSamen(nu, voor) {
  const per = new Map();
  const zet = (l, k) => { for (const r of l) { const q = schoneVraag(r.zoekvraag); if (q === null && r.zoekvraag) continue; const s = `${q || ''}|${r.pagina || ''}`; const x = per.get(s) || { zoekvraag: q || '', pagina: r.pagina || '', klikken: 0, vertoningen: 0, positie: null, klikken_voor: 0, vertoningen_voor: 0 }; if (k) { x.klikken_voor += r.klikken; x.vertoningen_voor += r.vertoningen; } else { x.klikken += r.klikken; x.vertoningen += r.vertoningen; x.positie = rond(r.positie); } per.set(s, x); } };
  zet(nu, false); zet(voor, true);
  return [...per.values()].sort((a, b) => b.vertoningen - a.vertoningen);
}

export async function leesGoogle({ sa, nu = new Date(), paginas = [], metIndex = false, haalOp = fetch }) {
  if (!sa) return null;
  const token = await googleToken(sa, { haalOp, nu: +nu });
  const kop = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const vraag = async (url, body) => {
    const r = await haalOp(url, { method: body ? 'POST' : 'GET', headers: kop, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`Search Console: HTTP ${r.status}`);
    return r.json();
  };
  const sites = ((await vraag('https://www.googleapis.com/webmasters/v3/sites')).siteEntry || []).filter((s) => s.permissionLevel !== 'siteUnverifiedUser').map((s) => s.siteUrl);
  const site = ['sc-domain:toeslagbuddy.nl', SITE].find((s) => sites.includes(s)) || sites.find((s) => /toeslagbuddy\.nl/.test(s));
  if (!site) throw new Error('Search Console: het serviceaccount is nog niet toegevoegd als gebruiker');
  const basis = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}`;
  // De cijfers van de laatste twee à drie dagen zijn nog niet compleet
  const eind = +nu - 3 * DAG, d = (n) => iso(eind - n * DAG);
  const analyse = async (startDate, endDate, dimensions, extra = {}) => ((await vraag(`${basis}/searchAnalytics/query`, { startDate, endDate, dimensions, rowLimit: 5000, ...extra })).rows || []).map((r) => ({ ...Object.fromEntries(dimensions.map((k, i) => [k, r.keys[i]])), klikken: r.clicks, vertoningen: r.impressions, positie: r.position }));
  const vorm = (l) => l.map((r) => ({ ...r, zoekvraag: r.query, pagina: pad(r.page) })).filter((r) => r.pagina);
  const [dagen, vragen, vragenVoor, perPagina, perPaginaVoor, sitemaps] = await Promise.all([
    analyse(d(27), d(0), ['date']), analyse(d(27), d(0), ['query', 'page']), analyse(d(55), d(28), ['query', 'page']), analyse(d(27), d(0), ['page']), analyse(d(55), d(28), ['page']), vraag(`${basis}/sitemaps`).then((x) => x.sitemap || []),
  ]);
  // Antwoorden met AI (AI-overzichten en AI-modus samen; Google splitst ze niet). Sinds 9-12-2026; niet overal beschikbaar
  let ai = null;
  try { ai = (await analyse(d(27), d(0), ['page'], { scope: 'generativeAi' })).map((r) => ({ pagina: pad(r.page), klikken: r.klikken, vertoningen: r.vertoningen })).filter((r) => r.pagina); } catch { /* nog niet beschikbaar voor deze site */ }
  let index = null;
  if (metIndex && paginas.length) {
    index = [];
    const rij = [...paginas];
    // Limiet van Google: 2.000 per dag en 600 per minuut; wij vragen er hoogstens 200 per week
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (rij.length) {
        const p = rij.shift();
        try {
          const s = (await vraag('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: SITE.slice(0, -1) + p, siteUrl: site, languageCode: 'nl' })).inspectionResult?.indexStatusResult || {};
          index.push({ pagina: p, ok: s.verdict === 'PASS', status: String(s.coverageState || 'onbekend').slice(0, 120), gezien: s.lastCrawlTime ? s.lastCrawlTime.slice(0, 10) : null, canonical: s.googleCanonical ? pad(s.googleCanonical) : null });
        } catch (e) { index.push({ pagina: p, ok: null, status: e.message.slice(0, 80), gezien: null, canonical: null }); }
      }
    }));
  }
  return {
    bron: 'google', site: site.startsWith('sc-domain') ? 'domein' : 'adres',
    dagen: dagen.map((r) => ({ dag: r.date, klikken: r.klikken, vertoningen: r.vertoningen, positie: rond(r.positie) })),
    vragen: voegPeriodesSamen(vorm(vragen), vorm(vragenVoor)), paginas: voegPeriodesSamen(vorm(perPagina), vorm(perPaginaVoor)), ai, index,
    sitemaps: sitemaps.map((s) => ({ pad: s.path, gelezen: s.lastDownloaded?.slice(0, 10) || null, fouten: Number(s.errors || 0), waarschuwingen: Number(s.warnings || 0) })),
  };
}

const bingDag = (x) => { const m = String(x || '').match(/Date\((\d+)/); return m ? iso(Number(m[1])) : null; };
export async function leesBing({ sleutel, nu = new Date(), haalOp = fetch }) {
  if (!sleutel) return null;
  const vraag = async (methode) => {
    const r = await haalOp(`https://ssl.bing.com/webmaster/api.svc/json/${methode}?siteUrl=${encodeURIComponent(SITE)}&apikey=${encodeURIComponent(sleutel)}`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`Bing: HTTP ${r.status}`); // nooit het adres tonen: daar staat de sleutel in
    return (await r.json()).d || [];
  };
  const [verkeer, vragen, paginas, crawl, feeds] = await Promise.all([...['GetRankAndTrafficStats', 'GetQueryStats', 'GetPageStats', 'GetCrawlStats'].map((m) => vraag(m)), vraag('GetFeeds').catch(() => [])]);
  const grens = iso(+nu - 28 * DAG), oud = iso(+nu - 56 * DAG);
  const vorm = (l, veld) => l.map((r) => ({ dag: bingDag(r.Date), zoekvraag: veld === 'query' ? r.Query : '', pagina: veld === 'page' ? pad(r.Query) : '', klikken: r.Clicks || 0, vertoningen: r.Impressions || 0, positie: r.AvgImpressionPosition || 0 })).filter((r) => r.dag && r.pagina !== null);
  const periode = (l) => voegPeriodesSamen(l.filter((r) => r.dag >= grens), l.filter((r) => r.dag < grens && r.dag >= oud));
  const laatst = [...crawl].sort((a, b) => String(bingDag(b.Date)).localeCompare(String(bingDag(a.Date))))[0];
  return {
    bron: 'bing', dagen: verkeer.map((r) => ({ dag: bingDag(r.Date), klikken: r.Clicks || 0, vertoningen: r.Impressions || 0, positie: null })).filter((r) => r.dag && r.dag >= grens),
    vragen: periode(vorm(vragen, 'query')), paginas: periode(vorm(paginas, 'page')),
    index: laatst ? { aantal: laatst.InIndex ?? null, fouten: (laatst.Code4xx || 0) + (laatst.Code5xx || 0), op: bingDag(laatst.Date) } : null,
    sitemaps: (Array.isArray(feeds) ? feeds : []).map((s) => ({ pad: s.Url, gelezen: bingDag(s.LastCrawled), status: String(s.Status || '').slice(0, 40) })),
  };
}

/** Zoals de agents ze gebruiken: elke bron apart, een fout in de ene houdt de andere niet op. */
export function maakZoekbron({ env = process.env, haalOp = fetch } = {}) {
  const sa = leesSleutel(env.GSC_SERVICE_ACCOUNT || ''), sleutel = (env.BING_API_KEY || '').trim();
  return { google: (o) => leesGoogle({ sa, haalOp, ...o }), bing: (o) => leesBing({ sleutel, haalOp, ...o }) };
}

/** Bronnen met een sleutel waar nog geen cijfers van zijn: die halen we meteen op, niet pas morgen. */
export const nieuweBronnen = (vorige = {}, env = process.env) => [['google', 'GSC_SERVICE_ACCOUNT'], ['bing', 'BING_API_KEY']]
  .filter(([bron, naam]) => (env[naam] || '').trim() && (!vorige[bron] || vorige[bron].fout)).map(([bron]) => bron);

const NOOIT = '2000-01-01'; // Bing geeft een datum uit het jaar 1 als de sitemap nog niet is gelezen
/** Is de site aangemeld en gelezen? Alleen ja, nee of een datum: het logboek is openbaar. */
export function aangemeld(b) {
  const s = (b.sitemaps || []).find((x) => /\/sitemap\.xml$/.test(x.pad || ''));
  const uit = [!s ? 'sitemap niet aangemeld' : s.gelezen > NOOIT ? `sitemap gelezen op ${s.gelezen}${s.fouten ? ', met fouten' : ''}` : 'sitemap aangemeld, nog niet gelezen'];
  const start = b.bron === 'google' && (b.index || []).find((x) => x.pagina === '/');
  if (start && start.ok !== null) uit.push(start.ok ? 'startpagina staat in Google' : `startpagina nog niet in Google (${start.status})`);
  return uit.join('; ');
}

// node scripts/zoekdata.js: werkt de sleutel? Noemt nooit een cijfer, want het logboek is openbaar.
export async function controleer(bron = maakZoekbron(), env = process.env) {
  return Promise.all([['Google Search Console', 'google'], ['Bing Webmaster Tools', 'bing']].map(async ([naam, id]) => {
    try {
      const fout = id === 'google' && sleutelFout(env.GSC_SERVICE_ACCOUNT);
      if (fout) return `✗ ${naam}: ${fout}`;
      const b = await bron[id]({ nu: new Date(), paginas: ['/'], metIndex: true });
      return b ? `✓ ${naam}: de sleutel werkt${b.dagen.length || b.vragen.length ? '' : ', er zijn nog geen zoekcijfers'}${b.sitemaps ? `; ${aangemeld(b)}` : ''}` : `– ${naam}: nog geen sleutel`;
    } catch (e) { return `✗ ${naam}: ${String(e.message).replace(/https?:\S+/g, '…').slice(0, 100)}`; }
  }));
}
if (import.meta.url === `file://${process.argv[1]}`) console.log((await controleer()).join('\n'));
