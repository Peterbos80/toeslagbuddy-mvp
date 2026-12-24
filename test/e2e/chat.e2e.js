// Browsertests voor de chat met Helder (knop rechtsonder op elke pagina):
// openen, vraag, berekening, geplakte brief, sluiten met Escape, focus,
// mobiel schermvullend, niets naar een server en toegankelijkheid.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, kiesThema } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

async function vraag(p, v) {
  const n = await p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').count();
  await p.locator('#chat-paneel textarea').fill(v);
  await p.locator('#chat-paneel textarea').press('Enter');
  await p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').nth(n).waitFor();
  return tekst(p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').nth(n));
}

const BRIEF = `Centraal Justitieel Incassobureau
Postbus 1794, 8901 CB Leeuwarden

Datum: 5 januari 2027
Betalingskenmerk: 1234 5678 9012 3456

Eerste aanmaning

Geachte heer, mevrouw,

U heeft de verkeersboete van € 110,00 niet op tijd betaald. Daarom is het bedrag verhoogd met € 55,00.
Het totaal te betalen bedrag is € 165,00. Betaal dit bedrag vóór 2 februari 2027.

Met vriendelijke groet,
Centraal Justitieel Incassobureau`;

test('chat: knop op elke pagina, vraag, berekening en context-voorbeelden', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/huurtoeslag-berekenen/', fouten);
  const knop = p.locator('.chat-knop');
  await knop.waitFor();
  assert.equal(await knop.getAttribute('aria-expanded'), 'false');
  await knop.click();
  await p.locator('#chat-paneel').waitFor();
  assert.equal(await knop.getAttribute('aria-expanded'), 'true');
  assert.match(await tekst(p.locator('#chat-paneel')), /geen mens/i);
  assert.equal(await p.evaluate(() => document.activeElement?.dataset.hgDoel), 'recht', 'focus op de eerste keuze, passend bij de pagina');
  assert.equal(await p.locator('#chat-paneel .hg-doel').count(), 6);
  assert.equal(await p.locator('#chat-paneel .hb-chip').count(), 3);
  const a = await vraag(p, 'Ik verdien € 2.200 per maand en betaal € 800 huur');
  assert.match(a, /Huurtoeslag/);
  assert.match(a, /per maand/);
  const b = await vraag(p, 'Hoe maak ik bezwaar?');
  assert.match(b, /bezwaar/i);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#chat-paneel').isHidden(), true);
  assert.equal(await p.evaluate(() => document.activeElement?.classList.contains('chat-knop')), true, 'focus terug op de knop');
  // Op een pagina over brieven passende voorbeeldvragen
  const p2 = await open(ctx, s.basis + '/brief-van-toeslagen/', fouten);
  await p2.locator('.chat-knop').click();
  await p2.locator('#chat-paneel .hb-chip').first().waitFor();
  assert.match(await tekst(p2.locator('#chat-paneel .hb-voorbeelden')), /bezwaar/i);
  // Niet dubbel op de pagina van Helder zelf
  const p3 = await open(ctx, s.basis + '/vraag/', fouten);
  await p3.waitForTimeout(300);
  assert.equal(await p3.locator('.chat-knop').count(), 0);
  await ctx.close();
});

test('chat: geplakte brief wordt uitgelegd, zonder iets te versturen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true, hasTouch: true, isMobile: true });
  const p = await open(ctx, s.basis + '/', fouten);
  const posts = [];
  p.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
  await p.locator('.chat-knop').click();
  await p.locator('#chat-paneel textarea').waitFor();
  const vak = await p.locator('#chat-paneel').boundingBox();
  assert.ok(vak.width >= 389 && vak.height >= 800, 'schermvullend op de telefoon');
  // De gebruiker plakt de brief en drukt op Vraag
  await p.locator('#chat-paneel textarea').fill(BRIEF);
  await p.locator('#chat-paneel .hb-stuur').click();
  const uit = p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').last();
  await uit.waitFor();
  const t = await tekst(uit);
  assert.match(t, /aanmaning/i);
  assert.match(t, /CJIB|Incassobureau/);
  assert.match(t, /2 februari 2027/);
  assert.match(await tekst(p.locator('#chat-paneel .hb-jij').last()), /Je plakte een brief/);
  assert.doesNotMatch(await tekst(p.locator('#chat-paneel .hb-jij').last()), /verkeersboete/, 'de brief zelf wordt niet herhaald');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'niet breder dan het scherm');
  assert.deepEqual(posts, [], 'niets verstuurd');
  // Korte vraag over een brief van een andere afzender
  await p.locator('#chat-paneel textarea').fill('Ik heb een aanmaning van het CJIB');
  await p.locator('#chat-paneel textarea').press('Enter');
  await p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').nth(1).waitFor();
  assert.match(await tekst(p.locator('#chat-paneel .hb-helder:not(.chat-welkom)').nth(1)), /aanmaning/i);
  await p.locator('.chat-sluit').click();
  assert.equal(await p.locator('#chat-paneel').isHidden(), true);
  await ctx.close();
});

test('chat: toegankelijk (WCAG 2.1 AA), licht en donker', async () => {
  for (const kleur of ['light', 'dark']) {
    const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
    await kiesThema(ctx, kleur);
    const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
    await p.locator('.chat-knop').click();
    await vraag(p, 'Moet ik mijn toeslag terugbetalen?');
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), [], kleur);
    await ctx.close();
  }
});
