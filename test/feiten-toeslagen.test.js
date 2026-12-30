// Regressietest op officiële feiten: elk bedrag hieronder is op 29 december 2026 gelezen
// bij de bron die erbij staat. Zie docs/optimalisatie/feiten-toeslagen.md.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, kinderopvangtoeslag, kotPercentage, allesCheck } from '../src/calc/toeslagen.js';
import { KINDEROPVANGTOESLAG, MAX_INKOMEN_ZORGTOESLAG } from '../src/calc/params.js';
import { zzpCheck, zzpJaar } from '../src/calc/zzp.js';
import { teksten } from '../src/i18n/i18n.js';

const alleen = { kaleHuur: 700, personen: 1, volwassenen: 1, leeftijd: 40, partner: false };

// Dienst Toeslagen, Hoeveel zorgtoeslag krijg ik? (tabel 2026: tot dit inkomen, per maand)
test('zorgtoeslag 2026: officiële tabel, alleenstaand en met toeslagpartner', () => {
  const alleenstaand = [[29500, 129], [30000, 126], [30500, 120], [40500, 6]];
  for (const [inkomen, perMaand] of alleenstaand) {
    const r = zorgtoeslag({ inkomen, jaar: 2026 });
    assert.ok(Math.abs(r.perJaar / 12 - perMaand) <= 1.01, `alleen ${inkomen}: ${r.perJaar / 12} ≠ ${perMaand}`);
  }
  for (const [inkomen, perMaand] of [[29500, 246], [51000, 3]]) {
    const r = zorgtoeslag({ inkomen, partner: true, jaar: 2026 });
    assert.ok(Math.abs(r.perJaar / 12 - perMaand) <= 1.01, `samen ${inkomen}: ${r.perJaar / 12} ≠ ${perMaand}`);
  }
});

// Dienst Toeslagen, Maximaal inkomen voor zorgtoeslag
test('zorgtoeslag: onder het maximale inkomen wel recht, erboven niet', () => {
  for (const jaar of [2026, 2027]) {
    for (const partner of [false, true]) {
      const max = MAX_INKOMEN_ZORGTOESLAG[jaar][partner ? 1 : 0];
      assert.equal(zorgtoeslag({ inkomen: max - 100, partner, jaar }).recht, true, `${jaar} ${partner} onder`);
      assert.equal(zorgtoeslag({ inkomen: max + 100, partner, jaar }).recht, false, `${jaar} ${partner} boven`);
      assert.equal(zorgtoeslag({ inkomen: 0, partner, jaar }).recht, true);
      assert.equal(zorgtoeslag({ inkomen: 1e6, partner, jaar }).recht, false);
    }
  }
});

// Dienst Toeslagen, Maximaal vermogen (zorgtoeslag en kindgebonden budget hebben dezelfde grens)
test('vermogen zorgtoeslag en kindgebonden budget: op de grens wel, een euro erboven niet', () => {
  for (const [jaar, een, twee] of [[2026, 146011, 184633], [2027, 119122, 158748]]) {
    for (const [partner, grens] of [[false, een], [true, twee]]) {
      for (const reken of [(v) => zorgtoeslag({ inkomen: 20000, partner, vermogen: v, jaar }), (v) => kindgebondenBudget({ inkomen: 20000, partner, vermogen: v, kinderen: [5], jaar })]) {
        assert.equal(reken(grens - 1).recht, true);
        assert.equal(reken(grens).recht, true);
        assert.equal(reken(grens + 1).recht, false);
      }
    }
  }
});

// Dienst Toeslagen, Maximaal vermogen huurtoeslag: per persoon, alleen toeslagpartners tellen op
test('vermogen huurtoeslag: grens per persoon, samen het dubbele', () => {
  for (const [jaar, een] of [[2026, 38479], [2027, 39480]]) {
    assert.equal(huurtoeslag({ ...alleen, inkomen: 20000, vermogen: een, jaar }).recht, true);
    assert.equal(huurtoeslag({ ...alleen, inkomen: 20000, vermogen: een + 1, jaar }).recht, false);
    const samen = { ...alleen, inkomen: 20000, personen: 2, volwassenen: 2, partner: true, jaar };
    assert.equal(huurtoeslag({ ...samen, vermogen: een * 2 }).recht, true);
    assert.equal(huurtoeslag({ ...samen, vermogen: een * 2 + 1 }).recht, false);
  }
});

