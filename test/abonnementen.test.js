import { test } from 'node:test';
import assert from 'node:assert/strict';
import { overzicht, minMaanden, schoon } from '../src/calc/abonnementen.js';

test('maanden aftrekken, ook bij korte maanden en over de jaargrens', () => {
  assert.equal(minMaanden('2027-03-31', 1), '2027-02-28');
  assert.equal(minMaanden('2028-03-31', 1), '2028-02-29');
  assert.equal(minMaanden('2027-01-15', 1), '2026-12-15');
  assert.equal(minMaanden('2027-06-01', 0), '2027-06-01');
  assert.equal(minMaanden('2027-02-10', 14), '2025-12-10');
});

test('totaal per maand en per jaar, jaarbedragen omgerekend', () => {
  const r = overzicht([
    { naam: 'Streaming', bedrag: '13,99', per: 'maand' },
    { naam: 'Sportschool', bedrag: 29.5, per: 'maand' },
    { naam: 'Krant', bedrag: '240', per: 'jaar' },
  ], '2027-01-10');
  assert.equal(r.perMaand, 63.49);
  assert.equal(r.perJaar, 761.88);
});

test('vaste eerste periode: uiterste opzegdatum en te laat', () => {
  const r = overzicht([
    { naam: 'Mobiel', bedrag: 20, tot: '2027-06-30', termijn: 1 },
    { naam: 'Sport', bedrag: 30, tot: '2027-02-01', termijn: 1 },
  ], '2027-01-10');
  assert.equal(r.items[0].vast, true);
  assert.equal(r.items[0].opzeggenVoor, '2027-05-30');
  assert.equal(r.items[0].opzegTeLaat, false);
  assert.equal(r.items[1].opzeggenVoor, '2027-01-01');
  assert.equal(r.items[1].opzegTeLaat, true);
});

test('na de eerste periode: opzegtermijn langer dan 1 maand wordt gemeld', () => {
  const r = overzicht([{ naam: 'Oud', bedrag: 10, tot: '2025-01-01', termijn: 3 }], '2027-01-10');
  assert.equal(r.items[0].vast, false);
  assert.equal(r.items[0].termijnTeLang, true);
});

test('lege of foute regels tellen niet mee; namen worden ingekort', () => {
  const r = overzicht([{ naam: '', bedrag: 5 }, { naam: 'X', bedrag: 'abc' }, { naam: 'Y', bedrag: -3 }], '2027-01-10');
  assert.equal(r.items.length, 0);
  assert.equal(schoon({ naam: 'a'.repeat(100), bedrag: 1 }).naam.length, 60);
});
