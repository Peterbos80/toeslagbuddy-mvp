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
  await p.locator('[data-interesse="briefbuddy-overzicht"] button[data-keuze="ja-299"]').click();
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

test('beginnen vanuit je situatie: vijf keuzes, de gekozen stap bovenaan, ook zonder brief', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  assert.equal(await p.locator('input[name=doel]').count(), 5);
  const onder = await p.locator('.bu-doel').evaluate((e) => e.getBoundingClientRect().bottom + scrollY);
  assert.ok(onder <= 700, `de vijf keuzes staan in het eerste scherm (${Math.round(onder)} px)`);
  assert.equal(await p.locator('[data-bu-direct]').isVisible(), false);
  // Aanmaning van het CJIB: niet mee eens telt vanaf de eerste brief, dus zonder deze datum
  await p.check('input[name=doel][value=klopt]');
  assert.ok(await p.locator('[data-bu-direct]').isVisible());
  await p.fill('#bu-tekst', `CJIB Centraal Justitieel Incassobureau\nDatum ${nl(-5)}\nEerste aanmaning\nEr is een verhoging van 50% bijgekomen. Te betalen: € 165,00. Betaal vóór ${nl(9)}.`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  assert.match(await p.locator('.bu-stap').innerText(), /datum van de beslissing zelf/);
  assert.equal(await p.locator('.bu-uitkomst a.knop').count(), 1, 'één groene knop');
  // Andere keuze: de uitleg blijft staan, de stap verandert mee
  await p.check('input[name=doel][value=betalen]');
  assert.match(await p.locator('.bu-stap a.knop').getAttribute('href'), /van=cjib&wat=betalen/);
  await p.check('input[name=doel][value=begrijpen]');
  assert.equal(await p.locator('.bu-stap').count(), 0);
  await p.check('input[name=doel][value=klopt]');
  await p.locator('.bu-stap a.knop').click();
  await p.waitForURL(/\/brief-maken\/\?van=cjib&wat=klopt/);
  await p.locator('[data-bm-tekst]').waitFor();
  assert.equal(await p.inputValue('[name=briefdatum]'), '');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  // Zonder brief: eerst de afzender kiezen, je keuze blijft staan
  await p.goto(`${s.basis}/brief-uitleggen/`);
  await p.check('input[name=doel][value=tijd]');
  await p.locator('[data-bu-direct] a').click();
  await p.waitForURL(/van=kies&wat=tijd/);
  assert.equal(await p.inputValue('#bm-van'), '');
  assert.equal(await p.locator('[data-bm-tekst]').count(), 0);
  await p.selectOption('#bm-van', 'energie');
  await p.locator('[data-bm-tekst]').waitFor();
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Ik vraag u om uitstel tot/);
  await p.selectOption('#bm-van', 'uwv');
  await p.check('input[name=wat][value=tijd]');
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /voorlopig bezwaar/);
  await p.selectOption('#bm-van', 'toeslagen');
  await p.check('input[name=wat][value=tijd]');
  assert.match(await p.locator('.bm-advies').innerText(), /6 weken zijn een vaste termijn/);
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

test('uitleg afdrukken: één A4 met vakjes, daarna is de pagina weer gewoon', async () => {
  const p = await open(await s.browser.newContext({ viewport: { width: 1280, height: 900 } }), `${s.basis}/brief-uitleggen/`, fouten);
  await p.evaluate(() => { window.print = () => { window.geprint = document.getElementById('blad').innerText; window.open_ = document.body.className; }; });
  await p.locator('input[name="doel"][value="betalen"]').check();
  await p.fill('#bu-tekst', `CJIB Centraal Justitieel Incassobureau\nDatum ${nl(-5)}\nEerste aanmaning\nEr is een verhoging van 50% bijgekomen. Te betalen: € 165,00. Betaal vóór ${nl(9)}.`);
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  await p.getByRole('button', { name: 'Druk deze uitleg af' }).click();
  assert.match(await p.evaluate(() => window.geprint), /Aanmaning van het CJIB/);
  if (s.browser.browserType().name() === 'chromium') {
    const pdf = await p.pdf({ format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '18mm', right: '18mm' } });
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, 1, 'past op één blad');
    if (process.env.BLAD_UIT) (await import('node:fs')).writeFileSync(process.env.BLAD_UIT, pdf);
  }
  await p.evaluate(() => dispatchEvent(new Event('afterprint')));
  assert.equal(await p.locator('.bu-uitkomst').isVisible(), true);
  assert.equal(await p.evaluate(() => document.getElementById('blad').innerHTML), '');
  await p.context().close();
});

test('luisteren naar de uitleg: alleen als alle zinnen zijn ingesproken; nog een keer drukken stopt', async () => {
  const { SOORTEN, voorleesZinnen } = await import('../../src/calc/brieflezer.js');
  const zinnen = voorleesZinnen(SOORTEN.find((x) => x.id === 'cjib-aanmaning'));
  for (const compleet of [true, false]) {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { window.gespeeld = []; window.Audio = class extends EventTarget { constructor(u) { super(); this.u = u; } play() { window.gespeeld.push(this.u); return Promise.resolve(); } pause() { window.gespeeld.push('stop'); } }; });
    await ctx.route('**/stem/opnames.json', (r) => r.fulfill({ json: { stem: 'voxcpm2-man-vlot', zinnen: Object.fromEntries(zinnen.slice(compleet ? 0 : 1).map((z, i) => [z, `/stem/z${i}.mp3`])) } }));
    const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
    await p.fill('#bu-tekst', `CJIB Centraal Justitieel Incassobureau\nDatum ${nl(-5)}\nEerste aanmaning\nEr is een verhoging van 50% bijgekomen. Te betalen: € 165,00. Betaal vóór ${nl(9)}.`);
    await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
    const knop = p.locator('[data-bu-luister]');
    if (!compleet) { await p.waitForTimeout(300); assert.equal(await knop.isVisible(), false); await ctx.close(); continue; }
    await knop.waitFor();
    await knop.click();
    assert.match(await knop.innerText(), /Stop/);
    await knop.click();
    assert.match(await knop.innerText(), /Luister naar de uitleg/);
    assert.deepEqual(await p.evaluate(() => window.gespeeld), ['/stem/z0.mp3', 'stop']);
    await ctx.close();
  }
});
