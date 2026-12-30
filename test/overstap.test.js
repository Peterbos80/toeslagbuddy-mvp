// Zorgverzekering overstappen: de tekst wisselt vanzelf op 1 januari, 1 februari en 12 november.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overstapMoment } from '../src/site/overstap.js';

const op = (d) => overstapMoment(new Date(`${d}T09:00:00`));

test('overstappen: de drie perioden van het jaar', () => {
  for (const [d, fase, voor] of [['2026-11-11', 'wachten', 2027], ['2026-11-12', 'open', 2027], ['2026-12-31', 'open', 2027], ['2027-01-01', 'januari', 2027], ['2027-01-31', 'januari', 2027], ['2027-02-01', 'wachten', 2028]]) {
    const m = op(d);
    assert.deepEqual([m.fase, m.voor], [fase, voor], d);
    assert.ok(m.titel.length <= 60, m.titel);
  }
});

test('overstappen: in januari geen belofte dat het nog tot en met 31 december kan', () => {
  const m = op('2027-01-02');
  for (const t of [m.intro, m.tegel, m.tabel, m.kop, m.uitleg]) assert.doesNotMatch(t, /31 december/);
  assert.match(m.intro, /te laat/);
  assert.match(m.uitleg, /uiterlijk 31 januari 2027/);
  assert.match(m.antwoord, /half november, voor 2028/);
  assert.match(op('2026-12-30').intro, /nog tot en met 31 december 2026/);
});
