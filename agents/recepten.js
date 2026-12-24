// Openbare registers waaruit de leadagent organisaties haalt. Per register: waar het
// staat en hoe je er rechtspersonen uit leest. Persoonsgegevens (medewerkers,
// gastouders, eenpitters) worden niet gelezen en niet bewaard.
import { domein } from './kern.js';

const ontsnap = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
export const netjes = (url) => {
  let u = ontsnap(url).split(/[\s,;]/)[0];
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  try { const x = new URL(u); return /\.[a-z]{2,}$/i.test(x.hostname) ? `${x.protocol}//${x.hostname.toLowerCase()}/` : ''; } catch { return ''; }
};

/** Organisaties uit het Register van Overheidsorganisaties (XML). */
export function overheid(xml, { nu = new Date(), past = /./, niet = /(?!)/ } = {}) {
  return xml.split(/(?=<p:organisatie p:systeemId=")/).slice(1).flatMap((o) => {
    const eind = o.match(/<p:eindDatum>([^<]+)/)?.[1];
    if (eind && new Date(eind) < nu) return [];
    const naam = ontsnap(o.match(/<p:naam>([^<]+)/)?.[1]);
    const website = netjes(o.match(/<p:internetadres><p:url>([^<]+)/)?.[1]);
    if (!naam || !website || !past.test(naam) || niet.test(naam)) return [];
    const inwoners = Number(o.match(/<p:aantalInwoners>([^<]+)/)?.[1]) || null;
    return [{ organisatie: naam, website, omvang: inwoners }];
  });
}

/** Eenvoudige CSV-lezer (scheidingsteken automatisch, aanhalingstekens toegestaan). */
export function csv(tekst) {
  const kop = tekst.slice(0, tekst.indexOf('\n'));
  const t = [';', ',', '\t'].sort((a, b) => kop.split(b).length - kop.split(a).length)[0];
  const rijen = [];
  let rij = [], veld = '', in_ = false;
  for (let i = tekst.charCodeAt(0) === 0xfeff ? 1 : 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (in_) {
      if (c === '"') { if (tekst[i + 1] === '"') { veld += '"'; i++; } else in_ = false; } else veld += c;
    } else if (c === '"') in_ = true;
    else if (c === t) { rij.push(veld); veld = ''; } else if (c === '\n') { rij.push(veld.replace(/\r$/, '')); rijen.push(rij); rij = []; veld = ''; } else veld += c;
  }
  if (veld || rij.length) { rij.push(veld); rijen.push(rij); }
  return rijen;
}
const kolom = (kop, ...patronen) => { for (const p of patronen) { const i = kop.findIndex((k) => p.test(k)); if (i >= 0) return i; } return -1; };

/** Houders met minstens `minimaal` locaties uit het Landelijk Register Kinderopvang (CSV). */
export function kinderopvang(tekst, { minimaal = 3 } = {}) {
  const [kop, ...rijen] = csv(tekst);
  const k = kop.map((x) => x.toLowerCase());
  const houder = kolom(k, /naam_?houder/, /houder.*naam/, /houder/), site = kolom(k, /web_?site/, /url/), type = kolom(k, /^type/, /soort/), status = kolom(k, /status/);
  if (houder < 0 || site < 0) throw new Error(`kolommen niet herkend: ${k.slice(0, 12).join(', ')}`);
  const per = new Map();
  for (const r of rijen) {
    // Gastouders zijn personen thuis: overslaan. Net als locaties die zijn uitgeschreven.
    if (type >= 0 && /vgo|gastouder(?!bureau)/i.test(r[type] || '')) continue;
    if (status >= 0 && r[status] && !/ingeschreven|actief/i.test(r[status])) continue;
    if (status >= 0 && /uitgeschreven|niet/i.test(r[status] || '')) continue;
    const naam = (r[houder] || '').trim(), web = netjes(r[site]);
    if (!naam || !web) continue;
    const h = per.get(naam) || { n: 0, sites: {} };
    h.n++; h.sites[web] = (h.sites[web] || 0) + 1;
    per.set(naam, h);
  }
  return [...per].filter(([, h]) => h.n >= minimaal).map(([naam, h]) => ({ organisatie: naam, website: Object.entries(h.sites).sort((a, b) => b[1] - a[1])[0][0], omvang: h.n }));
}

