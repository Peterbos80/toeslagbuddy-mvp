// Juridische juistheid van BriefBuddy: het juiste middel en de juiste termijn per soort brief.
// Bronnen en controledatum per bewering: docs/optimalisatie/feiten-recht.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { leesBrief, kortereBezwaartermijn, SOORTEN } from '../src/calc/brieflezer.js';
import { stapVoor, antwoordenBij, routeVoor, termijnVoor, teLaatVoor, maakAntwoord } from '../src/calc/briefbuddy.js';
import { eersteWerkdag } from '../src/calc/terugbetalen.js';
import { termijn } from '../src/calc/brieven.js';

const NU = new Date('2026-12-29T12:00:00');
const soort = (id) => SOORTEN.find((s) => s.id === id);
const tekst = (s) => [s.betekenis, ...s.doen, s.termijnTekst || ''].join(' ');
const datums = (r) => r.termijnen.map((t) => [t.label, t.datum]);

test('strafbeschikking: verzet binnen 14 dagen bij het OM, geen beroep van 6 weken', () => {
  const r = leesBrief('CJIB. Datum: 22 december 2026. Strafbeschikking. U krijgt een geldboete van € 250.', NU);
  assert.equal(r.soort.id, 'cjib-strafbeschikking');
  assert.deepEqual(datums(r), [['Verzet instellen uiterlijk', '2027-01-05']]);
  assert.match(r.soort.doen[0], /Betaal dan nog niet.*verzet.*14 dagen/);
  assert.equal(r.acties.length, 0, 'geen beroepschrift klaarzetten');
  const s = stapVoor('klopt', { van: 'cjib', soort: r.soort });
  assert.equal(s.url, '');
  assert.match(s.uitleg, /verzet bij het Openbaar Ministerie/);
  assert.match(routeVoor('cjib', 'klopt').letOp, /strafbeschikking/);
  assert.equal(leesBrief('CJIB. Datum: 1 december 2026. Beschikking. Verkeersboete € 119.', NU).soort.id, 'cjib-boete');
});

test('CAK, hogere zorgpremie: geen bezwaar tegen de aanmelding, wel naar je zorgverzekeraar', () => {
  const s = soort('cak-wanbetaler');
  assert.equal(s.termijn, null);
  assert.doesNotMatch(tekst(s), /6 weken/);
  assert.deepEqual(antwoordenBij('cak', s).map(([u]) => u), ['/brief-maken/?van=zorgverzekeraar&wat=betalen']);
  assert.match(stapVoor('klopt', { van: 'cak', soort: s }).uitleg, /geen bezwaar/);
  assert.match(stapVoor('betalen', { van: 'cak', soort: s }).url, /van=zorgverzekeraar&wat=betalen/);
  assert.match(tekst(soort('cak-eigen-bijdrage')), /Wmo is dat meestal een vast bedrag/);
});

test('verkeersboete: na de tweede aanmaning drie keer het bedrag (artikel 23 en 25 Wahv)', () => {
  assert.match(soort('cjib-aanmaning').betekenis, /100 euro wordt zo 300 euro/);
});

test('UWV: bij een Ziektewet-uitkering die stopt omdat je hersteld bent, 2 weken', () => {
  const r = leesBrief('UWV. Datum: 22 december 2026. Uw Ziektewet-uitkering stopt, want u bent hersteld.', NU);
  assert.equal(r.termijnen[0].datum, '2027-01-05');
  assert.equal(leesBrief('UWV. Datum: 22 december 2026. Besluit over uw WW-uitkering.', NU).termijnen[0].datum, '2027-02-02');
  assert.match(tekst(soort('uwv-besluit')), /Ziektewet.*2 weken/);
});

