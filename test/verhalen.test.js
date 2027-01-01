// Verhalen: eerlijk dat ze bedacht zijn, bedragen uit de rekenmotor, geen verzonnen lof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LABEL, naarVerhaal, verhalen, verhalenPagina } from '../src/site/verhalen.js';
import { FOTOS } from '../src/site/fotos.js';

const html = verhalenPagina.body();
test('elk verhaal zegt zelf dat de personen bedacht zijn', () => {
  const l = verhalen();
  assert.equal(l.length, 10);
  assert.match(LABEL, /bedacht/);
  assert.equal(html.split(LABEL).length - 1, l.length);
  assert.match(verhalenPagina.intro, /bedacht/);
  // Nooit doen alsof er een echte persoon achter zit, en niemand die de site aanprijst
  assert.doesNotMatch(html, /bekend bij de redactie|waargebeurd|gefingeerd/i);
  assert.doesNotMatch(l.map((v) => v.tekst.join(' ')).join(' '), /toeslagbuddy/i);
});

test('verhalen: compleet, geen rekenfouten, foto bestaat en de volgende stap klopt', () => {
  assert.doesNotMatch(html, /undefined|NaN|€ -|null/);
  for (const v of verhalen()) {
    assert.ok(v.gevolg.length === 2 && v.les && v.tekst.length === 3, v.id);
    assert.ok(FOTOS.some((f) => f.id === v.foto), v.foto);
    assert.match(naarVerhaal(v.link[0]), new RegExp(`/verhalen/#${v.id}"`));
  }
  assert.equal(naarVerhaal('/contact/'), '');
});
