// Browsertests voor BriefBuddy: brief plakken, uitleg met termijn en
// vervolgstap, prijsproef-knoppen, toegankelijkheid (licht en donker),
// zonder JavaScript-fouten en zonder horizontaal scrollen op een telefoon.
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
const nl = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`; };

test('brief van het CJIB uitleggen op een telefoon, met agenda en geen tekst naar buiten', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const verstuurd = [];
  ctx.on('request', (r) => { if (r.method() === 'POST' || /briefbuddy|CJIB/i.test(decodeURIComponent(r.url()).replace(/briefbuddy(-cjib|\.js)/g, ''))) verstuurd.push(r.url()); });
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.fill('#bu-tekst', `CJIB Centraal Justitieel Incassobureau\nDatum ${nl(-5)}\nEerste aanmaning\nEr is een verhoging van 50% bijgekomen. Te betalen: € 165,00. Betaal vóór ${nl(9)}.`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  const uit = p.locator('.bu-uitkomst');
  assert.match(await uit.locator('h2').innerText(), /Aanmaning van het CJIB/);
  assert.match(await uit.innerText(), /€\s165/);
  assert.match(await uit.locator('.bh-datum').first().innerText(), /Nog 9 dagen/);
  assert.ok(await uit.getByRole('button', { name: /Agenda-bestand/ }).isVisible());
  assert.equal(await p.evaluate(() => document.activeElement?.matches('[data-bu-kop]')), true, 'focus naar de uitkomst');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'geen horizontaal scrollen');
  assert.deepEqual(verstuurd, [], 'de tekst van de brief gaat nergens heen');
  await ctx.close();
});

test('toeslagbrief leidt naar brief maken; onbekende brief geeft algemene tips', async () => {
  const ctx = await s.browser.newContext();
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.fill('#bu-tekst', `Belastingdienst/Toeslagen\nDatum ${nl(-3)}\nDefinitieve berekening huurtoeslag 2025\nU moet € 412 terugbetalen.`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  const knop = p.locator('.bu-uitkomst a.knop').first();
  assert.match(await knop.innerText(), /bezwaarbrief/i);
  assert.match(await knop.getAttribute('href'), /^\/brief-maken\/\?wat=klopt&brief=definitief&datum=\d{4}-\d{2}-\d{2}$/);
  await p.getByRole('button', { name: 'Wissen' }).click();
  await p.fill('#bu-tekst', 'Beste meneer, hierbij sturen wij u informatie over onze nieuwe dienstverlening. Met vriendelijke groet.');
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  assert.match(await p.locator('.bu-uitkomst').innerText(), /6 weken/);
  // Prijsproef: na een klik verdwijnt de vraag en staat er een bedankje
  await p.locator('[data-interesse="briefbuddy"] button[data-keuze="ja-299"]').click();
  assert.ok(await p.locator('[data-interesse-dank]').isVisible());
  assert.equal(await p.locator('[data-interesse-vraag]').isVisible(), false);
  await ctx.close();
});

test('van brief naar antwoord: datum, kenmerk en bedrag gaan mee, niet via het webadres', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.fill('#bu-tekst', `Incassobureau Voorbeeld\nDatum ${nl(-4)}\nDossiernummer: 778812\nLaatste aanmaning. Te betalen € 143,50 binnen 14 dagen.`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  await p.locator('.bu-uitkomst').getByRole('link', { name: /Klopt de rekening niet/ }).click();
  await p.waitForURL(/\/brief-maken\//);
  await p.locator('[data-bm-tekst]').waitFor();
  assert.equal(new URL(p.url()).search, '?van=incasso&wat=klopt', 'geen gegevens uit de brief in het webadres');
  assert.match(await p.locator('.bm-over').innerText(), /de datum, het kenmerk en het bedrag/);
  const brief = await p.locator('[data-bm-tekst]').innerText();
  assert.match(brief, /778812/);
  assert.match(brief, /€ 143,50/);
  assert.match(brief, /namens wie u dit bedrag vraagt/);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.getByRole('button', { name: 'Leegmaken' }).click();
  assert.doesNotMatch(await p.locator('[data-bm-tekst]').innerText(), /778812|143,50/);
  // Een andere afzender kiezen neemt niets mee
  await p.selectOption('#bm-van', 'gemeente');
  assert.equal(await p.locator('[data-bm-tekst]').count(), 0);
  await ctx.close();
});

test('toegankelijk (WCAG 2.1 AA), licht en donker, met een uitleg in beeld', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.fill('#bu-tekst', `Gemeente Utrecht\nAanslagbiljet gemeentelijke belastingen\nDagtekening ${nl(-2)}\nWOZ-waarde € 310.000. Totaal te betalen € 812,40`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  await p.addScriptTag({ content: axeBron });
  for (const scheme of ['light', 'dark']) {
    await zetThema(p, scheme);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    assert.deepEqual(r.violations.map((v) => `${scheme}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), []);
  }
  await ctx.close();
});
