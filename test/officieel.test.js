// Officiële bedragen automatisch ophalen: de parsers en controles, getest met
// vaste kopieën van de bronpagina's (opgehaald op 23 december 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as o from '../scripts/officieel-lib.js';
import { KINDGEBONDEN_BUDGET } from '../src/calc/params.js';

const fx = (f) => readFileSync(new URL(`./fixtures/officieel/${f}`, import.meta.url), 'utf8');

test('getal: euro, negatief en procent', () => {
  assert.equal(o.getal('€ 1.234,56'), 1234.56);
  assert.equal(o.getal('-€ 47,57'), -47.57);
  assert.equal(o.getal('96,0%'), 0.96);
  assert.equal(o.getal('€\u00a030.500'), 30500);
});

test('zorgtoeslag: tabellen 2027 en 2026 uit de pagina van Dienst Toeslagen', () => {
  // Vaste verwachting uit de kopie van 23-12-2026 (niet uit officieel-data.js,
  // want dat bestand mag later automatisch veranderen)
  const t27 = o.zorgtoeslagTabellen(fx('zorgtoeslag.html'), 2027);
  assert.equal(t27.alleen.length, 26);
  assert.deepEqual([t27.alleen[0], t27.alleen.at(-1)], [[30500, 140], [43000, 2]]);
  assert.equal(t27.partner.length, 48);
  assert.deepEqual(t27.partner[0], [30500, 270]);
  const t26 = o.zorgtoeslagTabellen(fx('zorgtoeslag.html'), 2026);
  assert.equal(t26.alleen[0][0], 29500);
  assert.throws(() => o.zorgtoeslagTabellen(fx('zorgtoeslag.html'), 2028));
});

test('zorgtoeslag: de gevonden formule volgt elke rij exact', () => {
  const t = o.zorgtoeslagTabellen(fx('zorgtoeslag.html'), 2027);
  const f = o.zorgtoeslagFormule(t);
  for (const [i, b] of t.alleen) assert.equal(o.zorgtoeslagUitFormule(f, i, false), b, `alleen ${i}`);
  for (const [i, b] of t.partner) assert.equal(o.zorgtoeslagUitFormule(f, i, true), b, `partner ${i}`);
  assert.ok(f.maxJaarAlleen > 1650 && f.maxJaarAlleen < 1720, String(f.maxJaarAlleen));
});

test('vermogensgrenzen 2027: zorgtoeslag, kindgebonden budget en huurtoeslag', () => {
  assert.deepEqual(o.vermogensgrenzen(fx('vermogen-zorgtoeslag.html'), 2027), { alleen: 119122, partner: 158748 });
  assert.deepEqual(o.vermogensgrenzen(fx('vermogen-kindgebonden-budget.html'), 2027), { alleen: 119122, partner: 158748 });
  assert.deepEqual(o.vermogensgrenzen(fx('vermogen-huurtoeslag.html'), 2027), { alleen: 39480, partner: 78960 });
});

test('huurtoeslagparameters 2027 en 2026 (Ministerie van VRO)', () => {
  const h = o.huurtoeslagParameters(fx('huurtoeslagparameters.html'), 2027);
  assert.deepEqual(h, {
    inkomensijkpuntEen: 24150, inkomensijkpuntMeer: 32475, basishuurEen: 212.7, basishuurMeer: 210.89,
    maximaleHuurgrens: 959.71, aftoppingsgrensKlein: 740.12, aftoppingsgrensGroot: 793.18, kwaliteitskortingsgrens: 517.14, maximaleHuurgrensJong: 517.14,
  });
  assert.equal(o.huurtoeslagParameters(fx('huurtoeslagparameters.html'), 2026).maximaleHuurgrens, 932.93);
});

test('kinderopvangtoeslag 2027: uurprijzen en tabel', () => {
  const k = o.kinderopvangtoeslag(fx('kinderopvangtoeslag-2027.html'), 2027);
  assert.deepEqual(k.maxUurprijs, { dagopvang: 11.6, bso: 10.31, gastouder: 8.77 });
  assert.equal(k.tabel.length, 69);
  assert.deepEqual(k.tabel[0], [24987, 0.96, 0.96]);
  assert.deepEqual(k.tabel.at(-1), [Infinity, 0.391, 0.697]);
});

test('controles: echte data slaagt, rare data niet; grote sprongen worden gemeld', () => {
  const t = o.zorgtoeslagTabellen(fx('zorgtoeslag.html'), 2027);
  const goed = {
    zorgtoeslag: { ...t, formule: o.zorgtoeslagFormule(t), vermogen: { alleen: 119122, partner: 158748 } },
    kindgebondenBudget: { vermogen: { alleen: 119122, partner: 158748 } },
    huurtoeslag: { ...o.huurtoeslagParameters(fx('huurtoeslagparameters.html'), 2027), vermogensgrensPerPersoon: 39480 },
    kinderopvangtoeslag: o.kinderopvangtoeslag(fx('kinderopvangtoeslag-2027.html'), 2027),
  };
  assert.deepEqual(o.controleer(goed), []);
  const fout = structuredClone(goed);
  fout.huurtoeslag.basishuurEen = 2127;
  fout.zorgtoeslag.alleen[3][1] = 999;
  assert.ok(o.controleer(fout).length >= 2);
  const meer = structuredClone(goed);
  meer.huurtoeslag.maximaleHuurgrens = 1200;
  assert.deepEqual(o.sprongen(goed, meer), ['huurtoeslag.maximaleHuurgrens: 959.71 → 1200']);
  assert.match(o.alsModule({ a: [Infinity] }), /\[\s*Infinity\s*\]/);
});

