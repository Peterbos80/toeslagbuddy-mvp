import { test } from 'node:test';
import assert from 'node:assert/strict';
import { versleutel } from '../agents/bezoek.js';
import { haalOp, nieuweRun, regelUit } from '../scripts/bezoek-ophalen.js';

test('bezoekcijfers: altijd de nieuwe run, nooit een oudere', () => {
  assert.equal(nieuweRun([3, 2], [3, 2]), null);
  assert.equal(nieuweRun([3, 2], [4, 3, 2]), 4);
});

test('bezoekcijfers: de cijfers komen terug en staan nergens leesbaar in het log', async () => {
  const cijfers = { bezoeken: { vandaag: 12345 }, weergaven: { vandaag: 67890 } };
  let sleutel, log, gevraagd = 0;
  const gh = (pad, invoer, tekst) => {
    if (invoer) { sleutel = invoer.inputs.leessleutel; log = `run: echo "VERSLEUTELD $X"\n2026-12-26T10:00:00Z VERSLEUTELD ${versleutel(cijfers, sleutel)}\n`; return null; }
    if (pad.includes('/runs?')) return { workflow_runs: (++gevraagd > 2 ? [9, 8] : [8]).map((id) => ({ id })) };
    if (pad.endsWith('/jobs')) { assert.match(pad, /\/runs\/9\//); return { jobs: [{ name: 'bezoek', id: 1, status: 'completed', conclusion: 'success' }] }; }
    assert.ok(tekst); return log;
  };
  assert.deepEqual(await haalOp({ gh, pauze: async () => {} }), cijfers);
  assert.doesNotMatch(log, /12345|67890/);
  assert.equal(regelUit('VERSLEUTELD $X'), null);
});
