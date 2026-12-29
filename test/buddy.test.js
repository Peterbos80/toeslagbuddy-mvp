// Mijn Buddy: de rekenmotor achter de persoonlijke tijdlijn (src/calc/buddy.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momenten, ics, googleAgendaUrl, schoonProfiel, dagenTot, PROFIEL_LEEG } from '../src/calc/buddy.js';

const NU = new Date(2026, 11, 23); // 23 december 2026
const ids = (lijst) => lijst.map((x) => x.id);

test('zonder profiel: de vaste momenten van alle drie de stappen, binnen 12 maanden en op datum', () => {
  const m = momenten(PROFIEL_LEEG, NU);
  // 27 december 2026: eenmalig seintje over de uiterste dag voor 2025
  // Overstappen kan nog tot en met 31 december, ook al was het seintje op 20 december
  assert.deepEqual(ids(m), ['aanvragen-vorig-jaar', 'zorg-overstappen', 'voorschot-januari', 'aangifte', 'definitief', 'zorgpremies', 'aanvragen-vorig-jaar', 'zorg-overstappen']);
  assert.equal(m[0].datum, '2026-12-27');
  assert.match(m[0].titel, /2025.*31 december/);
  assert.equal(m[1].datum, '2026-12-31');
  assert.equal(m[2].datum, '2027-01-05');
  assert.equal(m.at(-1).datum, '2027-12-20');
  assert.deepEqual([...new Set(m.map((x) => x.stap))].sort(), [1, 2, 3]);
  for (const x of m) {
    assert.ok(x.datum >= '2026-12-23' && x.datum <= '2027-12-23', x.id);
    assert.equal(x.sleutel, `${x.id}@${x.datum.slice(0, 4)}`);
    assert.match(x.url, /^\//);
  }
  // Vlak voor 31 december staat het overstappen van dit jaar er nog in
  assert.equal(momenten(PROFIEL_LEEG, new Date(2026, 11, 20))[0].id, 'zorg-overstappen');
});

test('huur, wisselend inkomen en kinderen voegen hun eigen momenten toe', () => {
  const m = momenten({ huurt: true, wisselend: true, kinderen: [{ geboren: '2015-05', naam: 'Noor' }, { geboren: '2010-01' }] }, NU);
  const lijst = ids(m);
  for (const id of ['huur-juli', 'kwartaal-4', 'kwartaal-7', 'kwartaal-10', 'kind0-12', 'kind1-18']) assert.ok(lijst.includes(id), id);
  assert.match(m.find((x) => x.id === 'kind0-12').titel, /^Noor wordt 12/);
  assert.equal(m.find((x) => x.id === 'kind0-12').datum, '2027-05-01');
  // Jarig in januari: de melding voor 18 jaar komt een maand eerder, in december
  assert.equal(m.find((x) => x.id === 'kind1-18').datum, '2027-12-01');
  assert.match(m.find((x) => x.id === 'kind1-18').titel, /^Kind 2 wordt volgende maand 18/);
  assert.ok(!momenten({ kinderen: [{ geboren: 'mei 2015' }] }, NU).some((x) => x.id.startsWith('kind')), 'ongeldige maand telt niet');
  // Geen toeslag: de januari-melding wordt een uitnodiging om te checken (stap 1)
  const zonder = momenten({ toeslag: false }, NU).find((x) => x.id === 'voorschot-januari');
  assert.equal(zonder.stap, 1);
  assert.match(zonder.titel, /recht op toeslag/);
});

test('contracten: zes weken voor de einddatum, of meteen als die al voorbij is', () => {
  const m = momenten({ contracten: { energie: '2027-03-01', internet: '2026-06-30', mobiel: 'onzin' } }, NU);
  const energie = m.find((x) => x.id === 'contract-energie');
  assert.equal(energie.datum, '2027-01-18');
  assert.equal(energie.stap, 3);
  assert.equal(energie.url, '/energie-besparen/');
  const internet = m.find((x) => x.id === 'contract-internet');
  assert.equal(internet.datum, '2026-12-23');
  assert.equal(internet.nu, true);
  assert.ok(!m.some((x) => x.id === 'contract-mobiel'));
});

test('agendabestand: geldig iCalendar met hele dagen, herinnering en gevouwen regels', () => {
  const m = momenten({ huurt: true }, NU);
  const t = ics(m, { nu: NU });
  assert.match(t, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
  assert.match(t, /END:VCALENDAR\r\n$/);
  assert.equal(t.match(/BEGIN:VEVENT/g).length, m.length);
  assert.match(t, /DTSTART;VALUE=DATE:20270105\r\nDTEND;VALUE=DATE:20270106/);
  assert.match(t, /TRIGGER;RELATED=START:PT9H/);
  assert.match(t, /URL:https:\/\/www\.toeslagbuddy\.nl\/huurtoeslag-berekenen\//);
  for (const regel of t.split('\r\n')) assert.ok(regel.length <= 75, `regel te lang: ${regel}`);
  // Komma's, puntkomma's en regeleinden worden geëscaped
  const een = ics([{ id: 'x', datum: '2027-01-31', titel: 'A, B; C', tekst: 'regel 1\nregel 2', url: '/' }], { nu: NU });
  assert.match(een, /SUMMARY:A\\, B\\; C\r\n/);
  assert.match(een, /DESCRIPTION:regel 1\\nregel 2/);
  assert.match(een, /DTEND;VALUE=DATE:20270201/);
});

test('Google Agenda-link en het opschonen van een bewaard of geïmporteerd profiel', () => {
  const x = momenten(PROFIEL_LEEG, NU)[2];
  const u = new URL(googleAgendaUrl(x));
  assert.equal(u.origin, 'https://calendar.google.com');
  assert.equal(u.searchParams.get('dates'), '20270105/20270106');
  assert.equal(u.searchParams.get('text'), x.titel);
  const p = schoonProfiel({ huurt: 'ja', toeslag: true, kinderen: [{ geboren: '2015-05', naam: 'x'.repeat(80) }, { geboren: '<script>' }], contracten: { energie: '2027-03-01', internet: 'morgen', extra: '2027-01-01' }, bsn: '123' });
  assert.deepEqual(p, { huurt: null, toeslag: true, wisselend: null, kinderen: [{ geboren: '2015-05', naam: 'x'.repeat(30) }, { geboren: '', naam: '' }], contracten: { energie: '2027-03-01', internet: '', mobiel: '' } });
  assert.deepEqual(schoonProfiel(null), schoonProfiel(PROFIEL_LEEG));
  assert.equal(dagenTot('2027-01-05', NU), 13);
});

test('een uiterste datum blijft staan tot het echt niet meer kan', async () => {
  const { momenten } = await import('../src/calc/buddy.js');
  const eind = momenten({}, new Date(2026, 11, 29));
  assert.deepEqual(eind.filter((x) => x.datum === '2026-12-31').map((x) => x.id), ['aanvragen-vorig-jaar', 'zorg-overstappen']);
  assert.ok(!momenten({}, new Date(2027, 0, 2)).some((x) => x.datum < '2027-01-02'));
  assert.equal(momenten({}, new Date(2027, 3, 20)).find((x) => x.id === 'aangifte').datum, '2027-05-01');
});

test('eigen datums: netjes, zonder links naar buiten en zonder dubbele', async () => {
  const { momenten, schoonEigen, ics } = await import('../src/calc/buddy.js');
  const lijst = schoonEigen([
    { id: 'brief-boete-2027-02-10', datum: '2027-02-10', titel: 'Betalen vóór: boete', tekst: 'x', url: '/brief-uitleggen/', knop: 'Naar BriefBuddy' },
    { id: 'brief-boete-2027-02-10', datum: '2027-02-10', titel: 'dubbel', url: 'https://kwaad.example/' },
    { datum: 'morgen', titel: 'geen datum' }, null, { datum: '2027-01-01' }, { datum: '2027-03-03', titel: 'x', url: 'javascript:alert(1)' },
  ]);
  assert.equal(lijst.length, 2);
  assert.ok(lijst.every((x) => x.url === '/mijn-buddy/'));
  assert.deepEqual(schoonEigen('kapot'), []);
  const m = momenten({}, new Date(2027, 0, 10), lijst);
  assert.ok(m.find((x) => x.eigen && x.datum === '2027-02-10'));
  assert.match(ics(m), /20270210/);
});
