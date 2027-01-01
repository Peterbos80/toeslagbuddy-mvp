// Verhalen: eerlijk dat het fictie is, bedragen uit de rekenmotor, geen verzonnen lof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LABEL, WEEKVERHALEN, naarVerhaal, verhalen, verhalenPaginas, vulBedragen } from '../src/site/verhalen.js';
import { FOTOS } from '../src/site/fotos.js';
import { keurNieuw, keurVerhaal } from '../scripts/verhaal-keuring.js';

const html = verhalenPaginas.map((p) => p.body()).join('');
test('elk verhaal zegt zelf dat het fictie is', () => {
  const l = verhalen();
  assert.ok(l.length >= 12);
  assert.match(LABEL, /fictie/i);
  assert.equal(html.split(`<small>${LABEL}</small></p>`).length - 1, l.length);
  for (const p of verhalenPaginas) assert.match(p.intro, /fictie/);
  // Nooit doen alsof er een echte persoon achter zit, en niemand die de site aanprijst
  assert.doesNotMatch(html, /bekend bij de redactie|waargebeurd|gefingeerd/i);
  assert.doesNotMatch(l.map((v) => v.tekst.join(' ')).join(' '), /toeslagbuddy/i);
});

test('verhalen: compleet, geen rekenfouten, foto bestaat en de volgende stap klopt', () => {
  assert.doesNotMatch(html, /undefined|NaN|€ -|null/);
  for (const v of verhalen()) {
    assert.ok(v.gevolg.length === 2 && v.les && v.tekst.length === 3, v.id);
    assert.ok(FOTOS.some((f) => f.id === v.foto), v.foto);
    assert.match(naarVerhaal(v.link[0]), /\/verhalen\/(eerder\/)?#[a-z-]+"/);
  }
  assert.equal(naarVerhaal('/contact/'), '');
});

test('weekverhalen: keuring houdt verzonnen echtheid, losse bedragen en herhaling tegen', () => {
  for (const v of WEEKVERHALEN) assert.deepEqual(keurVerhaal(v, WEEKVERHALEN), [], v.id);
  const v = WEEKVERHALEN[0], met = (x) => keurVerhaal({ ...v, ...x }, [v]).join(' ');
  assert.match(met({ wie: 'Jan, naam bekend bij de redactie' }), /mag niet/);
  assert.match(met({ gevolg: ['Wat het kostte', '€ 999'] }), /zonder herkomst/);
  assert.match(met({ foto: 'bestaat-niet' }), /foto/);
  assert.match(met({ les: 'Je krijgt {nu.bestaatniet}.' }), /uit te rekenen/);
  assert.match(keurNieuw({ ...v, id: 'kopie' }, verhalen()).join(' '), /lijkt te veel/);
  assert.match(vulBedragen('{a.maand-a.maand}', { a: { inkomen: 20000 } }), /^€\s0$/);
});
