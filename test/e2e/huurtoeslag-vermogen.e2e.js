import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(async () => { await s.stop(); });

test('huurtoeslag: met een huisgenoot en veel spaargeld zie je dat het alleen met een toeslagpartner klopt', async () => {
  const c = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await c.newPage(), fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.goto(`${s.basis}/huurtoeslag-berekenen/`);
  const f = p.locator('form[data-calc=huurtoeslag]');
  await f.locator('[name=kaleHuur]').fill('700');
  await f.locator('[name=inkomen]').fill('20000');
  await f.locator('[name=personen]').fill('2');
  await f.locator('[name=volwassenen]').fill('2');
  await f.locator('[name=leeftijd]').fill('40');
  // Vermogen staat onder ‘Meer opties’ of gewoon in beeld
  const v = f.locator('[name=vermogen]');
  if (!(await v.isVisible())) await f.locator('details summary').last().click();
  await v.fill('60000');
  await f.locator('button[type=submit]').click();
  const uit = p.locator('form[data-calc=huurtoeslag] + [data-result]');
  await uit.locator('.let-op', { hasText: 'Zonder toeslagpartner is de grens' }).waitFor();
  if (process.env.SCHERM) await uit.screenshot({ path: process.env.SCHERM });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'geen zijwaarts schuiven');
  assert.deepEqual(fouten, []);
  await c.close();
});
