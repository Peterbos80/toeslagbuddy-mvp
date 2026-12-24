// Haalt bij elke publicatie de openbare beoordelingen op (alleen aantallen en
// teksten die zichtbaar mogen zijn) en zet ze in data/beoordelingen.json voor
// build.js. Mislukt het, dan bouwt de site zonder. In het log staan alleen
// aantallen: dat is openbaar.
import { writeFileSync } from 'node:fs';
import config from '../site.config.js';
import { opschonen, score } from '../src/site/beoordelingen.js';

export async function haalBeoordelingen({ url, sleutel, haal = fetch }) {
  const r = await haal(`${url}/rest/v1/rpc/beoordelingen_openbaar`, {
    method: 'POST',
    headers: { apikey: sleutel, Authorization: `Bearer ${sleutel}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return opschonen(await r.json());
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { supabaseUrl: url, supabaseAnonKey: sleutel } = config.pro;
  if (!url || !sleutel) console.log('Beoordelingen: Supabase is niet ingesteld.');
  else {
    const d = await haalBeoordelingen({ url, sleutel });
    writeFileSync(new URL('../data/beoordelingen.json', import.meta.url), JSON.stringify(d));
    console.log(`✓ ${score(d).aantal} beoordelingen opgehaald, waarvan ${d.teksten.length} met zichtbare tekst`);
  }
}
