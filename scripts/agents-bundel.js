// Zet de agents klaar voor de Edge Function `agents` (supabase/functions/agents).
// De Edge Function gebruikt dezelfde code als GitHub Actions: één organisatie, twee startpunten.
//   node scripts/agents-bundel.js           kopieert agents/ en data/agents/ naar de functie
//   node scripts/agents-bundel.js --nodig   zegt of de versie in Supabase achterloopt (voor agents.yml)
import { appendFileSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { maakApi } from './supabase-installeren.js';

const ROOT = join(import.meta.dirname, '..');
// Wat alleen op GitHub werkt, gaat niet mee
const NIET = ['draai.js', 'controle.js', 'bezoek.js', 'terugdraaien.js', 'verslag.js', 'facebook.js', 'bedrijf.js', 'uitnodiging.js', 'uitnodigingen-tellen.js', 'postvak.js', 'post.js', 'nieuwsbericht.js', 'antwoord.js', 'media.js'];

export function bestanden(root = ROOT) {
  const in_ = (map) => readdirSync(join(root, map)).filter((f) => f.endsWith('.js')).sort().map((f) => `${map}/${f}`);
  return [...in_('agents').filter((f) => !NIET.includes(f.split('/')[1])), ...in_('agents/taken')];
}

/** Vingerafdruk van alles wat in de Edge Function draait. */
export function versie(root = ROOT) {
  const h = createHash('sha256');
  for (const f of [...bestanden(root), 'supabase/functions/agents/index.ts']) h.update(f).update(readFileSync(join(root, f)));
  return h.digest('hex').slice(0, 12);
}

export function bundel(root = ROOT, naar = join(root, 'supabase/functions/agents/code')) {
  rmSync(naar, { recursive: true, force: true });
  for (const f of bestanden(root)) {
    const doel = join(naar, f.replace(/^agents\//, ''));
    mkdirSync(join(doel, '..'), { recursive: true });
    copyFileSync(join(root, f), doel);
  }
  const data = Object.fromEntries(readdirSync(join(root, 'data/agents')).filter((f) => f.endsWith('.json')).sort().map((f) => [`data/agents/${f}`, JSON.parse(readFileSync(join(root, 'data/agents', f), 'utf8'))]));
  writeFileSync(join(naar, 'data.js'), `// Gemaakt door scripts/agents-bundel.js; niet met de hand wijzigen\nexport const VERSIE = '${versie(root)}';\nexport const DATA = ${JSON.stringify(data)};\n`);
  return { bestanden: bestanden(root).length, versie: versie(root) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes('--nodig')) {
    const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref } = process.env;
    let live = null;
    try { live = (await maakApi({ token, ref: ref.trim() }).sql(`select waarde ->> 'versie' as v from agents.geheugen where sleutel = 'code'`))[0]?.v; } catch { /* nog niet geïnstalleerd */ }
    // Alleen bijwerken als de functie al eens is geïnstalleerd (daar komen de geheimen vandaan)
    const nodig = Boolean(live) && live !== versie();
    console.log(`Agents in Supabase: ${live ? (nodig ? 'lopen achter, bijwerken' : 'actueel') : 'nog niet geïnstalleerd'}`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `nodig=${nodig}\n`);
  } else {
    const b = bundel();
    console.log(`✓ ${b.bestanden} bestanden klaargezet, versie ${b.versie}`);
  }
}
