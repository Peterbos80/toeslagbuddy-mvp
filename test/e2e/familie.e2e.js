// Browsertests voor Ouders en zorg (/familie/): de landingspagina, de
// rekenhulpen met de voorbeeldbedragen van het CAK en de checklist.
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

const PAGINAS = ['/familie/', '/familie/rekenhulp/verpleeghuis/', '/familie/rekenhulp/zorgkosten/', '/familie/rekenhulp/wmo/', '/familie/checklist/na-overlijden/', '/familie/gids/', '/familie/bronnen/'];

async function axe(p, waar) {
  await p.addScriptTag({ content: axeBron });
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${waar}: ${v.id} (${v.nodes.length}× ${v.nodes[0].target})`), []);
}

test('ouders en zorg: landingspagina legt uit waarom het er staat, gratis en zonder account', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/familie/', fouten);
  assert.match(await tekst(p.locator('h1')), /zorg/i);
  assert.equal(await p.locator('header.site a[aria-current]').first().innerText(), 'Ouders en zorg');
  const main = await tekst(p.locator('main'));
  assert.match(main, /Waarom staat dit op ToeslagBuddy/i);
  assert.doesNotMatch(main, /7,99|abonnement|regelkamer/i);
  for (const href of ['/familie/rekenhulp/wmo/', '/familie/rekenhulp/verpleeghuis/', '/familie/rekenhulp/zorgkosten/', '/toeslagen-aow/', '/familie/checklist/na-overlijden/', '/mijn-buddy/']) {
    assert.ok((await p.locator(`main a[href="${href}"]`).count()) >= 1, href);
  }
  // Geen logo's of huisstijl van de overheid, wel een duidelijke melding
  assert.match(await tekst(p.locator('footer.site')), /geen overheid|niet van de overheid|onafhankelijk/i);
  await ctx.close();
});

test('rekenhulp verpleeghuis: voorbeeld van het CAK (lage en hoge bijdrage) en invoerfout', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/familie/rekenhulp/verpleeghuis/', fouten);
  const blok = p.locator('[data-rekenhulp]');
  // Leeg versturen: melding in gewone taal bij het veld
  await blok.locator('button[type=submit]').click();
  assert.match(await tekst(blok.locator('.veld-fout')), /verzamelinkomen/i);
  assert.equal(await blok.locator('[name=verzamelinkomen]').getAttribute('aria-invalid'), 'true');
  // Laag inkomen zonder vermogen: het minimum van de lage bijdrage
  await blok.locator('[name=verzamelinkomen]').fill('18.000');
  await blok.locator('button[type=submit]').click();
  const uit = blok.locator('[data-uitkomst]');
  await uit.locator('.f-groot').first().waitFor();
  assert.match(await tekst(uit), /212,60/);
  assert.match(await tekst(uit), /hoge eigen bijdrage/i);
  assert.match(await tekst(uit), /CAK stelt de bijdrage vast/);
  // De berekening is in te zien en de bron staat erbij
  await uit.locator('details.f-rekenstappen summary').first().click();
  assert.ok((await uit.locator('details.f-rekenstappen tr').count()) > 2);
  assert.ok((await p.locator('.f-bronnen a[href*="hetcak.nl"]').count()) >= 1);
  // Hoog inkomen: het maximum van de lage bijdrage
  await blok.locator('[name=verzamelinkomen]').fill('250000');
  await blok.locator('button[type=submit]').click();
  await p.waitForFunction(() => document.querySelector('[data-uitkomst]').innerText.includes('1.115,80'));
  await ctx.close();
});

test('rekenhulpen: zorgkosten en Wmo rekenen met de officiële bedragen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  let p;
  // Wmo: het vaste bedrag per maand, en eerlijk over de uitgestelde wijziging
  p = await open(ctx, s.basis + '/familie/rekenhulp/wmo/', fouten);
  const wmo = await tekst(p.locator('main'));
  assert.match(wmo, /21,80/);
  assert.match(wmo, /uitgesteld|nog niet|voorstel/i);
  assert.doesNotMatch(wmo, /gaat in op 1 januari 2027/);
  // Zorgkosten laadt zonder fouten en heeft een formulier
  for (const pad of ['/familie/rekenhulp/zorgkosten/']) {
    p = await open(ctx, s.basis + pad, fouten);
    assert.equal(await p.locator('[data-rekenhulp] form').count(), 1, pad);
  }
  await ctx.close();
});

test('checklist na een overlijden: afvinken blijft bewaard op het apparaat', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/familie/checklist/na-overlijden/', fouten);
  const blok = p.locator('[data-checklist]');
  const totaal = await blok.locator('input[data-stap]').count();
  assert.ok(totaal >= 12);
  assert.equal(await blok.locator('[data-check-tekst]').innerText(), `0 van ${totaal} gedaan`);
  await blok.locator('label[for]:has-text("")').first().waitFor();
  await blok.locator('input[data-stap=uitvaart]').check({ force: true });
  assert.equal(await blok.locator('[data-check-tekst]').innerText(), `1 van ${totaal} gedaan`);
  await p.reload();
  assert.equal(await p.locator('input[data-stap=uitvaart]').isChecked(), true);
  // De termijnen komen uit officiële bronnen: 20 maanden voor de aangifte erfbelasting
  assert.match(await tekst(p.locator('main')), /20 maanden/);
  await ctx.close();
});

test('familie: mobiel (360 px) zonder horizontaal scrollen, donkere modus en toegankelijkheid', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  for (const pad of PAGINAS) {
    await p.goto(s.basis + pad);
    const breedte = await p.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(breedte <= 360, `${pad} is ${breedte}px breed`);
    await axe(p, pad);
  }
  await ctx.close();
  const donker = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  await kiesThema(donker, 'dark');
  const d = await donker.newPage();
  for (const pad of ['/familie/', '/familie/rekenhulp/verpleeghuis/', '/besparen/', '/mijn-buddy/', '/hulpverleners/', '/']) {
    await d.goto(s.basis + pad);
    await axe(d, `${pad} (donker)`);
  }
  await donker.close();
});
