// De leeshulp voor foto's staat compleet op onze eigen site, met licentie, en is zo ingesteld
// dat er niets naar buiten gaat en niets wordt bewaard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';

const lees = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('leeshulp compleet in de publicatie', () => {
  for (const n of ['tesseract.esm.min.js', 'worker.min.js', 'tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'nld.traineddata.gz', 'LICENSE', 'pdf.min.js', 'pdf.worker.min.js', 'jbig2.wasm', 'openjpeg.wasm', 'LICENSE-pdfjs']) {
    const p = new URL(`../dist/lezer/${n}`, import.meta.url);
    assert.ok(existsSync(p) && statSync(p).size > 1000, n);
  }
  const html = lees('dist/brief-uitleggen/index.html');
  assert.match(html, /data-bu-foto hidden/, 'fotoknoppen in de pagina; JavaScript zet ze aan');
  assert.match(html, /capture="environment"/);
});

test('alles van onze eigen site, niets bewaard, en een ondergrens voor de zekerheid', () => {
  const js = lees('public/js/brief-foto.js');
  assert.match(js, /workerBlobURL: false/);
  assert.match(js, /cacheMethod: 'none'/);
  assert.doesNotMatch(js, /https?:\/\/|cdn|localStorage|indexedDB|fetch\(/i);
  assert.match(js, /const GENOEG = 60;/);
  assert.match(lees('dist/privacy/index.html'), /ook bij een foto of pdf\. Het bestand bewaren we niet/);
  assert.match(lees('dist/colofon/index.html'), /Tesseract<\/a> \(licentie Apache 2\.0\)/);
});
