// Een lijst uit een ander pakket: kolommen herkennen, niets te veel overnemen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datumUit, DOELEN, kolommenVan, leeftijdOp, raad, vertaal } from '../src/calc/kolommen.js';
import { leesCsvVeilig, rijenAlsCsv, csvRijen } from '../src/calc/pro.js';

test('kolomnamen van verschillende pakketten', () => {
  const soort = { DossierNumber: 'clientnr', Dossiernummer: 'clientnr', 'Cliëntnr.': 'clientnr', FirstName: 'voornaam', Roepnaam: 'voornaam', Preposition: 'tussenvoegsel', LastName: 'achternaam', Geslachtsnaam: 'achternaam', 'Naam cliënt': 'naam', DateOfBirth: 'geboortedatum', 'Geb.datum': 'geboortedatum', Geboortedatum: 'geboortedatum', PostalCode: 'postcode', City: 'woonplaats', Woonplaats: 'woonplaats', EmailAddress: 'x_post', 'E-mail': 'x_post', MobileTelephone: 'x_tel', 'Datum benoeming': 'x_start', Startdatum: 'x_start', 'Toetsingsinkomen': 'inkomen', 'Kale huur': 'kale_huur', Gemeente: 'gemeente', Bsn: 'nooit', 'BSN partner': 'nooit', IBAN: 'nooit', Beheerrekening: 'nooit', 'Naam partner': '', Bewindvoerder: '', Status: '', Toeslagpartner: 'partner' };
  for (const [k, v] of Object.entries(soort)) assert.equal(raad(k), v, k);
  const doelen = new Set(DOELEN.map(([d]) => d)); for (const v of Object.values(soort)) assert.ok(!v || v === 'nooit' || doelen.has(v), v);
});

test('datum in elke vorm, en de leeftijd die erbij hoort', () => {
  assert.deepEqual(['3-4-1980', '03/04/1980', '1980-04-03T00:00:00', '29314'].map(datumUit), ['1980-04-03', '1980-04-03', '1980-04-03', '1980-04-03']);
  for (const x of ['', '31-2-1980', 'onbekend', '12']) assert.equal(datumUit(x), '', x);
  assert.equal(leeftijdOp('1980-12-31', new Date(2026, 11, 30)), 45); assert.equal(leeftijdOp('1980-12-30', new Date(2026, 11, 30)), 46);
});

test('van export tot cliënten: geen BSN, geen geboortedatum, geen postcode', () => {
  const rijen = csvRijen('Overzicht cliënten\n\nDossierNumber;FirstName;LastName;Bsn;DateOfBirth;PostalCode;EmailAddress;Startdatum;Bewindvoerder\nD-1;Ada;Test;111222333;3-4-1980;3511 AB;ada@voorbeeld.nl;1-10-2026;Kantoor\nD-2;Bo;Test;;;;;;\n');
  const k = kolommenVan(rijen); assert.equal(k.kop, 1); assert.equal(k.kolommen.find((x) => x.kop === 'Bsn').voorbeeld, '', 'het BSN tonen we ook niet als voorbeeld');
  const tabel = vertaal(rijen, k.kop, Object.fromEntries(k.kolommen.map((x) => [x.i, x.veld])), { nu: new Date(2026, 11, 30), gemeente: (pc) => (pc ? 'Utrecht' : '') });
  const r = leesCsvVeilig(rijenAlsCsv(tabel), { namen: true, ookZonderInkomen: true });
  assert.deepEqual(r.rijen[0], { clientnr: 'D-1', voornaam: 'Ada', achternaam: 'Test', x_post: 'ada@voorbeeld.nl', x_start: '2026-10-01', leeftijd: '46', gemeente: 'Utrecht' });
  assert.equal(r.rijen.length, 2); assert.deepEqual(r.zonderInkomen, ['D-1', 'D-2']); assert.ok(!JSON.stringify(r.rijen).includes('1980'));
  assert.match(leesCsvVeilig(rijenAlsCsv(tabel), { namen: true }).fout, /inkomen/, 'de gewone controle vraagt nog wel om een inkomen');
});

test('twee kolommen met hetzelfde doel: de eerste telt', () => {
  const { kolommen } = kolommenVan([['Cliëntnummer', 'Telefoon', 'Mobiel'], ['1', '030', '06']]); assert.deepEqual(kolommen.map((k) => k.veld), ['clientnr', 'x_tel', '']);
});