test('leesJaar + gegenereerde module: zelfde vorm als officieel-data.js', async () => {
  const { leesJaar } = await import('../scripts/officieel.js');
  const html = {
    zorgtoeslag: fx('zorgtoeslag.html'), vermogenZorgtoeslag: fx('vermogen-zorgtoeslag.html'),
    vermogenKindgebondenBudget: fx('vermogen-kindgebonden-budget.html'), vermogenHuurtoeslag: fx('vermogen-huurtoeslag.html'),
    huurtoeslag: fx('huurtoeslagparameters.html'),
  };
  const d = leesJaar(html, fx('kinderopvangtoeslag-2027.html'), 2027, '2026-12-23');
  assert.deepEqual(o.controleer(d), []);
  const { OFFICIEEL } = await import('../src/calc/officieel-data.js');
  assert.deepEqual(Object.keys(d).sort(), Object.keys(OFFICIEEL[2027]).sort());
  assert.throws(() => leesJaar(html, fx('kinderopvangtoeslag-2027.html'), 2028, '2026-12-23'), /2028/);
  // De module laadt weer als geldige JavaScript met Infinity
  const src = o.alsModule({ 2027: d });
  const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
  assert.equal(mod.OFFICIEEL[2027].kinderopvangtoeslag.tabel.at(-1)[0], Infinity);
});

test('rekenjaren volgen de officiële jaren; een onbekend jaar rekent met 2026', async () => {
  const { REKENJAREN, NIEUWSTE_JAAR, isOfficieel } = await import('../src/calc/params-officieel.js');
  const { zorgtoeslag } = await import('../src/calc/toeslagen.js');
  assert.deepEqual(REKENJAREN, [NIEUWSTE_JAAR, NIEUWSTE_JAAR - 1]);
  assert.ok(isOfficieel(2027));
  assert.equal(isOfficieel(2026), false);
  assert.equal(zorgtoeslag({ inkomen: 20000, jaar: 2031 }).jaar, 2026);
  assert.equal(zorgtoeslag({ inkomen: 20000, jaar: 2027 }).perMaand, 140);
});

test('kindgebonden budget: alle bedragen uit de Staatscourant, voor 2027 en 2026', () => {
  assert.deepEqual(o.kindgebondenBudgetBedragen(fx('kindgebonden-budget-2027.html'), 2027), {
    bedragPerKind: 2716, extra12tot15: 743, extra16tot17: 990, alleenstaandeOuderkop: 3505,
    drempelinkomenAlleen: 30910, drempelinkomenPartner: 40560, afbouwpercentage: 0.0805,
    vermogen: { alleen: 119122, partner: 158748 },
  });
  // De vaste bedragen van 2026 in params.js komen uit dezelfde soort bekendmaking
  const { vermogen, ...b26 } = o.kindgebondenBudgetBedragen(fx('kindgebonden-budget-2026.html'), 2026);
  for (const [k, v] of Object.entries(b26)) assert.equal(KINDGEBONDEN_BUDGET[k], v, k);
  assert.deepEqual(vermogen, { alleen: KINDGEBONDEN_BUDGET.vermogensgrensAlleen, partner: KINDGEBONDEN_BUDGET.vermogensgrensPartner });
  // Het verkeerde jaar lezen kan niet
  assert.throws(() => o.kindgebondenBudgetBedragen(fx('kindgebonden-budget-2026.html'), 2027), /minimumloon niet gevonden/);
});

test('kindgebonden budget: een probleem met de Staatscourant laat de vorige bedragen staan', async () => {
  const { kgbBedragen } = await import('../scripts/officieel.js');
  const vermogen = { alleen: 119122, partner: 158748 };
  const html = fx('kindgebonden-budget-2027.html');
  const goed = await kgbBedragen(2027, vermogen, undefined, { haalPagina: async () => html });
  assert.equal(goed.melding, null);
  assert.equal(goed.bedragen.bedragPerKind, 2716);
  assert.equal('vermogen' in goed.bedragen, false);
  const vorige = goed.bedragen;
  // Niet bereikbaar: geen melding, vorige bedragen
  assert.deepEqual(await kgbBedragen(2027, vermogen, vorige, { haalPagina: async () => { throw new Error('HTTP 503'); } }), { bedragen: vorige, melding: null });
  // Andere opbouw, afwijkende vermogensgrens of een grote sprong: melding, vorige bedragen
  for (const [h, v] of [['<p>leeg</p>', vermogen], [html, { alleen: 120000, partner: 158748 }], [html.replace(/€\s*990/, '€ 1.490'), vermogen]]) {
    const r = await kgbBedragen(2027, v, vorige, { haalPagina: async () => h });
    assert.deepEqual(r.bedragen, vorige);
    assert.ok(r.melding && r.melding[1].length, 'melding');
  }
  // Nieuw jaar zonder gekoppelde bekendmaking: pas melden als hij er hoort te zijn
  assert.equal((await kgbBedragen(2031, vermogen, undefined, { vandaag: '2030-11-20' })).melding, null);
  assert.match((await kgbBedragen(2031, vermogen, undefined, { vandaag: '2030-12-12' })).melding[0], /2031.*koppelen/);
});