test('vermogen huurtoeslag: een huisgenoot verhoogt jouw grens niet', () => {
  for (const jaar of [2026, 2027]) {
    const r = allesCheck({ inkomen: 20000, partner: false, vermogen: 60000, leeftijd: 40, huurt: true, kaleHuur: 700, medebewoners: 1, inkomenMedebewoners: 0, kinderen: [], opvang: [], jaar });
    assert.equal(r.huurtoeslag.recht, false, `${jaar}: met € 60.000 en een huisgenoot geen huurtoeslag`);
    const genoeg = allesCheck({ inkomen: 20000, partner: false, vermogen: 1000, leeftijd: 40, huurt: true, kaleHuur: 700, medebewoners: 1, inkomenMedebewoners: 0, kinderen: [], opvang: [], jaar });
    assert.equal(genoeg.huurtoeslag.recht, true);
    assert.equal(genoeg.huurtoeslag.letOp.length, 1, 'waarschuwing over het vermogen van de huisgenoot');
  }
});

test('huurtoeslag: weten we niet of je een toeslagpartner hebt, dan zeggen we dat erbij', () => {
  const i = { kaleHuur: 700, inkomen: 20000, personen: 2, volwassenen: 2, leeftijd: 40, jaar: 2027 };
  const r = huurtoeslag({ ...i, vermogen: 60000 });
  assert.equal(r.recht, true);
  assert.match(r.letOp.join(' '), /Zonder toeslagpartner is de grens €\s?39\.480/);
  assert.match(huurtoeslag({ ...i, vermogen: 60000, taal: 'en' }).letOp.join(' '), /Without an allowance partner/);
  assert.equal(huurtoeslag({ ...alleen, inkomen: 20000, jaar: 2027 }).letOp.length, 0);
});

// Ministerie van VRO, huurtoeslagparameters; leeftijd: oudste bewoner (Dienst Toeslagen)
test('huurtoeslag: geen maximale huur, wel lager bedrag als iedereen jonger is dan 21', () => {
  for (const [jaar, grens] of [[2026, 932.93], [2027, 959.71]]) {
    const op = huurtoeslag({ ...alleen, kaleHuur: grens, inkomen: 15000, jaar });
    const boven = huurtoeslag({ ...alleen, kaleHuur: 1500, inkomen: 15000, jaar });
    assert.equal(boven.recht, true);
    assert.equal(boven.perMaand, op.perMaand, 'boven de grens telt de huur niet verder mee');
    const jong = huurtoeslag({ ...alleen, kaleHuur: 700, inkomen: 10000, leeftijd: 20, jaar });
    const oud = huurtoeslag({ ...alleen, kaleHuur: 700, inkomen: 10000, leeftijd: 21, jaar });
    assert.ok(jong.perMaand < oud.perMaand);
    const met = huurtoeslag({ ...alleen, personen: 2, volwassenen: 2, kaleHuur: 700, inkomen: 10000, leeftijd: 20, jaar });
    assert.ok(met.letOp.some((z) => z.includes('21 jaar')));
  }
});

test('huurtoeslag: inkomen 0 en heel hoog, huur onder de basishuur', () => {
  for (const jaar of [2026, 2027]) {
    assert.equal(huurtoeslag({ ...alleen, inkomen: 0, jaar }).recht, true);
    assert.equal(huurtoeslag({ ...alleen, inkomen: 500000, jaar }).recht, false);
    assert.equal(huurtoeslag({ ...alleen, kaleHuur: 150, inkomen: 0, jaar }).recht, false);
  }
});

// Staatscourant 2025, 43553 en 2026, 43045
test('kindgebonden budget: hoogste bedragen per leeftijd en voor alleenstaande ouders', () => {
  for (const [jaar, kind, plus12, plus16, kop] of [[2026, 2580, 724, 964, 3416], [2027, 2716, 743, 990, 3505]]) {
    const samen = (k) => kindgebondenBudget({ inkomen: 0, partner: true, kinderen: k, jaar }).perJaar;
    const bijna = (a, b) => assert.ok(Math.abs(a - b) <= 12, `${jaar}: ${a} ≠ ${b}`);
    bijna(samen([11]), kind);
    bijna(samen([12]), kind + plus12);
    bijna(samen([15]), kind + plus12);
    bijna(samen([16]), kind + plus16);
    bijna(samen([5, 12, 17]), 3 * kind + plus12 + plus16);
    bijna(kindgebondenBudget({ inkomen: 0, partner: false, kinderen: [5], jaar }).perJaar, kind + kop);
    assert.equal(kindgebondenBudget({ inkomen: 400000, partner: true, kinderen: [5], jaar }).recht, false);
    assert.equal(kindgebondenBudget({ inkomen: 0, partner: true, kinderen: [18], jaar }).recht, false);
  }
});

