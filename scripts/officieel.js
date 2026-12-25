// De officiële bedragen ophalen bij Dienst Toeslagen, het Ministerie van VRO
// en de Rijksoverheid, streng controleren en – als alles klopt – meteen in de
// rekenhulpen zetten (src/calc/officieel-data.js). Draait elke 6 uur
// (.github/workflows/officieel.yml) en bij elke publicatie van de site.
//
// Per jaar vanaf 2027. Een nieuw jaar komt erbij zodra álle bronnen dat jaar
// hebben gepubliceerd; tot die tijd rekent de site met de jaren die er al zijn.
//
// Niet automatisch overgenomen (dan komt er één GitHub-issue, geen dubbele):
//   - een bekend jaar dat niet meer uit te lezen is (andere paginaopbouw);
//   - waarden die de controles niet halen;
//   - een sprong van meer dan 15% bij een correctie van een bekend jaar.
// Is een bron onbereikbaar, dan blijven de vorige bedragen staan.
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as o from './officieel-lib.js';

const BESTAND = join(import.meta.dirname, '../src/calc/officieel-data.js');
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl';
const VAST = {
  zorgtoeslag: `${BD}/zorgtoeslag/content/hoeveel-zorgtoeslag`,
  vermogenZorgtoeslag: `${BD}/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag`,
  vermogenKindgebondenBudget: `${BD}/kindgebonden-budget/content/maximaal-vermogen-kindgebonden-budget`,
  vermogenHuurtoeslag: `${BD}/huurtoeslag/content/maximaal-vermogen-huurtoeslag`,
  huurtoeslag: 'https://www.volkshuisvestingnederland.nl/onderwerpen/huren-en-wonen/inkomensgrenzen-huurprijsgrenzen-en-huurtoeslagparameters/huurtoeslagparameters',
};
// De bedragen van het kindgebonden budget staan elk jaar in december in de
// Staatscourant. De zoekpagina daar vraagt robots om weg te blijven, dus zoeken
// we niet automatisch: per jaar staat hier de gecontroleerde bekendmaking.
// Ontbreekt een jaar vanaf 10 december, dan komt er één issue.
export const KGB_MEDEDELING = { 2027: 'https://zoek.officielebekendmakingen.nl/stcrt-2026-43045.html' };
const BETAALDATA_URL = `${BD}/toeslagen/content/betaaldatums-toeslagen`;
const BETAALDATA = join(import.meta.dirname, '../data/betaaldata.json');
const kotUrl = (jaar) => `https://www.rijksoverheid.nl/themas/belastingen-uitkeringen-en-toeslagen/kinderopvangtoeslag/bedragen-kinderopvangtoeslag-${jaar}`;

class NietGevonden extends Error {}

async function haal(url, { mag404 = false } = {}) {
  for (let poging = 1; poging <= 3; poging++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ToeslagBuddy-bedragen/1.0; +https://www.toeslagbuddy.nl)' } });
      if (mag404 && res.status === 404) throw new NietGevonden(`${url} bestaat (nog) niet`);
      if (!res.ok) throw new Error(`HTTP ${res.status} voor ${url}`);
      return await res.text();
    } catch (e) {
      if (e instanceof NietGevonden || poging === 3) throw e;
      await new Promise((r) => setTimeout(r, 3000 * poging));
    }
  }
}

async function issue(titel, regels) {
  const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) return;
  const api = `https://api.github.com/repos/${GITHUB_REPOSITORY}/issues`;
  const headers = { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' };
  const open = await fetch(`${api}?state=open&per_page=100`, { headers }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  if (open.some((i) => i.title === titel)) return console.log(`• Issue staat al open: ${titel}`);
  const body = `${regels.map((r) => `- ${r}`).join('\n')}\n\nDe site rekent tot die tijd met de vorige bedragen. Bronnen:\n${Object.values(VAST).map((u) => `- ${u}`).join('\n')}\n- ${kotUrl('<jaar>')}`;
  const res = await fetch(api, { method: 'POST', headers, body: JSON.stringify({ title: titel, body }) });
  console.log(res.ok ? `✓ Issue aangemaakt: ${titel}` : `✗ Issue maken mislukt: HTTP ${res.status}`);
}

const uitvoer = (k, v) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);

export function leesJaar(html, kotHtml, jaar, vandaag) {
  const tabellen = o.zorgtoeslagTabellen(html.zorgtoeslag, jaar);
  return {
    gecontroleerd: vandaag,
    zorgtoeslag: { ...tabellen, formule: o.zorgtoeslagFormule(tabellen), vermogen: o.vermogensgrenzen(html.vermogenZorgtoeslag, jaar) },
    kindgebondenBudget: { vermogen: o.vermogensgrenzen(html.vermogenKindgebondenBudget, jaar) },
    huurtoeslag: { ...o.huurtoeslagParameters(html.huurtoeslag, jaar), vermogensgrensPerPersoon: o.vermogensgrenzen(html.vermogenHuurtoeslag, jaar).alleen },
    kinderopvangtoeslag: o.kinderopvangtoeslag(kotHtml, jaar),
  };
}

/**
 * Kindgebonden budget: apart, zodat een probleem met de Staatscourant de andere
 * bedragen nooit tegenhoudt. Lukt het niet, dan blijven de vorige bedragen staan.
 */
