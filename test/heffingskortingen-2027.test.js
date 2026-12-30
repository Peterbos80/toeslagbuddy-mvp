// De tarieven en kortingen van 2027, regel voor regel vergeleken met de tabellen van de Belastingdienst
// (test/fixtures/officieel/heffingskortingen-2027.json, gelezen op 30 december 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IACK, algemeneHeffingskorting, arbeidskorting, iackTabel, belastingBox1 } from '../src/calc/iack.js';

const T = JSON.parse(readFileSync(new URL('./fixtures/officieel/heffingskortingen-2027.json', import.meta.url), 'utf8'));
const euro = (t) => [...t.matchAll(/€ ([\d.]+)/g)].map((m) => Number(m[1].replace(/\./g, '')));
const perc = (t) => Number((Number(t.match(/([\d,]+)\s?%/)[1].replace(',', '.')) / 100).toFixed(6));

test('tarieven box 1 in 2027 zijn die van de Belastingdienst', () => {
  const s = IACK[2027].schijven;
  T.schijven.slice(1).forEach((r, i) => {
    assert.equal(perc(r[2]), s[i][1], r[1]);
    if (i < 2) assert.equal(euro(r[1]).pop(), s[i][0], r[1]);
  });
  assert.equal(Math.round(belastingBox1(39337, 2027)), Math.round(39337 * 0.3584));
});

test('algemene heffingskorting en arbeidskorting in 2027: elke regel van de tabel', () => {
  const [, r1, r2] = T.algemeen, a = IACK[2027].ahk;
  assert.deepEqual([a.max, a.vanaf, a.perc, a.nul], [euro(r1[1])[0], euro(r2[0])[0], perc(r2[1]), euro(r2[0])[1]]);
  assert.equal(algemeneHeffingskorting(euro(r2[0])[1] + 1, 2027), 0);
  T.arbeid.slice(1, 5).forEach((r, i) => {
    const [tot, vast, p] = IACK[2027].ak[i];
    assert.equal(tot, euro(r[0]).pop(), r[0]);
    assert.equal(Math.abs(p), perc(r[1]), r[1]);
    assert.equal(vast, i ? euro(r[1])[0] : 0, r[1]);
  });
  assert.equal(arbeidskorting(140000, 2027), 0);
});

test('combinatiekorting in 2027: drempel, percentage en maximum', () => {
  const [, , r2, r3] = T.combinatie, c = IACK[2027];
  assert.deepEqual([c.drempel, c.perc, c.max], [euro(r2[0])[0], perc(r2[1]), euro(r3[1])[0]]);
  // De Belastingdienst noemt op de ene pagina € 31.891 en op de andere € 31.899 als grens; dat scheelt hoogstens een euro
  assert.ok(Math.abs(iackTabel(31899, 2027) - 0.1145 * (31899 - c.drempel)) < 1);
});
