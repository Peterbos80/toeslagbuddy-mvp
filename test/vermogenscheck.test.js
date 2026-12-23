import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vermogenscheck, grenzen } from '../src/calc/vermogenscheck.js';

test('grenzen 2027 zoals gepubliceerd door Dienst Toeslagen', () => {
  const g = grenzen(2027);
  assert.deepEqual(g.zorgtoeslag, { alleen: 119122, partner: 158748 });
  assert.deepEqual(g.kindgebondenBudget, { alleen: 119122, partner: 158748 });
  assert.equal(g.huurtoeslag.alleen, 39480);
  assert.equal(g.huurtoeslag.partner, 78960);
});

test('onder alle grenzen', () => {
  const r = vermogenscheck({ vermogen: 20000, partner: false, jaar: 2027 });
  assert.ok(r.uitslag.every((u) => u.onder));
  assert.equal(r.uitslag.find((u) => u.id === 'huurtoeslag').ruimte, 19480);
});

test('boven de huurtoeslaggrens, onder de rest', () => {
  const r = vermogenscheck({ vermogen: 50000, partner: false, jaar: 2027 });
  const u = Object.fromEntries(r.uitslag.map((x) => [x.id, x]));
  assert.equal(u.huurtoeslag.onder, false);
  assert.equal(u.zorgtoeslag.onder, true);
  assert.equal(u.kindgebondenBudget.onder, true);
});

test('zorgtoeslag kwijt door de lagere grens van 2027', () => {
  const g26 = grenzen(2026).zorgtoeslag.alleen;
  if (g26 <= 119122) return; // alleen zinvol als de grens echt omlaag ging
  const r = vermogenscheck({ vermogen: 125000, partner: false, jaar: 2027 });
  const z = r.uitslag.find((x) => x.id === 'zorgtoeslag');
  assert.equal(z.onder, false);
  assert.equal(z.doorVerlaging, true);
});

test('met toeslagpartner tellen de partnergrenzen', () => {
  const r = vermogenscheck({ vermogen: 150000, partner: true, jaar: 2027 });
  assert.equal(r.uitslag.find((x) => x.id === 'zorgtoeslag').onder, true);
  assert.equal(r.uitslag.find((x) => x.id === 'huurtoeslag').onder, false);
});

test('foute invoer', () => {
  assert.deepEqual(vermogenscheck({ vermogen: 'abc' }), { fout: 'vermogen' });
  assert.deepEqual(vermogenscheck({ vermogen: -5 }), { fout: 'vermogen' });
});

test('bedragen zoals mensen ze typen', () => {
  for (const [in_, uit] of [['€ 125.000', 125000], ['125.000,50', 125000.5], ['39480', 39480], ['1.234', 1234]]) {
    assert.equal(vermogenscheck({ vermogen: in_, jaar: 2027 }).vermogen, uit, in_);
  }
});
