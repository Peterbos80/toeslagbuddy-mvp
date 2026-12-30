// De AI-organisatie leidt elk kantoor door de gratis maand (agents/taken/kantoren.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kantoormail, stand } from '../agents/taken/kantoren.js';
import { mailfouten } from '../agents/veiligemail.js';
import { PRIJS } from '../agents/prijzen.js';

const eind = '2027-02-14T12:00:00Z';
test('vier mails: gewone taal, geen phishingkenmerken, eerlijk over stoppen en betalen', () => {
  assert.equal(PRIJS.gratisMaanden, 1);
  for (const stap of ['welkom', 'hulp', 'bijna', 'voorbij']) {
    const m = kantoormail({ stap, naam: 'Bewind Voorbeeld', eind, clienten: 12 });
    assert.deepEqual(mailfouten(m), [], `${stap}: ${mailfouten(m)}`); assert.ok(m.onderwerp.length < 60);
    assert.doesNotMatch(m.tekst, /undefined|null|Invalid|korting|laatste kans|nu of nooit/i);
  }
  const b = kantoormail({ stap: 'bijna', naam: 'X', eind, clienten: 1 }).tekst;
  assert.match(b, /14 februari 2027\. Daarna stopt het vanzelf\. Je hoeft niets op te zeggen\. Er staat nu 1 cliënt in\./); assert.ok(b.includes(`€ ${PRIJS.klein}`) && b.includes(`€ ${PRIJS.kantoor}`) && /Download dan eerst/.test(b));
});
test('stand: alleen aantallen, en elk kantoor telt één keer', () => {
  const nu = new Date('2027-02-01T12:00:00Z'), r = (x) => ({ id: '1', naam: 'Geheim BV', adres: 'a@b.nl', getekend: '2027-01-14', eind, soort: 'pilot', clienten: 0, laatst: null, wil_door: null, ...x });
  const s = stand([r(), r({ clienten: 20, laatst: '2027-01-31' }), r({ clienten: 5, laatst: '2027-01-15' }), r({ eind: '2027-01-20' }), r({ wil_door: '2027-01-30', clienten: 30 }), r({ soort: 'actief' })], nu);
  assert.deepEqual(s, { getekend: 6, gratis: 3, gevuld: 2, stil: 1, wil_door: 1, gestopt: 1, actief: 1, clienten: 55 });
  assert.doesNotMatch(JSON.stringify(s), /Geheim|@/);
});
