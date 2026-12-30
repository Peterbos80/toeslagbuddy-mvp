// Browsertests voor BriefBuddy, brief maken: van keuze naar brief, termijn, AI-hulp,
// herziening, ingebrekestelling, doorverwijzing vanuit Helder en
// toegankelijkheid (licht en donker), zonder JavaScript-fouten.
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
const isoDagenGeleden = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('bezwaar tegen terugbetalen: termijn en brief, op een telefoon', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-maken/`, fouten);
  // Niemand is vooraf gekozen: zo schrijf je nooit per ongeluk aan Dienst Toeslagen
  assert.equal(await p.inputValue('#bm-van'), '');
  await p.check('input[name=wat][value=klopt]');
  assert.ok(await p.locator('[data-kies-eerst]').isVisible());
  assert.equal(await p.locator('[data-bm-tekst]').count(), 0);
  await p.selectOption('#bm-van', 'toeslagen');
  await p.check('input[name=brief][value=terugbetalen]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(10));
  await p.selectOption('[name=toeslag]', 'huurtoeslag');
  await p.fill('[name=nummer]', 'B-123');
  await p.selectOption('[name=reden]', 'inkomen');
  assert.match(await p.locator('[data-bm-concept]').innerText(), /Dit is een concept.*plekken om in te vullen.*Wij versturen niets/s);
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
  // Een brief van tien dagen oud: met een vaste datum zou deze test na zes weken stuklopen
  const dag = new Date(Date.now() - 10 * 864e5).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' });
  await p.locator('#helder-vraag textarea').fill(`Ik wil bezwaar maken, de brief over terugbetalen is van ${dag}`);
  await p.locator('#helder-vraag textarea').press('Enter');
  // De begroeting is ook een bericht van Helder: wacht op het antwoord zelf
  const kaart = p.locator('#helder-vraag .hb-helder', { hasText: 'Bezwaar maken' }).last();
  await kaart.waitFor();
  assert.match(await kaart.innerText(), /Bezwaar maken kan tot en met/);
  await kaart.getByRole('link', { name: /Maak je brief/ }).click();
  await p.waitForURL(/\/brief-maken\/\?wat=klopt&brief=terugbetalen&datum=/);
  await p.locator('[data-bm-tekst]').waitFor();
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Bezwaar tegen/);
  await ctx.close();
});

test('elke afzender: gemeente, CJIB, energie en een weg zonder brief', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-maken/`, fouten);
  assert.equal(await p.locator('[data-ai-start]').count(), 0);
  await p.selectOption('#bm-van', 'gemeente');
  await p.check('input[name=wat][value=klopt]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(10));
  await p.fill('[name=toelichting]', 'de woz-waarde is te hoog');
  assert.match(await p.locator('.bh-datum').innerText(), /Nog 32 dagen/);
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /maak ik bezwaar[\s\S]*De woz-waarde is te hoog\./);
  await p.check('input[name=wat][value=traag]');
  assert.match(await p.locator('.bm-advies').innerText(), /formulier van de Rijksoverheid/);
  assert.equal(await p.locator('[data-bm-tekst]').count(), 0);
  await p.selectOption('#bm-van', 'cjib');
  await p.check('input[name=wat][value=klopt]');
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /officier van justitie/);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'geen horizontaal scrollen');
  // Zonder gekoppeld model is er geen AI-knop (tests draaien zonder server)
  assert.equal(await p.locator('[data-ai-start]').count(), 0);
  await ctx.close();
});

