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

if (import.meta.url === `file://${process.argv[1]}`) {
  const uit = await wekker({ url: config.pro.supabaseUrl, sleutel: config.pro.supabaseAnonKey });
  console.log(uit.gedaan ? `Supabase gewekt (HTTP ${uit.status})` : uit.reden);
  if (uit.gedaan && uit.status >= 500) process.exitCode = 1;
}
