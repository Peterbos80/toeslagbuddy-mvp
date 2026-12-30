// Alle regels voor vindbaarheid, op elke gebouwde pagina en elke doorverwijzing (scripts/seo-controle.js).
// Faalt dit, dan staat er precies bij welke pagina en wat er mis is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { controleer, verlopen, tekstVan, HOOFD, feedGeldig } from '../scripts/seo-controle.js';
import { mag, oordeel } from '../scripts/seo-extern.js';
import { THEMAS, themaVan } from '../src/calc/nieuwsthemas.js';
import { netVoorbij } from '../src/site/pages.js';

const skip = !existsSync('dist/sitemap.xml') && 'eerst bouwen';
const r = skip ? null : controleer();

test('elke pagina voldoet aan elke regel: titel, omschrijving, koppen, canonical, taal, gegevens, links, beeld', { skip }, () => {
  assert.ok(r.rijen.length >= 140, `${r.rijen.length} pagina's`);
  assert.deepEqual(r.fouten, []);
});

test('doorverwijzingen: het nieuwe adres is de canonical, zonder noindex, zonder lus en zonder advertenties', { skip }, () => {
  assert.ok(r.doorverwijzingen.length >= 41);
  assert.deepEqual(r.doorverwijzingen.filter((d) => d.fouten.length), []);
});

test('één hoofdpagina per zoekvraag: geen twee titels die met dezelfde vraag beginnen', { skip }, () => {
  const begin = new Map();
  for (const x of r.rijen.filter((y) => !y.slug.startsWith('/gemeente/'))) {
    const k = x.titel.toLowerCase().split(/[?:–]/)[0].trim();
    assert.ok(!begin.has(k), `${x.slug} en ${begin.get(k)} beginnen allebei met "${k}"`);
    begin.set(k, x.slug);
  }
  for (const [vraag, [hoofd, ...leden]] of Object.entries(HOOFD)) assert.ok(leden.length && r.rijen.some((x) => x.slug === hoofd), vraag);
});

test('llms.txt noemt beide ingangen en alle belangrijke pagina\'s', { skip }, () => {
  for (const s of Object.values(HOOFD).flat()) if (s !== '/familie/bronnen/') assert.ok(r.llms.has(s), s);
});

test('2 januari 2027: geen enkele titel, kop, inleiding of vraag noemt een datum die dan voorbij is', () => {
  const code = `const { pages } = await import('./src/site/pages.js'); const { pagesEn } = await import('./src/site/pages-en.js');
    console.log(JSON.stringify([...pages, ...pagesEn].map((p) => ({ slug: p.slug, titel: p.title, oms: p.description, h1: p.h1, intro: p.intro, faq: (p.faq || []).flat() }))));`;
  const uit = JSON.parse(execFileSync(process.execPath, ['--import', './scripts/klok.mjs', '--input-type=module', '-e', code], { env: { ...process.env, TB_KLOK: '2027-01-02T10:00:00Z' }, maxBuffer: 5e7 }).toString());
  const fout = [];
  for (const p of uit) for (const t of [p.titel, p.oms, p.h1, p.intro, ...p.faq]) for (const v of verlopen(tekstVan(String(t || '')), '2027-01-02')) fout.push(`${p.slug}: ${v}`);
  assert.deepEqual(fout, []);
  const aanvragen = uit.find((p) => p.slug === '/toeslagen-aanvragen/');
  assert.match(aanvragen.titel, /alsnog over 2026/);
  assert.match(aanvragen.oms, /31 december 2027/);
  assert.ok(aanvragen.faq.includes('Kan ik toeslag over 2025 nog aanvragen?'), 'wie in januari op 2025 zoekt, krijgt een eerlijk antwoord');
  assert.match(uit.find((p) => p.slug === '/zorgtoeslag-berekenen/').faq.join(' '), /zorgtoeslag over 2026 nog aanvragen\? Ja, tot en met 31 december 2027/);
});

