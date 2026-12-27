// Feiten uit gemeentelijke verordeningen: liever geen bedrag dan een verkeerd bedrag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leesInkomenstoeslag, leesNorm, voegSamen, controleerFeiten } from '../scripts/verordening-lib.js';
import { bedragVoor, grensVoor, bedragJaar, isOud } from '../src/calc/gemeentefeiten.js';
import { gemeentePaginas, heeftPagina, inkomenstoeslagCsv, VERMOGEN } from '../src/site/gemeente-pages.js';
import { radar } from '../src/calc/radar.js';

const regel = (hoogte, rest = '') => `<h1>Intitulé</h1><p>Artikel 1 Begrippen</p><p>In deze verordening wordt verstaan onder: referteperiode: een periode van 36 maanden voorafgaand aan de peildatum.</p><p>Artikel 3 Langdurig laag inkomen</p><p>Het inkomen is gedurende de referteperiode niet hoger dan 110% van de toepasselijke bijstandsnorm.</p><p>Artikel 5 Hoogte individuele inkomenstoeslag</p><p>${hoogte}</p><p>2. Als één van de gehuwden is uitgesloten, geldt het bedrag van een alleenstaande of alleenstaande ouder.</p>${rest}`;
const bedragen = (h) => { const f = leesInkomenstoeslag(regel(h)); return f.bedragen ? [f.soort, f.bedragen] : null; };
const NORM = { vanaf: '2027-01-01', alleen: 1448.05, samen: 2068.63 };

test('bedragen, grens en jaren uit de gewone modelverordening', () => {
  const f = leesInkomenstoeslag(regel('1. Een individuele inkomenstoeslag bedraagt per kalenderjaar: a. € 370 voor een alleenstaande; b. € 475,00 voor een alleenstaande ouder; c. € 1.030,- voor gehuwden.', '<p>4. De bedragen worden jaarlijks geïndexeerd.</p>'));
  assert.deepEqual(f, { soort: 'euro', bedragen: { alleen: 370, ouder: 475, samen: 1030 }, stijgt: true, grens: 110, jaren: 3 });
});

test('de toelichting achter de regel telt niet mee', () => {
  const f = leesInkomenstoeslag(regel('1. De toeslag bedraagt: a. € 370 voor een alleenstaande; b. € 530 voor gehuwden.', '<p>Toelichting</p><p>Artikel 5 Hoogte</p><p>In 2014 was het € 100 voor een alleenstaande.</p>'));
  assert.deepEqual(f.bedragen, { alleen: 370, samen: 530 });
});

test('schrijfwijzen die echt voorkomen', () => {
  assert.deepEqual(bedragen('1. De toeslag bedraagt voor gehuwden € 646,-, voor een alleenstaande ouder € 592,- en voor een alleenstaande € 490,- per jaar.'), ['euro', { samen: 646, ouder: 592, alleen: 490 }]);
  assert.deepEqual(bedragen('1. De toeslag bedraagt: a. € 360 voor een alleenstaande; b. € 600 voor gehuwden zonder kinderen; c. € 800 voor gehuwden met ten laste komende kinderen.'), ['euro', { alleen: 360, samen: 600, samenkind: 800 }]);
  assert.deepEqual(bedragen('1. De toeslag bedraagt: a. € 388,00 [per 1 januari 2027 € 551,00] voor een alleenstaande; b. € 553,00 [per 1 januari 2027 € 783,00] voor gehuwden.'), ['euro', { alleen: 551, samen: 783 }]);
  assert.deepEqual(bedragen('1. De toeslag bedraagt: a. voor een alleenstaande 27,05% van de gehuwdennorm; b. voor gehuwden 38,56% van de gehuwdennorm.'), ['gehuwdennorm', { alleen: 27.05, samen: 38.56 }]);
  assert.deepEqual(bedragen('1. De toeslag bedraagt per kalenderjaar 38 procent van de van toepassing zijnde bijstandsnorm.'), ['eigen norm', { alle: 38 }]);
  assert.deepEqual(bedragen('1. De toeslag bedraagt: a. voor gehuwden: 38% van de norm in artikel 21, onderdeel b, van de wet; b. voor alleenstaande ouders: 90% van het bedrag genoemd onder a; c. voor alleenstaanden: 70% van het bedrag genoemd onder a.'), ['gehuwdennorm', { samen: 38, ouder: 34.2, alleen: 26.6 }]);
});

