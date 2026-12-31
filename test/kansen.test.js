// Kansen, gemeente op postcode, impactcheck, laadpaal, en nieuws → thema.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { postcodeGemeente, vindGemeente, gemeenteIn, themasIn, voorGemeente, vraagAanGemeente, lijktPostcode, LOKALE_THEMAS } from '../src/calc/lokaal.js';
import { impact, leeftijden } from '../src/calc/impact.js';
import { zorgtoeslag } from '../src/calc/toeslagen.js';
import { laadvergoeding } from '../src/calc/laadpaal.js';
import { SITUATIES, KANSEN, kansenVoor } from '../src/calc/kansen.js';
import { THEMAS, themaVan, weegThemas, gaten } from '../src/calc/nieuwsthemas.js';
import { analyseer, rapportMarkdown } from '../scripts/behoefte-lib.js';
import { leesNieuwsSitemap } from '../scripts/rss.js';

const lees = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
const pc = lees('postcodes');
const lk = lees('lokaal');
const pad = (u) => u.split('#')[0];
const bestaat = (u) => existsSync(new URL(`../dist${pad(u)}index.html`, import.meta.url));

test('postcode → gemeente, ook bij een postcode over een gemeentegrens', () => {
  assert.equal(postcodeGemeente(pc, '3511 AB'), 'Utrecht');
  assert.equal(postcodeGemeente(pc, '3511'), 'Utrecht');
  assert.equal(postcodeGemeente(pc, '2511cv'), "'s-Gravenhage");
  assert.equal(postcodeGemeente(pc, '1012 ab'), 'Amsterdam');
  for (const fout of ['', '0123', '12', 'Utrecht', '99999', '3511 A']) assert.equal(postcodeGemeente(pc, fout), null, fout);
  assert.equal(lijktPostcode('3511 ab'), true);
  assert.equal(lijktPostcode('Best'), false);
});

test('postcodetabel en lokale regels gaan over dezelfde 342 gemeenten', () => {
  assert.equal(pc.namen.length, 342);
  assert.deepEqual(Object.keys(lk.gemeenten).filter((n) => !pc.namen.includes(n)), []);
  assert.deepEqual(pc.namen.filter((n) => !lk.gemeenten[n]), []);
  assert.ok(Object.keys(pc.pc4).length > 4000, 'heel Nederland');
  for (const g of Object.values(lk.gemeenten)) for (const [id, regels] of Object.entries(g)) {
    assert.ok(LOKALE_THEMAS[id], id);
    for (const r of regels) assert.ok(r[0] && String(r[1]), 'titel en nummer');
  }
});

test('gemeente op naam en in een zin', () => {
  assert.equal(vindGemeente(pc.namen, 'den bosch'), "'s-Hertogenbosch");
  assert.equal(vindGemeente(pc.namen, 'gemeente rotterdam'), 'Rotterdam');
  assert.equal(vindGemeente(pc.namen, 'xyz'), null);
  assert.equal(gemeenteIn(pc.namen, 'ik woon in Eindhoven en wil isoleren'), 'Eindhoven');
  assert.equal(gemeenteIn(pc.namen, 'wat kan ik het best doen'), null, 'Best is ook een gewoon woord');
  assert.equal(gemeenteIn(pc.namen, 'ik woon in Best'), 'Best');
  assert.deepEqual(themasIn('subsidie om te isoleren'), ['woning']);
});

test('voor een gemeente: officiële links en een vraag zonder persoonsgegevens', () => {
  const lijst = voorGemeente(lk, 'Utrecht');
  assert.equal(lijst.length, Object.keys(LOKALE_THEMAS).length);
  assert.ok(lijst.some((t) => t.regels.length));
  for (const t of lijst) for (const r of t.regels) assert.match(r.url, /^https:\/\/lokaleregelgeving\.overheid\.nl\/CVDR\d+/);
  assert.equal(voorGemeente(lk, 'Nergens'), null);
  const v = vraagAanGemeente('Utrecht', ['bijzonder', 'energie']);
  assert.match(v, /Utrecht/);
  assert.match(v, /bijzondere bijstand/);
  assert.doesNotMatch(v, /undefined|null/);
});

