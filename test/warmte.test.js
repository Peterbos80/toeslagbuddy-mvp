import test from 'node:test';
import assert from 'node:assert/strict';
import { maxWarmtekosten, noodfonds, noodfondsStatus, NOODFONDS } from '../src/calc/warmte.js';

test('warmte: gelijk aan de voorbeelden van de ACM bij 25 GJ', () => {
  const nieuw = maxWarmtekosten(25, 2027);
  const oud = maxWarmtekosten(25, 2026);
  assert.equal(Math.round(nieuw.totaal), 2386); // ACM: € 2.386
  assert.equal(Math.round(nieuw.totaal - oud.totaal), 534); // ACM: € 534 meer
  assert.ok(Math.abs(nieuw.vast - 903.53) <= 0.02); // ACM: € 903,53 vast
  assert.ok(Math.abs(oud.vast - 827.91) <= 0.02);
  assert.equal(maxWarmtekosten(-3, 2027).verbruik, 0);
  assert.throws(() => maxWarmtekosten(10, 2030));
});

test('noodfonds: 8% onder 130%, 10% tussen 130% en 200%, daarboven niet', () => {
  // Voorbeeld van het fonds: inkomen € 2.000 → € 160 per maand of meer
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 2000, kosten: 160 }).recht, true);
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 2000, kosten: 140 }).recht, false);
  const r = noodfonds({ volwassenen: 1, inkomen: 2000, kosten: 260 });
  assert.equal(r.grens, 0.08);
  assert.equal(r.steun, 600); // helft van € 100 × 12
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 3000, kosten: 320 }).grens, 0.1);
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 3700, kosten: 900 }).reden, 'inkomen');
});

test('noodfonds: minimum, maximum, onder het sociaal minimum en tweede toets met 2026', () => {
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 2000, kosten: 161 }).steun, NOODFONDS.min);
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 2000, kosten: 900 }).steun, NOODFONDS.max);
  assert.equal(noodfonds({ volwassenen: 1, inkomen: 500, kosten: 150 }).drempel, 137.6); // 8% van € 1.720
  const t = noodfonds({ volwassenen: 1, inkomen: 3500, kosten: 400 }); // boven de grens van 2025, onder die van 2026
  assert.equal(t.recht, true);
  assert.equal(t.jaar, 2026);
  assert.equal(noodfonds({ volwassenen: 9, inkomen: 3000, kosten: 400 }).recht, true); // 5 of meer volwassenen
});

test('noodfonds: open van 4 januari tot en met 7 mei 2027', () => {
  assert.equal(noodfondsStatus(new Date(2026, 11, 24)), 'straks');
  assert.equal(noodfondsStatus(new Date(2027, 0, 4)), 'open');
  assert.equal(noodfondsStatus(new Date(2027, 4, 7, 23)), 'open');
  assert.equal(noodfondsStatus(new Date(2027, 4, 8)), 'dicht');
});
