// Hulpverleners: rekenen met alleen netto bedragen, het bedrag van de eigen gemeente
// en het verschil met de vorige controle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brutoTussen, BOX1 } from '../src/calc/nettobruto.js';
import { checkClient, checkLijst, leesCsvVeilig, oordeel, vergelijking, acties, dossiernotitie, rondeCsv, vergelijkRondes, actielijstCsv, VOORBEELD_CSV, KOLOMMEN } from '../src/calc/pro.js';
import { zorgtoeslag, huurtoeslag } from '../src/calc/toeslagen.js';

const feiten = JSON.parse(readFileSync('data/gemeente-feiten.json', 'utf8'));
const basis = { clientnr: 'C-1', leeftijd: '45', partner: 'nee', huurt: 'ja', kale_huur: '650', personen: '1', volwassenen: '1' };
const punten = (c) => c.signalen.map((s) => `${s.prioriteit} ${s.soort} ${s.toeslag}`);

test('netto naar bruto: geen belasting onderaan, volle belasting zonder korting bovenaan', () => {
  assert.deepEqual(brutoTussen(0, 2027), { van: 0, tot: 0 });
  const b = brutoTussen(1450, 2027);
  assert.equal(b.van, 17400);
  assert.equal(b.tot, Math.ceil((17400 / (1 - 0.3584)) * 1.08));
  // in de tweede en derde schijf klopt de omrekening ook terug
  for (const jaar of [2026, 2027]) for (const n of [2500, 4000, 7000]) {
    const { tot } = brutoTussen(n, jaar);
    const bruto = tot / 1.08, { tot: g, pct } = BOX1[jaar];
    const belasting = Math.min(bruto, g[0]) * pct[0] + Math.max(0, Math.min(bruto, g[1]) - g[0]) * pct[1] + Math.max(0, bruto - g[1]) * pct[2];
    assert.ok(Math.abs(bruto - belasting - n * 12) < 2, `${jaar} ${n}`);
  }
  // meer netto is nooit minder bruto
  let vorig = -1;
  for (let n = 0; n <= 9000; n += 100) { const { van, tot } = brutoTussen(n, 2027); assert.ok(tot > vorig || n === 0); assert.ok(tot >= van); vorig = tot; }
});

test('alleen netto: zeker als beide grenzen hetzelfde zeggen, en nooit meer dan het echte recht bij elk bruto inkomen ertussen', () => {
  for (const netto of [900, 1300, 1450, 1700, 2000, 2300]) {
    const c = checkClient({ ...basis, netto_maand: String(netto) }, { jaar: 2027 });
    const { van, tot } = brutoTussen(netto, 2027);
    const [z, h] = vergelijking(c).concat({ minst: 0, recht: 0 });
    for (let i = 0; i <= 10; i++) {
      const inkomen = van + ((tot - van) * i) / 10;
      const echt = zorgtoeslag({ jaar: 2027, inkomen, vermogen: 0, leeftijd: 45 });
      const huur = huurtoeslag({ jaar: 2027, inkomen, vermogen: 0, kaleHuur: 650, personen: 1, volwassenen: 1, leeftijd: 45 });
      if (z.naam === 'Zorgtoeslag') assert.ok((echt.recht ? echt.perMaand : 0) >= z.minst && (echt.recht ? echt.perMaand : 0) <= z.recht, `zorg ${netto}`);
      const hh = vergelijking(c).find((v) => v.naam === 'Huurtoeslag');
      if (hh) assert.ok((huur.recht ? huur.perMaand : 0) >= hh.minst && (huur.recht ? huur.perMaand : 0) <= hh.recht, `huur ${netto}`);
    }
    void h;
  }
});

test('alleen netto: drie soorten antwoord, met wat je moet doen', () => {
  const laag = checkClient({ ...basis, netto_maand: '1300', voorschot_zorgtoeslag: '140' }, { jaar: 2027 });
  assert.equal(oordeel(laag).kop, 'Deze cliënt mist waarschijnlijk geld');
  assert.match(oordeel(laag).tekst, /^Minstens € \d+ per maand/);
  const midden = checkClient({ ...basis, netto_maand: '2100', voorschot_zorgtoeslag: '100' }, { jaar: 2027 });
  assert.equal(oordeel(midden).kop, 'Misschien mist hier geld');
  assert.match(acties(midden)[0].doen, /bruto jaarinkomen/);
  assert.equal(midden.gemistPerJaar, 0, 'onzeker telt nooit als gemist geld');
  const past = checkClient({ clientnr: 'x', leeftijd: '45', netto_maand: '1800', voorschot_zorgtoeslag: '110' }, { jaar: 2027 });
  assert.equal(oordeel(past).kop, 'Dit past bij het netto inkomen');
  const teveel = checkClient({ clientnr: 'x', leeftijd: '45', netto_maand: '4500', voorschot_zorgtoeslag: '140' }, { jaar: 2027 });
  assert.equal(oordeel(teveel).soort, 'terug');
  assert.match(dossiernotitie({ ...basis, netto_maand: '1700' }, checkClient({ ...basis, netto_maand: '1700' }, { jaar: 2027 })), /recht op € \d+ tot € \d+/);
});

