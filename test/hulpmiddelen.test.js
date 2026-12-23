import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { betalingsregeling, termijnVan, plusDagen, BRIEVEN, RENTE, MAX_MAANDEN } from '../src/calc/terugbetalen.js';
import { eigenRisico, VERPLICHT, VRIJWILLIG } from '../src/calc/eigenrisico.js';

test('betalingsregeling: 24 maanden, rente als schatting, grenzen', () => {
  const r = betalingsregeling(1200);
  assert.equal(r.maanden, 24);
  assert.equal(r.maandbedrag, 50);
  assert.equal(r.minimaal, 50);
  // 1200 × 4,3%/12 × 23/2 ≈ 49
  assert.equal(r.rente, 49);
  assert.equal(r.totaal, 1249);
  assert.equal(betalingsregeling(1200, 1).rente, 0, 'in één keer: geen rente');
  assert.equal(betalingsregeling(1200, 60).maanden, MAX_MAANDEN, 'nooit langer dan 24 maanden');
  assert.equal(betalingsregeling(1000, 3).maandbedrag, 333.34, 'naar boven afgerond, zodat het genoeg is');
  assert.ok(betalingsregeling(0).fout);
  assert.ok(betalingsregeling('abc').fout);
  assert.equal(RENTE, 0.043);
});

test('brieven: termijnen kloppen met de Belastingdienst', () => {
  const brief = (id) => BRIEVEN.find((b) => b.id === id);
  assert.equal(termijnVan(brief('definitief'), '2027-07-10'), '2027-08-21', '6 weken na de datum op de brief');
  assert.equal(termijnVan(brief('aanmaning'), '2027-03-05'), '2027-03-05', 'datum uit de brief');
  assert.equal(termijnVan(brief('voorschot'), '2027-03-05'), null, 'voorschot heeft geen harde termijn');
  assert.equal(termijnVan(brief('definitief'), 'kapot'), null);
  assert.equal(plusDagen('2026-12-31', 1), '2027-01-01');
  const ids = new Set(BRIEVEN.map((b) => b.id));
  assert.equal(ids.size, BRIEVEN.length, 'unieke ids');
  for (const b of BRIEVEN) {
    assert.ok(b.naam && b.herken && b.betekenis && b.doen.length, b.id);
    assert.ok([1, 2].includes(b.stap), b.id);
    if (b.termijn) assert.ok(b.termijnLabel, `${b.id}: label bij de termijn`);
    else assert.ok(b.termijnTekst, `${b.id}: uitleg zonder termijn`);
  }
  assert.ok(brief('aanmaning').spoed && brief('dwangbevel').spoed);
});

test('eigen risico: winst, verlies en omslagpunt', () => {
  assert.equal(VERPLICHT, 400);
  assert.deepEqual(VRIJWILLIG, [100, 200, 300, 400, 500]);
  // € 500 extra voor € 20 per maand korting = € 240 per jaar
  const geen = eigenRisico({ zorgkosten: 0, extra: 500, kortingPerMaand: 20 });
  assert.equal(geen.korting, 240);
  assert.equal(geen.verschil, -240);
  assert.ok(geen.voordeel);
  assert.equal(geen.omslagpunt, 640);
  assert.equal(geen.maxVerlies, 260);
  assert.equal(geen.maxBetalen, 900);
  // onder het verplichte eigen risico: maakt niet uit, je wint de korting
  assert.equal(eigenRisico({ zorgkosten: 300, extra: 500, kortingPerMaand: 20 }).verschil, -240);
  // precies op het omslagpunt: quitte
  assert.equal(eigenRisico({ zorgkosten: 640, extra: 500, kortingPerMaand: 20 }).verschil, 0);
  // veel zorg: je verliest het extra risico min de korting
  const veel = eigenRisico({ zorgkosten: 3000, extra: 500, kortingPerMaand: 20 });
  assert.equal(veel.verschil, 260);
  assert.equal(veel.voordeel, false);
  assert.ok(eigenRisico({ zorgkosten: 0, extra: 250, kortingPerMaand: 10 }).fout, 'alleen de wettelijke stappen');
  assert.ok(eigenRisico({ zorgkosten: 0, extra: 500, kortingPerMaand: '' }).fout, 'korting is verplicht');
  assert.ok(eigenRisico({ zorgkosten: 0, extra: 100, kortingPerMaand: 9 }).fout, 'korting hoger dan het risico is een tikfout');
});

test('hulpmiddelen staan in het verhaal: stap, menu en llms.txt', () => {
  const html = readFileSync(new URL('../dist/brief-van-toeslagen/index.html', import.meta.url), 'utf8');
  assert.match(html, /class="stappenbalk/);
  assert.match(html, /"@type":"FAQPage"/);
  assert.match(html, /4,3%/);
  const er = readFileSync(new URL('../dist/eigen-risico-berekenen/index.html', import.meta.url), 'utf8');
  assert.match(er, /class="stappenbalk/);
  assert.match(er, /€ 400/);
  const llms = readFileSync(new URL('../dist/llms.txt', import.meta.url), 'utf8');
  assert.match(llms, /brief-van-toeslagen/);
  assert.match(llms, /## Stap 3: vaste lasten omlaag[\s\S]*eigen-risico-berekenen/);
  const tb = readFileSync(new URL('../dist/toeslag-terugbetalen/index.html', import.meta.url), 'utf8');
  assert.ok(!/geen rente zolang/.test(tb), 'oude, onjuiste uitleg over rente is weg');
});

test('officiële zorgtoeslagtabel 2027: aflopend en juist opgezocht', async () => {
  const { ZORGTOESLAG_2027_ALLEEN: A, ZORGTOESLAG_2027_PARTNER: P, zorgtoeslag2027 } = await import('../src/calc/officieel-2027.js');
  for (const t of [A, P]) for (let i = 1; i < t.length; i++) {
    assert.equal(t[i][0] - t[i - 1][0], 500, 'stappen van € 500');
    assert.ok(t[i][1] <= t[i - 1][1], 'bedrag loopt af');
  }
  assert.equal(zorgtoeslag2027(20000), 140);
  assert.equal(zorgtoeslag2027(30500), 140);
  assert.equal(zorgtoeslag2027(30501), 139);
  assert.equal(zorgtoeslag2027(43000), 2);
  assert.equal(zorgtoeslag2027(43001), 0);
  assert.equal(zorgtoeslag2027(54000, true), 5);
  assert.equal(zorgtoeslag2027(60000, true), 0);
});
