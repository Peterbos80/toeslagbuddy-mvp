// Voice-over met Google Cloud Text-to-Speech (Chirp 3 HD: de meest menselijke
// Nederlandse stemmen van Google). Vervangt Piper + Chatterbox zodra de
// GitHub-secret GOOGLE_TTS_KEY bestaat.
//
//   GOOGLE_TTS_KEY=… node scripts/video/stem_google.js --teksten /tmp/teksten.json --uit /tmp/stem
//
// teksten.json: {"<video>-<scene>": "tekst", ...} (uit uitleg.js --teksten).
// Schrijft <uit>/<naam>.wav en <uit>/stem.json, net als uitleg_stem.py.
//
// Kosten: Google geeft elke maand een gratis hoeveelheid tekens voor Chirp 3 HD
// (zie de prijspagina). Eén volledige ronde is enkele duizenden tekens. Als
// extra rem stopt dit script boven GOOGLE_TTS_MAX_TEKENS (standaard 60.000).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const API = 'https://texttospeech.googleapis.com/v1';
// Eerste die bestaat wint; met GOOGLE_TTS_STEM kies je zelf (bijv. nl-NL-Chirp3-HD-Aoede)
export const VOORKEUR = ['Charon', 'Iapetus', 'Orus', 'Achird', 'Aoede', 'Kore', 'Leda'];

export async function kiesStem({ sleutel, haal = fetch, gewenst = '' }) {
  if (gewenst) return gewenst;
  const r = await haal(`${API}/voices?languageCode=nl-NL&key=${encodeURIComponent(sleutel)}`);
  if (!r.ok) throw new Error(`Google TTS stemmenlijst: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  const namen = ((await r.json()).voices || []).map((v) => v.name).filter((n) => /^nl-NL-Chirp3-HD-/.test(n));
  if (!namen.length) throw new Error('Geen Nederlandse Chirp 3 HD-stem beschikbaar voor dit project');
  for (const v of VOORKEUR) if (namen.includes(`nl-NL-Chirp3-HD-${v}`)) return `nl-NL-Chirp3-HD-${v}`;
  return namen[0];
}

export async function spreek({ sleutel, stem, tekst, haal = fetch, tempo = 0.95 }) {
  const verzoek = (audioConfig) =>
    haal(`${API}/text:synthesize?key=${encodeURIComponent(sleutel)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: { text: tekst }, voice: { languageCode: 'nl-NL', name: stem }, audioConfig }),
    });
  const basis = { audioEncoding: 'LINEAR16', sampleRateHertz: 24000 };
  let r = await verzoek({ ...basis, speakingRate: tempo });
  // Niet elke stem kent speakingRate: dan zonder
  if (r.status === 400) r = await verzoek(basis);
  if (!r.ok) throw new Error(`Google TTS: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  const { audioContent } = await r.json();
  if (!audioContent) throw new Error('Google TTS gaf geen audio terug');
  return Buffer.from(audioContent, 'base64'); // LINEAR16 = WAV met header
}

export async function voerUit({ argv = process.argv.slice(2), env = process.env, haal = fetch, log = console.log } = {}) {
  const arg = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);
  const sleutel = env.GOOGLE_TTS_KEY;
  if (!sleutel) throw new Error('Zet eerst de GitHub-secret GOOGLE_TTS_KEY');
  const teksten = JSON.parse(readFileSync(arg('--teksten'), 'utf8'));
  const uit = arg('--uit');
  const max = Number(env.GOOGLE_TTS_MAX_TEKENS || 60000);
  const totaal = Object.values(teksten).reduce((n, t) => n + String(t).length, 0);
  if (totaal > max) throw new Error(`${totaal} tekens is meer dan de rem van ${max} (GOOGLE_TTS_MAX_TEKENS)`);
  mkdirSync(uit, { recursive: true });
  const stem = await kiesStem({ sleutel, haal, gewenst: env.GOOGLE_TTS_STEM || '' });
  log(`Stem: ${stem} (${totaal} tekens)`);
  for (const [naam, tekst] of Object.entries(teksten)) {
    writeFileSync(join(uit, `${naam}.wav`), await spreek({ sleutel, stem, tekst, haal }));
    log(`✓ ${naam}`);
  }
  writeFileSync(join(uit, 'stem.json'), JSON.stringify({ stem: `google-${stem}`, spreker: null }));
  return { stem, tekens: totaal };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  voerUit().catch((e) => {
    console.error(`✗ ${e.message.replace(/key=[^&\s]+/g, 'key=***')}`);
    process.exit(1);
  });
}
