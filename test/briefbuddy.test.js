// BriefBuddy, stap 2: voor elke afzender een passend antwoord. En de overdracht van
// 'brief begrijpen' naar 'brief maken'.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONTVANGERS, wensen, routeVoor, maakAntwoord, termijnVoor, bedragTekst, alsZin, isOverheid, antwoordenBij } from '../src/calc/briefbuddy.js';
import { AFZENDERS, SOORTEN, leesBrief } from '../src/calc/brieflezer.js';
import { DOEL, WIE } from '../src/calc/brief-ai.js';

const NU = new Date(2026, 11, 24, 12);
const VOL = { organisatie: 'Voorbeeld BV', nummer: 'AB-1', briefdatum: '2026-12-01', bedrag: '780,50', perMaand: '60', toelichting: 'ik heb dit al betaald', naam: 'J. Jansen', adres: 'Dorpsstraat 1', postcode: '1234 AB Best', plaats: 'Best', telefoon: '0612345678' };

test('elke afzender die BriefBuddy herkent, kun je ook terugschrijven', () => {
  const kan = new Set(ONTVANGERS.map((o) => o.id));
  for (const a of AFZENDERS) assert.ok(kan.has(a.id), a.id);
  // Het AI-model kent dezelfde afzenders
  for (const o of ONTVANGERS) assert.ok(WIE[o.id], o.id);
});

test('elke keuze geeft een brief of een duidelijke andere weg, met een officiële bron', () => {
  for (const o of ONTVANGERS.filter((x) => x.id !== 'toeslagen')) for (const [wat] of wensen(o.id)) {
    const r = routeVoor(o.id, wat);
    assert.ok(r?.brief || (r?.geen && r.kop && r.tekst.length > 60), `${o.id}/${wat}`);
    assert.match(r.bron[0], /^https:\/\/(www\.rijksoverheid\.nl|consument\.acm\.nl)\//);
    if (!r.brief) continue;
    assert.ok(DOEL[r.doel], `${o.id}/${wat}: doel ${r.doel}`);
    for (const g of [{}, VOL]) {
      const b = maakAntwoord(o.id, wat, g, NU);
      assert.doesNotMatch(b.tekst, /undefined|null|NaN|\bBSN\b|\. \.|\.\./, `${o.id}/${wat}`);
      assert.match(b.tekst, /Geachte heer, mevrouw,/);
      assert.ok(b.checklist.length >= 1);
      if (g === VOL) assert.doesNotMatch(b.tekst.replace('[handtekening]', ''), /\[/, `${o.id}/${wat}: alles ingevuld, geen invulplek over`);
    }
  }
  assert.equal(routeVoor('toeslagen', 'klopt'), null);
  assert.equal(routeVoor('onbekend', 'klopt'), null);
  assert.equal(routeVoor('pensioen', 'betalen'), null);
});

test('overheid: bezwaar binnen 6 weken met handtekening; bedrijven: geen bezwaar', () => {
  const r = routeVoor('gemeente', 'klopt');
  assert.deepEqual(termijnVoor(r, '2026-12-01', NU), { uiterlijk: '2027-01-12', dagenOver: 19, verlopen: false });
  assert.equal(termijnVoor(r, '2026-10-01', NU).verlopen, true);
  assert.deepEqual(termijnVoor(r, '', NU), {});
  assert.deepEqual(termijnVoor(routeVoor('energie', 'klopt'), '2026-12-01', NU), {});
  assert.match(maakAntwoord('gemeente', 'klopt', VOL, NU).tekst, /maak ik bezwaar tegen uw beslissing van 1 december 2026[\s\S]*Ik heb dit al betaald\.[\s\S]*\[handtekening\]/);
  assert.match(maakAntwoord('cjib', 'klopt', VOL, NU).tekst, /officier van justitie[\s\S]*stel ik beroep in/);
  for (const o of ONTVANGERS.filter((x) => !isOverheid(x.id))) assert.doesNotMatch(maakAntwoord(o.id, 'klopt', VOL, NU).tekst, /bezwaar|beroep/i, o.id);
});

test('energie en warmte: rechten van de ACM staan in de brief', () => {
  const b = maakAntwoord('warmte', 'betalen', VOL, NU).tekst;
  assert.match(b, /€ 780,50/);
  assert.match(b, /€ 60 per maand betalen, naast mijn gewone maandbedrag/);
  assert.match(b, /in overleg ben over een betalingsregeling, ga ik ervan uit dat u mijn warmte niet afsluit/);
  assert.match(maakAntwoord('energie', 'schuldhulp', VOL, NU).tekst, /stroom en gas niet afsluiten zolang mijn aanvraag loopt/);
  assert.match(maakAntwoord('warmte', 'klopt', VOL, NU).tekst, /maximumtarieven/);
  assert.match(maakAntwoord('incasso', 'klopt', VOL, NU).tekst, /namens wie u dit bedrag vraagt/);
});

test('bedragen en eigen woorden: netjes, maar nooit veranderd', () => {
  assert.equal(bedragTekst('1.250,50'), '€ 1.250,50');
  assert.equal(bedragTekst('€ 780'), '€ 780');
  assert.equal(bedragTekst('1.250'), '€ 1.250');
  assert.equal(bedragTekst('12.5'), '€ 12,50');
  for (const x of ['', 'veel', '-3', '0']) assert.equal(bedragTekst(x), '');
  assert.equal(alsZin('  ik heb   al betaald '), 'Ik heb al betaald.');
  assert.equal(alsZin('Klopt dit?'), 'Klopt dit?');
  assert.equal(alsZin(''), '');
});

test('van uitleg naar antwoord: elke brief met een betaal- of bezwaartermijn heeft een knop', () => {
  for (const s of SOORTEN.filter((x) => x.afzender && x.afzender !== 'toeslagen')) {
    const a = antwoordenBij(s.afzender, s);
    for (const [url, tekst] of a) {
      const q = new URLSearchParams(url.split('?')[1]);
      assert.ok(routeVoor(q.get('van'), q.get('wat'))?.brief, url);
      assert.ok(tekst.length > 10);
    }
    if (s.termijn === 'betalen' && !isOverheid(s.afzender)) assert.ok(a.length, s.id);
    if (s.termijn === 'bezwaar') assert.ok(a.some(([u]) => /wat=klopt/.test(u)), s.id);
  }
  const r = leesBrief('Incassobureau Voorbeeld. Datum 10 december 2026. Dossiernummer 12345. Laatste aanmaning. Wij verzoeken u € 143,50 binnen 14 dagen te betalen aan ons incassobureau.', NU);
  assert.ok(r.acties.some(([u]) => u.startsWith('/brief-maken/?van=incasso')), JSON.stringify(r.acties));
});
