// Telt welke gevonden organisaties zelf om contact vragen. In het openbare logboek staan alleen
// aantallen; de lijst zelf gaat versleuteld naar wie de sleutel heeft (zie agents/bezoek.js).
import { maakApi } from '../scripts/supabase-installeren.js';
import { maakOpslag } from './opslag.js';
import { haal } from './net.js';
import { versleutel } from './bezoek.js';
import { bekijk } from './uitnodiging.js';

try { versleutel({}, process.env.LEES_SLEUTEL); } catch { console.log('Geen geldige leessleutel.'); process.exit(1); }
const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
const leads = await opslag.sql(`select id, organisatie, website, segment from agents.leads where website is not null and toestemming <> 'uitgeschreven' and status <> 'afgevallen' order by id`);
const uit = [], stand = {};
let i = 0;
const einde = Date.now() + 24 * 60000;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (i < leads.length && Date.now() < einde) {
    const l = leads[i++];
    let r; try { r = await bekijk(l.website, haal); } catch { r = { stand: 'fout', niet: null, uit: [] }; }
    stand[r.stand] = (stand[r.stand] || 0) + 1;
    if (r.niet || r.uit.length) uit.push({ id: l.id, o: l.organisatie, s: l.segment, niet: r.niet, uit: r.uit });
  }
}));
console.log(`${leads.length} organisaties, ${Object.values(stand).reduce((a, b) => a + b, 0)} bekeken.`);
console.log(`VERSLEUTELD ${versleutel({ totaal: leads.length, stand, uit }, process.env.LEES_SLEUTEL)}`);
process.exit(0);
