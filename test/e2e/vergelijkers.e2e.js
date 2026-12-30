// Partnervergelijker: laadt pas na de klik, afgeschermd, en is met toetsenbord en voorleeshulp te gebruiken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

test('vergelijker: pas na een klik, geen toegang tot onze opslag, hoogte past zich aan', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 800 }, bypassCSP: true, reducedMotion: 'reduce' });
    const extern = [];
    await ctx.route(/daisycon\.tools|whitelabeled\.nl/, (r) => {
      extern.push(r.request().url());
      // Nagebootst script: probeert bij onze opslag te komen en tekent iets
      return r.fulfill({ contentType: 'text/javascript', body: `
        let boven = 'dicht'; try { boven = window.parent.localStorage.getItem('geheim') || 'leeg'; } catch { boven = 'dicht'; }
        localStorage.setItem('a', '1');
        document.querySelector('.dc-tool').innerHTML = '<p id="uit" style="height:1500px">' + boven + '|' + localStorage.getItem('a') + '|' + JSON.parse(document.querySelector('.dc-tool').dataset.config).mediaId.daisycon + '</p>';` });
    });
    const p = await open(ctx, `${s.basis}/energie-besparen/`, fouten);
    await p.evaluate(() => localStorage.setItem('geheim', 'mijn inkomen'));
    const blok = p.locator('[data-vergelijker=energie]');
    await blok.waitFor();
    assert.equal(await p.locator('iframe').count(), 0);
    assert.deepEqual(extern, []);
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
    assert.deepEqual(r, []);

    await blok.getByRole('button', { name: 'Open de energievergelijker' }).click();
    const uit = p.frameLocator('[data-vergelijker=energie] iframe').locator('#uit');
    await uit.waitFor();
    assert.match(await uit.innerText(), /^dicht\|1\|\d+$/, 'eigen lege opslag, geen toegang tot die van ons');
    assert.equal(extern.length, 1);
    await p.waitForFunction(() => parseInt(document.querySelector('[data-vergelijker=energie] iframe').style.height, 10) >= 1500);
    assert.ok(await p.locator('[data-vergelijker=energie] iframe').getAttribute('title'));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});

test('vergelijker: laadt hij niet, dan staat er een melding met een andere weg en kun je het opnieuw proberen', async () => {
  const s = await start();
  try {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
    let pogingen = 0;
    await ctx.route(/daisycon\.tools|whitelabeled\.nl/, (r) => (pogingen++, r.abort()));
    const p = await ctx.newPage();
    await p.goto(`${s.basis}/energie-besparen/`);
    const blok = p.locator('[data-vergelijker=energie]');
    await blok.getByRole('button', { name: 'Open de energievergelijker' }).click();
    await blok.getByText('De vergelijker laadt nu niet.').waitFor();
    assert.equal(await blok.locator('iframe').count(), 0, 'geen leeg vlak');
    assert.equal(await blok.locator('a[href^="https://consument.acm.nl/"]').count(), 1);
    const eerst = pogingen;
    await blok.getByRole('button', { name: 'Probeer opnieuw' }).click();
    await p.waitForFunction(() => !document.querySelector('[data-vg-mis]').hidden);
    assert.ok(pogingen > eerst);
  } finally {
    await s.stop();
  }
});

test('vergelijker: komt hij laat, of is alleen een bijscript geblokkeerd, dan blijft hij gewoon staan', async () => {
  const s = await start();
  try {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
    await ctx.route(/daisycon\.tools|whitelabeled\.nl/, (r) => (r.request().url().includes('statistiek') ? r.abort() : r.fulfill({ contentType: 'text/javascript', body: `
      const bij = document.createElement('script'); bij.src = 'https://daisycon.tools/statistiek.js'; document.body.append(bij);
      setTimeout(() => { document.querySelector('.dc-tool').innerHTML = '<p id="uit" style="height:900px">aanbod</p>'; }, 20000);` })));
    // Niets anders van buiten: we spoelen de klok vooruit, en dan moeten alleen onze eigen timers meelopen
    await ctx.route((u) => !u.href.startsWith(s.basis) && !/daisycon\.tools|whitelabeled\.nl/.test(u.href), (r) => r.abort());
    const p = await ctx.newPage();
    await p.clock.install();
    await p.goto(`${s.basis}/energie-besparen/`);
    const blok = p.locator('[data-vergelijker=energie]');
    await blok.getByRole('button', { name: 'Open de energievergelijker' }).click();
    const bij = p.frameLocator('[data-vergelijker=energie] iframe').locator('script[src*=statistiek]');
    await bij.waitFor({ state: 'attached' });
    assert.ok(await blok.locator('[data-vg-mis]').isHidden(), 'een bijscript maakt hem niet stuk');
    await p.clock.runFor(16000);
    await blok.getByText('De vergelijker laadt nu niet.').waitFor();
    assert.equal(await blok.locator('iframe').count(), 1, 'het venster blijft staan');
    await p.clock.runFor(6000);
    await p.frameLocator('[data-vergelijker=energie] iframe').locator('#uit').waitFor();
    await p.waitForFunction(() => document.querySelector('[data-vg-mis]').hidden);
  } finally {
    await s.stop();
  }
});
