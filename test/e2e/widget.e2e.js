// Widget: de snelcheck los in een iframe, en de uitlegpagina met de code
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

test('widget: snelcheck werkt los, links naar ToeslagBuddy in nieuw tabblad, toegankelijk', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 700 }, bypassCSP: true });
    const p = await open(ctx, `${s.basis}/widget/snelcheck/`, fouten);
    assert.equal(await p.locator('header.site, footer.site, .chat-knop').count(), 0);
    assert.equal(await p.locator('meta[name=robots][content=noindex]').count(), 1);
    await p.locator('[data-snelcheck]:not([hidden])').waitFor();
    await p.locator('input[name=partner][value=nee]').check({ force: true });
    await p.locator('input[name=klasse][value="0"]').check({ force: true });
    await p.locator('input[name=huurt]').check({ force: true });
    await p.locator('.sc-lijst a').first().waitFor();
    const links = await p.locator('.sc-lijst a, [data-sc-verder], [data-sc-radar]').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.target]));
    assert.ok(links.length >= 3);
    for (const [href, target] of links) {
      assert.match(href, /^https:\/\/www\.toeslagbuddy\.nl\/[^ ]*\?ref=widget/, href);
      assert.equal(target, '_blank');
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
    assert.deepEqual(r, []);

    const ctx2 = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true, reducedMotion: 'reduce' });
    await ctx2.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: s.basis });
    const q = await open(ctx2, `${s.basis}/widget/`, fouten);
    const frame = q.frameLocator('iframe.widget-voorbeeld');
    await frame.locator('[data-snelcheck]:not([hidden])').waitFor();
    await q.getByRole('button', { name: 'Kopieer de code' }).click();
    await q.getByRole('button', { name: 'Gekopieerd' }).waitFor();
    // Safari laat een test het klembord niet lezen; daar telt de melding 'Gekopieerd'
    const klembord = await q.evaluate(() => navigator.clipboard.readText().catch(() => null));
    if (klembord !== null || !process.env.TB_BROWSER || process.env.TB_BROWSER === 'chromium') assert.match(klembord, /^<iframe src="https:\/\/www\.toeslagbuddy\.nl\/widget\/snelcheck\/" title="[^"]+"/);
    await q.addScriptTag({ content: axeBron });
    const r2 = await q.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
    assert.deepEqual(r2, []);
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});
