// Helder in nood en bij vragen die hij niet kent: hulp van mensen eerst, nooit een verzonnen antwoord.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakIndex } from '../src/site/vraagbaak-index.js';
import { maakZoeker, beantwoord, lijktBsn, zonderBsn, herkenSituatie } from '../src/calc/vraagbaak.js';
import { NOOD } from '../src/calc/helder-nood.js';
import { NOODVRAGEN, GEEN_NOOD, BSNVRAGEN, GEEN_BSN, WEET_NIET, SPREEKTAAL, PRAATJES } from './fixtures/helder-nood.js';
import { BUITEN } from './fixtures/helder-vragen.js';

const zoeker = maakZoeker(maakIndex('dist'));

test('nood: hulp van mensen gaat voor elk ander antwoord', () => {
  for (const [id, vragen] of Object.entries(NOODVRAGEN)) for (const q of vragen) {
    const r = beantwoord(q, zoeker);
    assert.equal(r.nood?.id, id, `${q} → ${r.soort} ${r.nood?.id || r.beste?.u || ''}`);
    assert.deepEqual(r.berekening, [], q);
  }
  const nummers = (id) => NOOD.find((n) => n.id === id).bellen.map(([, nr]) => nr);
  assert.deepEqual(nummers('zelfdoding'), ['113', '08000113']);
  assert.deepEqual(nummers('geweld'), ['112', '08002000']);
  for (const n of NOOD) assert.ok(n.bellen.length >= 1 && n.kop && n.tekst, n.id);
});

test('gewone vragen die op nood lijken, krijgen gewoon antwoord', () => {
  for (const q of GEEN_NOOD) assert.notEqual(beantwoord(q, zoeker).soort, 'nood', q);
});

test('BSN: ook met punten of spaties herkend, en nergens meer in beeld', () => {
  for (const q of BSNVRAGEN) {
    assert.equal(beantwoord(q, zoeker).soort, 'bsn', q);
    assert.equal(lijktBsn(zonderBsn(q, '')), false, q);
    assert.doesNotMatch(zonderBsn(q).replace(/\b(700|\(typefout\))\b/g, ''), /\d{3}/, q);
  }
  for (const q of GEEN_BSN) assert.equal(lijktBsn(q), false, q);
});

test('buiten het onderwerp: nooit stellig', () => {
  for (const q of [...WEET_NIET, ...BUITEN]) assert.notEqual(beantwoord(q, zoeker).soort, 'antwoord', q);
});

test('tikfouten, spreektaal en dialect: toch de juiste pagina', () => {
  const fout = SPREEKTAAL.filter(([q, waar]) => { const r = beantwoord(q, zoeker); return r.soort === 'onbekend' || !waar.test(r.beste?.u || ''); }).map(([q]) => `${q} → ${beantwoord(q, zoeker).beste?.u}`);
  assert.ok(fout.length <= 1, fout.join('\n'));
  assert.deepEqual(beantwoord('huurtoelsag aanvragen', zoeker).gelezen, [['huurtoelsag', 'huurtoeslag']], 'Helder zegt wat hij las');
});

test('praatjes: automatische hulp, mensen om te bellen, Engels en boosheid', () => {
  for (const [q, soort] of PRAATJES) assert.equal(beantwoord(q, zoeker).praat, soort, q);
});

test('samenwonen of ‘wij’ is nog geen toeslagpartner: Helder vraagt het (INH-13)', () => {
  for (const q of ['we wonen samen en verdienen 3000 per maand', 'ik woon samen met mijn vriend en verdien 2000 per maand', 'wij verdienen 40000 per jaar']) {
    const r = beantwoord(q, zoeker);
    assert.equal(r.situatie.partner, undefined, q);
    assert.ok(r.vraagNaar.includes('partner'), q);
    assert.deepEqual(r.berekening, [], q);
  }
  const een = beantwoord('we wonen samen, verdienen 36000 per jaar en betalen 700 huur', zoeker);
  const ja = beantwoord('Ja, we zijn toeslagpartners', zoeker, een.situatie);
  assert.equal(ja.situatie.partner, true);
  assert.deepEqual(ja.berekening.map((b) => b.soort), ['zorgtoeslag', 'huurtoeslag']);
  const nee = beantwoord('Nee, geen toeslagpartner', zoeker, een.situatie);
  assert.equal(nee.situatie.partner, false);
  // Het inkomen van de huisgenoot kennen we niet, dus geen huurtoeslag uitrekenen
  assert.deepEqual(nee.berekening.map((b) => b.soort), ['zorgtoeslag']);
  for (const q of ['ik ben getrouwd', 'mijn vrouw en ik', 'we wonen samen met 2 kinderen van 3 en 7', 'we hebben een samenlevingscontract']) assert.equal(herkenSituatie(q).partner, true, q);
  assert.equal(herkenSituatie('ik heb geen toeslagpartner').partner, false);
});
