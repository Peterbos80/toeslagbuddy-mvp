// Brievenmaker: termijnen, routes en brieven volgens de regels van
// belastingdienst.nl (gecontroleerd 23 december 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { termijn, maakBrief, leesDatum, redenVoorFormulier, agendaMoment, SOORTEN, ADRES, VOORSCHOT_BEZWAAR } from '../src/calc/brieven.js';
import { briefActie, beantwoord, maakZoeker } from '../src/calc/vraagbaak.js';

const NU = new Date(2026, 11, 23, 12); // 23 december 2026

test('bezwaar: 6 weken na de datum op de brief, nooit later', () => {
  assert.deepEqual(termijn('bezwaar-terugvordering', { briefdatum: '2026-12-01' }, NU), { uiterlijk: '2027-01-12', dagenOver: 20, verlopen: false });
  assert.equal(termijn('bezwaar-voorschot', { briefdatum: '2026-11-11' }, NU).uiterlijk, '2026-12-23');
  assert.equal(termijn('bezwaar-voorschot', { briefdatum: '2026-11-11' }, NU).dagenOver, 0);
  assert.equal(termijn('bezwaar-definitief', { briefdatum: '2026-10-01' }, NU).verlopen, true);
  assert.deepEqual(termijn('bezwaar-terugvordering', {}, NU), {});
  assert.deepEqual(termijn('bezwaar-terugvordering', { briefdatum: 'gisteren' }, NU), {});
});

test('herziening: 5 jaar na het toeslagjaar, of 1 jaar na een late berekening (voorbeelden Belastingdienst)', () => {
  // Voorbeeld 1: berekening 1 juli 2026 over 2025 → uiterlijk 31 december 2030
  assert.equal(termijn('herziening', { jaar: 2025, briefdatum: '2026-07-01' }, NU).uiterlijk, '2030-12-31');
  // Voorbeeld 2: berekening 14 september 2026 over 2021 → uiterlijk 14 september 2027
  assert.equal(termijn('herziening', { jaar: 2021, briefdatum: '2026-09-14' }, NU).uiterlijk, '2027-09-14');
  assert.equal(termijn('herziening', { jaar: '2020' }, NU).verlopen, true);
});

test('ingebrekestelling: pas na de beslistermijn', () => {
  assert.equal(termijn('ingebrekestelling', { briefdatum: '2026-08-01' }, NU).magNu, true); // 12 weken → 24 oktober
  const nog = termijn('ingebrekestelling', { briefdatum: '2026-11-01' }, NU);
  assert.equal(nog.beslisdatum, '2027-01-24');
  assert.equal(nog.magNu, false);
  assert.equal(termijn('ingebrekestelling', { briefdatum: '2026-08-01', verlengd: true }, NU).beslisdatum, '2026-12-05'); // 18 weken
  assert.equal(termijn('ingebrekestelling', { briefdatum: '2026-11-01', waarop: 'wijziging' }, NU).beslisdatum, '2026-12-27'); // 8 weken
  assert.equal(termijn('ingebrekestelling', { briefdatum: '2026-10-01', waarop: 'aanvraag' }, NU).beslisdatum, '2026-12-31'); // 13 weken
});

test('brief bevat alles wat de Belastingdienst eist, en nooit een BSN', () => {
  const g = { toeslag: 'huurtoeslag', jaar: 2025, nummer: '1234-5678', briefdatum: '2026-12-01', reden: 'inkomen', toelichting: 'Mijn inkomen was € 21.300', naam: 'J. Jansen', adres: 'Dorpsstraat 1', postcode: '1234 AB Ergens', telefoon: '0612345678', plaats: 'Ergens', uitstel: true };
  const { tekst, checklist, adres, bron } = maakBrief('bezwaar-terugvordering', g, NU);
  for (const moet of ['J. Jansen', 'Dorpsstraat 1', '0612345678', '1234-5678', 'huurtoeslag 2025', '1 december 2026', 'Het inkomen waarmee u heeft gerekend, klopt niet.', 'Mijn inkomen was € 21.300.', 'uitstel van betaling', 'Ergens, 23 december 2026', 'Postbus 4510', '6401 JA', 'Met vriendelijke groet', 'jaaropgaaf']) assert.ok(tekst.includes(moet), moet);
  assert.match(tekst, /Burgerservicenummer: _+ \(vul je BSN hier met de hand in\)/);
  assert.deepEqual(adres, ADRES);
  assert.match(bron, /terugvorderingsbeschikking/);
  assert.ok(checklist.some((c) => /handtekening/.test(c)) && checklist.some((c) => /Mailen kan niet/.test(c)));
});

