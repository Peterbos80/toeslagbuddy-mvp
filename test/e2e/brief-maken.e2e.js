// Browsertests voor de brievenmaker: van keuze naar brief, termijn,
// herziening, ingebrekestelling, doorverwijzing vanuit Helder en
// toegankelijkheid (licht en donker), zonder JavaScript-fouten.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

let s;
const fouten = [];
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});
const isoDagenGeleden = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('bezwaar tegen terugbetalen: termijn en brief, op een telefoon', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-maken/`, fouten);
  await p.check('input[name=wat][value=klopt]');
  await p.check('input[name=brief][value=terugbetalen]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(10));
  await p.selectOption('[name=toeslag]', 'huurtoeslag');
  await p.fill('[name=nummer]', 'B-123');
  await p.selectOption('[name=reden]', 'inkomen');
  await p.fill('[name=toelichting]', 'Mijn inkomen was lager');
  assert.match(await p.locator('.bh-datum').first().innerText(), /Nog 32 dagen/);
  const brief = await p.locator('[data-bm-tekst]').innerText();
  for (const moet of ['Postbus 4510', 'B-123', 'huurtoeslag', 'Mijn inkomen was lager.', 'uitstel van betaling', '[handtekening]']) assert.ok(brief.includes(moet), moet);
  assert.ok(await p.locator('[data-bm-print]').isVisible());
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'geen horizontaal scrollen');
  // Te laat: zelfde invoer, nu een verzoek om herziening
  await p.fill('[name=briefdatum]', isoDagenGeleden(80));
  assert.match(await p.locator('.bm-advies h3').first().innerText(), /herzien/);
  assert.equal(await p.inputValue('[name=toelichting]'), 'Mijn inkomen was lager');
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Verzoek om een beslissing te herzien/);
  await ctx.close();
});

test('andere routes: definitieve berekening, voorschot, betalen, te laat beslissen', async () => {
  const ctx = await s.browser.newContext();
  const p = await open(ctx, `${s.basis}/brief-maken/?wat=klopt&brief=definitief&datum=${isoDagenGeleden(5)}`, fouten);
  assert.match(await p.locator('.bm-advies h3').first().innerText(), /officiële bezwaarformulier/);
  assert.equal(await p.locator('[data-bm-print]').count(), 0);
  await p.check('input[name=brief][value=voorschot]');
  assert.deepEqual(await p.locator('[name=reden] option').evaluateAll((o) => o.map((x) => x.value)), ['partner', 'gezin', 'verblijf', 'anders']);
  await p.check('input[name=wat][value=betalen]');
  assert.match(await p.locator('.bm-advies').first().innerText(), /geen brief/);
  await p.check('input[name=wat][value=traag]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(120));
  assert.match(await p.locator('.bh-datum').first().innerText(), /in gebreke stellen/);
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Ingebrekestelling/);
  await ctx.close();
});

test('Helder verwijst door met de termijn erbij', async () => {
  const ctx = await s.browser.newContext();
  const p = await open(ctx, `${s.basis}/vraag/`, fouten);
  await p.locator('#helder-vraag textarea').fill('Ik wil bezwaar maken, de brief over terugbetalen is van 1 december');
  await p.locator('#helder-vraag textarea').press('Enter');
  const kaart = p.locator('#helder-vraag .hb-helder').last();
  await kaart.waitFor();
  assert.match(await kaart.innerText(), /Bezwaar maken kan tot en met/);
  await kaart.getByRole('link', { name: /Maak je brief/ }).click();
  await p.waitForURL(/\/brief-maken\/\?wat=klopt&brief=terugbetalen&datum=/);
  await p.locator('[data-bm-tekst]').waitFor();
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Bezwaar tegen/);
  await ctx.close();
});

test('toegankelijk (WCAG 2.1 AA), licht en donker, met een brief in beeld', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, `${s.basis}/brief-maken/`, fouten);
  await p.check('input[name=wat][value=klopt]');
  await p.check('input[name=brief][value=terugbetalen]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(3));
  await p.addScriptTag({ content: axeBron });
  for (const scheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: scheme });
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    assert.deepEqual(r.violations.map((v) => `${scheme}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), []);
  }
  await ctx.close();
});
