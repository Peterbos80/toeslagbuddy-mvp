// Helder, de vraagbaak: getoetst op echte vragen vóór elke release.
// Leest de gebouwde site (dist/), net als de andere paginatests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { maakIndex } from '../src/site/vraagbaak-index.js';
import { maakZoeker, beantwoord, herkenSituatie, lijktBsn, normaliseer } from '../src/calc/vraagbaak.js';
import { zorgtoeslag, huurtoeslag, REKENJAREN } from '../src/calc/toeslagen.js';
import { VRAGEN, CONTROLE, BUITEN, SITUATIES } from './fixtures/helder-vragen.js';

const index = maakIndex('dist');
const zoeker = maakZoeker(index);
const urlVan = (r) => (r.beste?.u || '').replace(/#.*/, '');

function score(lijst) {
  const fout = [];
  for (const [q, verwacht] of lijst) {
    const r = beantwoord(q, zoeker);
    if (r.soort === 'onbekend' || !verwacht.includes(urlVan(r))) fout.push(`${q} → ${r.soort} ${urlVan(r)} (verwacht ${verwacht.join(' of ')})`);
  }
  return { goed: lijst.length - fout.length, fout };
}

test('index: alleen openbare pagina\'s, met bron en zonder dubbele adressen', () => {
  assert.ok(index.docs.length > 300, `${index.docs.length} antwoorden`);
  for (const d of index.docs) {
    assert.match(d.u, /^\//);
    assert.doesNotMatch(d.u, /^\/(beheer|stijl|instagram|en|deals|wizard)\b/, d.u);
    for (const b of d.b || []) assert.match(Array.isArray(b) ? b[1] : b.u || b, /^https:\/\//);
  }
  const soorten = new Set(index.docs.map((d) => d.s));
  for (const s of ['pagina', 'faq', 'sectie']) assert.ok(soorten.has(s), s);
  assert.ok(existsSync('dist/js/vraagbaak-index.json'), 'index wordt meegebouwd');
  assert.ok(readFileSync('dist/js/vraagbaak-index.json').length < 400_000, 'index blijft klein genoeg voor mobiel');
  // De opgeslagen index bewaart elke bron één keer; de zoeker geeft gewoon de volledige bron terug
  const opgeslagen = JSON.parse(readFileSync('dist/js/vraagbaak-index.json', 'utf8'));
  assert.equal(new Set(opgeslagen.bronnen.map(String)).size, opgeslagen.bronnen.length);
  assert.equal(opgeslagen.docs.length, index.docs.length);
  const a = beantwoord('hoeveel kindgebonden budget krijg ik per kind', maakZoeker(opgeslagen));
  assert.deepEqual(a, beantwoord('hoeveel kindgebonden budget krijg ik per kind', maakZoeker(index)));
});

test('een vraag die letterlijk op de site staat, krijgt precies dat antwoord', () => {
  const faq = index.docs.filter((d) => d.s === 'faq'), keer = {};
  for (const d of faq) keer[normaliseer(d.v)] = (keer[normaliseer(d.v)] || 0) + 1;
  const fout = faq.filter((d) => keer[normaliseer(d.v)] === 1 && zoeker.zoek(d.v, 1)[0]?.d.v !== d.v).map((d) => `${d.v} (${d.u})`);
  assert.deepEqual(fout, []);
});

test(`${VRAGEN.length} veelgestelde vragen: het beste antwoord komt van de juiste pagina`, () => {
  const { goed, fout } = score(VRAGEN);
  assert.ok(goed / VRAGEN.length >= 0.97, `${goed}/${VRAGEN.length}\n${fout.join('\n')}`);
});

test(`${CONTROLE.length} vragen in andere woorden`, () => {
  const { goed, fout } = score(CONTROLE);
  assert.ok(goed / CONTROLE.length >= 0.9, `${goed}/${CONTROLE.length}\n${fout.join('\n')}`);
});

test('synoniemen: elk woord staat er één keer (de laatste zou de eerste stil vervangen)', () => {
  const bron = readFileSync('src/calc/vraagbaak.js', 'utf8').match(/^const SYNONIEMEN = \{([\s\S]*?)^\};/m)[1];
  const woorden = [...bron.replace(/'[^']*'/g, '').matchAll(/([\w]+)\s*:/g)].map((m) => m[1]);
  assert.ok(woorden.length > 100);
  assert.deepEqual(woorden.filter((w, i) => woorden.indexOf(w) !== i), []);
});

test('buiten het onderwerp: geen stellig antwoord', () => {
  for (const q of BUITEN) assert.notEqual(beantwoord(q, zoeker).soort, 'antwoord', q);
});

test('situatie herkennen in gewone zinnen', () => {
  for (const [q, verwacht, soorten] of SITUATIES) {
    const r = beantwoord(q, zoeker);
    for (const [k, v] of Object.entries(verwacht)) assert.deepEqual(r.situatie[k], v, `${q}: ${k}`);
    const b = r.berekening.map((x) => x.soort);
    for (const s of soorten) assert.ok(b.includes(s), `${q}: ${s} uitgerekend`);
  }
});

test('de berekening is precies die van de rekenhulpen', () => {
  const r = beantwoord('Ik verdien 2200 per maand en betaal 800 huur', zoeker);
  const jaar = REKENJAREN[0];
  const zt = r.berekening.find((x) => x.soort === 'zorgtoeslag');
  const ht = r.berekening.find((x) => x.soort === 'huurtoeslag');
  assert.equal(zt.jaar, jaar);
  assert.deepEqual(zt.r, zorgtoeslag({ inkomen: 26400, partner: false, vermogen: undefined, leeftijd: undefined, jaar }));
  assert.deepEqual(ht.r, huurtoeslag({ kaleHuur: 800, inkomen: 26400, vermogen: undefined, personen: 1, volwassenen: 1, leeftijd: 30, aow: false, jaar }));
  assert.ok(zt.r.perMaand > 0, 'bij € 26.400 is er zorgtoeslag');
});

test('jaar kiezen: alleen jaren waarmee we kunnen rekenen', () => {
  assert.equal(herkenSituatie(`zorgtoeslag ${REKENJAREN[1]} bij 25000`).jaar, REKENJAREN[1]);
  assert.equal(herkenSituatie('zorgtoeslag 1999 bij 25000').jaar, undefined);
});

test('gesprek: Helder onthoudt wat je eerder zei, tot je opnieuw begint', () => {
  const een = beantwoord('ik verdien 2000 per maand', zoeker);
  assert.deepEqual(een.vraagNaar?.includes('huur'), true, 'vraagt naar de huur');
  const twee = beantwoord('mijn huur is 750', zoeker, een.situatie);
  assert.equal(twee.situatie.inkomen, 24000);
  assert.equal(twee.situatie.huur, 750);
  assert.ok(twee.berekening.some((x) => x.soort === 'huurtoeslag'));
  const drie = beantwoord('opnieuw, ik verdien 3000 per maand', zoeker, twee.situatie);
  assert.equal(drie.situatie.huur, undefined);
  assert.equal(drie.situatie.inkomen, 36000);
});

test('BSN: waarschuwen, niets verwerken', () => {
  assert.equal(lijktBsn('mijn bsn is 111222333'), true);
  assert.equal(lijktBsn('ik verdien 123456789'), false, 'geen geldig BSN (elfproef)');
  const r = beantwoord('mijn bsn is 111222333, hoeveel zorgtoeslag krijg ik', zoeker);
  assert.equal(r.soort, 'bsn');
  assert.deepEqual(r.berekening, []);
});

test('praatjes: groet, bedankje en "ben je een mens?"', () => {
  assert.equal(beantwoord('Hallo!', zoeker).praat, 'groet');
  assert.equal(beantwoord('dankjewel', zoeker).praat, 'dank');
  assert.equal(beantwoord('Ben je een mens?', zoeker).praat, 'wie');
});

test('spelling en hoofdletters maken niet uit', () => {
  assert.equal(normaliseer('Zorgtoeslag AANVRAGEN!'), normaliseer('zorgtoeslag aanvragen'));
  assert.equal(urlVan(beantwoord('KINDERBIJSLAG', zoeker)), urlVan(beantwoord('kinderbijslag', zoeker)));
  assert.equal(urlVan(beantwoord('créche toeslag', zoeker)), '/kinderopvangtoeslag-berekenen/');
});

test('elk antwoord heeft een werkende link op de site', () => {
  for (const [q] of [...VRAGEN, ...CONTROLE]) {
    const r = beantwoord(q, zoeker);
    if (!r.beste) continue;
    const pad = urlVan(r);
    assert.ok(existsSync(`dist${pad}index.html`), `${q} → ${pad} bestaat`);
  }
});

test('Helder: een toeslag stopzetten hoeft meestal niet, en zo doe je het wel', () => {
  for (const [q, moet] of [['hoe zet ik mijn toeslag stop', /geef eerst een wijziging door[\s\S]*Toeslag stoppen/i], ['hoe stop ik huurtoeslag', /wijziging door/i], ['ik wil mijn zorgtoeslag stopzetten', /Meestal niet|wijziging door/i], ['kindgebonden budget stopzetten', /0800 0543/]]) {
    const r = beantwoord(q, zoeker);
    assert.equal(r.soort, 'antwoord', q);
    assert.match(JSON.stringify(r.beste), moet, q);
  }
});

test('index: de paginatitel staat er één keer in en de zoeker zet hem terug', async () => {
  const { maakZoeker } = await import('../src/calc/vraagbaak.js');
  const index = JSON.parse(readFileSync('dist/js/vraagbaak-index.json', 'utf8'));
  assert.ok(index.docs.every((d) => d.s === 'pagina' || (d.s === 'faq' ? !d.t : !d.pt)), 'geen herhaalde titels in het bestand');
  const { docs } = maakZoeker(index);
  assert.ok(docs.every((d) => (d.s === 'sectie' ? d.pt : d.t)), 'elk antwoord weet bij welke pagina het hoort');
});
