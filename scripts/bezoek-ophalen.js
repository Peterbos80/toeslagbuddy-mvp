// Bezoekcijfers voor het dagverslag aan de eigenaar. Alleen te draaien in een werksessie.
// Maakt een tijdelijke sleutel, laat agents.yml de cijfers versleuteld in het openbare log zetten
// en opent ze hier. De geheime helft staat alleen in het geheugen en verdwijnt daarna.
// Zet de uitkomst nooit in de repository, een issue of een commit.
//   node scripts/bezoek-ophalen.js            bezoek
//   node scripts/bezoek-ophalen.js bedrijf    ook de totalen van de organisatie, voor de CEO en de audit
//   node scripts/bezoek-ophalen.js uitnodigingen    welke organisaties zelf om contact vragen (duurt tot 25 minuten)
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ontsleutel } from '../agents/bezoek.js';

const REPO = 'repos/Peterbos80/toeslagbuddy-mvp/actions';
const TAK = 'claude/toeslagbuddy-mvp';
const wacht = (s) => new Promise((r) => setTimeout(r, s * 1000));

/** De run die er vóór de start nog niet was; nooit een oudere run. */
export const nieuweRun = (voor, na) => na.find((id) => !voor.includes(id)) || null;

/** De versleutelde regel uit het log, niet het script dat hem afdrukt. */
export const regelUit = (log) => [...log.matchAll(/VERSLEUTELD ([A-Za-z0-9+/=]+(?:\.[A-Za-z0-9+/=]+){3})/g)].pop()?.[1] || null;

export async function haalOp({ gh, pauze = wacht, wat = '', tak = TAK, taak = 'bezoek', extra = {} }) {
  const runs = () => gh(`${REPO}/workflows/agents.yml/runs?per_page=10&event=workflow_dispatch`).workflow_runs.map((r) => r.id);
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
  const voor = runs();
  gh(`${REPO}/workflows/agents.yml/dispatches`, { ref: tak, inputs: { ...(wat ? { wat } : {}), ...extra, leessleutel: publicKey.export({ type: 'spki', format: 'der' }).toString('base64') } });
  let id = null;
  for (let i = 0; i < 10 && !id; i++) { await pauze(3); id = nieuweRun(voor, runs()); }
  if (!id) throw new Error('De run is niet gestart.');
  for (let i = 0; i < (wat === 'uitnodigingen' ? 420 : 40); i++) {
    const job = gh(`${REPO}/runs/${id}/jobs`).jobs.find((j) => j.name === taak);
    if (job?.status === 'completed') {
      const regel = regelUit(gh(`${REPO}/jobs/${job.id}/logs`, null, true));
      if (job.conclusion !== 'success' || !regel) throw new Error(`Geen cijfers in run ${id} (${job.conclusion}).`);
      return ontsleutel(regel, privateKey.export({ type: 'pkcs8', format: 'pem' }));
    }
    await pauze(4);
  }
  throw new Error(`Run ${id} is nog niet klaar.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.GITHUB_ACTIONS) throw new Error('Niet in GitHub Actions: het log is openbaar.');
  const gh = (pad, invoer, tekst) => {
    const uit = execFileSync('gh', ['api', pad, ...(invoer ? ['-X', 'POST', '--input', '-'] : [])], { input: invoer ? JSON.stringify(invoer) : undefined, encoding: 'utf8', maxBuffer: 5e7, stdio: ['pipe', 'pipe', 'inherit'] });
    return tekst ? uit : uit.trim() ? JSON.parse(uit) : null;
  };
  console.log(JSON.stringify(await haalOp({ gh, wat: ['bedrijf', 'uitnodigingen', 'gedrag'].includes(process.argv[2]) ? process.argv[2] : '', tak: process.env.TAK || TAK }), null, 1));
}
