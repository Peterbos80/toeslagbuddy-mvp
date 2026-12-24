// Browsertests voor Helder, de vraagbaak: typen, voorbeeldvragen, direct
// uitrekenen, BSN-waarschuwing, toegankelijkheid en geen JavaScript-fouten.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, zetThema } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

async function vraag(p, wortel, v) {
  const n = await p.locator(`${wortel} .hb-helder`).count();
  await p.locator(`${wortel} textarea`).fill(v);
  await p.locator(`${wortel} textarea`).press('Enter');
  await p.locator(`${wortel} .hb-helder`).nth(n).waitFor();
  return tekst(p.locator(`${wortel} .hb-helder`).nth(n));
}

test('helder: vraag typen geeft een antwoord met link en officiële bron', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  assert.match(await tekst(p.locator('h1')), /Helder/);
  assert.match(await tekst(p.locator('#helder-vraag')), /automatische chatassistent, geen mens/);
  const a = await vraag(p, '#helder-vraag', 'Hoe maak ik bezwaar?');
  assert.match(a, /bezwaar/i);
  assert.ok(await p.locator('#helder-vraag .hb-helder').last().locator('a[href^="/brief-maken/"], a[href^="/brief-van-toeslagen/"]').count(), 'link naar BriefBuddy');
  assert.ok(await p.locator('#helder-vraag .hb-helder').last().locator('a[href^="https://"]').count(), 'officiële bron');
  await ctx.close();
});

test('helder: situatie in een zin wordt direct uitgerekend, en onthouden', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  const a = await vraag(p, '#helder-vraag', 'Ik verdien 2000 per maand');
  assert.match(a, /Zorgtoeslag: ongeveer € \d+ per maand/);
  assert.match(a, /kale huur/, 'vraagt door naar de huur');
  const b = await vraag(p, '#helder-vraag', 'mijn huur is 750');
  assert.match(b, /Huurtoeslag: ongeveer € \d+ per maand/);
  assert.match(b, /€ 24\.000/, 'gebruikt het eerder genoemde inkomen');
  const breed = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  assert.ok(breed, 'niets breder dan het scherm op mobiel');
  await ctx.close();
});

test('helder: voorbeeldvraag, BSN-waarschuwing en opnieuw beginnen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  await p.locator('#helder-vraag .hb-chip').nth(1).click();
  await p.locator('#helder-vraag .hb-gesprek .hb-helder').first().waitFor();
  assert.match(await tekst(p.locator('#helder-vraag .hb-gesprek .hb-helder').first()), /terug/i);
  const b = await vraag(p, '#helder-vraag', 'mijn bsn is 111222333');
  assert.match(b, /BSN/);
  await p.locator('#helder-vraag .hb-wis').last().click();
  assert.equal(await p.locator('#helder-vraag .hb-gesprek .hb-bericht').count(), 0);
  assert.ok(await p.locator('#helder-vraag .hg-doel').first().isVisible(), 'de keuzes staan er weer');
  await ctx.close();
});

test('helder: compacte versie op de startpagina, microfoon alleen als de browser het kan', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/', fouten);
  // Laadt pas als hij bijna in beeld is
  assert.equal(await p.locator('#helder-home .hb-chip').count(), 0);
  await p.locator('#helder-home').scrollIntoViewIfNeeded();
  await p.locator('#helder-home .hb-chip').first().waitFor();
  assert.equal(await p.locator('#helder-home .hb-chip').count(), 3);
  const heeftSpraak = await p.evaluate(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  assert.equal(await p.locator('#helder-home .hb-mic').count(), heeftSpraak ? 1 : 0);
  const a = await vraag(p, '#helder-home', 'Wat is een toeslagpartner?');
  assert.match(a, /partner/i);
  await ctx.close();
});

test('helder: toegankelijk (WCAG 2.1 AA), ook met een antwoord in beeld', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  await vraag(p, '#helder-vraag', 'Ik verdien 2200 per maand en betaal 800 huur');
  await vraag(p, '#helder-vraag', 'Wat is toetsingsinkomen?');
  await p.addScriptTag({ content: axeBron });
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id} (${v.nodes.length}× ${v.nodes[0].target})`), []);
  for (const scheme of ['dark']) {
    await zetThema(p, scheme);
    const r2 = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2aa'] }));
    assert.deepEqual(r2.violations.map((v) => `${scheme}: ${v.id} (${v.nodes.length}× ${v.nodes[0].target})`), []);
  }
  await ctx.close();
});
