// Proefkeuring voor AdSense, de lokale voorwaarden per gemeente en de rekenvoorbeelden.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { keur } from '../scripts/proefkeuring.js';
import { leesDetails } from '../scripts/verordening-details.js';
import { eigenTekst, heeftAdvertentie, zonderAdvertentie } from '../src/site/eigen-tekst.js';
import { isBelastingregel, leesBijzonder, leesKwijtschelding } from '../scripts/hulp-lib.js';
import { HULP, hulpBlok, metBelasting, metGrens, telBelasting } from '../src/site/hulp-blok.js';
import { hulpCsv, hulpJson } from '../src/site/hulp-pages.js';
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

const art = (rijen) => `<main>${rijen.map(([kop, t]) => `<h4>${kop}</h4><p>${t}</p>`).join('')}</main>`;
test('kwijtschelding: lijst met wat wel, lijst met wat niet, en beperkingen', () => {
  const wel = leesKwijtschelding(art([['Artikel 1 Kwijtschelding', 'Kwijtschelding wordt verleend voor: a. onroerende-zaakbelastingen; b. afvalstoffenheffing, voor zover het betreft het vaste deel.'], ['Artikel 2 Extra toegestane financiële middelen', 'Het bedrag aan financiële middelen wordt verhoogd met: a. € 2.000 voor echtgenoten, b. 75% van dat bedrag voor een alleenstaande, en c. 90% voor een alleenstaande ouder.']]));
  assert.deepEqual(wel.b, { afval: 'deels', riool: 'nee', ozb: 'ja' });
  assert.equal(wel.extra, 2000);
  const niet = leesKwijtschelding(art([['Artikel 1 Uitgesloten van kwijtschelding', 'De gemeente verleent geen kwijtschelding voor: a. de OZB; b. leges; c. toeristenbelasting.'], ['Artikel 2 Beperkte kwijtschelding', 'Voor hondenbelasting geldt dit alleen voor de eerste hond.'], ['Artikel 3 Kosten van bestaan', 'Bij de kwijtschelding van de afvalstoffenheffing en rioolheffing wordt het percentage gesteld op 100 procent.']]));
  assert.deepEqual(niet.b, { afval: 'ja', riool: 'ja', ozb: 'nee', hond: 'deels' });
  // Alleen de belasting voor bedrijven uitgesloten: dan kan het voor je eigen huis nog wel
  assert.notEqual(leesKwijtschelding(art([['Artikel 1 Uitgesloten van kwijtschelding', 'De gemeente verleent geen kwijtschelding voor: a. onroerende-zaakbelastingen niet-woningen; b. leges.'], ['Artikel 3 Kosten van bestaan', 'Bij de kwijtschelding van de onroerende-zaakbelastingen en afvalstoffenheffing is het 100%.']])).b.ozb, 'nee');
  // Regel verwijst naar andere regels: dan zeggen we niets over de belastingen
  assert.equal(leesKwijtschelding(art([['Artikel 1 Reikwijdte', 'Kwijtschelding wordt slechts verleend als de belastingverordening dat toestaat.']])), null);
  assert.equal(isBelastingregel('Beleidsregels kwijtschelding Participatiewet schulden'), false);
});

test('bijzondere bijstand: alleen een grens die eenduidig in de regel staat', () => {
  const g = (...t) => leesBijzonder(`<main>${t.map((x) => `<p>${x}</p>`).join('')}</main>`);
  assert.equal(g('Bij een inkomen tot 120% van de bijstandsnorm is er geen draagkracht.').g, 120);
  assert.equal(g('Er is geen sprake van draagkracht als het inkomen lager is\ndan 130% van de bijstandsnorm.').g, 130, 'een regeleinde in de broncode is geen nieuwe zin');
  assert.equal(g('Bij een inkomen tot 120% van de norm is er geen draagkracht.', 'Bij een inkomen tot 110% van de norm is er geen draagkracht.'), null);
  assert.equal(g('Voor de collectieve verzekering is er tot 130% van de norm geen draagkracht.'), null);
  assert.equal(g('Van het inkomen boven 150% wordt 50% als draagkracht gerekend.', 'Tussen 130% en 150% is dat 25%.'), null);
});

test('hulp per gemeente: gegevens, aantallen en het plaatselijke deel kloppen met elkaar', () => {
  assert.ok(metBelasting.length >= 200 && metGrens.length >= 90);
  for (const id of ['afval', 'riool', 'ozb', 'hond']) { const t = telBelasting(id); assert.equal(t.ja + t.deels + t.nee, t.totaal, id); }
  for (const [g, x] of Object.entries(HULP.gemeenten)) {
    if (x.k?.b) assert.ok(Object.values(x.k.b).every((v) => ['ja', 'deels', 'nee'].includes(v)) && x.k.b.afval !== 'nee', g);
    if (x.b) assert.ok(x.b.g >= 100 && x.b.g <= 150 && x.b.zin.includes(`${x.b.g}`), g);
    const b = hulpBlok(g, g);
    assert.doesNotMatch(b.kwijt + b.bijzonder, /undefined|NaN|null/, g);
  }
  assert.deepEqual(hulpBlok('Bestaat niet', 'Bestaat niet'), { kwijt: '', bijzonder: '' });
  assert.match(hulpCsv().split('\r\n')[0], /gemeente;inkomenstoeslag/);
  assert.ok(Object.values(hulpJson().gemeenten).every((k) => k.n && !k.zin));
});

test('zoekmachines lezen bij elke pagina wie hem maakt, precies één keer', { skip: !existsSync(`${DIST}sitemap.xml`) }, () => {
  const paden = [...readFileSync(`${DIST}sitemap.xml`, 'utf8').matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]).filter((p) => p.endsWith('/'));
  assert.ok(paden.length > 100);
  for (const pad of paden) {
    const html = readFileSync(`${DIST}${pad.slice(1)}index.html`, 'utf8');
    const web = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).filter((x) => x['@type'] === 'WebPage');
    assert.equal(web.length, 1, pad);
    assert.ok(web[0].author.name && web[0].author.url.endsWith('/over/') && web[0].name && !Number.isNaN(Date.parse(web[0].lastReviewed)), pad);
  }
});
