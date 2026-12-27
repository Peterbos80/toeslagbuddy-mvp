// Browsertest: de drie pagina's die een zoekvraag beantwoorden en naar de Radar leiden.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, zetThema } from './helpers.js';

let s;
const fouten = [];
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

for (const pad of ['/toeslagen-mislopen/', '/toeslagen-met-kinderen/', '/toeslagen-per-inkomen/']) {
  test(`${pad}: past op een telefoon, toegankelijk, en één knop naar de Radar`, async () => {
    const ctx = await s.browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', bypassCSP: true });
    const p = await open(ctx, `${s.basis}${pad}`, fouten);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.doesNotMatch(await p.locator('main').innerText(), /undefined|NaN|null/);
    await p.addScriptTag({ content: axeBron });
    for (const kleur of ['licht', 'donker']) {
      await zetThema(p, kleur);
      const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
      assert.deepEqual(r.violations.map((v) => `${kleur}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), []);
    }
    await p.locator('main a.knop[href="/toeslagenradar/"]').first().click();
    await p.waitForURL('**/toeslagenradar/');
    await ctx.close();
  });
}
