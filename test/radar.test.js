// ToeslagenRadar: zelfde bedragen als de rekenhulpen, geen gouden bergen, en
// nooit een garantie waar alleen een kans is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { radar, verschil, alsTekst, schoonAntwoorden, noodfondsVanaf, spaarKeuzes, ZEKERHEID, SPEELT, KRIJGT } from '../src/calc/radar.js';
import { allesCheck } from '../src/calc/toeslagen.js';
import { readFileSync } from 'node:fs';
import { KANSEN } from '../src/calc/kansen.js';
import { naarRadar, RADAR_PAGINAS } from '../src/site/radar-pages.js';

const NU = new Date('2026-12-27T12:00:00Z');
const GEZIN = { partner: false, leeftijd: 34, wonen: 'huur', kaleHuur: 680, kinderen: [4, 9], inkomen: 26000, spaargeld: 'laag', speelt: ['lang', 'energie'], krijgt: ['zorgtoeslag'] };
const van = (u, id) => u.items.find((x) => x.id === id);

test('de bedragen zijn dezelfde als in de rekenhulp', () => {
  const u = radar(GEZIN, { nu: NU });
  const r = allesCheck({ partner: false, leeftijd: 34, aow: false, inkomen: 26000, vermogen: 0, huurt: true, kaleHuur: 680, medebewoners: 0, inkomenMedebewoners: 0, kinderen: [4, 9], opvang: [], jaar: 2027 });
  assert.equal(van(u, 'zorgtoeslag').perMaand, r.zorgtoeslag.perMaand);
  assert.equal(van(u, 'huurtoeslag').perMaand, r.huurtoeslag.perMaand);
  assert.equal(van(u, 'kgb').perMaand, r.kindgebondenBudget.perMaand);
  for (const id of ['zorgtoeslag', 'huurtoeslag', 'kgb']) assert.equal(van(u, id).zeker, 'uitgerekend');
});

test('gemist telt alleen wat iemand nog niet krijgt, en nooit de opvang', () => {
  const u = radar({ ...GEZIN, opvang: true, opvangUren: 60 }, { nu: NU });
  assert.equal(u.gemist.ids.includes('zorgtoeslag'), false);
  assert.equal(u.gemist.perMaand, van(u, 'huurtoeslag').perMaand + van(u, 'kgb').perMaand);
  assert.ok(u.opvang.perMaand > 0);
  const zonder = radar(GEZIN, { nu: NU });
  assert.equal(u.totaal.perMaand, zonder.totaal.perMaand, 'kinderopvangtoeslag staat los van het totaal');
  assert.equal(van(u, 'opvang').zeker, 'kans', 'geschat met het hoogste uurtarief');
});

test('niet beantwoord wat je al krijgt? Dan zeggen we ook niet dat je iets mist', () => {
  const u = radar({ ...GEZIN, krijgt: null }, { nu: NU });
  assert.equal(u.gemist.perMaand, 0);
});

test('te veel spaargeld: geen toeslag, en de reden staat erbij', () => {
  const u = radar({ partner: true, leeftijd: 70, wonen: 'koop', kinderen: [], inkomen: 30000, spaargeld: 'hoog' }, { nu: NU });
  assert.equal(van(u, 'zorgtoeslag'), undefined);
  assert.match(u.af.find((x) => x.id === 'zorgtoeslag').reden, /vermogen|spaargeld/i);
});

test('lege antwoorden geven geen bedragen en geen fout', () => {
  const u = radar({}, { nu: NU });
  assert.equal(u.totaal.perMaand, 0);
  assert.ok(u.items.every((x) => !(x.perMaand > 0)));
});

