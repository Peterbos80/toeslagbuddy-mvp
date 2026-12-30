// De vier checks mogen elkaar nooit tegenspreken. Hier staan herkenbare situaties, met wat er volgens de
// officiële grenzen van 2027 uit moet komen (docs/optimalisatie/feiten-toeslagen.md). Voor elke situatie:
//   Radar = losse rekenhulpen = 'toeslagen narekenen', Snelcheck en Kansencheck zeggen niets anders,
//   en antwoorden die van de ene naar de andere check meegaan, geven dezelfde uitkomst.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { radar, schoonAntwoorden, spaarKeuzes, AOW_LEEFTIJD } from '../src/calc/radar.js';
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, kinderopvangtoeslag, kinderbijslag, allesCheck } from '../src/calc/toeslagen.js';
import { snelcheck, KLASSEN, AANNAME } from '../src/calc/snelcheck-motor.js';
import { kansenVoor } from '../src/calc/kansen.js';
import { noodfonds } from '../src/calc/warmte.js';
import { kinderopvangParams } from '../src/calc/params-officieel.js';
import { uitRekenhulp, uitSnelcheck, naarRekenhulp, weetAl, kansenNaarRadar, VRAGEN } from '../src/calc/radar-route.js';
import { leesGetal } from '../src/calc/validatie.js';
import { getal } from '../public/js/hulp-gedeeld.js';

const NU = new Date('2027-01-05T12:00:00Z');
const JAAR = 2027;
const huur = (kaleHuur, rest = {}) => ({ wonen: 'huur', kaleHuur, ...rest });
const alleen = (inkomen, rest = {}) => ({ partner: false, leeftijd: 34, inkomen, spaargeld: 'laag', kinderen: [], aantal: 0, krijgt: [], ...rest });
const samen = (inkomen, rest = {}) => alleen(inkomen, { partner: true, ...rest });

