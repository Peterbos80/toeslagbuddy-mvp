// Partnervergelijkers op eigen pagina's: alleen als ze zijn goedgekeurd, pas na een klik,
// en afgeschermd van alles wat de bezoeker op ToeslagBuddy invult.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VERGELIJKERS, leesVergelijkers, vergelijkerHtml, vergelijkerPagina, ankerVan } from '../src/site/vergelijkers.js';
import { koppelPartners, netteNaam } from '../src/site/partners.js';
import { partnerKaart } from '../public/js/partnerkaart.js';
import { ONDERWERPEN, pastBij } from '../scripts/partners/tradetracker.js';

const map = (data) => {
  const d = mkdtempSync(join(tmpdir(), 'partners-'));
  for (const [n, x] of Object.entries(data)) writeFileSync(join(d, `${n}.json`), JSON.stringify(x));
  return d;
};
const leeg = () => ({ partners: Object.fromEntries(['energie', 'internet', 'mobiel', 'verduurzamen'].map((k) => [k, { url: '', titel: k, tekst: 't', knop: 'Vergelijk' }])) });

test('vergelijkers: alleen goedgekeurde programma’s staan aan', () => {
  const d = map({ daisycon: { media: 5, tools: { energie: 1 }, links: { boekhouden: { campagne: 'Daisycon: Boekhoudsoftware-vergelijker', url: 'https://ds1.nl/c/?a=1' }, internet: { campagne: 'Provider X', url: 'https://ds1.nl/c/?a=2' } } } });
  assert.deepEqual(leesVergelijkers(join(d, 'daisycon.json')), { media: 5, aan: ['energie', 'boekhouden'] });
  assert.deepEqual(leesVergelijkers(join(d, 'bestaat-niet.json')), { media: 0, aan: [] });
  assert.deepEqual(leesVergelijkers(join(map({ daisycon: { media: 0, tools: { energie: 1 } } }), 'daisycon.json')).aan, []);
});

test('vergelijkers: het blok noemt de vergoeding en laadt zelf niets van derden', () => {
  const h = vergelijkerHtml('energie', { aan: ['energie'] });
  assert.match(h, /Partnervergelijker/);
  assert.match(h, /wij krijgen een vergoeding/);
  assert.match(h, /Niet alle aanbieders doen mee/);
  assert.doesNotMatch(h, /<iframe|<script|daisycon\.tools/);
  assert.equal(vergelijkerHtml('energie', { aan: [] }), '');
});

test('vergelijkers: het venster is noindex, heeft een eigen CSP en draait zonder toegang tot onze opslag', () => {
  for (const k of Object.keys(VERGELIJKERS)) {
    const h = vergelijkerPagina(k, { media: 5, versie: 'x', naam: 'ToeslagBuddy' });
    assert.match(h, /noindex/);
    assert.match(h, /default-src 'none'/);
    assert.match(h, /form-action 'none'/);
    assert.doesNotMatch(h, /googletagmanager|unsafe-eval|'unsafe-inline' https:\/\/daisycon\.tools;/);
    assert.ok(h.indexOf('vergelijker-venster.js') < h.indexOf('daisycon.tools/' + VERGELIJKERS[k].tool), 'opslagvervanger eerst');
    assert.match(h, /&quot;daisycon&quot;:5/);
  }
  const js = readFileSync(new URL('../public/js/vergelijker.js', import.meta.url), 'utf8');
  const sandbox = js.match(/setAttribute\('sandbox', '([^']+)'\)/)[1];
  assert.doesNotMatch(sandbox, /allow-same-origin|allow-top-navigation/);
});

test('partnerkaarten: eigen vergelijker gaat voor, één aanbieder heet geen vergelijker', () => {
  const d = map({
    daisycon: { media: 5, tools: { energie: 1 }, links: { energie: { url: 'https://ds1.nl/c/?tool=1', campagne: 'Daisycon: Energievergelijker NL', vergelijker: true, opties: [{ url: 'https://ds1.nl/c/?x=1', campagne: 'Pricewise Energie (NL)' }] } } },
    tradetracker: { links: { verduurzamen: { url: 'https://tc.tradetracker.net/?c=1', campagne: 'Groenpand.nl - Isolatie', vergelijker: false }, energie: { url: 'https://tc.tradetracker.net/?c=2', campagne: 'Easyswitch.nl', vergelijker: true } } },
  });
  const c = leeg();
  koppelPartners(c, d);
  assert.equal(c.partners.energie.url, '/energie-besparen/#vergelijk');
  assert.deepEqual(c.partners.energie.opties.map((o) => o.naam), ['Pricewise Energie', 'Easyswitch.nl']);
  const kaart = partnerKaart(c.partners.energie, { sleutel: 'energie' });
  assert.match(kaart, /href="\/energie-besparen\/#vergelijk" data-partner-intern/);
  assert.match(kaart, /Of bekijk direct: <a href="https:\/\/ds1\.nl\/c\/\?x=1" rel="sponsored nofollow noopener"/);
  const een = partnerKaart(c.partners.verduurzamen, { sleutel: 'verduurzamen' });
  assert.match(een, /Bekijk Groenpand\.nl/);
  assert.match(een, /Dit is één aanbieder/);
  assert.doesNotMatch(een, />Vergelijk /);
  assert.equal(c.partners.internet.url, '');
});

test('partnernamen netjes, en reis-sims of betaalde opzeghulp tellen niet mee', () => {
  assert.equal(netteNaam('Daisycon: Sim only-vergelijker'), 'Sim only-vergelijker');
  assert.equal(netteNaam('Essent Isolatie (NL) - Gratis advies'), 'Essent Isolatie');
  const c = (name) => ({ name, URL: 'https://x.nl', info: { category: { name: 'Telecom' }, campaignDescription: 'internet en sim only' } });
  assert.equal(pastBij(c('Ninjawifi internet Japan'), ONDERWERPEN.internet), false);
  assert.equal(pastBij(c('123opzeggen internet'), ONDERWERPEN.internet), false);
  assert.equal(pastBij(c('Daisycon: Alles-in-één vergelijker'), ONDERWERPEN.internet), true);
});

test('gebouwde site: vergelijkers op de juiste pagina, zonder scripts van derden', () => {
  const { aan } = leesVergelijkers();
  for (const k of aan) {
    const v = VERGELIJKERS[k];
    const h = readFileSync(new URL(`../dist${v.pagina}index.html`, import.meta.url), 'utf8');
    assert.ok(h.includes(`id="${ankerVan(k)}"`), `${k} op ${v.pagina}`);
    assert.match(h, /js\/vergelijker\.js/);
    assert.doesNotMatch(h, /daisycon\.tools/);
    assert.ok(existsSync(new URL(`../dist/vergelijker/${k}/index.html`, import.meta.url)));
  }
  assert.doesNotMatch(readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8'), /\/vergelijker\//);
});
