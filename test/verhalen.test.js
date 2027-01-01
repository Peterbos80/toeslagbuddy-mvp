// Verhalen: eerlijk dat het fictie is, toeslag uit de rekenmotor, geen verzonnen lof.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RUW, maakVerhaal, naarVerhaal, verhalen, verhalenPaginas } from '../src/site/verhalen.js';
import { keurNieuw, keurVerhaal } from '../scripts/verhaal-keuring.js';

const html = verhalenPaginas.map((p) => p.body()).join('');
test('de inleiding boven de verhalen zegt duidelijk dat de personen fictie zijn', () => {
  const l = verhalen();
  assert.ok(l.length >= 12);
  for (const p of verhalenPaginas) {
    assert.match(p.intro, /De personen zijn fictie/);
    assert.match(p.description, /De personen zijn fictie/);
  }
  assert.match(html, /verzonnen/);
  // Ook zoekmachines krijgen te horen dat het fictie is, niet nieuws of een interview
  for (const { item } of verhalenPaginas[0].schemas[0].itemListElement) assert.deepEqual([item['@type'], item.genre], ['ShortStory', 'fictie']);
  // Nooit doen alsof er een echte persoon achter zit, en niemand die de site aanprijst
  assert.doesNotMatch(html, /bekend bij de redactie|waargebeurd|gefingeerd/i);
  assert.doesNotMatch(l.map((v) => v.gesprek.flat().join(' ')).join(' '), /toeslagbuddy/i);
});

test('verhalen: niets onuitgerekend, het huishoudboekje telt op en de volgende stap klopt', () => {
  assert.doesNotMatch(html, /undefined|NaN|€ -|null|\{\w/);
  for (const v of verhalen()) {
    const som = (l) => l.reduce((s, [, n]) => s + n, 0);
    assert.equal(som(v.maand.in) - som(v.maand.uit), v.maand.over, v.id);
    // Bovenaan uitkomen, zodat de lezer eerst de inleiding ziet
    assert.match(naarVerhaal(v.link[0]), /href="\/verhalen\/(eerder\/)?"/);
  }
  assert.equal(naarVerhaal('/contact/'), '');
});

test('keuring houdt verzonnen echtheid, losse bedragen en herhaling tegen', () => {
  for (const v of RUW) assert.deepEqual(keurVerhaal(v, RUW), [], v.id);
  const v = RUW[0], met = (x) => keurVerhaal({ ...v, ...x }, [v]).join(' ');
  assert.match(met({ onder: 'Jan, naam bekend bij de redactie' }), /mag niet/);
  assert.match(met({ onder: 'Jan betaalde € 999' }), /zonder herkomst/);
  assert.match(met({ foto: 'bestaat-niet' }), /foto/);
  assert.match(met({ vraag: 'Doe dit.' }), /vraag aan de lezer/);
  assert.match(met({ feit: { getal: '9 op de 10', tekst: 'mensen', bron: ['Iemand', ''] } }), /bron met link/);
  assert.match(met({ les: 'Je krijgt {nu.bestaatniet}.' }), /uit te rekenen/);
  assert.match(met({ maand: { ...v.maand, in: [['Loon', 100]] } }), /huishoudboekje/);
  assert.match(keurNieuw({ ...v, id: 'kopie' }, verhalen()).join(' '), /lijkt te veel/);
  assert.equal(maakVerhaal({ ...v, les: '{JAAR}' }).les.length, 4);
});