// [naam, antwoorden, verwacht recht: z = zorgtoeslag, h = huurtoeslag, k = kindgebonden budget, o = opvang]
const SITUATIES = [
  ['alleen, geen inkomen, huur', alleen(0, huur(600)), 'zh'],
  ['alleen, laag inkomen, huur', alleen(22000, huur(650)), 'zh'],
  ['alleen, net onder de grens van de zorgtoeslag', alleen(42900, { wonen: 'koop' }), 'z'],
  ['alleen, net boven de grens van de zorgtoeslag', alleen(43100, { wonen: 'koop' }), ''],
  ['alleen, spaargeld precies op de grens huurtoeslag', alleen(22000, huur(650, { spaargeld: 'laag' })), 'zh'],
  ['alleen, spaargeld boven de grens huurtoeslag', alleen(22000, huur(650, { spaargeld: 'midden' })), 'z'],
  ['alleen, spaargeld boven alle grenzen', alleen(22000, huur(650, { spaargeld: 'hoog' })), ''],
  ['alleen, huur lager dan de basishuur', alleen(20000, huur(205)), 'z'],
  ['alleen, huur ver boven de oude huurgrens', alleen(23000, huur(1400)), 'zh'],
  ['alleen, hoog inkomen', alleen(95000, huur(900)), ''],
  ['alleen, kamer', alleen(14000, { wonen: 'kamer' }), 'z'],
  ['student van 20 in een eigen studio', alleen(9000, huur(700, { leeftijd: 20, speelt: ['student'] })), 'zh'],
  ['student van 20 op kamers', alleen(7000, { wonen: 'kamer', leeftijd: 20, speelt: ['student'] }), 'z'],
  ['17 jaar en zelfstandig', alleen(3000, huur(500, { leeftijd: 17 })), ''],
  ['samen, net onder de grens van de zorgtoeslag', samen(54100, { wonen: 'koop' }), 'z'],
  ['samen, net boven de grens van de zorgtoeslag', samen(54500, { wonen: 'koop' }), ''],
  ['samen, laag inkomen, huur', samen(30000, huur(720)), 'zh'],
  ['samen, spaargeld boven de grens huurtoeslag', samen(30000, huur(720, { spaargeld: 'midden' })), 'z'],
  ['samen, spaargeld boven alle grenzen, kind', samen(30000, huur(720, { spaargeld: 'hoog', kinderen: [5] })), ''],
  ['alleenstaande ouder, bijstand', alleen(19000, huur(680, { kinderen: [3, 9], speelt: ['lang', 'uitkering'] })), 'zhk'],
  ['alleenstaande ouder, opvang', alleen(38000, huur(750, { kinderen: [2], opvang: true, opvangUren: 95 })), 'zhko'],
  ['samen, twee kinderen, bso', samen(68000, { wonen: 'koop', kinderen: [6, 9], opvang: true, opvangUren: 45 }), 'ko'],
  ['samen, hoog inkomen, twee kinderen, opvang', samen(180000, { wonen: 'koop', kinderen: [1, 3], opvang: true, opvangUren: 120 }), 'o'],
  ['samen, vier tieners', samen(75000, huur(900, { kinderen: [12, 13, 15, 17] })), 'k'],
  ['groot gezin, zeven kinderen', samen(42000, huur(850, { kinderen: [1, 3, 5, 7, 9, 12, 16] })), 'zhk'],
  ['AOW, alleen, huur', alleen(21000, huur(800, { leeftijd: 71 })), 'zh'],
  ['AOW, samen, klein pensioen', samen(33000, huur(780, { leeftijd: 74 })), 'zh'],
  ['AOW, samen, koopwoning en spaargeld', samen(41000, { wonen: 'koop', leeftijd: 69, spaargeld: 'midden' }), 'z'],
  ['AOW-leeftijd precies', alleen(23000, huur(900, { leeftijd: AOW_LEEFTIJD })), 'zh'],
  ['zzp met lage winst', alleen(15500, huur(700, { speelt: ['zzp', 'inkomen'] })), 'zh'],
  ['zzp, samen, een kind', samen(48000, { wonen: 'koop', kinderen: [4], speelt: ['zzp'] }), 'zk'],
  ['met een volwassen kind in huis dat werkt', alleen(20000, huur(700, { medebewoners: 1, inkomenMedebewoners: 45000 })), 'z'],
  ['met een medebewoner zonder inkomen', alleen(20000, huur(700, { medebewoners: 1, inkomenMedebewoners: 0 })), 'zh'],
  ['schulden en een hoge energierekening', alleen(27000, huur(690, { speelt: ['schulden', 'energie'] })), 'zh'],
];
const ID = { z: 'zorgtoeslag', h: 'huurtoeslag', k: 'kgb', o: 'opvang' };
const van = (u, id) => u.items.find((x) => x.id === id);
const bedrag = (u, id) => (van(u, id)?.perMaand || 0);
const VERMOGEN = (a) => ({ laag: spaarKeuzes(a.partner, JAAR).laag, midden: spaarKeuzes(a.partner, JAAR).laag + 1, hoog: spaarKeuzes(a.partner, JAAR).hoog + 1 })[a.spaargeld];

// Wat app.js uit het formulier leest, met de velden die de Radar daar klaarzet
function gelezen(id, a) {
  const [, velden] = naarRekenhulp(id, a);
  const d = Object.fromEntries(velden);
  const g = (n) => leesGetal(d[n]) || 0;
  return {
    jaar: JAAR, partner: d.partner === 'ja', inkomen: g('inkomen'), vermogen: VERMOGEN(a), kaleHuur: g('kaleHuur'), personen: g('personen') || 1, volwassenen: g('volwassenen') || 1,
    leeftijd: d.leeftijd ? g('leeftijd') : undefined, aow: d.aow === 'ja', huurt: d.huurt === 'ja', medebewoners: g('medebewoners'), inkomenMedebewoners: g('inkomenMedebewoners'),
    uitkering: d.uitkering === 'ja', langdurigLaag: d.langdurigLaag === 'ja', gebruiktOpvang: d.gebruiktOpvang === 'ja', kinderen: velden.filter(([n]) => /^kind\d/.test(n)).map(([, l]) => Number(l)), opvang: d.uren ? [{ soort: 'dagopvang', uren: g('uren'), uurprijs: 11 }] : [],
  };
}
const opvangRijen = (a) => (a.opvang ? a.kinderen.filter((l) => l < 13).map((l) => { const soort = l < 4 ? 'dagopvang' : 'bso'; return { soort, uren: a.opvangUren, uurprijs: kinderopvangParams(JAAR).maxUurprijs[soort] }; }) : []);

