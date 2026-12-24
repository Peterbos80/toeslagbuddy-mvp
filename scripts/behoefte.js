// Behoeftescanner (elke dag, .github/workflows/behoefte.yml). Leest de
// gebouwde site (dist/), het nieuws en – met een GoatCounter-sleutel – welke
// onderwerpen Helder niet kon beantwoorden. Schrijft data/behoefte.json en
// werkt één vast GitHub-issue bij.
//   node scripts/behoefte.js     (na node build.js)
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { analyseer, rapportMarkdown } from './behoefte-lib.js';
import { NIEUWSTE_JAAR } from '../src/calc/params-officieel.js';
import config from '../site.config.js';

const DIST = join(import.meta.dirname, '../dist');
const TITEL = 'Behoeftescan: wat mensen zoeken en wat nog ontbreekt';

function titels() {
  const uit = new Map();
  const loop = (map, slug) => {
    for (const naam of readdirSync(map)) {
      const pad = join(map, naam);
      if (statSync(pad).isDirectory()) { if (!['js', 'css', 'img', 'video', 'en', 'beheer', 'stijl'].includes(naam)) loop(pad, `${slug}${naam}/`); continue; }
      if (naam !== 'index.html') continue;
      const html = readFileSync(pad, 'utf8');
      if (/<meta[^>]+robots[^>]+noindex/i.test(html) || /http-equiv="refresh"/i.test(html)) continue;
      const t = html.match(/<title>([^<]*)<\/title>/)?.[1];
      if (t) uit.set(slug, t.replace(/&amp;/g, '&'));
    }
  };
  loop(DIST, '/');
  return uit;
}

async function goatcounterHits() {
  const token = process.env.GOATCOUNTER_TOKEN;
  const code = config.analytics?.goatcounterCode;
  if (!token || !code) return null;
  const eind = new Date();
  const begin = new Date(eind.getTime() - 7 * 86400000);
  const url = `https://${code}.goatcounter.com/api/v0/stats/hits?start=${begin.toISOString().slice(0, 10)}&end=${eind.toISOString().slice(0, 10)}&limit=200`;
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) { console.log(`✗ GoatCounter: HTTP ${res.status}`); return null; }
    const d = await res.json();
    return (d.hits || []).map((h) => ({ path: String(h.path || '').replace(/^\//, ''), count: h.count }));
  } catch (e) {
    console.log(`✗ GoatCounter niet bereikbaar: ${e.message}`);
    return null;
  }
}

async function issue(body) {
  const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) return console.log(body);
  const api = `https://api.github.com/repos/${GITHUB_REPOSITORY}/issues`;
  const headers = { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' };
  const open = await fetch(`${api}?state=open&per_page=100`, { headers }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const bestaand = open.find((i) => i.title === TITEL);
  const res = bestaand
    ? await fetch(`${api}/${bestaand.number}`, { method: 'PATCH', headers, body: JSON.stringify({ body }) })
    : await fetch(api, { method: 'POST', headers, body: JSON.stringify({ title: TITEL, body }) });
  console.log(res.ok ? `✓ Issue ${bestaand ? 'bijgewerkt' : 'aangemaakt'}: ${TITEL}` : `✗ Issue mislukt: HTTP ${res.status}`);
}

if (!existsSync(join(DIST, 'js/vraagbaak-index.json'))) {
  console.error('Eerst de site bouwen: node build.js');
  process.exit(1);
}
const index = JSON.parse(readFileSync(join(DIST, 'js/vraagbaak-index.json'), 'utf8'));
const nieuwsBestand = join(import.meta.dirname, '../data/nieuws.json');
const nieuwsData = existsSync(nieuwsBestand) ? JSON.parse(readFileSync(nieuwsBestand, 'utf8')) : {};
const nieuws = nieuwsData.items || [];
const hits = await goatcounterHits();
const rapport = analyseer({ index, nieuws, kandidaten: nieuwsData.kandidaten || [], hits: hits || [], titels: titels(), nieuwsteJaar: NIEUWSTE_JAAR, nu: new Date() });
writeFileSync(join(import.meta.dirname, '../data/behoefte.json'), `${JSON.stringify(rapport, null, 2)}\n`);
console.log(`✓ Behoeftescan: ${rapport.helder.length} Helder-onderwerpen, ${rapport.nieuws.length} nieuwsgaten, ${rapport.momenten.filter((m) => !m.bestaat).length} ontbrekende momenten, ${rapport.oud.length} oude titels`);
await issue(rapportMarkdown(rapport, { metHelder: hits !== null }));
