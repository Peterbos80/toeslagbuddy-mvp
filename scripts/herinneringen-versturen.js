// Verstuurt de herinneringen van vandaag (Nederlandse tijd) via Brevo.
// Dagelijks door .github/workflows/herinneringen.yml. Idempotent: een
// herinnering met dezelfde naam gaat hoogstens één keer de deur uit.
//   node scripts/herinneringen-versturen.js [--datum=jjjj-mm-dd] [--droog]
import config from '../site.config.js';
import { vandaag, LIJSTEN } from '../src/calc/herinneringen.js';
import { maakBrevo, zorgVoorLijsten, verstuur } from './brevo.js';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const datum = arg('datum') || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
const droog = process.argv.includes('--droog');

if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
  console.error(`Ongeldige datum: ${datum}`);
  process.exit(1);
}
const mails = vandaag(datum);
if (!mails.length) {
  console.log(`${datum}: geen herinneringen vandaag.`);
  process.exit(0);
}
for (const m of mails) console.log(`${datum}: ${LIJSTEN[m.lijst].naam} – ${m.titel}`);
if (droog) process.exit(0);

const roep = maakBrevo({ sleutel: process.env.BREVO_API_KEY });
const lijsten = await zorgVoorLijsten(roep);
const opties = { afzender: { email: config.contactEmail, name: config.naam }, basis: config.url, beheerder: config.bedrijf?.naam || config.naam, contact: config.contactEmail };
let fout = false;
for (const m of mails) {
  try {
    const r = await verstuur(roep, m, lijsten[m.lijst], opties);
    console.log(`✓ ${r.naam}: ${r.status}`);
  } catch (e) {
    fout = true;
    console.error(`✗ ${m.id}: ${e.message}`);
  }
}
process.exit(fout ? 1 : 0);
