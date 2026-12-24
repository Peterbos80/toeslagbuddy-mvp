// Vermogenscheck op /vermogensgrens-toeslagen/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, kiesThema } from './helpers.js';

test('vermogenscheck: fout, onder de grens, verlies door verlaging, toegankelijk', async () => {
  const s = await start();
  try {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true });
    const fouten = [];
    const p = await open(ctx, `${s.basis}/vermogensgrens-toeslagen/`, fouten);
    const app = p.locator('[data-vermogenscheck]');
    await app.getByRole('button', { name: 'Check mijn vermogen' }).click();
    await p.getByRole('alert').waitFor();
    assert.equal(await p.locator('#vc-vermogen').getAttribute('aria-invalid'), 'true');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'vc-vermogen');

    await p.fill('#vc-vermogen', '25.000');
    await app.getByRole('button', { name: 'Check mijn vermogen' }).click();
    await p.locator('[data-vc-kop]').waitFor();
    assert.match(await p.locator('[data-vc-kop]').innerText(), /onder alle grenzen van 2027/);
    assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-vc-kop')), true);

    await p.fill('#vc-vermogen', '€ 125.000');
    await app.getByRole('button', { name: 'Check mijn vermogen' }).click();
    await p.waitForFunction(() => /te hoog voor alle/.test(document.querySelector('[data-vc-kop]')?.textContent || ''));
    const tekst = await app.innerText();
    assert.match(tekst, /zorgtoeslag/i);
    assert.match(tekst, /lagere grens in 2027/);
    assert.match(tekst, /€\s146\.011/);

    await p.check('#vc-p-ja', { force: true });
    await p.fill('#vc-vermogen', '100000');
    await app.getByRole('button', { name: 'Check mijn vermogen' }).click();
    await p.waitForFunction(() => /^Te hoog voor huurtoeslag in 2027$/.test(document.querySelector('[data-vc-kop]')?.textContent || ''));

    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(async () => (await window.axe.run(document.querySelector('[data-vermogenscheck]'))).violations.map((v) => `${v.id}: ${v.nodes.length}`));
    assert.deepEqual(r, []);
    assert.deepEqual(fouten, []);

    const donker = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true, reducedMotion: 'reduce' });
    await kiesThema(donker, 'dark');
    const d = await open(donker, `${s.basis}/vermogensgrens-toeslagen/`, fouten);
    await d.fill('#vc-vermogen', '125000');
    await d.locator('[data-vermogenscheck] button').click();
    await d.locator('[data-vc-kop]').waitFor();
    await d.addScriptTag({ content: axeBron });
    const rd = await d.evaluate(async () => (await window.axe.run(document.querySelector('[data-vermogenscheck]'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.length}`));
    assert.deepEqual(rd, [], 'donker');
  } finally {
    await s.stop();
  }
});
