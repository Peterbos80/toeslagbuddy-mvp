// Proefkeuring voor AdSense, de lokale voorwaarden per gemeente en de rekenvoorbeelden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { keur } from '../scripts/proefkeuring.js';
import { leesDetails } from '../scripts/verordening-details.js';
import { eigenTekst, heeftAdvertentie, zonderAdvertentie } from '../src/site/eigen-tekst.js';
import * as voorbeelden from '../src/site/rekenvoorbeelden.js';
import { tabel } from '../src/site/tabellen.js';
import { allesCheck } from '../src/calc/toeslagen.js';
import { NIEUWSTE_JAAR } from '../src/calc/params-officieel.js';

const DIST = new URL('../dist/', import.meta.url).pathname;

test('proefkeuring: de gebouwde site slaagt op alle punten', { skip: !existsSync(`${DIST}ads.txt`) }, () => {
  const mis = keur(DIST).filter((u) => !u.goed);
  assert.deepEqual(mis.map((u) => `${u.punt}: ${u.uitleg} ${u.lijst.join(', ')}`), []);
});

test('eigen tekst: gedeelde zinnen, formulieren en citaten tellen niet mee', () => {
  const p = (x) => `<main><p>Deze zin staat op elke pagina van de site.</p><form><p>Vul hier je gegevens in, dank je wel.</p></form><q>Dit is een lang citaat uit de officiële regel.</q><p>${x}</p></main>`;
  const r = eigenTekst({ '/a/': p('Alleen hier staat iets over appels en peren.'), '/b/': p('Kort.'), '/c/': p('Nog een andere zin over iets heel anders.') });
  assert.equal(r['/a/'].eigen, 8);
  assert.equal(r['/b/'].eigen, 0);
  const html = 'x<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1" crossorigin="anonymous"></script>\ny';
  assert.ok(heeftAdvertentie(html));
  assert.equal(zonderAdvertentie(html), 'xy');
});

const regel = (artikelen) => `<main><h1>Verordening</h1>${artikelen.map(([kop, t]) => `<h4>${kop}</h4><p>${t}</p>`).join('')}<h3>Toelichting</h3><h4>Artikel 9</h4><p>Studenten krijgen geen recht.</p></main>`;
test('gemeenteregel: alleen wat er echt staat, met het artikel erbij', () => {
  const d = leesDetails(regel([
    ['Artikel 1 Begrippen', 'Student: de persoon die studiefinanciering ontvangt en geen recht heeft op iets anders.'],
    ['Artikel 2 Indienen verzoek', '1. Een verzoek wordt ingediend met een door het college vastgesteld formulier. 2. Het college kan de toeslag ambtshalve toekennen aan wie bijstand ontvangt.'],
    ['Artikel 3 Hoogte individuele inkomenstoeslag', '1. De individuele inkomenstoeslag bedraagt: a. € 400 voor een alleenstaande; b. € 550 voor gehuwden. 2. Bepalend is de peildatum.'],
    ['Artikel 4 Hardheidsclausule', 'Het college kan afwijken van deze verordening.'],
  ]));
  assert.equal(d.student, undefined, 'een begrip of de toelichting is geen voorwaarde');
  assert.equal(d.vanzelf[0], '2');
  assert.match(d.hoogte[1], /^De individuele inkomenstoeslag bedraagt: a\. € 400/);
  assert.doesNotMatch(d.hoogte[1], /peildatum/);
  assert.ok(d.formulier && d.uitzondering);
  // Een overgangsregel is geen vaste voorwaarde
  assert.equal(leesDetails(regel([['Artikel 5 Overgang', 'Het college kan ambtshalve besluiten voor wie vóór de inwerkingtreding al toeslag kreeg.']])).vanzelf, undefined);
});

test('gemeentedetails horen bij een regel die we gebruiken', () => {
  const d = JSON.parse(readFileSync(new URL('../data/gemeente-details.json', import.meta.url))), f = JSON.parse(readFileSync(new URL('../data/gemeente-feiten.json', import.meta.url)));
  const inGebruik = new Set(Object.values(f.gemeenten).map((g) => g.n));
  assert.ok(Object.keys(d).length >= 50);
  for (const [nr, x] of Object.entries(d)) {
    assert.ok(inGebruik.has(nr), nr);
    for (const [art, zin] of Object.values(x)) assert.ok(typeof art === 'string' && zin.length > 10, nr);
  }
});

test('rekenvoorbeelden: elk bedrag komt uit de rekenmotor en er ontbreekt niets', () => {
  for (const [naam, maak] of Object.entries(voorbeelden)) {
    if (naam === 'rekenvoorbeelden') continue;
    const html = naam === 'afbouwTabel' ? maak(tabel) : maak();
    assert.doesNotMatch(html, /undefined|NaN|null|\[object/, naam);
    assert.ok(html.length > 600, naam);
  }
  const r = allesCheck({ inkomen: 24000, huurt: true, kaleHuur: 650, kinderen: [4], leeftijd: 30, jaar: NIEUWSTE_JAAR });
  const som = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget'].reduce((s, k) => s + r[k].perMaand, 0);
  assert.ok(voorbeelden.voorAlleenstaandeOuders().replace(/\./g, '').includes(`€ ${Math.round(som)}`) || voorbeelden.voorAlleenstaandeOuders().replace(/[.\u00a0]/g, ' ').replace(/ /g, '').includes(`€${Math.round(som)}`));
});