test('bruto gaat voor netto, en met bruto verandert er niets aan de uitkomst', () => {
  const a = checkClient({ ...basis, inkomen: '18500' }, { jaar: 2027 });
  const b = checkClient({ ...basis, inkomen: '18500', netto_maand: '4000' }, { jaar: 2027 });
  assert.deepEqual(b, a);
  assert.equal(a.netto, false);
  assert.ok(vergelijking(a).every((v) => v.minst === v.recht));
});

test('inlezen: netto is genoeg, namen die erop lijken mogen, en maandbedragen in de kolom inkomen worden tegengehouden', () => {
  for (const kop of ['netto_maand', 'Netto inkomen', 'Netto per maand', 'Netto maandinkomen']) {
    const r = leesCsvVeilig(`Dossiernummer;${kop}\nA1;1.300,50`);
    assert.equal(r.fout, null, kop);
    assert.equal(r.rijen[0].netto_maand, '1.300,50');
  }
  assert.match(leesCsvVeilig('clientnr;huur\nA1;600').fout, /netto_maand/);
  assert.equal(leesCsvVeilig('clientnr;inkomen;netto_maand\nA1;;1300\nA2;20000;\nA3;;').zonderInkomen.length, 1);
  assert.match(leesCsvVeilig('clientnr;inkomen\nA1;1400\nA2;1550\nA3;1290\nA4;24000').fout, /per maand/);
  assert.equal(leesCsvVeilig('clientnr;inkomen\nA1;4000\nA2;0').fout, null, 'één laag inkomen kan echt zijn');
  assert.equal(leesCsvVeilig(VOORBEELD_CSV).fout, null);
});

test('gemeente: het bedrag van de eigen gemeente, alleen als het kan kloppen', () => {
  const doe = (extra, opties = { jaar: 2027, feiten }) => checkClient({ ...basis, inkomen: '17000', gemeente: 'Enschede', ...extra }, opties).signalen.find((s) => s.toeslag === 'Individuele inkomenstoeslag');
  const s = doe({ langdurig_laag_inkomen: 'ja' });
  assert.equal(s.prioriteit, 2);
  assert.match(s.tekst, /^Enschede geeft ongeveer € \d+ per jaar/);
  assert.match(s.url, /^(\/gemeente\/|\/individuele|https:\/\/lokaleregelgeving\.overheid\.nl\/CVDR\d+)/);
  assert.equal(doe({}).prioriteit, 3, 'zonder antwoord is het een tip');
  for (const [wat, extra] of [['nee', { langdurig_laag_inkomen: 'nee' }], ['te jong', { leeftijd: '20' }], ['AOW', { leeftijd: '70' }], ['hoog inkomen', { inkomen: '45000' }], ['hoog netto', { inkomen: '', netto_maand: '2600' }], ['onbekende gemeente', { gemeente: 'Atlantis' }], ['geen gemeente', { gemeente: '' }]]) assert.equal(doe(extra), undefined, wat);
  assert.equal(doe({ langdurig_laag_inkomen: 'ja' }, { jaar: 2027 }), undefined, 'zonder feiten geen verzonnen bedrag');
  // een bedrag van de gemeente telt niet mee als gemiste toeslag
  const met = checkClient({ ...basis, inkomen: '17000', gemeente: 'Enschede', langdurig_laag_inkomen: 'ja' }, { jaar: 2027, feiten });
  assert.equal(met.gemistPerJaar, checkClient({ ...basis, inkomen: '17000' }, { jaar: 2027 }).gemistPerJaar);
});

const lijst = (tekst) => { const { rijen } = leesCsvVeilig(tekst); return [rijen, checkLijst(rijen, { jaar: 2027, feiten })]; };
const KOP = 'clientnr;leeftijd;inkomen;huurt;kale_huur;voorschot_zorgtoeslag;voorschot_huurtoeslag';

