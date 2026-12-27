import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

const tekst = async (l) => (await l.innerText()).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

let s;
before(async () => { s = await start(); });
after(async () => { await s.stop(); });

test('inkomensschuif: slepen en kiezen verandert het bedrag, ook met het toetsenbord', async () => {
  const c = await s.browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const p = await c.newPage(), fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.goto(`${s.basis}/huurtoeslag-berekenen/`);
  const el = p.locator('.inkomensschuif.aan'), r = el.locator('input[type=range]'), bedrag = el.locator('[data-is-bedrag]');
  await el.waitFor();
  const eerst = await tekst(bedrag);
  await r.focus();
  await p.keyboard.press('ArrowRight');
  assert.notEqual(await tekst(bedrag), eerst, 'het bedrag beweegt mee');
  assert.match(await r.getAttribute('aria-valuetext'), /€\s29\.000: €\s\d+ per maand/);
  await el.getByText('€ 900', { exact: true }).click();
  const hoog = await tekst(bedrag);
  await el.getByText('€ 500', { exact: true }).click();
  assert.notEqual(await tekst(bedrag), hoog, 'een andere huur geeft een ander bedrag');
  await r.focus();
  await p.keyboard.press('End');
  assert.match(await tekst(el.locator('.is-uit')), /Bij dit inkomen krijg je niets meer/);
  assert.ok((await r.boundingBox()).height >= 44, 'groot genoeg om te slepen');
  assert.equal(await p.locator('details.alle-bedragen[open]').count(), 0);
  await p.locator('details.alle-bedragen summary').first().click();
  assert.ok(await p.locator('details.alle-bedragen table').first().isVisible());
  assert.deepEqual(fouten, []);
  await c.close();
});

test('inkomensschuif: zonder JavaScript staat het plaatje er, met de tabel', async () => {
  const c = await s.browser.newContext({ javaScriptEnabled: false }), p = await c.newPage();
  await p.goto(`${s.basis}/toeslagen-per-inkomen/`);
  assert.ok(await p.locator('.inkomensschuif svg').isVisible());
  assert.ok(await p.locator('.inkomensschuif input[type=range]').isHidden());
  assert.match(await tekst(p.locator('.is-uit')), /€\s30\.000/);
  await c.close();
});
