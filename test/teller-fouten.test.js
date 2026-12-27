import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { foutNaam, bronVan } from '../public/js/teller.js';

const S = 'https://www.toeslagbuddy.nl', error = new Error('x');
test('teller: een echte fout in eigen code telt, met de naam van het bestand', () => {
  assert.equal(foutNaam({ error, filename: `${S}/js/app.js?v=1a2b` }, S), 'fout-in-app');
  assert.equal(foutNaam({ error, filename: `${S}/js/beheer.js` }, S), 'fout-in-beheer');
  // De database neemt alleen zulke namen aan
  assert.match(foutNaam({ error, filename: `${S}/js/deals-livezoek.js` }, S), /^[a-z0-9][a-z0-9/-]{1,98}$/);
});
test('teller: browsermeldingen en scripts van anderen tellen niet', () => {
  assert.equal(foutNaam({ error: null, message: 'ResizeObserver loop completed with undelivered notifications.', filename: `${S}/` }, S), null);
  assert.equal(foutNaam({ error, filename: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js' }, S), null);
  assert.equal(foutNaam({ error, filename: `${S}.example.com/js/app.js` }, S), null);
  assert.equal(foutNaam({ error, filename: 'chrome-extension://abc/js/app.js' }, S), null);
  assert.equal(foutNaam({ message: 'Script error.', filename: '' }, S), null);
  // Code die een uitbreiding of een app in de pagina zelf zet, draagt het adres van de pagina
  assert.equal(foutNaam({ error, filename: `${S}/besparen/?ref=x` }, S), null);
  assert.equal(foutNaam({ error, filename: S }, S), null);
});
test('pagina\'s hebben zelf geen los script, dus een fout zonder bestand is nooit van ons', { skip: !existsSync('dist/index.html') }, () => {
  const los = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html')).flatMap((f) => [...readFileSync(`dist/${f}`, 'utf8').matchAll(/<script([^>]*)>([^<]*)/g)].filter(([, a, t]) => t.trim() && !/json/.test(a)).map(() => f));
  assert.deepEqual(los, []);
});
test('teller: bezoek van Pinterest, YouTube en TikTok krijgt een eigen naam', () => {
  const b = (verwijzer) => bronVan({ verwijzer, host: 'www.toeslagbuddy.nl' });
  assert.equal(b('https://nl.pinterest.com/pin/1/'), 'pinterest');
  assert.equal(b('https://www.youtube.com/'), 'youtube');
  assert.equal(b('https://www.tiktok.com/'), 'tiktok');
  assert.notEqual(b('https://nepinterest.com/'), 'pinterest');
});