test('impactcheck rekent met dezelfde motor als de rekenhulpen', () => {
  const r = impact({ inkomen: 28000, erbij: 80, aow: true, huurt: true, kaleHuur: 650 });
  assert.equal(r.nieuwInkomen, 28960);
  assert.ok(r.verschil < 0);
  assert.equal(r.terug, -r.verschil);
  const z = r.toeslagen.find((t) => t.id === 'zorgtoeslag');
  assert.equal(z.oud, Math.round(zorgtoeslag({ inkomen: 28000, partner: false, vermogen: 0, leeftijd: 70, jaar: r.jaar }).perJaar));
  assert.ok(r.per100 > 0 && r.per100 < 100, 'je houdt altijd iets over');
  // Halverwege het jaar: alleen de maanden die nog komen
  assert.equal(impact({ inkomen: 28000, erbij: 100, vanaf: 7 }).extra, 600);
  const min = impact({ inkomen: 34000, erbij: -200, aow: true });
  assert.ok(min.mis > 0 && min.terug === 0);
  assert.equal(impact({ inkomen: 90000, erbij: 100 }).recht, false);
  assert.deepEqual(leeftijden('4, 9 en 21'), [4, 9]);
});

test('laadpaal: nooit meer dan je van het net haalt, kosten eraf', () => {
  assert.deepEqual(laadvergoeding({ kwh: 3000 }), { telt: 3000, begrensd: false, bruto: 300, kosten: 0, netto: 300 });
  assert.deepEqual(laadvergoeding({ kwh: 3000, afname: 2000, deel: 25 }), { telt: 2000, begrensd: true, bruto: 200, kosten: 50, netto: 150 });
});

test('kansen: elke situatie levert iets op en elke link bestaat', () => {
  const nu = new Date('2026-12-24T12:00:00Z');
  for (const s of Object.keys(SITUATIES)) assert.ok(kansenVoor([s], nu).length, s);
  for (const k of KANSEN) if (k.url.startsWith('/')) assert.ok(bestaat(k.url), `${k.id}: ${k.url}`);
  const nood = (d) => kansenVoor(['laag', 'energie'], new Date(d)).find((k) => /Noodfonds/.test(k.naam));
  assert.equal(nood('2026-12-24').status, 'straks');
  assert.equal(nood('2027-02-01').status, 'open');
  assert.equal(nood('2027-06-01'), undefined, 'na de sluitingsdatum verdwijnt hij');
});

