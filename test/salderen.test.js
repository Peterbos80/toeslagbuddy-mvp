import { test } from 'node:test';
import assert from 'node:assert/strict';
import { salderen, getal } from '../src/calc/salderen.js';

test('getal: Nederlandse en Engelse notatie', () => {
  assert.equal(getal('0,25'), 0.25);
  assert.equal(getal('€ 1.234,50'), 1234.5);
  assert.equal(getal('2.500'), 2500);
  assert.equal(getal('2500'), 2500);
  assert.equal(getal('0.31'), 0.31);
  assert.ok(Number.isNaN(getal('')));
  assert.ok(Number.isNaN(getal('abc')));
});

test('voorbeeld van de Rijksoverheid: 2500 kWh terug, alles gesaldeerd', () => {
  // 2500 kWh terug, 3500 kWh afgenomen, stroom 0,30 incl. belasting, vergoeding 0,05, kosten 0,02
  const r = salderen({ terug: '2500', afname: '3500', prijs: '0,30', vergoeding: '0,05', kosten: '0,02' });
  assert.deepEqual(r.fouten, []);
  assert.equal(r.gesaldeerd, 2500);
  assert.equal(r.overschot, 0);
  assert.equal(r.waardeOud, 750); // 2500 × 0,30
  assert.equal(r.netto, 0.03);
  assert.equal(r.waardeNieuw, 75); // 2500 × 0,03
  assert.equal(r.verschilPerJaar, 675);
  assert.equal(r.verschilPerMaand, 56.25);
});

test('meer terug dan afgenomen: overschot krijgt alleen de vergoeding', () => {
  const r = salderen({ terug: 4000, afname: 3000, prijs: 0.3, vergoeding: 0.06, kosten: 0 });
  assert.equal(r.gesaldeerd, 3000);
  assert.equal(r.overschot, 1000);
  assert.equal(r.waardeOud, 960); // 3000 × 0,30 + 1000 × 0,06
  assert.equal(r.waardeNieuw, 240);
  assert.equal(r.verschilPerJaar, 720);
});

test('terugleverkosten hoger dan de vergoeding: terugleveren kost geld', () => {
  const r = salderen({ terug: 2000, afname: 3000, prijs: 0.3, vergoeding: 0.02, kosten: 0.05 });
  assert.equal(r.nettoNegatief, true);
  assert.equal(r.waardeNieuw, -60);
});

test('zelf meer gebruiken en terugverdientijd van een thuisbatterij', () => {
  const r = salderen({ terug: 2500, afname: 3500, prijs: 0.3, vergoeding: 0.05, kosten: 0.02, extra: 1000, batterij: 4000 });
  assert.equal(r.perExtraKwh, 0.27);
  assert.equal(r.besparingExtra, 270);
  assert.equal(r.terugverdienjaren, 14.8);
  // Je kunt niet meer extra zelf gebruiken dan je teruglevert
  assert.equal(salderen({ terug: 500, afname: 3500, prijs: 0.3, vergoeding: 0.05, kosten: 0, extra: 2000 }).extra, 500);
  assert.equal(salderen({ terug: 500, afname: 3500, prijs: 0.3, vergoeding: 0.05 }).terugverdienjaren, null);
});

test('foute invoer wordt gemeld, niet uitgerekend', () => {
  assert.deepEqual(salderen({ terug: '', afname: 3000, prijs: 30, vergoeding: 0.05 }).fouten, ['terug', 'prijs']);
});