export async function kgbBedragen(jaar, vermogen, vorige, { haalPagina = haal, vandaag = new Date().toISOString().slice(0, 10) } = {}) {
  const url = KGB_MEDEDELING[jaar];
  if (!url) {
    const melding = vandaag >= `${jaar - 1}-12-10` ? [`Kindgebonden budget ${jaar}: bekendmaking in de Staatscourant koppelen`, ['Zoek de mededeling met de bedragen per 1 januari (Ministerie van SZW, december) en zet het adres in KGB_MEDEDELING in scripts/officieel.js.']] : null;
    return { bedragen: vorige, melding };
  }
  let html;
  try {
    html = await haalPagina(url);
  } catch (e) {
    console.warn(`✗ Staatscourant niet bereikbaar (${e.message}); kindgebonden budget ${jaar} blijft zoals het was.`);
    return { bedragen: vorige, melding: null };
  }
  try {
    const b = o.kindgebondenBudgetBedragen(html, jaar);
    const fouten = [...o.controleerKgb(b, vermogen), ...(vorige ? o.sprongen(vorige, b) : [])];
    if (fouten.length) return { bedragen: vorige, melding: [`Kindgebonden budget ${jaar}: controles niet gehaald`, fouten] };
    const { vermogen: _dubbel, ...bedragen } = b;
    return { bedragen: { ...bedragen, bron: url }, melding: null };
  } catch (e) {
    return { bedragen: vorige, melding: [`Kindgebonden budget ${jaar}: bekendmaking niet uit te lezen`, [e.message, url]] };
  }
}

const zonderDatum = (d) => JSON.stringify(d && { ...d, gecontroleerd: undefined }, (k, v) => (v === Infinity ? 'oneindig' : v));

/** Betaaldatums: apart van de bedragen, zodat een fout hier de bedragen nooit tegenhoudt (en andersom). */
async function werkBetaaldataBij(vandaag) {
  try {
    const oud = existsSync(BETAALDATA) ? JSON.parse(readFileSync(BETAALDATA, 'utf8')) : { data: [] };
    const data = o.voegBetaaldataSamen(oud.data, o.betaaldata(await haal(BETAALDATA_URL)));
    if (JSON.stringify(data) === JSON.stringify(oud.data)) { console.log(`✓ Betaaldatums ongewijzigd (${data.length} bekend)`); return false; }
    writeFileSync(BETAALDATA, `${JSON.stringify({ opgehaald: vandaag, bron: BETAALDATA_URL, data }, null, 1)}\n`);
    console.log(`✓ Betaaldatums bijgewerkt: ${data.length} bekend, tot ${data.at(-1).datum}`);
    return true;
  } catch (e) {
    console.warn(`✗ Betaaldatums niet bijgewerkt: ${e.message}`);
    return false;
  }
}

async function main() {
  const vandaag = new Date().toISOString().slice(0, 10);
  const nu = Number(vandaag.slice(0, 4));
  const vorig = existsSync(BESTAND) ? (await import(`${pathToFileURL(BESTAND)}?t=${Date.now()}`)).OFFICIEEL : {};
  const kandidaten = [...new Set([...Object.keys(vorig).map(Number).filter((j) => j >= nu), Math.max(2027, nu), nu + 1])].sort();

  const betaald = await werkBetaaldataBij(vandaag);

  let html;
  try {
    html = Object.fromEntries(await Promise.all(Object.entries(VAST).map(async ([k, url]) => [k, await haal(url)])));
  } catch (e) {
    console.warn(`✗ Bron niet bereikbaar (${e.message}); de vorige bedragen blijven staan.`);
    return uitvoer('gewijzigd', String(betaald));
  }

  const nieuw = { ...vorig };
  const meldingen = [];
  for (const jaar of kandidaten) {
    const bekend = !!vorig[jaar];
    let d;
    try {
      d = leesJaar(html, await haal(kotUrl(jaar), { mag404: true }), jaar, vandaag);
    } catch (e) {
      if (bekend) meldingen.push([`Officiële bedragen ${jaar}: bronpagina niet meer uit te lezen`, [e.message]]);
      else console.log(`• ${jaar}: nog niet (volledig) gepubliceerd – ${e.message}`);
      continue;
    }
    const kgb = await kgbBedragen(jaar, d.kindgebondenBudget.vermogen, vorig[jaar]?.kindgebondenBudget.bedragen, { vandaag });
    if (kgb.bedragen) d.kindgebondenBudget.bedragen = kgb.bedragen;
    if (kgb.melding) meldingen.push(kgb.melding);
    const fouten = o.controleer(d);
    if (fouten.length) {
      meldingen.push([`Officiële bedragen ${jaar}: controles niet gehaald`, fouten]);
      continue;
    }
    const groot = bekend ? o.sprongen(vorig[jaar], d) : [];
    if (groot.length) {
      meldingen.push([`Officiële bedragen ${jaar}: grote wijziging, graag nakijken`, groot]);
      continue;
    }
    if (!bekend) console.log(`✓ Nieuw jaar: officiële bedragen ${jaar} compleet gepubliceerd`);
    else if (zonderDatum(vorig[jaar]) !== zonderDatum(d)) console.log(`✓ Officiële bedragen ${jaar} gewijzigd`);
    else console.log(`✓ ${jaar} ongewijzigd (gecontroleerd ${vandaag})`);
    nieuw[jaar] = d;
  }
  for (const [titel, regels] of meldingen) {
    console.error(`✗ ${titel}:\n  ${regels.join('\n  ')}`);
    await issue(titel, regels);
  }

  const inhoudGewijzigd = Object.keys(nieuw).some((j) => zonderDatum(vorig[j]) !== zonderDatum(nieuw[j]));
  writeFileSync(BESTAND, o.alsModule(nieuw));
  uitvoer('gewijzigd', String(inhoudGewijzigd || betaald));
  console.log(inhoudGewijzigd ? '→ Bedragen bijgewerkt' : '→ Geen inhoudelijke wijziging');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
