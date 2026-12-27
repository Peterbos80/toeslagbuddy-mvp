// Start één run van de agentorganisatie (GitHub Actions: .github/workflows/agents.yml).
//   node agents/draai.js            normale run
//   node agents/draai.js --rapport  ook meteen het weekrapport maken
// De logs van deze repository zijn openbaar: hier verschijnen alleen aantallen.
import { appendFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { maakApi } from '../scripts/supabase-installeren.js';
import { maakClient } from '../scripts/partners/tradetracker.js';
import { maakOpslag } from './opslag.js';
import { draai, bordMarkdown } from './orkestrator.js';
import { haal, maakVerstuurder } from './net.js';
import { maakZoekbron, nieuweBronnen } from '../scripts/zoekdata.js';

export { haal, maakVerstuurder };

const ROOT = join(import.meta.dirname, '..');
const REPO = process.env.GITHUB_REPOSITORY || '';
export const BORD_TITEL = 'Agents: opdrachtenbord';

const lees = (pad) => { try { return JSON.parse(readFileSync(join(ROOT, pad), 'utf8')); } catch { return null; } };
const html = (pad) => { try { return readFileSync(join(ROOT, 'dist', pad, 'index.html'), 'utf8'); } catch { return null; } };
const bestaat = (pad) => existsSync(join(ROOT, 'dist', pad.split('#')[0], 'index.html'));

async function github(pad, opties = {}) {
  if (!process.env.GITHUB_TOKEN || !REPO) return null;
  const r = await fetch(`https://api.github.com/repos/${REPO}/${pad}`, { ...opties, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000) });
  return r.ok ? r.json() : null;
}

export async function tradetracker(van, tot, { klant, siteID = process.env.TRADETRACKER_SITE_ID } = {}) {
  const customerID = process.env.TRADETRACKER_CUSTOMER_ID, passphrase = process.env.TRADETRACKER_PASSPHRASE;
  if (!klant && (!customerID || !passphrase)) return null;
  try {
    const c = klant || maakClient({ customerID, passphrase });
    await c.inloggen();
    let sites = siteID ? [siteID] : [];
    if (!sites.length) sites = (await c.sites()).map((s) => s.ID).filter(Boolean);
    const uit = [];
    for (const s of sites) for (const t of await c.transacties(s, { registrationDateFrom: van, registrationDateTo: tot })) uit.push({ dag: String(t.registrationDate || '').slice(0, 10), commissie: Number(String(t.commission ?? 0).replace(',', '.')) || 0, status: String(t.transactionStatus || '') });
    return uit.filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dag));
  } catch { return null; }
}

/** Eén vast issue als opdrachtenbord; alleen een issue dat door de bot zelf is gemaakt. */
async function werkBordBij(tekst) {
  const open = await github('issues?state=open&creator=github-actions%5Bbot%5D&per_page=100');
  if (!open) return 'overgeslagen';
  const bestaand = open.find((i) => i.title === BORD_TITEL && !i.pull_request);
  const r = await github(bestaand ? `issues/${bestaand.number}` : 'issues', { method: bestaand ? 'PATCH' : 'POST', body: JSON.stringify({ title: BORD_TITEL, body: tekst }) });
  return r ? 'bijgewerkt' : 'mislukt';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.env.SUPABASE_ACCESS_TOKEN, ref = process.env.SUPABASE_PROJECT_REF;
  if (!token || !ref) { console.log('Geen Supabase-sleutels: de agents blijven uit.'); process.exit(0); }
  const nu = new Date();
  const api = maakApi({ token, ref });
  const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
  let stand;
  try {
    // Net een sleutel voor zoekcijfers toegevoegd? Dan deze run al ophalen
    const meteen = nieuweBronnen(await opslag.geheugen('zoekdata', {})).length ? ['cijfers.zoekdata'] : [];
    // De database start zelf ook runs; is die net bezig, dan wachten we even
    for (let i = 0; i < 6 && (!stand || stand.bezet); i++) {
      if (i) await new Promise((r) => setTimeout(r, 60000));
      stand = await draai({ opslag, lees, bestaat, html, haal, web: fetch, zoekbron: maakZoekbron(), github, tradetracker, verstuur: maakVerstuurder(process.env.BREVO_API_KEY), nu, wie: process.env.GITHUB_RUN_ID || 'handmatig', plek: 'github' }, { rapport: process.argv.includes('--rapport') ? true : null, meteen });
    }
  } catch (e) {
    // Foutmeldingen van de database kunnen gegevens bevatten: alleen de eerste woorden tonen
    console.error(`✗ De orkestrator stopte: ${/relation "agents|schema "agents/.test(e.message) ? 'de database is nog niet bijgewerkt (start Supabase installeren)' : e.message.slice(0, 80).replace(/["'][^"']*["']?/g, '…')}`);
    process.exit(1);
  }
  if (stand.bezet) { console.log('Er loopt al een run.'); process.exit(0); }
  const per = {};
  for (const g of stand.gedaan) (per[g.soort] ||= { n: 0, nieuw: 0 }), per[g.soort].n++, (per[g.soort].nieuw += g.nieuw), (per[g.soort].let_op ||= g.let_op);
  for (const [soort, p] of Object.entries(per)) console.log(`✓ ${soort}: ${p.n}×${p.nieuw ? ', iets nieuws' : ''}${p.let_op ? ', let op (zie /beheer/)' : ''}`);
  for (const m of stand.mislukt) console.log(`✗ ${m.soort}`);
  console.log(`Weekrapport: ${stand.rapport ? `${stand.rapport.week} gemaakt` : 'niet aan de beurt'}`);
  console.log(`Opdrachtenbord: ${await werkBordBij(bordMarkdown(stand, nu))} (${stand.bord.length} open)`);
  // Eén verbetering per run automatisch terugdraaien (agents.yml, taak 'terugdraaien')
  const terug = stand.bord.find((t) => t.soort === 'product.terugdraaien' && /^[0-9a-f]{7,40}$/.test(t.invoer?.commit || ''));
  if (terug && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `terug=${JSON.stringify({ sleutel: terug.sleutel, commit: terug.invoer.commit })}\n`);
}