test('AI-hulp: afschermen, eerst laten zien, controleren en terugzetten', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', bypassCSP: true });
  const eigen = []; // de 429 hieronder is expres; de browser meldt die zelf in de console
  const p = await open(ctx, `${s.basis}/brief-maken/`, eigen);
  const binnen = [];
  let antwoord = [200, { tekst: 'Ik kan het bedrag van € 780 niet in één keer betalen. ⟦naam1⟧ is mijn begeleider.', ontbreekt: ['bewijs'] }];
  await p.route('**/nep-ai', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ai":true}' });
    binnen.push(r.request().postDataJSON());
    return r.fulfill({ status: antwoord[0], contentType: 'application/json', body: JSON.stringify(antwoord[1]) });
  });
  await p.evaluate(() => { document.querySelector('[data-brief-maken]').dataset.aiUrl = '/nep-ai'; });
  await p.selectOption('#bm-van', 'energie');
  await p.check('input[name=wat][value=betalen]');
  const verhaal = 'ik kan die 780 euro niet betalen in 1x. mevrouw Pietersen is mijn begeleider, bel 0612345678';
  await p.fill('[name=toelichting]', verhaal);
  await p.getByRole('button', { name: 'Laat AI dit netjes opschrijven' }).click();
  assert.deepEqual(binnen, [], 'er gaat niets weg vóór toestemming');
  const voor = await p.locator('.ai-vraag blockquote').innerText();
  assert.ok(!/Pietersen|0612345678/.test(voor), voor);
  await p.addScriptTag({ content: axeBron });
  const axe = async (naam) => { const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`), [], naam); };
  await axe('vraag om toestemming');
  await p.getByRole('button', { name: 'Ja, verstuur' }).click();
  await p.locator('.ai-klaar').waitFor();
  assert.equal(binnen.length, 1);
  assert.deepEqual(Object.keys(binnen[0]).sort(), ['doel', 'gestart_op', 'van', 'verhaal', 'website']);
  assert.ok(!/Pietersen|0612345678/.test(JSON.stringify(binnen[0])));
  assert.equal(await p.inputValue('[name=toelichting]'), 'Ik kan het bedrag van € 780 niet in één keer betalen. Pietersen is mijn begeleider.');
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /€ 780 niet in één keer betalen\. Pietersen/);
  assert.match(await p.locator('.ai-klaar').innerText(), /klopt elk woord\?[\s\S]*bewijs/);
  await axe('tekst van AI');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.getByRole('button', { name: 'Zet mijn eigen tekst terug' }).click();
  assert.equal(await p.inputValue('[name=toelichting]'), verhaal);
  // Verzonnen bedrag: de tekst wordt niet gebruikt
  antwoord = [200, { tekst: 'Ik kan het bedrag van € 990 niet in één keer betalen.', ontbreekt: [] }];
  await p.getByRole('button', { name: 'Laat AI dit netjes opschrijven' }).click();
  await p.getByRole('button', { name: 'Ja, verstuur' }).click();
  await p.getByText(/schreef iets op wat niet precies in jouw verhaal staat/).waitFor();
  assert.equal(await p.inputValue('[name=toelichting]'), verhaal);
  // Getal uit het verhaal weggelaten: de bezoeker ziet welk getal
  antwoord = [200, { tekst: 'Ik kan het bedrag niet in één keer betalen.', ontbreekt: [] }];
  await p.getByRole('button', { name: 'Laat AI dit netjes opschrijven' }).click();
  await p.getByRole('button', { name: 'Ja, verstuur' }).click();
  await p.locator('[data-ai-kwijt]').waitFor();
  assert.match(await p.locator('[data-ai-kwijt]').innerText(), /780 euro/);
  await p.getByRole('button', { name: 'Zet mijn eigen tekst terug' }).click();
  // Vond de server toch nog een nummer? Dan zeggen we dat eerlijk en blijft de eigen tekst staan
  antwoord = [400, { fout: 'persoonsgegevens' }];
  await p.getByRole('button', { name: 'Laat AI dit netjes opschrijven' }).click();
  await p.getByRole('button', { name: 'Ja, verstuur' }).click();
  await p.getByText(/stond nog een nummer of adres in je verhaal/).waitFor();
  assert.equal(await p.inputValue('[name=toelichting]'), verhaal);
  // Gratis ruimte op: duidelijke melding, de brief blijft werken
  antwoord = [429, { fout: 'op' }];
  await p.getByRole('button', { name: 'Laat AI dit netjes opschrijven' }).click();
  await p.getByRole('button', { name: 'Ja, verstuur' }).click();
  await p.getByText(/AI-hulp van vandaag is op/).waitFor();
  assert.ok(await p.locator('[data-bm-print]').isVisible());
  assert.deepEqual(eigen.filter((f) => !/status of 4(00|29)/.test(f)), [], 'geen andere fouten');
  await ctx.close();
});

test('toegankelijk (WCAG 2.1 AA), licht en donker, met een brief in beeld', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, `${s.basis}/brief-maken/`, fouten);
  await p.selectOption('#bm-van', 'toeslagen');
  await p.check('input[name=wat][value=klopt]');
  await p.check('input[name=brief][value=terugbetalen]');
  await p.fill('[name=briefdatum]', isoDagenGeleden(3));
  await p.addScriptTag({ content: axeBron });
  for (const scheme of ['light', 'dark']) {
    await zetThema(p, scheme);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    assert.deepEqual(r.violations.map((v) => `${scheme}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), []);
  }
  await ctx.close();
});

test('spreekt je verhaal zichzelf tegen, dan stelt BriefBuddy een vraag en verandert niets', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, `${s.basis}/brief-maken/?van=incasso&wat=klopt`, fouten);
  await p.fill('[name=toelichting]', 'Ik heb betaald op 4 november 2026. Ik heb het overgemaakt op 6 november 2026.');
  assert.match(await p.locator('[data-bm-letop]').innerText(), /4 november 2026 en 6 november 2026/);
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /betaald op 4 november 2026/);
  await p.fill('[name=toelichting]', 'Ik heb betaald op 4 november 2026.');
  assert.equal(await p.locator('[data-bm-letop]').count(), 0);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await ctx.close();
});
