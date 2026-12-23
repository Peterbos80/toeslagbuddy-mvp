import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { kiesStem, voerUit } from '../scripts/video/stem_google.js';

const json = (o, status = 200) => ({ ok: status < 300, status, json: async () => o, text: async () => JSON.stringify(o) });

test('kiesStem: voorkeursstem uit de Chirp 3 HD-lijst', async () => {
  const haal = async () => json({ voices: [{ name: 'nl-NL-Wavenet-A' }, { name: 'nl-NL-Chirp3-HD-Kore' }, { name: 'nl-NL-Chirp3-HD-Orus' }] });
  assert.equal(await kiesStem({ sleutel: 'k', haal }), 'nl-NL-Chirp3-HD-Orus');
  assert.equal(await kiesStem({ sleutel: 'k', haal, gewenst: 'nl-NL-Chirp3-HD-Leda' }), 'nl-NL-Chirp3-HD-Leda');
});

test('voerUit: schrijft wav per tekst en stem.json; zonder speakingRate bij 400', async () => {
  const map = mkdtempSync(join(tmpdir(), 'stem-'));
  writeFileSync(join(map, 't.json'), JSON.stringify({ 'zorgtoeslag-1': 'Hallo.', 'zorgtoeslag-2': 'Doei.' }));
  const verzoeken = [];
  const haal = async (url, opt) => {
    if (url.includes('/voices')) return json({ voices: [{ name: 'nl-NL-Chirp3-HD-Charon' }] });
    const body = JSON.parse(opt.body);
    verzoeken.push(body);
    if (body.audioConfig.speakingRate) return json({ error: 'nee' }, 400);
    return json({ audioContent: Buffer.from('RIFFtest').toString('base64') });
  };
  const r = await voerUit({ argv: ['--teksten', join(map, 't.json'), '--uit', join(map, 'uit')], env: { GOOGLE_TTS_KEY: 'k' }, haal, log: () => {} });
  assert.equal(r.stem, 'nl-NL-Chirp3-HD-Charon');
  assert.equal(readFileSync(join(map, 'uit', 'zorgtoeslag-1.wav'), 'utf8'), 'RIFFtest');
  assert.ok(existsSync(join(map, 'uit', 'zorgtoeslag-2.wav')));
  assert.equal(JSON.parse(readFileSync(join(map, 'uit', 'stem.json'), 'utf8')).stem, 'google-nl-NL-Chirp3-HD-Charon');
  assert.equal(verzoeken.length, 4);
});

test('voerUit: rem op het aantal tekens en sleutel verplicht', async () => {
  const map = mkdtempSync(join(tmpdir(), 'stem-'));
  writeFileSync(join(map, 't.json'), JSON.stringify({ a: 'x'.repeat(100) }));
  await assert.rejects(voerUit({ argv: ['--teksten', join(map, 't.json'), '--uit', map], env: {}, log: () => {} }), /GOOGLE_TTS_KEY/);
  await assert.rejects(voerUit({ argv: ['--teksten', join(map, 't.json'), '--uit', map], env: { GOOGLE_TTS_KEY: 'k', GOOGLE_TTS_MAX_TEKENS: '50' }, log: () => {} }), /rem/);
});
