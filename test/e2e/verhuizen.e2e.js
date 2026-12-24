// VerhuisBuddy op /verhuizen-checklist/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, kiesThema } from './helpers.js';

test('verhuizen: data, agendalinks, afvinken onthouden, toegankelijk', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true });
    const p = await open(ctx, `${s.basis}/verhuizen-checklist/`, fouten);
    const app = p.locator('[data-verhuizen]');
    await app.getByRole('button', { name: 'Laat mijn data zien' }).click();
    await p.getByRole('alert').waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'vh-datum');

    const over = await p.evaluate(() => new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10));
    await p.fill('#vh-datum', over);
    await app.getByRole('button', { name: 'Laat mijn data zien' }).click();
    await p.locator('[data-vh-kop]').waitFor();
    assert.equal(await p.locator('.vh-tijdlijn li').count(), 5);
    assert.equal(await p.locator('.vh-tijdlijn a[href^="https://calendar.google.com/"]').count(), 5);
    assert.match(await app.innerText(), /Uiterste dag: verhuizing doorgeven aan de gemeente/);
    assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-vh-kop')), true);
    const [download] = await Promise.all([p.waitForEvent('download'), p.locator('[data-vh-ics]').click()]);
    assert.equal(download.suggestedFilename(), 'verhuizing.ics');

    const totaal = await p.locator('.vh-stap input').count();
    assert.ok(totaal >= 10);
    await p.locator('label[for="vh-gemeente"]').click();
    assert.match(await p.locator('[data-check-tekst]').innerText(), new RegExp(`^1 van ${totaal} gedaan$`));
    await p.reload();
    assert.equal(await p.locator('#vh-gemeente').isChecked(), true);

    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    for (const kleur of ['light', 'dark']) {
      const k = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
      await kiesThema(k, kleur);
      const q = await open(k, `${s.basis}/verhuizen-checklist/`, fouten);
      await q.fill('#vh-datum', over);
      await q.locator('[data-verhuizen] button[type=submit]').click();
      await q.locator('[data-vh-kop]').waitFor();
      await q.addScriptTag({ content: axeBron });
      const r = await q.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
      assert.deepEqual(r, [], kleur);
    }
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});