test('een kortere termijn in de brief gaat voor, een langere of een beslistermijn nooit', () => {
  assert.equal(kortereBezwaartermijn('U kunt binnen 4 weken bezwaar maken.'), 28);
  assert.equal(kortereBezwaartermijn('U kunt in verzet gaan. Uw verzet moet binnen veertien dagen bij het parket zijn.'), 14);
  for (const t of ['Maak binnen 6 weken bezwaar.', 'Binnen zes weken na de datum kunt u bezwaar maken.', 'Wij beslissen binnen 4 weken op uw bezwaar.', 'Maakt u bezwaar, dan moet u toch binnen 14 dagen betalen.', 'Na uw bezwaar krijgt u binnen 2 weken een ontvangstbevestiging.', 'Betaal binnen 14 dagen. U kunt bezwaar maken.']) assert.equal(kortereBezwaartermijn(t), null, t);
  assert.equal(termijnVoor(routeVoor('overheid', 'klopt'), '2026-12-22', NU, 28).uiterlijk, '2027-01-19');
  assert.equal(termijnVoor(routeVoor('overheid', 'klopt'), '2026-12-22', NU, 90).uiterlijk, '2027-02-02');
});

test('voorlopige aanslag: geen bezwaar en geen betalingsregeling, wel wijzigen', () => {
  const s = soort('ib-voorlopig');
  assert.deepEqual(antwoordenBij('belastingdienst', s), []);
  for (const doel of ['klopt', 'betalen']) assert.match(stapVoor(doel, { van: 'belastingdienst', soort: s }).uitleg, /Mijn Belastingdienst/);
  assert.match(routeVoor('belastingdienst', 'klopt').letOp, /voorlopige aanslag.*geen bezwaar/);
  assert.match(routeVoor('belastingdienst', 'betalen').tekst, /12 maanden/);
});

test('de laatste dag in het weekend of op een feestdag: de eerstvolgende werkdag telt nog', () => {
  // Nieuwjaar, Goede Vrijdag, tweede paasdag, Hemelvaart, tweede kerstdag en een gewone zaterdag
  for (const [van, tot] of [['2027-01-01', '2027-01-04'], ['2027-03-26', '2027-03-30'], ['2027-05-06', '2027-05-07'], ['2027-12-25', '2027-12-27'], ['2027-01-02', '2027-01-04'], ['2027-04-27', '2027-04-28'], ['2027-01-12', '2027-01-12']]) assert.equal(eersteWerkdag(van), tot);
  const zondag = new Date('2027-01-03T12:00:00');
  const t = termijn('bezwaar-terugvordering', { briefdatum: '2026-11-21' }, zondag); // zes weken = zaterdag 2 januari
  assert.deepEqual(t, { uiterlijk: '2027-01-04', dagenOver: 1, verlopen: false });
  assert.equal(termijn('bezwaar-terugvordering', { briefdatum: '2026-11-21' }, new Date('2027-01-05T12:00:00')).verlopen, true);
  assert.equal(termijnVoor(routeVoor('gemeente', 'klopt'), '2026-11-21', zondag).verlopen, false);
});

test('te laat: belasting kan nog via vermindering, anders uitleg en gratis hulp', () => {
  assert.match(teLaatVoor('belastingdienst'), /verzoek om vermindering.*5 jaar/);
  for (const wat of ['klopt', 'tijd']) {
    const laat = maakAntwoord('belastingdienst', wat, { briefdatum: '2026-10-01' }, NU);
    assert.match(laat.tekst, /Betreft: verzoek om ambtshalve vermindering/);
    assert.doesNotMatch(laat.tekst, /maak ik bezwaar/);
    assert.match(laat.bron[0], /te-laat-voor-bezwaar/);
    assert.match(maakAntwoord('belastingdienst', wat, { briefdatum: '2026-12-01' }, NU).tekst, /maak ik bezwaar/);
  }
  assert.match(maakAntwoord('gemeente', 'klopt', { briefdatum: '2026-10-01' }, NU).tekst, /maak ik bezwaar/);
  assert.match(teLaatVoor('gemeente'), /sociaal raadslieden.*Juridisch Loket/);
});

test('gemeente: bijstand en parkeren krijgen hun eigen uitleg, de aanslag blijft de aanslag', () => {
  const g = (t) => leesBrief(`Gemeente Voorbeeld. Datum: 22 december 2026. ${t}`, NU).soort?.id;
  assert.equal(g('Besluit over uw bijstandsuitkering volgens de Participatiewet.'), 'gemeente-besluit');
  assert.equal(g('Naheffingsaanslag parkeerbelasting € 78,00.'), 'gemeente-parkeren');
  assert.equal(g('Aanslagbiljet afvalstoffenheffing. Heeft u bijstand? Vraag kwijtschelding aan.'), 'gemeente-aanslag');
});
