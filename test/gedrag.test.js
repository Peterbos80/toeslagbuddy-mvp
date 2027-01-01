// Gedrag per route: eerlijke tellingen, te weinig is te weinig, en na een aanpassing telt alleen het nieuwe gedrag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gedragTekst, oordelen, reizen, zwakste } from '../agents/gedrag.js';
import { mailRegels, maakVerslag, techniekRegels } from '../agents/verslag.js';
import { teltNiet, zetMeetellen } from '../public/js/teller.js';
import { voorbeeldBrief } from '../src/calc/briefbuddy.js';
import { leesBrief } from '../src/calc/brieflezer.js';

const DEF = JSON.parse(readFileSync(new URL('../data/agents/reizen.json', import.meta.url), 'utf8')).reizen;
const p = (dag, naam, aantal) => ({ dag, soort: 'pagina', naam, pagina: '', aantal });
const g = (dag, naam, pagina, aantal) => ({ dag, soort: 'gebeurtenis', naam, pagina, aantal });

test('reizen.json: elke stap telt iets wat de site echt meet, en er staan geen cijfers van bezoekers in', () => {
  for (const r of DEF) r.stappen.forEach((s, i) => {
    if (s.daad) assert.doesNotThrow(() => new RegExp(s.daad), r.id); else assert.ok(s.paginas?.length, r.id);
    if (i) assert.ok(s.doel > 0 && s.doel < 1 && s.aanpak, `${r.id} ${i}`);
    if (s.verbeterd) assert.match(s.verbeterd.dag, /^20\d\d-\d\d-\d\d$/);
  });
  const js = ['brief-uitleggen', 'radar-app', 'iit-app', 'teller', 'site', 'app'].map((f) => readFileSync(new URL(`../public/js/${f}.js`, import.meta.url), 'utf8')).join('\n');
  for (const naam of ['briefbuddy-stap-begonnen', 'briefbuddy-stap-voorbeeld', 'briefbuddy-foto-', 'start-radar', 'radar-klaar', 'radar-naar-eerst', 'radar-bewaard', 'start-iit', 'partnerplek-gezien', 'partner-', 'event-']) assert.ok(js.includes(naam), naam);
});

test('een stap is nooit groter dan de vorige, en een percentage heet pas iets vanaf twintig', () => {
  const rijen = [p('2027-02-10', '/brief-uitleggen/', 19), g('2027-02-10', 'briefbuddy-stap-begonnen', '/brief-uitleggen/', 40), g('2027-02-10', 'briefbuddy-cjib-boete', '/brief-uitleggen/', 2), g('2027-02-10', 'briefbuddy-stap-begonnen', '/vraag/', 9)];
  const bb = (o) => o.find((x) => x.reis === 'briefbuddy' && x.stap === 1);
  assert.deepEqual(reizen(DEF, rijen, '2027-02-01', '2027-02-28').find((r) => r.id === 'briefbuddy').stappen.map((s) => s.n), [19, 19, 2]);
  assert.equal(bb(oordelen(DEF, rijen, '2027-02-11')).uitkomst, 'te-weinig');
  assert.equal(zwakste(oordelen(DEF, rijen, '2027-02-11')), null);
  const nul = [p('2027-02-10', '/brief-uitleggen/', 30)];
  const z = zwakste(oordelen(DEF, nul, '2027-02-11'));
  assert.deepEqual([z.reis, z.k, z.n, z.zeker], ['briefbuddy', 0, 30, 'eerste aanwijzing']);
});

test('na een aanpassing telt alleen het nieuwe gedrag, met het oude ernaast', () => {
  const def = [{ id: 'x', naam: 'X', stappen: [{ naam: 'bekeken', paginas: ['/x/'] }, { naam: 'begonnen', daad: '^start-x$', doel: 0.3, aanpak: 'Doe iets.', verbeterd: { dag: '2027-02-01', wat: 'Knop hoger' } }] }];
  const rijen = [p('2027-01-20', '/x/', 50), g('2027-01-20', 'start-x', '/x/', 2), p('2027-02-05', '/x/', 40), g('2027-02-05', 'start-x', '/x/', 20)];
  const [o] = oordelen(def, rijen, '2027-02-10');
  assert.deepEqual([o.k, o.n, o.voor, o.uitkomst], [20, 40, { k: 2, n: 50 }, 'ja']);
  assert.match(gedragTekst(def, rijen, '2027-02-10').bezig[0], /^X: knop hoger\. Nu gaan 20 van de 40 verder, daarvoor 2 van de 50\.$/);
  // Een aanpassing die morgen pas live is, telt vandaag nog niet
  assert.equal(oordelen(def, rijen, '2027-01-31')[0].voor, null);
});

