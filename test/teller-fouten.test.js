import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foutNaam } from '../public/js/teller.js';

const S = 'https://www.toeslagbuddy.nl', error = new Error('x');
test('teller: een echte fout in eigen code telt, met de naam van het bestand', () => {
  assert.equal(foutNaam({ error, filename: `${S}/js/app.js?v=1a2b` }, S), 'fout-in-app');
  assert.equal(foutNaam({ error, filename: `${S}/besparen/?ref=x` }, S), 'fout-in-pagina');
  // De database neemt alleen zulke namen aan
  assert.match(foutNaam({ error, filename: `${S}/js/deals-livezoek.js` }, S), /^[a-z0-9][a-z0-9/-]{1,98}$/);
});
test('teller: browsermeldingen en scripts van anderen tellen niet', () => {
  assert.equal(foutNaam({ error: null, message: 'ResizeObserver loop completed with undelivered notifications.', filename: `${S}/` }, S), null);
  assert.equal(foutNaam({ error, filename: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js' }, S), null);
  assert.equal(foutNaam({ error, filename: `${S}.example.com/js/app.js` }, S), null);
  assert.equal(foutNaam({ error, filename: 'chrome-extension://abc/js/app.js' }, S), null);
  assert.equal(foutNaam({ message: 'Script error.', filename: '' }, S), null);
});