/** Een algemene CSV met naam en website (corporaties, scholen). */
export function algemeen(tekst, { naam: pn = [/instellingsnaam/, /naam/], filter = null } = {}) {
  const [kop, ...rijen] = csv(tekst);
  const k = kop.map((x) => x.toLowerCase());
  const n = kolom(k, ...pn), site = kolom(k, /internet|web_?site|website|url/);
  if (n < 0 || site < 0) throw new Error(`kolommen niet herkend: ${k.slice(0, 12).join(', ')}`);
  return rijen.flatMap((r) => { const website = netjes(r[site]); return r[n] && website && (!filter || filter.test(r.join(' '))) ? [{ organisatie: r[n].trim(), website, omvang: null }] : []; });
}

const OO = 'https://organisaties.overheid.nl/archive/exportOO_';
const catalogus = (basis, vraag) => ({ basis, vraag });
export const REGISTERS = {
  gemeenten: { urls: [`${OO}gemeenten.xml`], lees: (t, o) => overheid(t, o) },
  'sociale-diensten': { urls: [`${OO}gemeenschappelijke_regelingen.xml`], lees: (t, o) => overheid(t, { ...o, past: /kredietbank|sociale (dienst|zaken)|werk (en|&) inkomen|schuldhulp|\bISD\b|\bRSD\b/i, niet: /werkvoorziening/i }) },
  kinderopvang: {
    urls: ['https://www.landelijkregisterkinderopvang.nl/opendata/export_opendata_lrk.csv'],
    zoek: catalogus('https://data.overheid.nl/data/api/3/action/package_search', 'landelijk register kinderopvang'),
    lees: (t) => kinderopvang(t),
  },
  corporaties: { urls: [], zoek: catalogus('https://data.overheid.nl/data/api/3/action/package_search', 'woningcorporaties toegelaten instellingen adres'), lees: (t) => algemeen(t) },
  onderwijs: { urls: [], zoek: catalogus('https://onderwijsdata.duo.nl/api/3/action/package_search', 'adressen mbo hbo wo instellingen'), lees: (t) => algemeen(t) },
};

/** Haal een register op: eerst de vaste adressen, dan zoeken in de open-datacatalogus. */
export async function leesRegister(id, { haal, nu }) {
  const r = REGISTERS[id];
  if (!r) throw new Error(`onbekend register ${id}`);
  const pogingen = [];
  const probeer = async (url) => {
    const a = await haal(url, { ms: 90000, max: 80e6 });
    if (a.status !== 200 || a.tekst.length < 500 || /^\s*<!doctype html/i.test(a.tekst)) { pogingen.push(`${domein(url)}: ${a.status || a.fout || 'leeg'}`); return null; }
    try {
      const lijst = r.lees(a.tekst, { nu });
      if (lijst.length) return { lijst, bron: url };
      pogingen.push(`${domein(url)}: niets gevonden`);
    } catch (e) { pogingen.push(`${domein(url)}: ${e.message}`); }
    return null;
  };
  for (const u of r.urls) { const goed = await probeer(u); if (goed) return goed; }
  if (r.zoek) {
    const c = await haal(`${r.zoek.basis}?rows=10&q=${encodeURIComponent(r.zoek.vraag)}`, { ms: 30000 });
    let pakketten = [];
    try { pakketten = JSON.parse(c.tekst).result.results; } catch { pogingen.push(`${domein(r.zoek.basis)}: ${c.status || c.fout}`); }
    const bestanden = pakketten.flatMap((p) => (p.resources || []).filter((x) => /csv/i.test(`${x.format} ${x.url}`)).map((x) => x.url)).filter((u) => /^https:\/\//.test(u || ''));
    for (const u of [...new Set(bestanden)].slice(0, 6)) { const goed = await probeer(u); if (goed) return goed; }
  }
  throw new Error(`register ${id} niet leesbaar (${pogingen.join('; ').slice(0, 260)})`);
}