test('vorige controle: bewaren en weer inlezen geeft precies dezelfde lijst terug', () => {
  const [rijen] = lijst(VOORBEELD_CSV);
  const bestand = rondeCsv(rijen, 2027, new Date(2027, 0, 12));
  assert.match(bestand, /controle_jaar;controle_datum/);
  const terug = leesCsvVeilig(bestand).rijen;
  assert.equal(terug[0].controle_datum, '2027-01-12');
  for (const [i, r] of rijen.entries()) for (const [k] of KOLOMMEN) assert.equal(terug[i][k], r[k] ?? '', `${r.clientnr} ${k}`);
  const v = vergelijkRondes(terug, rijen, checkLijst(rijen, { jaar: 2027, feiten }), { jaar: 2027, feiten });
  assert.deepEqual([v.fout, v.datum, v.totaal.nieuw, v.totaal.opgelost, v.totaal.geregeldPerJaar, v.weg.length], [null, '2027-01-12', 0, 0, 0, 0]);
  assert.ok(v.totaal.open > 0);
  assert.ok([...v.perClient.values()].every((p) => !p.anders.length && !p.nieuweClient));
});

test('vorige controle: opgelost, nieuw, nog open, veranderd en niet meer in de lijst', () => {
  const [vorige] = lijst(`${KOP}\nA;45;18000;ja;650;0;0\nB;45;18000;ja;650;140;390\nC;45;18000;nee;;0;0\nWeg;45;18000;nee;;140;0`);
  const [nu, uitslag] = lijst(`${KOP}\nA;45;18000;ja;650;140;0\nB;45;40.000;ja;650;140;390\nc;45;18000;nee;;0;0\nNieuw;45;18000;nee;;0;0`);
  const v = vergelijkRondes(vorige, nu, uitslag, { jaar: 2027 });
  assert.deepEqual(v.perClient.get('A').opgelost.map((s) => s.toeslag), ['Zorgtoeslag']);
  assert.deepEqual(v.perClient.get('A').open, ['mist|Huurtoeslag']);
  assert.deepEqual(v.perClient.get('B').nieuw.sort(), ['teveel|Huurtoeslag', 'teveel|Zorgtoeslag']);
  assert.deepEqual(v.perClient.get('B').anders, [{ naam: 'Inkomen', van: '€ 18.000', naar: '€ 40.000' }]);
  assert.equal(v.perClient.get('c').open.length, 1, 'hoofdletters in het nummer maken niet uit');
  assert.equal(v.perClient.get('Nieuw').nieuweClient, true);
  assert.deepEqual(v.weg, ['Weg']);
  assert.equal(v.totaal.geregeldPerJaar, 140 * 12, 'alleen wat er echt bij kwam');
  assert.equal(v.totaal.opgelost, 1);
});

test('vorige controle: geen onzin vergelijken', () => {
  const [a, ua] = lijst(`${KOP}\nA;45;18000;nee;;0;0`);
  const [b] = lijst(`${KOP}\nX;45;18000;nee;;0;0`);
  assert.match(vergelijkRondes(b, a, ua, { jaar: 2027 }).fout, /beide lijsten/);
  const [d, ud] = lijst(`${KOP}\nA;45;18000;nee;;0;0\nA;45;18000;nee;;0;0`);
  assert.match(vergelijkRondes(a, d, ud, { jaar: 2027 }).fout, /twee keer/);
  const [zonder, uz] = lijst('inkomen\n18000');
  assert.match(vergelijkRondes(a, zonder, uz, { jaar: 2027 }).fout, /beide lijsten/);
  // een ander toeslagjaar van toen telt met de regels van toen
  const oud = a.map((r) => ({ ...r, controle_jaar: '2026' }));
  assert.equal(vergelijkRondes(oud, a, ua, { jaar: 2027 }).fout, null);
});

test('bewaarde controle: geen naam of BSN erin, en geen formules', () => {
  const { rijen } = leesCsvVeilig('clientnr;Naam;BSN;inkomen;gemeente\n=1+1;Jan Test;111222333;18000;Utrecht');
  const b = rondeCsv(rijen, 2027);
  assert.ok(!/Jan|111222333/.test(b));
  assert.ok(b.includes("'=1+1"));
  assert.ok(!/undefined|NaN/.test(b + actielijstCsv(checkLijst(rijen, { jaar: 2027, feiten }))));
  void punten;
});
