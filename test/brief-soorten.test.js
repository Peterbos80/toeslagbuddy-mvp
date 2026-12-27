// Pagina's voor vaak gezochte brieven, en de incassokosten volgens Rijksoverheid
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { maxIncassokosten, toetsKosten } from '../src/calc/incassokosten.js';
import { briefSoorten } from '../src/site/brief-soorten.js';

test('incassokosten: de voorbeelden en de tabel van Rijksoverheid', () => {
  assert.equal(maxIncassokosten(3500), 475); // rekenvoorbeeld bankstel
  assert.equal(maxIncassokosten(250), 40); // minimum
  assert.equal(maxIncassokosten(266.67), 40);
  assert.equal(maxIncassokosten(300), 45);
  assert.equal(maxIncassokosten(10000), 875);
  assert.equal(maxIncassokosten(200000), 2775);
  for (const n of [0, -5, NaN, 'abc', 200001]) assert.equal(maxIncassokosten(n), null);
});

test('incassokosten: te hoog, precies goed, alleen met btw, of leeg', () => {
  assert.equal(toetsKosten(250, 40).oordeel, 'mag');
  assert.equal(toetsKosten(250, 48.4).oordeel, 'btw');
  assert.deepEqual([toetsKosten(250, 75).oordeel, toetsKosten(250, 75).teveel], ['te-hoog', 35]);
  assert.equal(toetsKosten(250, null).oordeel, '');
});

test('elke pagina: bron, gratis hulp waar het om schulden gaat, geen reclame, nette titel', () => {
  for (const x of briefSoorten) {
    const h = readFileSync(new URL(`../dist${x.slug}index.html`, import.meta.url), 'utf8');
    assert.match(h, /class="bron">Bronnen: Rijksoverheid/, x.slug);
    assert.doesNotMatch(h, /googlesyndication|class="partner[ "]/, `${x.slug}: reclame bij een brief over schulden of bezwaar`);
    if (x.slug !== '/bezwaar-woz-waarde/') assert.match(h, /0800 8115/, x.slug);
    assert.ok(x.title.length <= 60, `${x.title} (${x.title.length})`);
    assert.ok(x.description.length <= 158, `${x.slug}: ${x.description.length}`);
  }
});

test('bij schulden geen verwijzing naar overstappen in de zijkolom', () => {
  for (const p of ['brief-incassobureau', 'brief-deurwaarder', 'achterstand-zorgverzekering']) assert.doesNotMatch(readFileSync(`dist/${p}/index.html`, 'utf8'), /blok-omlaag/, p);
  assert.match(readFileSync('dist/bezwaar-woz-waarde/index.html', 'utf8'), /blok-omlaag/);
});
