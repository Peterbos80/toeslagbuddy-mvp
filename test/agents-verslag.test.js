// Het verslag voor de eigenaar: juiste cijfers, vast adres, één keer per dag en niets in het log.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { facebookStand } from '../agents/facebook.js';
import { ADRES, bezorging, facebookRegels, maakVerslag, stuurVerslag } from '../agents/verslag.js';
import { maakVerstuurder } from '../agents/net.js';

const bezoek = { op: '2027-01-20 15:42', sinds: '2026-12-24', bezoeken: { vandaag: 4, gisteren: 7, week: 41 }, weergaven: { vandaag: 24, gisteren: 30, week: 1174 } };
const maanden = [
  { maand: '2026-12', verwacht: null, omzet: null, wacht: null, verschil: null, bezoek: 109, bezoekVerwacht: null, stand: 'aanloop', loopt: false },
  { maand: '2027-01', verwacht: 10, omzet: 2.5, wacht: 0, verschil: -4, bezoek: 90, bezoekVerwacht: 667, stand: 'achter', loopt: true },
  { maand: '2027-12', verwacht: 3000, omzet: null, wacht: null, verschil: null, bezoek: null, bezoekVerwacht: 200000, stand: 'komt', loopt: false },
];
const zelf = [{ wat: 'Koppel <Bing>', hoe: 'Zie stap 2.', waar: 'https://example.nl/x' }];

test('verslag: views, verwacht naast werkelijk en eerlijk over wat niet gemeten is', () => {
  const v = maakVerslag({ bezoek, maanden, maanddoel: 3000, per1000: 15, zelf });
  assert.equal(v.onderwerp, '[ToeslagBuddy] Verslag van 20 januari 2027');
  assert.match(v.tekst, /Vandaag \(tot 15:42\): 24 views van 4 bezoeken\. Voor januari 2027 zijn 667 bezoeken nodig\./);
  assert.match(v.tekst, /december 2026: verwacht –, werkelijk niet gemeten/);
  assert.match(v.tekst, /januari 2027: verwacht € 10, werkelijk € 2,50, bezoeken nodig 667, bezoeken 90, achter \(loopt\)/);
  assert.match(v.tekst, /december 2027: verwacht € 3\.000, werkelijk –, bezoeken nodig 200\.000, bezoeken –, komt nog/);
  assert.match(v.tekst, /geen voorspelling/);
  assert.match(v.html, /1\.174/);
  assert.match(v.html, /Koppel &lt;Bing&gt;/);
  assert.doesNotMatch(v.html, /<Bing>|undefined|NaN|null/);
  assert.doesNotMatch(v.tekst, /undefined|NaN|null/);
});

test('verslag: alleen naar het eigen adres, zonder afmeldkop, en het log noemt geen cijfers', async () => {
  let body;
  const stuur = maakVerstuurder('sleutel', async (_, o) => { body = JSON.parse(o.body); return { ok: true }; });
  assert.equal(ADRES, 'info@toeslagbuddy.nl');
  await stuur({ adres: ADRES, onderwerp: 'x', tekst: 't', html: '<p>t</p>', van: 'ToeslagBuddy website', tags: ['verslag'] });
  assert.deepEqual(body.sender, { name: 'ToeslagBuddy website', email: ADRES });
  assert.deepEqual([body.to, body.htmlContent, body.headers, body.tags], [[{ email: ADRES }], '<p>t</p>', undefined, ['verslag']]);
  const code = readFileSync(new URL('../agents/verslag.js', import.meta.url), 'utf8');
  assert.deepEqual([...code.matchAll(/console\.\w+\((.*?)\);/g)].map((m) => m[1]), ['`Verslag aan de eigenaar: ${uit}`', '`Bezorging: ${await bezorging(process.env.BREVO_API_KEY)}`', "'Verslag aan de eigenaar: mislukt'"]);
});

test('verslag: hoogstens één keer per dag', async () => {
  let n = 0;
  const opslag = { geheugen: async (k, a) => (k === 'verslag' ? { dag: '2027-01-20' } : a) };
  assert.equal(await stuurVerslag({ opslag, verstuur: async () => { n++; return 'ok'; }, nu: new Date('2027-01-20T09:00:00Z') }), 'vandaag al gestuurd');
  assert.equal(await stuurVerslag({ opslag, verstuur: null, nu: new Date() }), 'geen mailsleutel');
  assert.equal(n, 0);
});