test('onduidelijk? Dan geen bedrag', () => {
  assert.equal(bedragen('1. Het college stelt de hoogte jaarlijks vast.'), null);
  assert.equal(bedragen('1. De toeslag bedraagt: a. € 425 voor een alleenstaande; b. € 300 voor een gehuwde.'), null, 'per persoon in plaats van per stel');
  assert.equal(bedragen('1. De toeslag bedraagt: a. € 370 voor een alleenstaande; b. € 400 voor een alleenstaande; c. € 500 voor gehuwden.'), null, 'twee bedragen voor één groep');
  assert.equal(bedragen('1. De toeslag bedraagt: a. € 9.000 voor een alleenstaande; b. € 12.000 voor gehuwden.'), null, 'onwaarschijnlijk hoog');
  assert.deepEqual(bedragen('1. De toeslag bedraagt: a. € 350 voor een alleenstaande; b. € 50,- voor een alleenstaande ouder; c. € 500 voor gehuwden.'), ['euro', { alleen: 350, samen: 500 }], 'tikfout in de regel zelf');
});

test('bijstandsnorm uit de tabel van Rijksoverheid.nl, met vangnet', () => {
  const t = (a, b) => `<table><tr><th>Leeftijd en leefsituatie</th><th>Hoogte bijstandsnorm per 1 juli 2026</th><th>Hoogte bijstandsnorm per 1 januari 2027</th></tr><tr><td>21 jaar tot AOW-leeftijd en alleenstaande</td><td>€ 1419,46</td><td>€ ${a}</td></tr><tr><td>21 jaar tot AOW-leeftijd en getrouwd of samenwonend</td><td>€ 2027,79</td><td>€ ${b}</td></tr></table>`;
  assert.deepEqual(leesNorm(t('1448,05', '2068,63'), '2026-12-27'), NORM);
  assert.equal(leesNorm(t('1448,05', '2068,63'), '2026-11-01').vanaf, '2026-07-01', 'nog niet ingegaan');
  assert.equal(leesNorm(t('1448,05', '1068,63'), '2026-12-27'), null, 'alleen en samen passen niet bij elkaar');
  assert.equal(leesNorm('<p>niets</p>', '2026-12-27'), null);
});

test('rekenen met de norm, inkomensgrens en verouderde bedragen', () => {
  const pct = { s: 'eigen norm', b: [40, 40, 40], g: 110, d: '2015-01-01' };
  assert.deepEqual(bedragVoor(pct, 'alleen', NORM), { bedrag: 579, geschat: true });
  assert.deepEqual(bedragVoor(pct, 'samenkind', NORM), { bedrag: 827, geschat: true });
  assert.equal(grensVoor(pct, false, NORM), 1593);
  assert.equal(isOud(pct, 2027), false, 'een percentage rekent altijd met de norm van nu');
  const euro = { s: 'euro', b: [370, null, 530], i: 1, d: '2015-01-01' };
  assert.equal(bedragVoor(euro, 'ouder', NORM), null);
  assert.equal(isOud(euro, 2027), true);
  assert.equal(isOud({ ...euro, p: 2027 }, 2027), false);
  assert.equal(bedragJaar(euro, NORM), 2015);
  assert.equal(bedragVoor(undefined, 'alleen', NORM), null);
});