test('nieuws → thema met een check op de site', () => {
  const van = (titel) => themaVan({ titel })?.id;
  assert.equal(van('Bijna 360.000 50-plussers lopen zorgtoeslag mis: kabinet onderzoekt automatische uitbetaling'), 'mislopen');
  assert.equal(van('Duizenden huurders laten huurtoeslag liggen'), 'mislopen');
  assert.equal(van('Raad van State: weeg verhaal ouder mee in toeslagencompensatie'), 'herstel');
  assert.notEqual(van('Klanten gedupeerd door failliete energieleverancier'), 'herstel');
  assert.notEqual(van('Pensioen omhoog: let op je toeslag'), 'mislopen');
  assert.notEqual(van('Huishoudens lopen energiesubsidie mis'), 'mislopen');
  assert.equal(van('Dienst Toeslagen waarschuwt 720.000 gepensioneerden voor gevolgen van hoger pensioen'), 'pensioen-omhoog');
  assert.equal(van('Stadsverwarming tot 30 procent duurder'), 'warmtenet');
  assert.equal(van('Noodfonds Energie opent in januari'), 'noodfonds');
  assert.equal(van('Thuisladen levert geld op'), 'laadpaal');
  assert.equal(van('Compensatie toeslagenaffaire vertraagd'), 'herstel');
  assert.equal(van('Kabinet valt over begroting'), undefined);
  for (const t of THEMAS.filter((x) => !x.stil)) {
    assert.ok(bestaat(t.check[0]), `${t.id}: ${t.check[0]}`);
    assert.match(t.bron[1], /^https:\/\//);
    assert.ok(t.doen.length && t.wat && t.wie, t.id);
  }
});

test('gewicht: een trend in het nieuws stijgt, verlopen thema’s verdwijnen', () => {
  const nu = new Date('2026-12-24T12:00:00Z');
  const n = (titel) => ({ titel, datum: '2026-12-23T08:00:00Z' });
  const stil = weegThemas([], nu);
  const druk = weegThemas([n('Hoger pensioen: gevolgen voor toeslag'), n('AOW omhoog in januari'), n('Pensioen stijgt')], nu);
  assert.equal(druk[0].id, 'pensioen-omhoog');
  assert.ok(druk[0].gewicht > stil.find((t) => t.id === 'pensioen-omhoog').gewicht);
  assert.ok(!druk.some((t) => t.id === 'herstel'));
  assert.ok(weegThemas([], new Date('2027-01-05')).every((t) => t.id !== 'zorgpremie'));
  assert.ok(druk.every((t) => t.gewicht <= 100));
  assert.equal(gaten([n('Nieuwe regeling voor brillen')]).length, 1);
});

test('behoeftescan: officieel bericht → pagina nakijken, bericht zonder thema → gat', () => {
  const nu = new Date('2026-12-24T12:00:00Z');
  const index = JSON.parse(readFileSync(new URL('../dist/js/vraagbaak-index.json', import.meta.url), 'utf8'));
  const r = analyseer({
    index, nu, nieuwsteJaar: 2027,
    nieuws: [{ titel: 'Noodfonds Energie verruimt grenzen', bron: 'Rijksoverheid', link: 'https://x/1', datum: '2026-12-23T08:00:00Z' }],
    kandidaten: [{ titel: 'Nieuwe subsidie voor brillen', bron: 'Rijksoverheid', link: 'https://x/2', datum: '2026-12-23T08:00:00Z' }],
  });
  assert.deepEqual(r.officieel.map((o) => o.pagina), ['/noodfonds-energie/']);
  assert.deepEqual(r.nieuws.map((x) => x.titel), ['Nieuwe subsidie voor brillen']);
  const md = rapportMarkdown(r, { metHelder: false });
  assert.match(md, /controleer `\/noodfonds-energie\/`/);
  assert.match(md, /\/100/);
});

test('behoeftescan: nieuws over de overheid zelf en over bekende bedragen is geen opdracht', () => {
  const nu = new Date('2026-12-24T12:00:00Z');
  const index = JSON.parse(readFileSync(new URL('../dist/js/vraagbaak-index.json', import.meta.url), 'utf8'));
  const n = (titel) => ({ titel, bron: 'x', link: `https://x/${titel.length}`, datum: '2026-12-23T08:00:00Z' });
  const r = analyseer({ index, nu, nieuwsteJaar: 2027, nieuws: [n('Toeslagen 2027: check vóór 8 december of je geld misloopt'), n('Opensource helpt overheid met privacy en uitvoering toeslagen')], kandidaten: [n('Sectordag december in het teken van contracten en betaalproces'), n('Nieuwe toeslag voor mantelzorgers')] });
  assert.deepEqual(r.nieuws.map((x) => x.titel), ['Nieuwe toeslag voor mantelzorgers']);
});

test('nieuws-sitemap van Rijksoverheid', () => {
  const xml = '<urlset><url><loc>https://www.rijksoverheid.nl/a</loc><news:news><news:publication_date>2026-12-23T10:00:00+01:00</news:publication_date><news:title>Noodfonds &amp; energie</news:title></news:news></url><url><loc>x</loc></url></urlset>';
  assert.deepEqual(leesNieuwsSitemap(xml, 'Rijksoverheid').map((i) => [i.titel, i.link, i.datum]), [['Noodfonds & energie', 'https://www.rijksoverheid.nl/a', '2026-12-23T09:00:00.000Z']]);
});


test('storing bij de bank van gemeenten: eigen thema, met een antwoord op de site', () => {
  for (const titel of ['Storing bij BNG Bank treft toeslagen en leefgeld', 'Bijstand later door storing bij gemeente', 'Betaalproblemen bij uitkeringen, toeslagen en leefgeld']) assert.equal(themaVan({ titel })?.id, 'bankstoring', titel);
  for (const titel of ['Storing bij DigiD opgelost', 'Zorgtoeslag stijgt in 2027', 'Bijstand gaat omhoog']) assert.notEqual(themaVan({ titel })?.id, 'bankstoring', titel);
  const thema = THEMAS.find((t) => t.id === 'bankstoring');
  const [pad, anker] = thema.check[0].split('#');
  assert.match(readFileSync(new URL(`../dist${pad}index.html`, import.meta.url), 'utf8'), new RegExp(`id="${anker}"`));
  assert.ok(thema.tot <= '2027-01-15', 'een storing is tijdelijk: het bericht verdwijnt vanzelf');
  const items = [1, 2, 3, 4].map((n) => ({ titel: `Storing bij BNG Bank, deel ${n}`, datum: '2026-12-30' }));
  const [eerste] = weegThemas(items, new Date('2026-12-31T10:00:00+01:00'));
  assert.equal(eerste.id, 'bankstoring', 'staat bovenaan zolang het nieuws is');
  assert.equal(eerste.volgende, null, 'geen verzonnen datum');
  assert.ok(!weegThemas(items, new Date('2027-01-16T10:00:00+01:00')).some((t) => t.id === 'bankstoring'));
});
