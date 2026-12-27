// Combinatiekorting: de tabellen van de Belastingdienst, letterlijk nagerekend.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iack, iackTabel, arbeidskorting, algemeneHeffingskorting, belastingBox1, IACK, IACK_JAREN } from '../src/calc/iack.js';

test('de korting volgens de tabel: geen, oplopend, maximaal', () => {
  assert.equal(iackTabel(6336, 2027), 0);
  assert.equal(Math.round(iackTabel(20000, 2027)), 1565); // 11,450% × (20.000 − 6.336)
  assert.equal(iackTabel(31891, 2027), 2927);
  assert.equal(iackTabel(60000, 2027), 2927);
  assert.equal(iackTabel(6239, 2026), 0);
  assert.equal(iackTabel(32711, 2026), 3032);
});

test('de tabellen sluiten op elkaar aan (geen sprong bij een grens)', () => {
  for (const j of IACK_JAREN) {
    for (const [tot] of IACK[j].ak.slice(0, -1)) assert.ok(Math.abs(arbeidskorting(tot, j) - arbeidskorting(tot + 1, j)) < 2.5, `arbeidskorting ${j} bij ${tot}`);
    assert.ok(algemeneHeffingskorting(IACK[j].ahk.nul, j) < 3, `algemene heffingskorting ${j}`);
    assert.ok(arbeidskorting(IACK[j].ak.at(-1)[0], j) < 3);
    assert.ok(Math.abs(IACK[j].perc * (IACK[j].vol - IACK[j].drempel) - IACK[j].max) < 2);
  }
  assert.equal(Math.round(belastingBox1(39337, 2027)), 14098);
});

test('je krijgt nooit meer korting dan je belasting betaalt', () => {
  const laag = iack({ jaar: 2027, inkomen: 20000 });
  assert.equal(laag.korting, 1565);
  assert.equal(laag.beperkt, true);
  assert.ok(laag.voordeel < laag.korting && laag.voordeel === laag.belasting);
  const midden = iack({ jaar: 2027, inkomen: 35000 });
  assert.equal(midden.voordeel, 2927);
  assert.equal(midden.beperkt, false);
});

test('voorwaarden: kind, huishouden, inkomen en de minstverdienende partner', () => {
  assert.equal(iack({ inkomen: 30000, kind: false }).recht, false);
  assert.equal(iack({ inkomen: 30000, thuis: false }).recht, false);
  assert.equal(iack({ inkomen: 6000 }).recht, false);
  const meest = iack({ inkomen: 40000, partner: true, inkomenPartner: 25000 });
  assert.deepEqual([meest.recht, meest.bijPartner], [false, true]);
  assert.equal(iack({ inkomen: 25000, partner: true, inkomenPartner: 40000 }).recht, true);
});
