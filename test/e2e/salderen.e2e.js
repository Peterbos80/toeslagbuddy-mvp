// Browsertest voor de rekenhulp einde salderen: invullen, uitkomst, foutmelding,
// mobiel zonder horizontaal scrollen en toegankelijkheid.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

test('salderen: uitrekenen wat het einde van salderen kost en wat een batterij oplevert', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/einde-salderen-thuisbatterij/', fouten);
  assert.match(await tekst(p.locator('h1')), /salderen/i);
  // Eerst leeg versturen: duidelijke melding en focus op het eerste veld
  await p.getByRole('button', { name: 'Reken uit' }).click();
  assert.match(await tekst(p.locator('[data-salderen-uitkomst]')), /Vul een geldig getal in/);
  assert.equal(await p.evaluate(() => document.activeElement?.name), 'terug');
  await p.fill('#sal-terug', '2500');
  await p.fill('#sal-afname', '3500');
  await p.fill('#sal-prijs', '0,30');
  await p.fill('#sal-vergoeding', '0,05');
  await p.fill('#sal-kosten', '0,02');
  await p.fill('#sal-extra', '1000');
  await p.fill('#sal-batterij', '4000');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  const uit = await tekst(p.locator('[data-salderen-uitkomst]'));
  assert.match(uit, /€\s675 per jaar duurder/);
  assert.match(uit, /€\s270 per jaar/);
  assert.match(uit, /14,8 jaar/);
  assert.equal(await p.evaluate(() => document.activeElement?.hasAttribute('data-salderen-kop')), true, 'focus op de uitkomst');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  // Officiële bronnen en partnerlink herkenbaar
  assert.ok(await p.locator('a[href^="https://www.rijksoverheid.nl/"]').count() >= 3);
  await p.addScriptTag({ content: axeBron });
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), []);
  await ctx.close();
});
