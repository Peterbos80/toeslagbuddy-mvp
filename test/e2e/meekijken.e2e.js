// Organisaties komen zelf bij ons uit: vakmail, meekijken en het blok voor gemeentemedewerkers
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';
const s = await start();
after(() => s.stop());

for (const [naam, breed] of [['telefoon', 390], ['laptop', 1280]]) {
  test(`${naam}: vakmail en gemeenteblok staan er goed in`, async () => {
    const c = await s.browser.newContext({ viewport: { width: breed, height: 844 } });
    const p = await c.newPage(); const fout = [];
    p.on('pageerror', (e) => fout.push(e.message));
    await p.goto(`${s.basis}/hulpverleners/`);
    assert.equal(await p.locator('form.hv-mail').count(), 1);
    assert.deepEqual(await p.locator('form.hv-mail input[name=onderwerp]:checked').evaluateAll((l) => l.map((x) => x.value)), ['vak']);
    await p.goto(`${s.basis}/gemeente/utrecht/`);
    await p.locator('.gem-werk summary').click();
    assert.ok(await p.locator('.gem-werk a[href="/voor-organisaties/"]').isVisible());
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'niets steekt uit');
    assert.deepEqual(fout, []);
    await c.close();
  });
}

test('na een uitgelegde brief kan iemand zijn hulpverlener laten meekijken; we tellen alleen de klik', async () => {
  const p = await s.browser.newPage();
  await p.goto(`${s.basis}/brief-uitleggen/`);
  await p.locator('textarea').first().fill('Dienst Toeslagen. Datum: 20 december 2026. Definitieve berekening zorgtoeslag 2025. U moet € 312 terugbetalen. Betaal vóór 31 januari 2027.');
  await p.locator('form button[type=submit], [data-bu-lees]').first().click();
  const link = p.locator('.meekijken [data-meekijken]');
  await link.waitFor();
  assert.doesNotMatch(decodeURIComponent(await link.getAttribute('href')), /312|zorgtoeslag/);
  await p.evaluate(() => { window.geteld = []; window.goatcounter = { count: (v) => window.geteld.push(v.path) }; document.querySelector('.meekijken [data-meekijken]').addEventListener('click', (e) => e.preventDefault()); });
  await link.click();
  assert.deepEqual(await p.evaluate(() => window.geteld), ['meekijken-mail']);
  await p.close();
});
