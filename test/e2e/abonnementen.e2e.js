// AbonnementenBuddy op /abonnementen-overzicht/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, kiesThema } from './helpers.js';

test('abonnementen: toevoegen, totaal, opzegdatum, onthouden, verwijderen, toegankelijk', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true });
    const p = await open(ctx, `${s.basis}/abonnementen-overzicht/`, fouten);
    const app = p.locator('[data-abonnementen]');
    await app.getByRole('button', { name: 'Toevoegen' }).click();
    await p.getByRole('alert').waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'ab-naam');

    await p.fill('#ab-naam', 'Streaming');
    await p.fill('#ab-bedrag', '13,99');
    await app.getByRole('button', { name: 'Toevoegen' }).click();
    await p.getByRole('status').filter({ hasText: 'Streaming is toegevoegd' }).waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'ab-naam');

    const over = await p.evaluate(() => new Date(Date.now() + 120 * 86400000).toISOString().slice(0, 10));
    await p.fill('#ab-naam', 'Mobiel abonnement');
    await p.fill('#ab-bedrag', '240');
    await p.selectOption('#ab-per', 'jaar');
    await p.fill('#ab-tot', over);
    await app.getByRole('button', { name: 'Toevoegen' }).click();
    await p.locator('.ab-lijst li').nth(1).waitFor();
    const tekst = await app.innerText();
    assert.match(tekst, /Samen €\s33,99 per maand/);
    assert.match(tekst, /€\s407,88 per jaar/);
    assert.match(tekst, /Opzeggen uiterlijk/);
    assert.equal(await p.locator('.ab-lijst a[href^="https://calendar.google.com/"]').count(), 1);
    assert.equal(await p.locator('.bu-uitkomst a[href="/internet-en-mobiel-besparen/"]').count(), 1);

    await p.reload();
    await p.locator('.ab-lijst li').nth(1).waitFor();
    await p.getByRole('button', { name: 'Verwijder Streaming' }).click();
    await p.getByRole('status').filter({ hasText: 'Streaming is verwijderd' }).waitFor();
    assert.equal(await p.locator('.ab-lijst li').count(), 1);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));

    for (const kleur of ['light', 'dark']) {
      const k = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
      await kiesThema(k, kleur);
      const q = await open(k, `${s.basis}/abonnementen-overzicht/`, fouten);
      await q.fill('#ab-naam', 'Krant');
      await q.fill('#ab-bedrag', '25');
      await q.locator('[data-abonnementen] button[type=submit]').click();
      await q.locator('.ab-lijst li').first().waitFor();
      await q.addScriptTag({ content: axeBron });
      const r = await q.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
      assert.deepEqual(r, [], kleur);
    }
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});
