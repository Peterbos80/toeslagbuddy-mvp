// Houdt een Supabase-project op het gratis plan actief (zie .github/workflows/supabase-wakker.yml).
// Gebruikt alleen de openbare url en anon key uit site.config.js.
import config from '../site.config.js';

export async function wekker({ url, sleutel }, haal = fetch) {
  if (!url || !sleutel) return { gedaan: false, reden: 'Supabase is nog niet ingesteld in site.config.js' };
  const kop = { apikey: sleutel, Authorization: `Bearer ${sleutel}` };
  // Een echte databasevraag telt als activiteit; RLS geeft gewoon een lege lijst terug
  const r = await haal(`${url.replace(/\/$/, '')}/rest/v1/berichten?select=id&limit=1`, { headers: kop });
  return { gedaan: true, status: r.status };
}

// Bestaan de functies waar kantoren en cliënten op rekenen, en weigeren ze wie er niet hoort?
// Alles met een verzonnen link en zonder inlog: er wordt niets gelezen of bewaard.
const NIEMAND = '11111111-1111-4111-8111-111111111111';
export const POORTEN = [
  ['Cliëntlink openen', 'formulier_openen', { p_id: NIEMAND, p_code: 'a'.repeat(24) }, /link_ongeldig/],
  ['Cliëntlink versturen', 'formulier_insturen', { p_id: NIEMAND, p_code: 'a'.repeat(24), p_inhoud: {} }, /link_ongeldig|ongeldige/],
  ['CRM openen zonder inlog', 'crm_openen', {}, /permission denied/],
  ['Eerdere dag zonder inlog', 'crm_kopie_dagen', {}, /permission denied/],
];
export async function poorten({ url, sleutel }, haal = fetch) {
  const uit = [];
  for (const [naam, functie, args, moet] of POORTEN) {
    const r = await haal(`${url.replace(/\/$/, '')}/rest/v1/rpc/${functie}`, { method: 'POST', headers: { apikey: sleutel, Authorization: `Bearer ${sleutel}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const { message = '' } = (await r.json().catch(() => null)) || {};
    uit.push({ naam, goed: !r.ok && moet.test(message), status: r.status });
  }
  return uit;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const uit = await wekker({ url: config.pro.supabaseUrl, sleutel: config.pro.supabaseAnonKey });
  console.log(uit.gedaan ? `Supabase gewekt (HTTP ${uit.status})` : uit.reden);
  if (uit.gedaan && uit.status >= 500) process.exitCode = 1;
  if (uit.gedaan) for (const p of await poorten({ url: config.pro.supabaseUrl, sleutel: config.pro.supabaseAnonKey })) {
    console.log(`${p.goed ? '✓' : '✗'} ${p.naam} (HTTP ${p.status})`);
    if (!p.goed) process.exitCode = 1;
  }
}
