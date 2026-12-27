// De schuif mag nooit een ander bedrag tonen dan de rekenhulp of de officiële tabel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zorgtoeslag, huurtoeslag, kindgebondenBudget } from '../src/calc/toeslagen.js';
import { zorgtoeslag2027 } from '../src/calc/officieel-2027.js';
import { tekenLijn, samen, hoogte } from '../src/calc/inkomenslijn.js';

const pagina = (p) => readFileSync(new URL(`../dist/${p}/index.html`, import.meta.url), 'utf8');
const data = (p) => JSON.parse(pagina(p).match(/data-is-data>(.*?)<\/script>/s)[1]);
const maand = (r) => (r.recht && r.perMaand >= 1 ? Math.round(r.perMaand) : 0);
const JAAR = 2027;

test('schuif: elk bedrag is gelijk aan de rekenhulp', () => {
  const z = data('zorgtoeslag-berekenen'), h = data('huurtoeslag-berekenen'), k = data('kindgebonden-budget-berekenen');
  const inkomen = (d, i) => d.van + i * d.stap;
  z.data[0][0][0].forEach((w, i) => assert.equal(w, maand(zorgtoeslag({ inkomen: inkomen(z, i), jaar: JAAR })), `zorg ${i}`));
  h.data[1][3][0].forEach((w, i) => assert.equal(w, maand(huurtoeslag({ inkomen: inkomen(h, i), kaleHuur: 800, personen: 2, partner: true, leeftijd: 35, jaar: JAAR })), `huur ${i}`));
  k.data[1][0][0].forEach((w, i) => assert.equal(w, maand(kindgebondenBudget({ inkomen: inkomen(k, i), kinderen: [6, 9], jaar: JAAR })), `kind ${i}`));
});

test('schuif zorgtoeslag: op de euro gelijk aan de officiële tabel', () => {
  const z = data('zorgtoeslag-berekenen');
  for (const [s, partner] of [[0, false], [1, true]]) {
    for (let ink = 31000; ink <= (partner ? 53000 : 42000); ink += 1000) assert.equal(z.data[s][0][0][(ink - z.van) / z.stap], zorgtoeslag2027(ink, partner) || 0, `${ink} ${partner}`);
  }
});

test('tekening: de lijn volgt de som en blijft binnen het vlak', () => {
  assert.deepEqual(samen([[1, 2], [3, 4]]), [4, 6]);
  assert.equal(hoogte(0, 100), 100);
  assert.ok(hoogte(100, 100) > 0);
  assert.equal((tekenLijn([[5, 0], [5, 10]], 10, ['zorg', 'huur']).match(/<path/g) || []).length, 3);
});

test('drukke tabellen staan ingeklapt en zijn volledig gebleven', () => {
  for (const [p, rijen] of [['toeslagen-per-inkomen', 40], ['zorgtoeslag-berekenen', 40], ['huurtoeslag-berekenen', 14], ['kindgebonden-budget-berekenen', 9], ['kinderopvangtoeslag-berekenen', 10], ['individuele-inkomenstoeslag', 200]]) {
    const klap = pagina(p).match(/<details class="alle-bedragen">.*?<\/details>/gs) || [];
    assert.ok(klap.join('').split('<tr').length - 1 >= rijen, p);
  }
});
