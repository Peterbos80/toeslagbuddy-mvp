// Uitbetaaldata, samen of apart, en de regelwacht (data/regels.json)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betaaldata, voegBetaaldataSamen } from '../scripts/officieel-lib.js';
import { ontbrekendeZinnen } from '../scripts/monitor-lib.js';
import { samenOfApart, wordenPartners, ingangsdatum } from '../src/calc/samen.js';
import { zorgtoeslag } from '../src/calc/toeslagen.js';
import { betaaldataBlok, agendaMomenten, BETAALDATA } from '../src/site/moment-pages.js';
import { ics } from '../src/calc/buddy.js';

const officieel = readFileSync(new URL('./fixtures/officieel/betaaldatums-2027.html', import.meta.url), 'utf8');

test('betaaldata: alle twaalf data uit de officiële tekst, januari hoort bij het jaar erna', () => {
  const d = betaaldata(officieel);
  assert.equal(d.length, 12);
  assert.deepEqual(d[0], { datum: '2027-01-20', voor: '2027-02' });
  assert.deepEqual(d[1], { datum: '2027-02-22', voor: '2027-03' });
  assert.deepEqual(d.at(-1), { datum: '2027-12-20', voor: '2028-01' });
  assert.deepEqual(BETAALDATA.data.filter((x) => x.datum.startsWith('2027')), d);
});

test('betaaldata: een onmogelijke of lege pagina gaat nooit door', () => {
  assert.throws(() => betaaldata('<p>Donderdag 20 januari voor de maand februari 2027</p>'), /klopt niet/);
  assert.throws(() => betaaldata('<p>Woensdag 20 januari voor de maand maart 2027</p>'), /klopt niet/);
  assert.throws(() => betaaldata('<p>Pagina niet gevonden</p>'), /Geen betaaldatums/);
});

test('betaaldata: oude maanden blijven bekend, een correctie vervangt', () => {
  const r = voegBetaaldataSamen([{ datum: '2026-12-21', voor: '2027-01' }, { datum: '2027-01-20', voor: '2027-02' }], [{ datum: '2027-01-21', voor: '2027-02' }]);
  assert.deepEqual(r, [{ datum: '2026-12-21', voor: '2027-01' }, { datum: '2027-01-21', voor: '2027-02' }]);
});

test('betaaldata op de pagina en in de agenda', () => {
  const h = betaaldataBlok({ nu: new Date('2027-02-21T10:00:00Z') });
  assert.match(h, /data-bd-datum>maandag 22 februari 2027</);
  assert.match(h, /voor maart 2027/);
  assert.doesNotMatch(h, /20 januari/);
  assert.match(betaaldataBlok({ taal: 'en', nu: new Date('2027-02-21T10:00:00Z') }), /Monday,? 22 February 2027/);
  const agenda = ics(agendaMomenten(), { naam: 'Betaaldagen' });
  assert.equal((agenda.match(/BEGIN:VEVENT/g) || []).length, BETAALDATA.data.length);
  assert.match(agenda, /X-WR-CALNAME:Betaaldagen/);
});

test('toeslagpartner 2027: alleen samenwonen is niet genoeg', () => {
  for (const s of ['getrouwd', 'geregistreerd', 'contract', 'kind', 'huis', 'pensioen']) assert.equal(wordenPartners(s), true, s);
  assert.equal(wordenPartners('geen'), false);
  assert.equal(wordenPartners('onzin'), false);
});

test('ingangsdatum: 1e van de maand erna, met de voorbeelden van Dienst Toeslagen', () => {
  assert.equal(ingangsdatum('2027-05-01', '2027-05-17'), '2027-06-01');
  assert.equal(ingangsdatum('2026-09-01', '2026-09-01'), '2026-09-01');
  assert.equal(ingangsdatum('2027-12-05'), '2028-01-01');
  assert.equal(ingangsdatum(''), null);
});

test('samen of apart: zelfde uitkomst als de rekenhulpen', () => {
  const i = { a: { inkomen: 24000, huur: 650 }, b: { inkomen: 28000, huur: 700 }, huurSamen: 700 };
  const p = samenOfApart({ ...i, partners: true }), g = samenOfApart({ ...i, partners: false });
  const zorg = (r) => r.rijen.find((x) => x.id === 'zorgtoeslag');
  assert.equal(zorg(p).ik, Math.round(zorgtoeslag({ inkomen: 24000, jaar: p.jaar }).perJaar / 12));
  assert.equal(zorg(p).samen, Math.round(zorgtoeslag({ inkomen: 52000, partner: true, jaar: p.jaar }).perJaar / 12));
  assert.equal(zorg(g).samen, zorg(g).apart, 'geen partners: zorgtoeslag verandert niet');
  assert.ok(p.verschil < g.verschil && g.verschil < 0);
  assert.equal(p.huurVerschil, 700 - 1350);
  // Huurtoeslag is voor partners en medebewoners gelijk: het inkomen telt altijd mee
  const huur = (r) => r.rijen.find((x) => x.id === 'huurtoeslag').samen;
  assert.equal(huur(p), huur(g));
});

test('regelwacht: ziet het als een officiële zin verdwijnt, en meldt een lege pagina apart', () => {
  const vul = `<p>${'tekst '.repeat(120)}</p>`;
  const zin = 'U kunt een toeslag nog aanvragen tot en met 31&nbsp;december';
  assert.deepEqual(ontbrekendeZinnen(`${vul}<p>${zin} 2027</p>`, ['aanvragen tot en met 31 december']), []);
  assert.deepEqual(ontbrekendeZinnen(`${vul}<p>U kunt dit tot 1 september doen</p>`, ['aanvragen tot en met 31 december']), ['aanvragen tot en met 31 december']);
  assert.equal(ontbrekendeZinnen('', ['x']), null);
});

test('regelwacht: elke regel heeft een officiële bron, zinnen en een eigen pagina', () => {
  const { regels } = JSON.parse(readFileSync(new URL('../data/regels.json', import.meta.url), 'utf8'));
  assert.equal(new Set(regels.map((r) => r.id)).size, regels.length);
  for (const r of regels) {
    assert.match(r.url, /^https:\/\/(www\.)?(belastingdienst|rijksoverheid|svb)\.nl\//, r.id);
    assert.ok(r.zinnen.length && r.bij_ons.length, r.id);
  }
});

test('nergens staat nog de oude uiterste datum of de vervallen partnerregel', () => {
  for (const f of ['pages.js', 'pages-en.js', 'stappen.js', 'moment-pages.js', 'hulpverleners.js']) {
    const s = readFileSync(new URL(`../src/site/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /31 augustus|(tot|before) 1 (september|September)/, f);
    assert.doesNotMatch(s, /or were already each other’s/, f);
  }
});