test(`${SITUATIES.length} situaties: de Radar geeft wat de officiële grenzen zeggen`, () => {
  assert.ok(SITUATIES.length >= 25);
  for (const [naam, antw, recht] of SITUATIES) {
    const u = radar(antw, { nu: NU, jaar: JAAR });
    for (const [letter, id] of Object.entries(ID)) assert.equal(bedrag(u, id) > 0, recht.includes(letter), `${naam}: ${id}`);
    // Wat niet kan, verdwijnt niet stil: de reden staat erbij
    if (!recht.includes('z')) assert.ok(u.af.find((x) => x.id === 'zorgtoeslag')?.reden, `${naam}: reden`);
  }
});

test('Radar, losse rekenhulp en toeslagen narekenen geven hetzelfde bedrag', () => {
  for (const [naam, antw] of SITUATIES) {
    const a = schoonAntwoorden(antw);
    const u = radar(antw, { nu: NU, jaar: JAAR });
    const pm = (r) => (r?.recht ? Math.round(r.perMaand) : 0);
    assert.equal(bedrag(u, 'zorgtoeslag'), pm(zorgtoeslag({ ...gelezen('zorgtoeslag', a), leeftijd: a.leeftijd })), `${naam}: zorgtoeslag`);
    if (a.wonen === 'huur') {
      const h = gelezen('huurtoeslag', a);
      const los = huurtoeslag({ ...h, partner: undefined }); // het formulier vraagt niet naar een partner
      const gelijk = !(h.volwassenen > 1 && a.spaargeld !== 'laag');
      if (gelijk) assert.equal(bedrag(u, 'huurtoeslag'), pm(los), `${naam}: huurtoeslag`);
    }
    if (a.kinderen.length) {
      assert.equal(bedrag(u, 'kgb'), pm(kindgebondenBudget(gelezen('kgb', a))), `${naam}: kindgebonden budget`);
      assert.equal(bedrag(u, 'kinderbijslag'), pm(kinderbijslag(gelezen('kinderbijslag', a))), `${naam}: kinderbijslag`);
      if (a.opvang) assert.equal(bedrag(u, 'opvang'), pm(kinderopvangtoeslag({ inkomen: a.inkomen, kinderen: opvangRijen(a), jaar: JAAR })), `${naam}: opvang`);
    }
    // De hele check: elk bedrag, en het totaal onder de streep
    const c = allesCheck({ ...gelezen('alles', a), opvang: opvangRijen(a) });
    for (const [id, sleutel] of [['zorgtoeslag', 'zorgtoeslag'], ['huurtoeslag', 'huurtoeslag'], ['kgb', 'kindgebondenBudget'], ['opvang', 'kinderopvangtoeslag'], ['kinderbijslag', 'kinderbijslag']]) assert.equal(bedrag(u, id), pm(c[sleutel]), `${naam}: narekenen ${id}`);
    assert.ok(Math.abs(c.totaalPerMaand - u.totaal.perMaand - (u.opvang?.perMaand || 0)) <= (u.opvang ? 1 : 0), `${naam}: totaal ${c.totaalPerMaand} en ${u.totaal.perMaand}`);
    // Tips van de rekenhulp staan ook in de Radar
    const TIP = { kwijtschelding: 'kwijtschelding', 'bijzondere-bijstand': 'bijzonder', 'individuele-inkomenstoeslag': 'inkomenstoeslag', kindregelingen: 'kindregelingen', toeslagenwet: 'toeslagenwet', 'aio-aanvulling': 'aio' };
    for (const t of c.tips) assert.ok(van(u, TIP[t]) || u.af.some((x) => x.id === TIP[t]) || (t === 'individuele-inkomenstoeslag' && a.leeftijd >= AOW_LEEFTIJD), `${naam}: tip ${t}`);
  }
});