test('elke regel heeft een bekend zekerheidslabel, een vervolgstap en geen belofte', () => {
  const profielen = [GEZIN, {}, { partner: true, leeftijd: 70, wonen: 'koop', kinderen: [], inkomen: 24000, spaargeld: 'laag', speelt: Object.keys(SPEELT), krijgt: [] },
    { partner: false, leeftijd: 20, wonen: 'kamer', kinderen: [], inkomen: 9000, spaargeld: 'laag', speelt: ['studie'], krijgt: ['zorgtoeslag'] }];
  for (const p of profielen) {
    const u = radar(p, { nu: NU });
    const ids = u.items.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, 'geen dubbele regels');
    assert.ok(u.eerst.length <= 3);
    for (const x of u.items) {
      assert.ok(ZEKERHEID[x.zeker], `${x.id}: ${x.zeker}`);
      assert.match(x.url, /^\//, x.id);
      assert.ok(x.knop && x.wat && x.naam, x.id);
      if (x.zeker !== 'uitgerekend') assert.equal(x.soort === 'erbij' && x.perMaand > 0 && x.id !== 'opvang', false, `${x.id}: geen bedrag zonder berekening`);
      assert.doesNotMatch(`${x.wat} ${x.nodig || ''} ${(x.stappen || []).join(' ')}`, /gegarandeerd|heb je recht op|krijg je zeker/i, x.id);
      if (x.aanvraag) assert.match(x.aanvraag[1], /^https:\/\//, x.id);
    }
  }
});

test('lokale regels komen uit het gemeentebestand', () => {
  const lokaal = { gemeenten: { Utrecht: { inkomenstoeslag: [['Verordening individuele inkomenstoeslag', '123456', '2020-01-01']] } } };
  const u = radar({ ...GEZIN, gemeente: 'Utrecht' }, { nu: NU, lokaal });
  assert.ok(u.items.some((x) => JSON.stringify(x.regels || []).includes('CVDR123456')));
});

test('vreemde invoer wordt opgeschoond', () => {
  const a = schoonAntwoorden({ partner: 'ja', leeftijd: 400, wonen: '<b>', kaleHuur: -5, kinderen: [3, 44, 'x'], speelt: ['energie', '__proto__'], krijgt: 'alles', gemeente: '<script>' });
  assert.deepEqual([a.partner, a.leeftijd, a.wonen, a.kinderen, a.speelt, a.krijgt, a.gemeente], [null, null, null, [3], ['energie'], null, null]);
});

test('verschil met vorige keer en de kopieerlijst', () => {
  const eerst = radar(GEZIN, { nu: NU });
  const nu = radar({ ...GEZIN, inkomen: 40000 }, { nu: NU });
  const v = verschil({ perMaand: eerst.totaal.perMaand, ids: eerst.items.map((x) => x.id) }, nu);
  assert.equal(v.perMaand, nu.totaal.perMaand - eerst.totaal.perMaand);
  assert.ok(v.perMaand < 0);
  const t = alsTekst(eerst, { gedaan: ['huurtoeslag'] });
  assert.match(t, /Huurtoeslag/);
  assert.doesNotMatch(t, /undefined|NaN|\[object/);
});

test('drempel voor het Noodfonds: hoger inkomen, hogere rekening nodig', () => {
  const laag = noodfondsVanaf({ volwassenen: 1, inkomenPerJaar: 20000 });
  const hoger = noodfondsVanaf({ volwassenen: 1, inkomenPerJaar: 28000 });
  assert.ok(laag > 0 && hoger >= laag);
});

test('elke pagina over geld leidt naar de Radar, precies één keer als blok', () => {
  for (const pad of RADAR_PAGINAS) {
    const h = readFileSync(new URL(`../dist${pad}index.html`, import.meta.url), 'utf8');
    assert.equal(h.split('id="naar-radar"').length - 1, 1, pad);
    const hash = new URLSearchParams((h.match(/href="\/toeslagenradar\/#([^"]+)"/)?.[1] || '').replace(/&amp;/g, '&'));
    for (const x of (hash.get('speelt') || '').split(',').filter(Boolean)) assert.ok(SPEELT[x], `${pad}: ${x} bestaat niet in de Radar`);
  }
  assert.equal(naarRadar('/toeslagen-aow/', '<a class="knop" href="/toeslagenradar/">'), '', 'geen tweede knop');
  assert.equal(naarRadar('/privacy/'), '');
  assert.match(readFileSync(new URL('../dist/llms.txt', import.meta.url), 'utf8'), /## Ingang 1: waar heb ik recht op\? De ToeslagenRadar[^\n]*\n+- \[[^\]]*\]\(https:\/\/www\.toeslagbuddy\.nl\/toeslagenradar\/\)/);
});

test('de spaargrenzen volgen het rekenjaar', () => {
  const g = spaarKeuzes(true, 2027);
  assert.ok(g.waarde.laag < g.waarde.midden && g.waarde.midden < g.waarde.hoog);
  assert.deepEqual(Object.keys(KRIJGT).length, 4);
  assert.ok(KANSEN.length > 10);
});
