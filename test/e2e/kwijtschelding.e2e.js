// Kwijtschelding zoeken op postcode en gemeente, en de vergelijking van gemeenten.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(async () => { await s?.stop(); });

test('kwijtschelding: postcode, naam, onbekend en een lege invoer', async () => {
  const c = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await c.newPage();
  const fouten = [], verzoeken = [];
  p.on('pageerror', (e) => fouten.push(String(e)));
  p.on('request', (r) => verzoeken.push(r.url()));
  await p.goto(`${s.basis}/kwijtschelding-gemeentebelasting/`);
  const uit = p.locator('[data-kwijt-uit]'), zoek = () => p.click('[data-kwijt] button[type=submit]');
  await zoek();
  await uit.locator('[role=alert]').waitFor();
  await p.fill('#kw-plaats', '1811 AA');
  await zoek();
  await uit.locator('.gem-belasting').waitFor();
  assert.match(await uit.innerText(), /Alkmaar/);
  assert.match(await uit.locator('a.knop').getAttribute('href'), /#gemeente=Alkmaar/);
  await p.fill('#kw-plaats', 'Den Haag');
  await zoek();
  await p.waitForFunction(() => /Den Haag/.test(document.querySelector('[data-kwijt-uit]').innerText));
  await p.fill('#kw-plaats', 'Nergenshuizen');
  await zoek();
  await uit.locator('[role=alert]').waitFor();
  // De postcode of gemeente gaat nergens heen
  assert.deepEqual(verzoeken.filter((u) => /1811|alkmaar|den%20haag/i.test(u) && !u.includes('#')), []);
  assert.deepEqual(fouten, []);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  await c.close();
});

test('gemeenten vergelijken: tabel gaat open, bestand bestaat, geen advertentie op de kwijtscheldingspagina', async () => {
  const p = await s.browser.newPage();
  await p.goto(`${s.basis}/gemeenten-vergelijken/`);
  await p.locator('.alle-bedragen summary').click();
  assert.ok(await p.locator('.gem-tabel tbody tr').count() > 200);
  const r = await p.request.get(`${s.basis}/data/hulp-per-gemeente.csv`);
  assert.ok((await r.text()).split('\n').length > 200);
  await p.goto(`${s.basis}/kwijtschelding-gemeentebelasting/`);
  assert.equal(await p.locator('script[src*=googlesyndication], .partner').count(), 0);
  await p.close();
});
