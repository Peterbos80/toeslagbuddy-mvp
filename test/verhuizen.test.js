import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verhuisdata } from '../src/calc/verhuizen.js';

test('data rond een verhuizing op 1 maart 2027', () => {
  const r = verhuisdata('2027-03-01', '2027-01-15');
  const m = Object.fromEntries(r.momenten.map((x) => [x.id, x.datum]));
  assert.equal(m['gemeente-vanaf'], '2027-02-01');
  assert.equal(m['gemeente-uiterlijk'], '2027-03-06');
  assert.equal(m['toeslagen-uiterlijk'], '2027-03-29');
  assert.equal(m.meterstanden, '2027-03-01');
  assert.ok(r.momenten.every((x) => !x.verleden));
});

test('momenten in het verleden worden gemarkeerd', () => {
  const r = verhuisdata('2027-03-01', '2027-03-03');
  assert.equal(r.momenten.find((x) => x.id === 'gemeente-vanaf').verleden, true);
  assert.equal(r.momenten.find((x) => x.id === 'gemeente-uiterlijk').verleden, false);
});

test('over de jaargrens en schrikkeljaar', () => {
  assert.equal(verhuisdata('2027-12-30').momenten.find((x) => x.id === 'gemeente-uiterlijk').datum, '2028-01-04');
  assert.equal(verhuisdata('2028-02-27').momenten.find((x) => x.id === 'gemeente-uiterlijk').datum, '2028-03-03');
});

test('foute datum', () => {
  assert.deepEqual(verhuisdata(''), { fout: 'datum' });
  assert.deepEqual(verhuisdata('1-3-2027'), { fout: 'datum' });
});
