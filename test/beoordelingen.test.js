// Beoordelingen: het filter van de Edge Function, de cijfers en de pagina.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONDERDELEN, opschonen, score, aggregateRating, scoreRegel, beoordelingenPagina } from '../src/site/beoordelingen.js';
import { haalBeoordelingen } from '../scripts/beoordelingen.js';
import { forms } from '../src/site/forms.js';

// .ts-bestanden laden kan in Node 22.18+ (type stripping); anders overslaan
const f = await import('../supabase/functions/beoordeling/beoordelen.ts').catch(() => null);
const nu = Date.parse('2027-01-10T10:00:00Z');
const goed = (x = {}) => ({ onderdeel: 'zorgtoeslag', sterren: 4, tekst: ' Duidelijk,  dank je! ', voornaam: 'Noor', website: '', gestart_op: nu - 10000, ...x });

test('beoordeling: geldige invoer wordt opgeschoond, hoog en laag gelijk behandeld', { skip: !f }, () => {
  assert.deepEqual(f.controleer(goed(), nu), { onderdeel: 'zorgtoeslag', sterren: 4, tekst: 'Duidelijk, dank je!', voornaam: 'Noor', status: 'zichtbaar' });
  for (const sterren of [1, 2, 3, 4, 5]) assert.equal(f.controleer(goed({ sterren, tekst: 'Ik krijg € 1.230 per jaar, in 2027 en 2028.' }), nu).status, 'zichtbaar');
  assert.equal(f.controleer(goed({ tekst: 'Klopt niet, waardeloos.', sterren: 1 }), nu).status, 'zichtbaar', 'kritiek gaat gewoon door');
});

test('beoordeling: persoonsgegevens en links worden geweigerd', { skip: !f }, () => {
  for (const tekst of ['mail jan@example.nl', 'bel 06-12345678', 'bel 06 12 34 56 78', 'mijn bsn is 123456782', 'NL91 ABNA 0417 1643 00', 'ik woon op 1234 AB 5']) assert.deepEqual(f.controleer(goed({ tekst }), nu), { fout: 'persoonsgegevens' }, tekst);
  for (const tekst of ['kijk op https://spam.example', 'ga naar www.spam', 'beter is anderesite.nl']) assert.deepEqual(f.controleer(goed({ tekst }), nu), { fout: 'link' }, tekst);
  assert.deepEqual(f.controleer(goed({ voornaam: 'jan@example.nl' }), nu), { fout: 'persoonsgegevens' });
});

test('beoordeling: bij twijfel leest iemand de tekst eerst', { skip: !f }, () => {
  for (const x of [{ tekst: 'Mevrouw Jansen hielp niet' }, { tekst: 'stelletje oplichters' }, { tekst: '<b>hoi</b>' }, { tekst: 'aaaaaaaaaaaa' }, { tekst: 'DIT IS ECHT EEN HELE SLECHTE SITE' }, { voornaam: 'Jan de Boer uit Ede' }, { voornaam: 'x9' }]) assert.equal(f.controleer(goed(x), nu).status, 'wacht', JSON.stringify(x));
});

test('beoordeling: robotveld, te snel, te lang en onbekende waarden', { skip: !f }, () => {
  assert.deepEqual(f.controleer(goed({ website: 'x' }), nu), { stil: true });
  assert.deepEqual(f.controleer(goed({ gestart_op: nu - 500 }), nu), { fout: 'te_snel' });
  assert.deepEqual(f.controleer(goed({ tekst: 'ab '.repeat(120) }), nu), { fout: 'te_lang' });
  for (const sterren of [0, 6, 4.5, 'x', undefined]) assert.deepEqual(f.controleer(goed({ sterren }), nu), { fout: 'sterren' });
  assert.deepEqual(f.controleer(goed({ onderdeel: 'anders' }), nu), { fout: 'onderdeel' });
  assert.deepEqual(f.controleer(null, nu), { fout: 'onderdeel' });
  assert.equal(f.corsKoppen('https://kwaad.example')['Access-Control-Allow-Origin'], undefined);
});