// Rijksoverheid, Bedragen kinderopvangtoeslag 2026 (69 inkomensklassen)
test('kinderopvangtoeslag 2026: de officiële tabel, geen benadering', () => {
  assert.equal(KINDEROPVANGTOESLAG.tabel.length, 69);
  for (const [inkomen, eerste, volgend] of [
    [0, 0.96, 0.96], [56412, 0.96, 0.96], [56413, 0.955, 0.956], [65695, 0.924, 0.956], [65696, 0.916, 0.952],
    [80891, 0.859, 0.939], [99889, 0.743, 0.909], [118963, 0.627, 0.886], [138420, 0.523, 0.86], [165657, 0.385, 0.817],
    [165658, 0.365, 0.814], [200681, 0.365, 0.755], [235697, 0.365, 0.691], [235698, 0.365, 0.682], [5e6, 0.365, 0.682],
  ]) {
    assert.equal(kotPercentage(inkomen, true, 2026), eerste, `eerste kind bij ${inkomen}`);
    assert.equal(kotPercentage(inkomen, false, 2026), volgend, `volgend kind bij ${inkomen}`);
  }
  let vorige = 1;
  for (const [, eerste, volgend] of KINDEROPVANGTOESLAG.tabel) {
    assert.ok(eerste <= vorige && eerste <= volgend);
    vorige = eerste;
  }
});

test('kinderopvangtoeslag: hoogste uurprijs en hoogstens 230 uur per maand tellen mee', () => {
  for (const [jaar, prijs] of [[2026, 11.23], [2027, 11.6]]) {
    const r = kinderopvangtoeslag({ inkomen: 20000, jaar, kinderen: [{ soort: 'dagopvang', uren: 300, uurprijs: 20 }] });
    assert.ok(Math.abs(r.perMaand - 230 * prijs * 0.96) < 1.01, `${jaar}: ${r.perMaand}`);
  }
});

// Staatsblad 2022, 532: zelfstandigenaftrek € 1.200 in 2026 en € 900 vanaf 2027
test('zzp: rekent met het jaar waarin je zit', () => {
  assert.equal(zzpJaar(new Date('2026-12-31T12:00:00Z')), 2026);
  assert.equal(zzpJaar(new Date('2027-01-01T12:00:00Z')), 2027);
  const i = { verwachteJaarwinst: 40000, maand: 1, winstTotNu: 0, urencriterium: true, ander: 0, opgegevenInkomen: 30000 };
  assert.equal(zzpCheck({ ...i, jaar: 2026 }).verwachtInkomen, Math.round((40000 - 1200) * 0.873));
  assert.equal(zzpCheck({ ...i, jaar: 2027 }).verwachtInkomen, Math.round((40000 - 900) * 0.873));
});

test('teksten: alleen samenwonen maakt je geen toeslagpartner', () => {
  for (const [taal, nodig, fout] of [['nl', /samenlevingscontract/, /samenwonend op één adres|iemand met wie je samenwoont en op/], ['en', /cohabitation agreement/, /or living together at the same address/]]) {
    const F = JSON.stringify(teksten(taal));
    const hints = F.match(/"partnerHint(Zorg|Alles)":"[^"]*/g) || [];
    assert.equal(hints.length, 2);
    for (const h of hints) { assert.match(h, nodig); assert.doesNotMatch(h, fout); }
  }
});

test('kinderbijslag: de betaaldagen van de SVB staan op de pagina zolang ze gelden', async () => {
  const { KINDERBIJSLAG: K } = await import('../src/calc/params.js');
  assert.deepEqual(K.betaaldagen.dagen.map(([d]) => d), ['4 januari', '1 april', '1 juli', '4 oktober']);
  const html = readFileSync(new URL('../dist/kinderbijslag-berekenen/index.html', import.meta.url), 'utf8');
  if (new Date().getFullYear() <= K.betaaldagen.jaar) for (const [d] of K.betaaldagen.dagen) assert.match(html, new RegExp(`${d} ${K.betaaldagen.jaar}`));
  else assert.doesNotMatch(html, /Betaaldagen kinderbijslag/);
});