test('samenvoegen: bedrag uit de nieuwste regel met een bedrag, grens uit een andere regel', () => {
  const uit = voegSamen({ X: { inkomenstoeslag: [['Beleidsregel', '2', '2026-01-01'], ['Verordening', '1', '2015-01-01']] }, Y: {} }, { 2: { d: '2026-01-01', grens: 120 }, 1: { d: '2015-01-01', soort: 'euro', bedragen: { alle: 450 }, jaren: 3 } });
  assert.deepEqual(uit, { X: { s: 'euro', b: [450, 450, 450], n: '1', d: '2015-01-01', g: 120, gn: '2', j: 3 } });
  assert.match(controleerFeiten({ gemeenten: uit }, null), /te weinig/);
});

test('echte data: genoeg gemeenten, geloofwaardige bedragen', () => {
  const d = JSON.parse(readFileSync(new URL('../data/gemeente-feiten.json', import.meta.url), 'utf8'));
  assert.equal(controleerFeiten(d, null), null);
  for (const [g, f] of Object.entries(d.gemeenten)) {
    if (!f.b) continue;
    const a = bedragVoor(f, 'alleen', d.norm).bedrag;
    const s = bedragVoor(f, 'samen', d.norm).bedrag;
    assert.ok(a >= 40 && a <= 1200 && s >= a && s <= 1700, `${g}: ${a} / ${s}`);
    if (f.g) assert.ok(f.g >= 100 && f.g <= 150, `${g}: ${f.g}%`);
  }
  // Steekproef, met de hand vergeleken met de regel zelf
  assert.deepEqual(d.gemeenten.Nijmegen.b, [450, 570, 630]);
  assert.deepEqual(d.gemeenten.Rotterdam.b, [200, 300, 350, 450]);
  assert.deepEqual(d.gemeenten["'s-Gravenhage"].b, [360, 470, 600, 800]);
});

test('gemeentepagina\'s: alleen met bedrag en grens, elk met eigen tekst', () => {
  const p = gemeentePaginas.filter((x) => x.slug.startsWith('/gemeente/'));
  assert.ok(p.length >= 40, `${p.length} pagina's`);
  assert.equal(new Set(p.map((x) => x.description)).size, p.length, 'elke omschrijving is anders');
  for (const x of p) {
    assert.ok(heeftPagina(x.gemeente));
    assert.ok(x.title.length <= 66, `${x.title} (${x.title.length})`);
    assert.ok(x.description.length <= 170, `${x.slug}: ${x.description.length}`);
    assert.doesNotMatch(x.body(), /undefined|NaN|null/);
  }
  assert.equal(heeftPagina('Amsterdam'), false, 'geen duidelijk bedrag in de regel: geen pagina');
  const csv = inkomenstoeslagCsv().split('\r\n');
  assert.ok(csv.length > 150 && csv.every((r) => !r || r.split(';').length === 11));
  assert.deepEqual(VERMOGEN[2027], [8265, 16530]);
});

test('Radar: met je gemeente erbij staat het bedrag in de lijst', () => {
  const feiten = { norm: NORM, gemeenten: { Zwolle: { s: 'euro', b: [350, null, 500], g: 110, j: 3, d: '2019-07-26', i: 1 } }, paginas: { Zwolle: '/gemeente/zwolle/' } };
  const inv = { leeftijd: 40, partner: false, kinderen: [], wonen: 'huur', kaleHuur: 600, inkomen: 19000, spaargeld: 'laag', speelt: ['lang'], gemeente: 'Zwolle' };
  const x = radar(inv, { nu: new Date('2027-01-02'), feiten }).items.find((i) => i.id === 'inkomenstoeslag');
  assert.equal(x.waarde.replace(/\s/g, ' '), 'Minstens € 350 per jaar');
  assert.match(x.nodig, /1\.593 netto per maand, al 3 jaar lang/);
  assert.equal(x.url, '/gemeente/zwolle/');
  const zonder = radar(inv, { nu: new Date('2027-01-02') }).items.find((i) => i.id === 'inkomenstoeslag');
  assert.equal(zonder.url, '/individuele-inkomenstoeslag/');
});