test('lege velden worden duidelijke invulplekken; vreemde invoer geen code', () => {
  const { tekst } = maakBrief('bezwaar-voorschot', { reden: 'partner', toeslag: '<script>' }, NU);
  assert.match(tekst, /\[je naam\]/);
  assert.match(tekst, /\[beschikkingsnummer, staat bovenaan de brief\]/);
  assert.match(tekst, /mijn toeslag/);
  assert.ok(!tekst.includes('<script>'));
  assert.ok(!tekst.includes('undefined') && !tekst.includes('null'));
  assert.throws(() => maakBrief('bezwaar-definitief', {}, NU), /formulier|geen eigen brief/);
});

test('herziening en ingebrekestelling: juiste kop en verzoek', () => {
  const h = maakBrief('herziening', { briefdatum: '2025-07-01', toeslag: 'zorgtoeslag', jaar: 2023 }, NU).tekst;
  assert.match(h, /Betreft: Verzoek om een beslissing te herzien/);
  assert.match(h, /beslissing van 1 juli 2025 over mijn zorgtoeslag 2023 te herzien/);
  const i = maakBrief('ingebrekestelling', { ingediend: '2026-08-01', waarop: 'bezwaar' }, NU).tekst;
  assert.match(i, /Ingebrekestelling wegens niet tijdig beslissen/);
  assert.match(i, /binnen 2 weken/);
  assert.match(i, /1 augustus 2026 heb ik mijn bezwaarschrift/);
});

test('alle soorten hebben een officiële bron; voorschot alleen bezwaar over gezin, partner of verblijf', () => {
  for (const s of Object.values(SOORTEN)) assert.ok(s.titel && s.bron);
  assert.deepEqual(VOORSCHOT_BEZWAAR, ['partner', 'gezin', 'verblijf']);
  assert.equal(redenVoorFormulier({ reden: 'huur', toelichting: 'De kale huur was € 690' }), 'De huur waarmee u heeft gerekend, klopt niet. De kale huur was € 690.');
  assert.equal(agendaMoment('bezwaar-terugvordering', '2027-01-12').datum, '2027-01-12');
});

test('datum uit gewone tekst, nooit in de toekomst', () => {
  assert.equal(leesDatum('ik kreeg op 3 december een brief', NU), '2026-12-03');
  assert.equal(leesDatum('brief van 12-11-2026', NU), '2026-11-12');
  assert.equal(leesDatum('brief van 1/12', NU), '2026-12-01');
  assert.equal(leesDatum('28 dec', NU), '2025-12-28'); // nog niet geweest dit jaar → vorig jaar
  assert.equal(leesDatum('5 maart 2027', NU), null);
  assert.equal(leesDatum('31-02-2026', NU), null);
  assert.equal(leesDatum('ik verdien € 1.200 per maand', NU), null);
  assert.equal(leesDatum('ik verdien 2000', NU), null);
});

test('Helder: bezwaar met datum → termijn en ingevulde brievenmaker', async () => {
  const b = briefActie('Ik wil bezwaar maken tegen mijn huurtoeslag, de brief over terugbetalen is van 3 december', NU);
  assert.equal(b.brief, 'terugbetalen');
  assert.equal(b.uiterlijk, '2027-01-14');
  assert.equal(b.url, '/brief-maken/?wat=klopt&brief=terugbetalen&datum=2026-12-03');
  assert.equal(briefActie('niet eens met de definitieve berekening van 1 oktober', NU).verlopen, true);
  assert.equal(briefActie('ik hoor maar niets over mijn bezwaar', NU).wat, 'traag');
  assert.equal(briefActie('Hoeveel zorgtoeslag krijg ik?', NU), null);
  const index = JSON.parse(await readFile(new URL('../dist/js/vraagbaak-index.json', import.meta.url), 'utf8'));
  const r = beantwoord('bezwaar maken, brief van 1 december', maakZoeker(index), {}, NU);
  assert.equal(r.soort, 'antwoord');
  assert.equal(r.brief.uiterlijk, '2027-01-12');
});

test('pagina /brief-maken/: inhoud zonder JavaScript, FAQ en bronnen', async () => {
  const html = await readFile(new URL('../dist/brief-maken/index.html', import.meta.url), 'utf8');
  assert.match(html, /data-brief-maken/);
  assert.match(html, /Postbus 4510, 6401 JA Heerlen/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /hoe-maak-ik-bezwaar-tegen-een-terugvorderingsbeschikking/);
  assert.match(html, /brief-maken\.js/);
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, /\/brief-maken\//);
});
