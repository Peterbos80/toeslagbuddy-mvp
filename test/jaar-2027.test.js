// Rekenen met 2027: elke uitkomst getoetst aan de officieel gepubliceerde
// tabellen en parameters (gecontroleerd op 23 december 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zorgtoeslag, huurtoeslag, kinderopvangtoeslag, kotPercentage, kindgebondenBudget, allesCheck } from '../src/calc/toeslagen.js';
import { ZORGTOESLAG_2027_ALLEEN, ZORGTOESLAG_2027_PARTNER } from '../src/calc/officieel-2027.js';
import { HUURTOESLAG_2027, KINDEROPVANGTOESLAG_2027 } from '../src/calc/params-2027.js';

test('zorgtoeslag 2027 volgt elke rij van de officiële tabellen', () => {
  for (const [tabel, partner] of [[ZORGTOESLAG_2027_ALLEEN, false], [ZORGTOESLAG_2027_PARTNER, true]]) {
    for (const [tot, bedrag] of tabel) {
      assert.equal(zorgtoeslag({ inkomen: tot, partner, jaar: 2027 }).perMaand, bedrag, `${partner ? 'samen' : 'alleen'} tot ${tot}`);
    }
    // Daarboven: geen zorgtoeslag meer
    const laatste = tabel.at(-1)[0] + 500;
    assert.equal(zorgtoeslag({ inkomen: laatste, partner, jaar: 2027 }).recht, false);
  }
  assert.equal(zorgtoeslag({ inkomen: 20000, jaar: 2027 }).perMaand, 140);
  assert.equal(zorgtoeslag({ inkomen: 20000, partner: true, jaar: 2027 }).perMaand, 270);
  assert.equal(zorgtoeslag({ inkomen: 20000, jaar: 2027 }).jaar, 2027);
  assert.equal(zorgtoeslag({ inkomen: 20000 }).jaar, 2026, 'zonder jaar: 2026');
});

test('zorgtoeslag 2027: nieuwe vermogensgrens', () => {
  assert.equal(zorgtoeslag({ inkomen: 20000, vermogen: 119122, jaar: 2027 }).recht, true);
  assert.equal(zorgtoeslag({ inkomen: 20000, vermogen: 119123, jaar: 2027 }).recht, false);
  assert.equal(zorgtoeslag({ inkomen: 20000, vermogen: 140000 }).recht, true, '2026: hogere grens');
  assert.equal(zorgtoeslag({ inkomen: 20000, partner: true, vermogen: 158749, jaar: 2027 }).recht, false);
});

test('huurtoeslag 2027: officiële parameters', () => {
  const p = HUURTOESLAG_2027;
  assert.equal(p.maximaleHuurgrens, 959.71);
  assert.equal(p.basishuurEen, 212.7);
  assert.equal(p.vermogensgrensPerPersoon, 39480);
  // Laag inkomen, huur op de kwaliteitskortingsgrens: toeslag = grens - basishuur
  const r = huurtoeslag({ kaleHuur: 517.14, inkomen: 15000, personen: 1, jaar: 2027 });
  assert.equal(r.maximaalPerMaand, Math.round((517.14 - 212.7) * 100) / 100);
  assert.equal(r.jaar, 2027);
  // Boven de huurgrens wordt tot de grens gerekend
  const hoog = huurtoeslag({ kaleHuur: 1100, inkomen: 15000, personen: 1, jaar: 2027, aow: true });
  assert.equal(hoog.rekenhuur, 959.71);
  assert.ok(hoog.huurBovenGrens);
  // 2027 geeft bij dezelfde huur en hetzelfde lage inkomen meer dan 2026 (grenzen omhoog)
  const h26 = huurtoeslag({ kaleHuur: 750, inkomen: 18000, personen: 1 });
  const h27 = huurtoeslag({ kaleHuur: 750, inkomen: 18000, personen: 1, jaar: 2027 });
  assert.ok(h27.perMaand > h26.perMaand, `${h27.perMaand} > ${h26.perMaand}`);
  // Vermogen: per volwassene 39.480
  assert.equal(huurtoeslag({ kaleHuur: 700, inkomen: 15000, vermogen: 39481, jaar: 2027 }).recht, false);
  assert.equal(huurtoeslag({ kaleHuur: 700, inkomen: 15000, vermogen: 39000, jaar: 2027 }).recht, true);
});

test('kinderopvangtoeslag 2027: officiële tabel en uurprijzen', () => {
  const t = KINDEROPVANGTOESLAG_2027.tabel;
  assert.equal(t.length, 69);
  assert.equal(kotPercentage(71903, true, 2027), 0.96);
  assert.ok(kotPercentage(71904, true, 2027) < 0.96);
  assert.equal(kotPercentage(300000, true, 2027), 0.391);
  assert.equal(kotPercentage(300000, false, 2027), 0.697);
  for (let i = 1; i < t.length; i++) assert.ok(t[i][1] <= t[i - 1][1] && t[i][2] <= t[i - 1][2], 'percentages lopen af');
  const r = kinderopvangtoeslag({ inkomen: 40000, kinderen: [{ soort: 'dagopvang', uren: 100, uurprijs: 12 }], jaar: 2027 });
  // 100 uur × max € 11,60 × 96%
  assert.equal(r.perMaand, 1113.6);
  assert.equal(r.jaar, 2027);
});

test('kindgebonden budget 2027: bedragen en vermogensgrens uit de Staatscourant (2026, 43045)', () => {
  const r = kindgebondenBudget({ inkomen: 25000, kinderen: [5], vermogen: 130000, jaar: 2027 });
  assert.equal(r.recht, false, '130.000 is boven de grens van 2027');
  const ok = kindgebondenBudget({ inkomen: 25000, kinderen: [5], jaar: 2027 });
  assert.equal(ok.bedragenVan, 2027);
  assert.equal(ok.perJaar, 2716 + 3505);
  const gezin = kindgebondenBudget({ inkomen: 50560, partner: true, kinderen: [3, 13, 16], jaar: 2027 });
  assert.equal(gezin.maximum, 3 * 2716 + 743 + 990);
  assert.equal(gezin.vermindering, 805, '8,05% van € 10.000 boven het drempelinkomen van € 40.560');
  // 2026 blijft apart te berekenen
  assert.equal(kindgebondenBudget({ inkomen: 25000, kinderen: [5], jaar: 2026 }).perJaar, 2580 + 3416);
  // Wat de site schrijft: bij hetzelfde inkomen krijgen bijna alle ouders in 2027 iets meer
  for (const partner of [true, false]) {
    for (const kinderen of [[5], [5, 8], [5, 8, 13]]) {
      for (let inkomen = 0; inkomen <= 100000; inkomen += 5000) {
        const [n, o] = [2027, 2026].map((jaar) => kindgebondenBudget({ inkomen, partner, kinderen, jaar }).perJaar);
        assert.ok(n >= o, `${inkomen} ${partner} ${kinderen}: ${n} < ${o}`);
      }
    }
  }
});

test('complete check rekent alles met hetzelfde jaar', () => {
  const r = allesCheck({ inkomen: 25000, huurt: true, kaleHuur: 700, kinderen: [4], opvang: [{ soort: 'bso', uren: 40, uurprijs: 9 }], jaar: 2027 });
  assert.equal(r.jaar, 2027);
  for (const k of ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag', 'kinderbijslag']) assert.equal(r[k].jaar, 2027, k);
  assert.equal(allesCheck({ inkomen: 25000 }).jaar, 2026);
});