test('antwoorden die meegaan van een rekenhulp naar de Radar geven dezelfde uitkomst', () => {
  for (const [naam, antw] of SITUATIES.filter(([, a]) => ['huur', 'koop'].includes(a.wonen))) {
    const a = schoonAntwoorden(antw);
    const mee = uitRekenhulp('alles', gelezen('alles', a));
    // De rekenhulp vraagt niet hoe iemand woont die niet huurt: dat blijft een open vraag
    const u1 = radar(antw, { nu: NU, jaar: JAAR });
    const u2 = radar({ ...mee, wonen: mee.wonen || a.wonen }, { nu: NU, jaar: JAAR });
    assert.equal(u2.totaal.perMaand, u1.totaal.perMaand, naam);
    assert.equal(mee.weet.includes('wonen'), a.wonen === 'huur', naam);
    assert.ok(mee.weet.every((v) => VRAGEN.includes(v)), naam);
    assert.ok(weetAl({ ...schoonAntwoorden(mee), aantal: mee.aantal }, mee.weet, (x) => `€ ${x}`).every((t) => t && !/null|undefined|NaN/.test(t)), naam);
  }
});

test('wat een rekenhulp niet vraagt, vult de Radar niet stil in', () => {
  // Huurtoeslag met twee volwassenen: het inkomen is van het hele huishouden, en een partner is onbekend
  const h = uitRekenhulp('huurtoeslag', { partner: false, volwassenen: 2, personen: 3, inkomen: 41000, kaleHuur: 720, vermogen: 0, leeftijd: 40 });
  assert.deepEqual([h.partner, h.inkomen, h.aantal], [null, null, null]);
  assert.deepEqual(h.weet, ['leeftijd', 'wonen', 'huur']);
  // Eén volwassene met een kind: dan klopt het wel, alleen de leeftijd van het kind ontbreekt
  const een = uitRekenhulp('huurtoeslag', { partner: false, volwassenen: 1, personen: 2, inkomen: 21000, kaleHuur: 650, vermogen: 0 });
  assert.deepEqual([een.partner, een.inkomen, een.aantal], [false, 21000, 1]);
  assert.equal(een.weet.includes('leeftijden'), false);
  // Een aangepaste woning vinkte je daar aan: dat telt in de Radar mee, dus hetzelfde bedrag
  const d = { jaar: JAAR, partner: false, volwassenen: 1, personen: 1, inkomen: 22000, kaleHuur: 900, vermogen: 0, leeftijd: 45, aangepasteWoning: true };
  assert.equal(bedrag(radar(uitRekenhulp('huurtoeslag', d), { nu: NU, jaar: JAAR }), 'huurtoeslag'), huurtoeslag(d).perMaand);
  // Kinderopvangtoeslag: samen inkomen, maar geen vraag naar een partner. Kinderbijslag: geen inkomen.
  assert.equal(uitRekenhulp('kinderopvangtoeslag', { partner: false, inkomen: 70000, opvang: [{ uren: 80 }] }).weet.includes('partner'), false);
  const kb = uitRekenhulp('kinderbijslag', { partner: false, inkomen: 0, kinderen: [4] });
  assert.deepEqual([kb.inkomen, kb.partner, kb.spaargeld], [null, null, null], 'geen inkomen van nul euro verzinnen');
  // Zorgtoeslag: wonen en kinderen moet de Radar nog vragen
  const z = uitRekenhulp('zorgtoeslag', { partner: true, inkomen: 30000, vermogen: 0 });
  assert.deepEqual(z.weet, ['partner', 'inkomen', 'spaargeld']);
});