test('bezorging: noemt wat er gebeurde, zonder adres in het openbare log', async () => {
  const antwoord = (events) => async () => ({ ok: true, json: async () => ({ events }) });
  const wacht = async () => {};
  const uit = await bezorging('s', { wacht, haalFn: antwoord([
    { event: 'softBounces', date: '2026-12-26T16:57:00.000+01:00', email: 'iemand@example.nl', reason: '550 5.1.1 <iemand@example.nl> bestaat niet' },
    { event: 'requests', date: '2026-12-26T15:56:00.000+01:00', email: 'iemand@example.nl' },
  ]) });
  assert.equal(uit, 'aangenomen 15:56, tijdelijk geweigerd 16:57 – 550 5.1.1 [adres] bestaat niet');
  assert.equal(await bezorging('s', { wacht, haalFn: antwoord([]) }), 'nog niets bekend');
  // Tweede mail van de dag: niet tevreden zijn met de uitkomst van de eerste
  const eerst = [{ event: 'delivered', date: '2026-12-26T15:56:00.000+01:00' }, { event: 'requests', date: '2026-12-26T15:56:00.000+01:00' }];
  let n = 0;
  const twee = await bezorging('s', { wacht, haalFn: async () => ({ ok: true, json: async () => ({ events: n++ ? [{ event: 'delivered', date: '2026-12-26T16:20:00.000+01:00' }, { event: 'requests', date: '2026-12-26T16:20:00.000+01:00' }, ...eerst] : [{ event: 'requests', date: '2026-12-26T16:20:00.000+01:00' }, ...eerst] }) }) });
  assert.equal(twee, 'aangenomen 15:56, bezorgd 15:56, aangenomen 16:20, bezorgd 16:20');
  assert.equal(await bezorging('s', { wacht, haalFn: async () => ({ ok: false, status: 401 }) }), 'niet op te vragen (HTTP 401)');
});

test('verslag: de Facebook-pagina staat erin, ook als er iets ontbreekt of niet te lezen is', async () => {
  const antwoorden = {
    'me?': { id: '1', name: 'Toeslagbuddy' },
    '1/posts': { data: [
      { created_time: '2027-01-02T05:40:00+0000', message: '18 geworden? Doe deze check vóór je eerste premie\n\nMeer', is_published: true, full_picture: 'x' },
      { created_time: '2026-12-27T14:52:44+0000', is_published: true, full_picture: 'x' },
    ] },
    '1?fields=followers': { followers_count: 12 },
  };
  const haal = async (u) => ({ ok: true, json: async () => antwoorden[Object.keys(antwoorden).find((k) => u.split('.com/')[1].startsWith(k))] });
  const f = await facebookStand({ env: { FB_PAGE_TOKEN: 'EAA' + 'x'.repeat(40) }, haal, nu: new Date('2027-01-02T15:00:00Z'), start: '2026-10-05', url: 'https://www.toeslagbuddy.nl' });
  assert.equal(f.volgers, 12);
  const r = facebookRegels(f);
  assert.deepEqual(r.slice(0, 3), ['Volgers: 12', 'Geplaatst op 2 jan: 18 geworden? Doe deze check vóór je eerste premie', 'Geplaatst op 27 dec: Foto zonder tekst']);
  assert.ok(r.some((x) => /^Niet geplaatst.*1 jan.*Op welke toeslagen/.test(x)), r.join('\n'));
  assert.match(r.at(-1), /^Hierna, op 4 jan: Minder uren gaan werken/);
  const v = maakVerslag({ bezoek, maanden, maanddoel: 3000, per1000: 15, facebook: f });
  assert.match(v.tekst, /FACEBOOK-PAGINA\nVolgers: 12/);
  assert.match(v.tekst, /Nog geen bezoek via een bericht/);
  assert.match(maakVerslag({ bezoek: { ...bezoek, per_post: [['aow-3-2027-01-11', 4]] }, maanden, maanddoel: 3000, per1000: 15, facebook: f }).tekst, /Bezoek per bericht \(28 dagen\): aow-3-2027-01-11 4\./);
  assert.match(v.html, /Facebook-pagina<\/h2>/);
  assert.deepEqual(facebookRegels(null), ['Nog niet gekoppeld.']);
  const stuk = await facebookStand({ env: { FB_PAGE_TOKEN: 'EAA' + 'x'.repeat(40) }, haal: async () => ({ ok: false, status: 400, json: async () => ({ error: { code: 190, message: 'verlopen' } }) }), start: '2026-10-05', url: 'x' });
  // Verlopen of geen sleutel: het verslag gaat gewoon door op basis van de feed, zonder iets van de eigenaar te vragen
  const kl = facebookRegels(await facebookStand({ env: {}, nu: new Date('2027-01-02T15:00:00Z'), start: '2026-10-05', url: 'x' }));
  assert.match(kl[0], /^Klaargezet op 1 jan, IFTTT plaatst het vanzelf: Op welke toeslagen/);
  assert.match(kl.at(-1), /^Hierna, op 4 jan: /);
  assert.doesNotMatch([...facebookRegels(stuk), ...kl].join(' '), /sleutel|niet te lezen/);
});