test('dagverslag: gedrag, mails en techniek erin, en eerlijk als het doel per dag niet lukt', () => {
  const stand = { vandaag: 0, gisteren: 5, totaal: 10, antwoorden: 1, wacht: 1, mis: 0, aanbod: 0, bekeken: 148, kantoren: 0, leads: 1185, besluiten: 1, bevindingen: 0, mislukt: 0, klaar: 40 };
  const plan = { doel_per_dag: 5, vanaf: '2027-01-02' };
  assert.match(mailRegels(stand, plan, '2027-01-01').join(' '), /De eerste gaan uit op zaterdag 2 januari/);
  assert.match(mailRegels(stand, plan, '2027-01-05').join(' '), /Gisteren 5 mails.*Doel: minstens 5 per dag.*niet gehaald.*niet ongevraagd mailen/);
  assert.match(mailRegels(stand, plan, '2027-01-05', [['Toeslagen', 3], ['Zorgverzekering', 0]]).join(' '), /zelf om mail vroegen: toeslagen 3, zorgverzekering 0/);
  assert.match(mailRegels({ ...stand, aanbod: 12 }, plan, '2027-01-05').join(' '), /12 redacties klaar/);
  assert.match(techniekRegels(stand).join(' '), /Alles werkt.*Er wacht 1 keuze op jou/);
  assert.match(techniekRegels({ ...stand, mislukt: 2 })[0], /^Let op: .*2 mislukte taken/);
  const v = maakVerslag({ bezoek: { op: '2027-01-05 08:30', sinds: '2026-12-24', bezoeken: { vandaag: 1, gisteren: 2, week: 3 }, weergaven: { vandaag: 1, gisteren: 2, week: 3 } }, maanden: [], maanddoel: 3000, per1000: 15, stand, mailplan: plan,
    gedrag: gedragTekst(DEF, [p('2027-01-04', '/', 40), g('2027-01-04', 'start-alles', '/', 10)], '2027-01-05') });
  for (const x of [/WAT BEZOEKERS DOEN \(LAATSTE 7 DAGEN\)\nStartpagina: 40 bekeken → 10 iets begonnen/, /WAAR ZE AFHAKEN/, /MAILS EN ORGANISATIES/, /WERKT ALLES\?/]) assert.match(v.tekst, x);
  assert.match(v.html, /<h2[^>]*>Mails en organisaties<\/h2><ul/);
  assert.doesNotMatch(v.tekst + v.html, /undefined|NaN|null/);
});

test('niet meetellen: alleen op dit apparaat, aan en weer uit, en zonder opslag gaat er niets stuk', () => {
  const m = new Map(), w = { localStorage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) } };
  assert.equal(teltNiet(w), false);
  assert.equal(zetMeetellen(false, w), true);
  assert.deepEqual([teltNiet(w), m.get('skipgc')], [true, 't']);
  zetMeetellen(true, w);
  assert.deepEqual([teltNiet(w), m.size], [false, 0]);
  const dicht = { get localStorage() { throw new Error('dicht'); } };
  assert.deepEqual([teltNiet(dicht), zetMeetellen(false, dicht)], [false, false]);
});

test('voorbeeldbrief: BriefBuddy herkent hem zeker, met een datum die nog komt, het hele jaar door', () => {
  for (const nu of [new Date(2027, 0, 2), new Date(2027, 5, 30), new Date(2028, 1, 29), new Date(2027, 11, 31)]) {
    const r = leesBrief(voorbeeldBrief(nu), nu);
    assert.deepEqual([r.soort?.id, r.zekerheid, r.twijfel.length], ['toeslagen-definitief', 'hoog', 0], nu.toISOString());
    assert.ok(r.termijnen.length && r.termijnen.every((t) => t.dagenOver > 0));
  }
});

test('de gebouwde scripts zijn geldig en bevatten geen uitleg voor ons meer', { skip: !existsSync(new URL('../dist/js/site.js', import.meta.url)) }, () => {
  const map = new URL('../dist/js/', import.meta.url), bron = new Set();
  const regels = (t) => t.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '').split('\n').filter((r) => r.trim() && !/^\s*(\/\/|\/\*|\*)/.test(r)).length;
  for (const f of readdirSync(map).filter((x) => x.endsWith('.js'))) {
    const js = readFileSync(new URL(f, map), 'utf8');
    assert.doesNotMatch(js, /^\s*\/\/(?!#)/m, f);
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: js, stdio: ['pipe', 'ignore', 'pipe'] });
    // Er mag geen regel code verdwijnen
    const b = ['../public/js/', '../src/calc/', '../src/i18n/', '../src/familie/', '../src/deals/'].map((m) => new URL(m + f, import.meta.url)).find((u) => existsSync(u));
    if (b) { bron.add(f); assert.equal(regels(js), regels(readFileSync(b, 'utf8')), f); }
  }
  assert.ok(bron.size > 100, `${bron.size} bestanden vergeleken`);
});