test('Snelcheck en Radar spreken elkaar niet tegen', () => {
  let n = 0;
  for (const [naam, antw] of SITUATIES) {
    const a = schoonAntwoorden(antw);
    const klasse = KLASSEN.findIndex(([, hoog]) => a.inkomen <= hoog);
    if (klasse < 0) continue;
    const uit = Object.fromEntries(snelcheck({ partner: a.partner, klasse, huurt: a.wonen === 'huur', kinderen: a.kinderen.length > 0, opvang: !!a.opvang }).map((x) => [x.id, x.kans]));
    const u = radar(antw, { nu: NU, jaar: JAAR });
    const past = a.spaargeld === 'laag' && a.leeftijd >= 21 && !a.medebewoners && (a.wonen !== 'huur' || a.kaleHuur >= AANNAME.kaleHuur);
    for (const [s, id] of [['zorgtoeslag', 'zorgtoeslag'], ['huurtoeslag', 'huurtoeslag'], ['kindgebondenBudget', 'kgb'], ['kinderbijslag', 'kinderbijslag'], ['kinderopvangtoeslag', 'opvang']]) {
      if (uit[s] === 'klein') { n++; assert.equal(bedrag(u, id), 0, `${naam}: Snelcheck zegt 'kleine kans' op ${id}, de Radar geeft een bedrag`); }
      if (uit[s] === 'groot' && past) { n++; assert.ok(bedrag(u, id) > 0, `${naam}: Snelcheck zegt 'grote kans' op ${id}, de Radar geeft niets`); }
    }
  }
  assert.ok(n >= 25, `${n} vergelijkingen`);
  // Wat meegaat: samenwonen is nog geen toeslagpartner, dus die vraag blijft staan
  const mee = uitSnelcheck({ partner: 'ja', klasse: '1', huurt: true, kinderen: true, opvang: false });
  assert.deepEqual([mee.partner, mee.wonen, mee.klasse, mee.kinderen, mee.aantal], [true, 'huur', 1, [], null]);
  assert.deepEqual(mee.weet, ['wonen']);
  assert.deepEqual(uitSnelcheck({ partner: 'nee', klasse: '0', huurt: false, kinderen: false }).weet, ['partner', 'aantal', 'leeftijden', 'opvang']);
});

test('alles wat de Kansencheck noemt, staat ook in de Radar', () => {
  const NIET = new Set(['student', 'iack']); // zit in de uitgerekende toeslagen; combinatiekorting alleen met werk en een kind onder 12
  for (const [naam, antw] of SITUATIES) {
    const a = schoonAntwoorden(antw);
    const u = radar(antw, { nu: NU, jaar: JAAR });
    const s = [...a.speelt.filter((x) => !['lang', 'uitkering'].includes(x)), a.wonen === 'huur' && 'huur', a.wonen === 'koop' && 'koop', a.kinderen.length && 'kinderen', a.kinderen.length && a.opvang && 'opvang', a.leeftijd >= AOW_LEEFTIJD && 'aow', u.laag && 'laag'].filter(Boolean);
    for (const k of kansenVoor(s, NU)) if (!NIET.has(k.id)) assert.ok(van(u, k.id) || u.af.some((x) => x.id === k.id), `${naam}: ${k.id}`);
    // Noodfonds: zelfde inkomensgrens als de losse check
    const volwassenen = 1 + (a.partner ? 1 : 0) + a.medebewoners;
    if (van(u, 'noodfonds')) assert.equal(noodfonds({ volwassenen, inkomen: (a.inkomen + (a.inkomenMedebewoners || 0)) / 12, kosten: 1e6 }).recht, true, naam);
  }
  assert.equal(kansenNaarRadar(['huur', 'energie', 'zzp', 'laag']), '/toeslagenradar/#wonen=huur&speelt=energie,zzp');
  assert.equal(kansenNaarRadar([]), '/toeslagenradar/');
});

test('elke uitslag zegt waarom, wat er mist, waar je aanvraagt en wanneer je opnieuw kijkt; nooit een toezegging', () => {
  const EIGEN = new Set(['laadpaal', 'piek', 'warmte', 'energie', 'salderen', 'zorgverzekering', 'impact', 'zzp', 'vermogen']); // geen aanvraag bij een instantie: dan leidt onze uitleg verder
  for (const [naam, antw] of SITUATIES) {
    for (const x of radar(antw, { nu: NU, jaar: JAAR }).items) {
      assert.ok(x.waarom?.length > 10 && x.opnieuw?.length > 10, `${naam}: ${x.id}`);
      if (x.zeker === 'nodig') assert.ok(x.nodig, `${naam}: ${x.id} zegt niet wat er mist`);
      if (!EIGEN.has(x.id)) assert.match(x.aanvraag?.[1] || '', /^https:\/\/(www\.belastingdienst|mijn\.belastingdienst|www\.svb|organisaties\.overheid|www\.uwv|www\.rvo|www\.noodfondsenergie|www\.leergeld|www\.geldfit)\.nl/, `${naam}: ${x.id}`);
      assert.doesNotMatch([x.wat, x.waarom, x.nodig, x.noot, x.opnieuw, ...x.stappen].join(' '), /heb(t)? recht op|krijg je zeker|gegarandeerd|undefined|null|NaN/i, `${naam}: ${x.id}`);
    }
  }
});

