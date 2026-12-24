// Draait een verbetering terug die aantoonbaar slechter werkte. Zonder AI: 'git revert', alle
// tests, en alleen dan bewaren. Valt de wijziging buiten de grenzen van de lus, of botst hij
// met later werk, dan blijft de opdracht staan voor de dagelijkse werksessie.
//   node agents/terugdraaien.js '<json: {sleutel, commit}>'     (GitHub Actions, taak 'terugdraaien')
//   node agents/terugdraaien.js --controleer <commit>           (ligt deze commit binnen de grenzen?)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { buitenGrens } from './lus.js';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const SHA = /^[0-9a-f]{7,40}$/;
const KLAAR = 'data/agents/klaar.json';

export function bestandenVan(commit, doe = git) {
  if (!SHA.test(commit || '')) throw new Error('geen geldige commit');
  return doe('show', '--name-only', '--format=', commit).split('\n').filter(Boolean);
}

/** { ok } of { ok: false, reden }. doe = git, test = voert de tests uit en geeft true of false */
export function draaiTerug({ sleutel, commit }, { doe = git, test, vinkAf }) {
  let bestanden;
  try { bestanden = bestandenVan(commit, doe); doe('merge-base', '--is-ancestor', commit, 'HEAD'); } catch { return { ok: false, reden: 'commit niet gevonden' }; }
  const buiten = buitenGrens(bestanden);
  if (buiten.length) return { ok: false, reden: `buiten de grenzen: ${buiten.slice(0, 3).join(', ')}` };
  // klaar.json hoort bij de administratie en blijft staan zoals hij is
  try { doe('revert', '--no-commit', commit); } catch { doe('revert', '--abort'); return { ok: false, reden: 'botst met later werk' }; }
  doe('checkout', 'HEAD', '--', KLAAR);
  if (!test()) { doe('reset', '--hard', 'HEAD'); return { ok: false, reden: 'tests niet groen' }; }
  vinkAf({ sleutel, wat: `Teruggedraaid: ${commit.slice(0, 7)}` });
  doe('add', '-A');
  doe('commit', '-q', '-m', `Teruggedraaid: verbetering ${commit.slice(0, 7)} werkte aantoonbaar slechter`);
  return { ok: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === '--controleer') {
    const buiten = buitenGrens(bestandenVan(process.argv[3]));
    console.log(buiten.length ? `Buiten de grenzen van de lus:\n${buiten.join('\n')}` : 'Binnen de grenzen.');
    process.exit(buiten.length ? 1 : 0);
  }
  const npm = (...a) => { try { execFileSync('npm', a, { stdio: 'inherit', env: { ...process.env, TB_ZONDER_SUPABASE: '1' } }); return true; } catch { return false; } };
  const r = draaiTerug(JSON.parse(process.argv[2]), {
    test: () => npm('test'),
    vinkAf: (x) => { const k = JSON.parse(readFileSync(KLAAR, 'utf8')); k.klaar.push(x); writeFileSync(KLAAR, `${JSON.stringify(k, null, 2)}\n`); },
  });
  console.log(r.ok ? 'Teruggedraaid.' : `Niet automatisch teruggedraaid: ${r.reden}. De opdracht blijft op het bord staan.`);
  process.exit(r.ok ? 0 : 2);
}
