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

const ROOT = join(import.meta.dirname, '..');
const REPO = process.env.GITHUB_REPOSITORY || '';
export const BORD_TITEL = 'Agents: opdrachtenbord';

/** Openbare pagina ophalen: met tijdslimiet, maximale grootte en een neutrale naam. */
export async function haal(url, { ms = 20000, max = 3e6 } = {}) {
  try {
    if (!/^https?:\/\//.test(url)) return { status: 0, tekst: '', fout: 'geen webadres' };
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; bronnencheck/1.0)', 'accept-language': 'nl' }, redirect: 'follow', signal: AbortSignal.timeout(ms) });
    if (Number(r.headers.get('content-length')) > max) return { status: 413, tekst: '', url: r.url };
    const buf = Buffer.from(await r.arrayBuffer());
    const soort = r.headers.get('content-type') || '';
    return { status: r.status, tekst: new TextDecoder(/iso-8859-1|windows-1252/i.test(soort) ? 'windows-1252' : 'utf-8').decode(buf.subarray(0, max)), url: r.url };
  } catch (e) { return { status: 0, tekst: '', fout: e.name === 'TimeoutError' ? 'duurde te lang' : (e.cause?.code || e.message) }; }
}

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

/** Mail via Brevo: platte tekst, namens de eigenaar, met een afmeldkop voor mailprogramma's. */
export function maakVerstuurder(sleutel, haalFn = fetch) {
  if (!sleutel) return null;
  return async ({ adres, onderwerp, tekst, afmelden }) => {
    try {
      const r = await haalFn('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', headers: { 'api-key': sleutel, 'content-type': 'application/json', accept: 'application/json' }, signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ sender: { name: 'Peter Bos (ToeslagBuddy)', email: 'info@toeslagbuddy.nl' }, replyTo: { email: 'info@toeslagbuddy.nl' }, to: [{ email: adres }], subject: onderwerp, textContent: tekst, headers: { 'List-Unsubscribe': `<${afmelden}>` }, tags: ['organisaties'] }),
      });
      return r.ok ? 'ok' : 'geweigerd';
    } catch { return 'onzeker'; }
  };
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
    stand = await draai({ opslag, lees, bestaat, html, haal, github, tradetracker, verstuur: maakVerstuurder(process.env.BREVO_API_KEY), nu, wie: process.env.GITHUB_RUN_ID || 'handmatig' }, { rapport: process.argv.includes('--rapport') ? true : null });
  } catch (e) {
    // Foutmeldingen van de database kunnen gegevens bevatten: alleen de eerste woorden tonen
    console.error(`✗ De orkestrator stopte: ${/relation "agents|schema "agents/.test(e.message) ? 'de database is nog niet bijgewerkt (start Supabase installeren)' : e.message.slice(0, 80).replace(/["'][^"']*["']?/g, '…')}`);
    process.exit(1);
  }
  if (stand.bezet) { console.log('Er loopt al een run.'); process.exit(0); }
  const per = {};
  for (const g of stand.gedaan) (per[g.soort] ||= { n: 0, nieuw: 0 }), per[g.soort].n++, (per[g.soort].nieuw += g.nieuw), (per[g.soort].let_op ||= g.let_op);
  for (const [soort, p] of Object.entries(per)) console.log(`✓ ${soort}: ${p.n}×, ${p.nieuw} nieuw${p.let_op ? ', let op (zie /beheer/)' : ''}`);
  for (const m of stand.mislukt) console.log(`✗ ${m.soort}`);
  console.log(`Weekrapport: ${stand.rapport ? `${stand.rapport.week} gemaakt` : 'niet aan de beurt'}`);
  console.log(`Opdrachtenbord: ${await werkBordBij(bordMarkdown(stand, nu))} (${stand.bord.length} open)`);
  // Eén verbetering per run automatisch terugdraaien (agents.yml, taak 'terugdraaien')
  const terug = stand.bord.find((t) => t.soort === 'product.terugdraaien' && /^[0-9a-f]{7,40}$/.test(t.invoer?.commit || ''));
  if (terug && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `terug=${JSON.stringify({ sleutel: terug.sleutel, commit: terug.invoer.commit })}\n`);
}