test('onvolledig ingevuld: de Radar zegt wat er mist en waar je het invult', () => {
  const ids = (a) => radar(a, { nu: NU, jaar: JAAR }).ontbreekt.map((x) => x.id);
  assert.deepEqual(ids({}), ['partner', 'leeftijd', 'wonen', 'aantal', 'inkomen', 'spaargeld', 'krijgt', 'plaats']);
  assert.deepEqual(ids(alleen(20000, { wonen: 'koop' })), ['plaats']);
  assert.deepEqual(ids(alleen(20000, { wonen: 'koop', gemeente: 'Utrecht' })), [], 'alles ingevuld: het overzicht is compleet');
  assert.deepEqual(ids(alleen(20000, { ...huur(null), medebewoners: 1 })), ['huur', 'mede', 'plaats']);
  assert.deepEqual(ids(alleen(20000, { wonen: 'koop', kinderen: [8, 5], geschat: [0], opvang: true })), ['leeftijden', 'opvang', 'plaats']);
  const u = radar(alleen(20000, { wonen: 'koop', kinderen: [8], geschat: [0] }), { nu: NU, jaar: JAAR });
  assert.ok(u.aannames.some((t) => /rekenen met 8 jaar/.test(t)), 'een geschatte leeftijd staat erbij');
  assert.ok(van(u, 'kinderbijslag').noot.includes('2026'), 'kinderbijslag 2027 is nog niet bekend: dat staat erbij');
});

test('krijg je iets wat niet past bij je antwoorden, dan waarschuwt de Radar voor terugbetalen', () => {
  const k = (a) => radar(a, { nu: NU, jaar: JAAR }).klopt.map((x) => x.id);
  assert.deepEqual(k(alleen(50000, { wonen: 'koop', krijgt: ['zorgtoeslag', 'huurtoeslag'] })), ['zorgtoeslag', 'huurtoeslag']);
  assert.deepEqual(k(alleen(20000, huur(650, { krijgt: ['zorgtoeslag', 'huurtoeslag'] }))), []);
  assert.deepEqual(k({ krijgt: ['huurtoeslag'] }), [], 'weten we niet hoe je woont, dan ook geen waarschuwing');
});

test('een bedrag lezen gaat overal hetzelfde, ook met komma, punt, euroteken en streepje', () => {
  for (const [t, w] of [['25.000', 25000], ['25,000', 25000], ['25000,50', 25000.5], ['€ 1.250,50', 1250.5], ['680,-', 680], ['680.50', 680.5], ['1.250.000', 1250000], ['0', 0], ['26 000', 26000], ['1.250,–', 1250]]) {
    assert.equal(getal(t), w, `Radar: ${t}`);
    assert.equal(leesGetal(t), w, `rekenhulp: ${t}`);
  }
  for (const t of ['veel', '12a', '26k']) { assert.equal(getal(t), null, t); assert.ok(Number.isNaN(leesGetal(t)), t); }
  assert.equal(getal(''), null);
});

test('de keuzes voor spaargeld zijn eerlijk: precies op de grens telt nog mee', () => {
  const s = spaarKeuzes(false, JAAR);
  assert.match(s.tekst.laag, /of minder$/);
  assert.match(s.tekst.midden, /^Meer dan .* tot en met /);
  assert.equal(huurtoeslag({ kaleHuur: 650, inkomen: 22000, vermogen: s.laag, partner: false, jaar: JAAR }).recht, true);
  assert.equal(zorgtoeslag({ partner: false, inkomen: 22000, vermogen: s.hoog, jaar: JAAR }).recht, true);
});