test('toeslag over het jaar dat net dicht is: alleen in de eerste helft van het jaar, en eerlijk', () => {
  assert.deepEqual(netVoorbij(new Date('2026-12-30T10:00:00Z')), []);
  const [[v, a]] = netVoorbij(new Date('2027-01-02T10:00:00Z'));
  assert.match(v, /2025/);
  assert.match(a, /^Meestal niet meer: dat kon tot en met 31 december 2026\. .*uitstel.*Over 2026 .*31 december 2027/);
});

test('verlopen: herkent een voorbije uiterste datum, maar niet "dat kon tot en met"', () => {
  assert.deepEqual(verlopen('Aanvragen kan tot en met 31 december 2026.', '2027-01-01'), ['tot en met 31 december 2026']);
  assert.deepEqual(verlopen('Aanvragen kan tot en met 31 december 2026.', '2026-12-31'), []);
  assert.deepEqual(verlopen('Dat kon tot en met 31 december 2026.', '2027-01-01'), []);
  assert.deepEqual(verlopen('You can apply until 31 December 2026.', '2027-01-01'), ['until 31 December 2026']);
});

test('nieuws: "geen zorgtoeslag gehad in 2025" wijst naar alsnog aanvragen, "alsnog terugbetalen" niet', () => {
  const van = (titel) => themaVan({ titel })?.id;
  assert.equal(van('Geen zorgtoeslag gehad in 2025? Zo krijg je alsnog tot 1.572 euro'), 'mislopen');
  assert.equal(van('Zorgtoeslag met terugwerkende kracht aanvragen'), 'mislopen');
  assert.equal(van('Huurders moeten toeslag alsnog terugbetalen'), 'terugbetalen');
  assert.notEqual(van('Ouders krijgen alsnog compensatie voor de toeslagenaffaire'), 'mislopen');
  assert.equal(THEMAS.find((t) => t.id === 'mislopen').check[0], '/toeslagen-aanvragen/#terug');
});

test('externe links: robots.txt wordt gevolgd en een weigering heet geen kapotte link', () => {
  assert.equal(mag('User-agent: *\nDisallow: /zoek/\nAllow: /zoek/open', '/zoek/x'), false);
  assert.equal(mag('User-agent: *\nDisallow: /zoek/\nAllow: /zoek/open', '/zoek/open'), true);
  assert.equal(mag('User-agent: anderebot\nDisallow: /', '/x'), true);
  assert.equal(oordeel({ status: 404 }), 'stuk');
  assert.match(oordeel({ status: 403 }), /onbekend/);
  assert.equal(oordeel({ status: 200, naar: 'https://a.nl/x', tekst: '<title>Goed</title>' }, 'https://a.nl/x'), 'goed');
});

test('nieuwsfeed: een toevallige lettercode in een link houdt de publicatie niet tegen, een echte fout wel', () => {
  const feed = (titel, link, datum = 'Wed, 30 Dec 2026 10:00:00 GMT') => `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><item><title>${titel}</title><link>${link}</link><pubDate>${datum}</pubDate><description>x</description><guid>${link}</guid></item></channel></rss>`;
  assert.equal(feedGeldig(feed('Zorgtoeslag omhoog', 'https://news.google.com/rss/articles/CBMiNaNundefinedX0?oc=5')), true);
  assert.equal(feedGeldig(feed('undefined', 'https://nos.nl/1')), false);
  assert.equal(feedGeldig(feed('Bedrag is NaN euro', 'https://nos.nl/1')), false);
  assert.equal(feedGeldig(feed('Zorgtoeslag omhoog', 'https://nos.nl/1', 'Invalid Date')), false);
  assert.equal(feedGeldig(feed('Zorgtoeslag omhoog', 'undefined')), false);
  assert.equal(feedGeldig(feed('Zorgtoeslag omhoog', 'https://nos.nl/1').replace('</item>', '')), false);
});
