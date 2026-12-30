// De eigen post meelezen en beantwoorden vanuit een werksessie. Alles gaat versleuteld, want het log is openbaar.
// Zet de uitkomst nooit in de repository, een issue of een commit.
//   node scripts/post.js                 openstaande antwoorden, contacten en wat er verstuurd is
//   node scripts/post.js zoek            eerst de websites van redacties opnieuw lezen
//   node scripts/post.js antwoord <id> <bestand.txt>   antwoord sturen (sluit zelf eerlijk af met 'gemaakt met hulp van AI')
//   node scripts/post.js klaar <id>      geen antwoord nodig
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { versleutel } from '../agents/bezoek.js';
import { haalOp } from './bezoek-ophalen.js';

if (process.env.GITHUB_ACTIONS) throw new Error('Niet in GitHub Actions: het log is openbaar.');
const gh = (pad, invoer, tekst) => {
  const uit = execFileSync('gh', ['api', pad, ...(invoer ? ['-X', 'POST', '--input', '-'] : [])], { input: invoer ? JSON.stringify(invoer) : undefined, encoding: 'utf8', maxBuffer: 5e7, stdio: ['pipe', 'pipe', 'inherit'] });
  return tekst ? uit : uit.trim() ? JSON.parse(uit) : null;
};
const tak = process.env.TAK || 'claude/toeslagbuddy-mvp';
const [wat, id, bestand] = process.argv.slice(2);
const r = await haalOp({ gh, wat: 'post', tak, taak: 'post', extra: wat === 'zoek' ? { opnieuw: 'true' } : {} });
if (wat === 'antwoord' || wat === 'klaar') {
  const open = r.open.find((o) => String(o.id) === id);
  if (!open) throw new Error('Dit bericht staat niet open.');
  const tekst = wat === 'antwoord' ? readFileSync(bestand, 'utf8').trim() : '';
  if (wat === 'antwoord' && (tekst.length < 20 || tekst.length > 5000)) throw new Error('Het antwoord is te kort of te lang.');
  gh('repos/Peterbos80/toeslagbuddy-mvp/actions/workflows/agents.yml/dispatches', { ref: tak, inputs: { bericht: versleutel({ id: open.id, tekst }, r.sleutel) } });
  console.log(`Doorgegeven: ${wat} voor ${open.naam}. Controleer over een minuut met: node scripts/post.js`);
} else {
  delete r.sleutel;
  console.log(JSON.stringify(r, null, 1));
}
