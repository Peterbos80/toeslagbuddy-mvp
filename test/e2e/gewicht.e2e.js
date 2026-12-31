// Budget voor het gewicht van een pagina (eigen bestanden, ingepakt zoals de webserver ze verstuurt).
// Wordt een pagina zwaarder dan dit, dan publiceert de site niet: eerst lichter maken.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { start } from './helpers.js';

let s;
before(async () => { s = await start({ traag: true }); });
after(() => s.stop());

const BUDGET = { '/': 200, '/zorgtoeslag-berekenen/': 180, '/huurtoeslag-berekenen/': 180, '/kansen/': 170, '/brief-uitleggen/': 170, '/brief-maken/': 170, '/regelingen-gemeente/': 170, '/besparen/': 170, '/nieuws/': 190, '/en/': 180, '/vraag/': 240 };

test('gewicht: elke belangrijke pagina blijft binnen haar budget, ook op de telefoon', async (t) => {
  const uit = [];
  await Promise.all(Object.entries(BUDGET).map(async ([url, max]) => {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const maten = [];
    p.on('response', (r) => {
      if (!r.url().startsWith(s.basis)) return;
      maten.push(r.body().then((b) => [/image\/(png|jpe|webp|avif)|video|font/.test(r.headers()['content-type'] || '') ? b.length : gzipSync(b).length, r.url()]).catch(() => [0, r.url()]));
    });
    await p.goto(s.basis + url, { waitUntil: 'load' });
    await p.waitForTimeout(800);
    const l = await Promise.all(maten);
    const kb = Math.round(l.reduce((a, [n]) => a + n, 0) / 1024);
    t.diagnostic(`${url} ${kb} kB (budget ${max})`);
    if (kb > max) uit.push(`${url}: ${kb} kB, budget ${max} kB; grootste: ${l.sort((a, b) => b[0] - a[0]).slice(0, 4).map(([n, u]) => `${u.replace(s.basis, '')} ${Math.round(n / 1024)}`).join(', ')}`);
    await ctx.close();
  }));
  assert.deepEqual(uit, []);
});