test('beoordeling: site, functie en rekenhulpen kennen dezelfde onderdelen', { skip: !f }, () => {
  assert.deepEqual([...f.ONDERDELEN].sort(), Object.keys(ONDERDELEN).sort());
  for (const calc of Object.keys(forms)) assert.ok(calc in ONDERDELEN, calc);
});

const DATA = opschonen({
  onderdelen: { zorgtoeslag: [1, 0, 0, 1, 2], alles: [0, 0, 1, 0, 0], onbekend: [9, 9, 9, 9, 9], zzp: [1, 2], huurtoeslag: [0, 0, 0, 0, -1] },
  teksten: [
    { onderdeel: 'zorgtoeslag', sterren: 1, tekst: '<img src=x onerror=alert(1)>', voornaam: '<b>', datum: '2027-01-05' },
    { onderdeel: 'zorgtoeslag', sterren: 5, tekst: 'Top', voornaam: null, datum: '2027-01-04' },
    { onderdeel: 'onbekend', sterren: 5, tekst: 'weg', datum: '2027-01-04' },
    { onderdeel: 'zzp', sterren: 7, tekst: 'weg', datum: '2027-01-04' },
  ],
});

test('score: rekent alles mee en toont pas iets vanaf het minimum', () => {
  assert.deepEqual(Object.keys(DATA.onderdelen), ['zorgtoeslag', 'alles']);
  assert.deepEqual(score(DATA), { aantal: 5, verdeling: [1, 0, 1, 1, 2], gemiddelde: 3.6 });
  assert.deepEqual(score(DATA, 'zorgtoeslag').aantal, 4);
  assert.equal(aggregateRating(score(DATA, 'zorgtoeslag'), 5), null);
  assert.equal(scoreRegel(score(DATA, 'zorgtoeslag'), 5), '');
  assert.deepEqual(aggregateRating(score(DATA), 5), { '@type': 'AggregateRating', ratingValue: 3.6, bestRating: 5, worstRating: 1, ratingCount: 5 });
  assert.match(scoreRegel(score(DATA), 5), /3,6<\/strong> van 5, uit 5 beoordelingen/);
  assert.equal(score({ onderdelen: {}, teksten: [] }).aantal, 0);
});

test('pagina: toont lage scores, ontsnapt tekst en is eerlijk zonder genoeg beoordelingen', () => {
  const p = beoordelingenPagina(DATA, { minimum: 5, trustpilot: '' });
  assert.match(p, /3,6 van 5/);
  assert.match(p, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.ok(!/<img src=x/.test(p));
  assert.ok(!/trustpilot/i.test(p));
  assert.match(p, /We controleren dus niet wie je bent/);
  const leeg = beoordelingenPagina(opschonen(null), { minimum: 5, trustpilot: 'https://nl.trustpilot.com/review/toeslagbuddy.nl' });
  assert.match(leeg, /Nog te weinig voor een eerlijk cijfer/);
  assert.match(leeg, /href="https:\/\/nl\.trustpilot\.com\/review\/toeslagbuddy\.nl"/);
  assert.ok(!/trustpilot/i.test(beoordelingenPagina(DATA, { minimum: 5, trustpilot: 'javascript:alert(1)' })));
});

test('ophalen: leest alleen de openbare functie; een fout stopt niets stil', async () => {
  const vragen = [];
  const d = await haalBeoordelingen({ url: 'https://abc.supabase.co', sleutel: 'anon', haal: async (u, o) => (vragen.push([u, o.method]), { ok: true, json: async () => ({ onderdelen: { site: [0, 0, 0, 0, 1] }, teksten: 'kapot' }) }) });
  assert.deepEqual(d, { onderdelen: { site: [0, 0, 0, 0, 1] }, teksten: [] });
  assert.deepEqual(vragen, [['https://abc.supabase.co/rest/v1/rpc/beoordelingen_openbaar', 'POST']]);
  await assert.rejects(haalBeoordelingen({ url: 'x', sleutel: 'y', haal: async () => ({ ok: false, status: 500 }) }), /500/);
});
