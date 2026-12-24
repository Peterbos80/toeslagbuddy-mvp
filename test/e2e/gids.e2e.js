// Browsertests voor het begeleide gesprek met Helder: kies een doel, zie wat
// Helder nodig heeft, beantwoord één vraag tegelijk (tikken of typen), wijzig
// een antwoord en krijg het resultaat. Niets gaat naar een server.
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

const C = '#chat-paneel ';
const kies = (p, t, w = C) => p.locator(`${w}button.hg-keuze`, { hasText: t }).click();
const vraagNu = (p, t, w = C) => p.locator(`${w}.hg-vraag`, { hasText: t }).last().waitFor();
const telefoon = { viewport: { width: 390, height: 780 }, reducedMotion: 'reduce', bypassCSP: true, hasTouch: true, isMobile: true };
const axe = async (p, naam) => {
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: axeBron });
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), [], naam);
};

test('gids: van keuze tot uitkomst op de telefoon, met een lijst van wat nodig is', async () => {
  const ctx = await s.browser.newContext(telefoon);
  const p = await open(ctx, s.basis + '/huurtoeslag-berekenen/', fouten);
  const posts = [];
  p.on('request', (r) => { if (r.method() !== 'GET') posts.push(r.url()); });
  await p.locator('.chat-knop').click();
  await p.locator(`${C}[data-hg-doel=recht]`).click();
  await vraagNu(p, 'alleen of samen');
  const lijst = p.locator(`${C}.hg-nodig`);
  assert.match(await tekst(lijst), /Dit heb ik van je nodig 0 van 5 Stop.*Alleen of samen Kinderen Inkomen Huur of koop Spaargeld/);
  await axe(p, 'eerste vraag');
  await kies(p, 'Zonder partner');
  await vraagNu(p, 'kinderen');
  await kies(p, 'Geen kinderen');
  await vraagNu(p, 'bruto inkomen');
  assert.match(await tekst(lijst), /2 van 5/);
  // Leeg en 'weet ik niet' lopen niet vast
  await p.locator(`${C}.hg-verder`).click();
  assert.match(await tekst(p.locator(`${C}.hg-fout`)), /Vul eerst iets in/);
  await p.locator(`${C}.hg-weetniet`).click();
  assert.match(await tekst(p.locator(`${C}.hg-fout`)), /loonstrook/);
  await p.locator(`${C}.hg-form input[type=text]`).fill('24000');
  await axe(p, 'bedrag');
  await p.locator(`${C}.hg-verder`).click();
  await vraagNu(p, 'Huur je');
  assert.match(await tekst(lijst), /€ 24\.000 per jaar/, 'een jaarbedrag bij "per maand" wordt herkend');
  assert.match(await tekst(lijst), /Tot nu toe: ongeveer € \d+ per maand/);
  await kies(p, 'Ja, ik huur');
  await vraagNu(p, 'kale huur');
  // De vraag staat onder de lijst, niet erachter
  const [l, v] = [await lijst.boundingBox(), await p.locator(`${C}.hg-vraag`).last().boundingBox()];
  assert.ok(v.y >= l.y + l.height - 1, 'vraag zichtbaar onder de lijst');
  await p.locator(`${C}.hg-form input[type=text]`).fill('750');
  await p.locator(`${C}.hg-verder`).click();
  await kies(p, '21 jaar');
  await kies(p, 'Hoogstens');
  const uit = p.locator(`${C}.hg-resultaat`).last();
  await uit.waitFor();
  const t = await tekst(uit);
  assert.match(t, /Je krijgt waarschijnlijk ongeveer € \d+ per maand/);
  assert.match(t, /Zorgtoeslag € \d+/);
  assert.match(t, /Huurtoeslag € \d+/);
  assert.ok(await uit.locator('a[href="/toeslagen-aanvragen/"]').count(), 'volgende stap: aanvragen');
  assert.equal(await lijst.isHidden(), true);
  await axe(p, 'resultaat');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'niet breder dan het scherm');
  // Iets wijzigen: alleen die vraag opnieuw, daarna een nieuwe uitkomst
  const oud = await tekst(uit.locator('.hg-groot'));
  await uit.locator('summary').click();
  await uit.locator('[data-hg-wijzig=huur]').click();
  await vraagNu(p, 'kale huur');
  await p.locator(`${C}[data-hg-snel="500"]`).click();
  await p.waitForFunction(() => document.querySelectorAll('#chat-paneel .hg-resultaat').length === 2);
  assert.notEqual(await tekst(p.locator(`${C}.hg-resultaat`).last().locator('.hg-groot')), oud);
  assert.deepEqual(posts, [], 'niets verstuurd');
  await ctx.close();
});

test('gids: typen kan ook, meer antwoorden tegelijk, en een vraag tussendoor', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  const W = '#helder-vraag ';
  const typ = async (t) => { await p.locator(`${W}textarea`).fill(t); await p.locator(`${W}textarea`).press('Enter'); };
  await typ('Waar heb ik recht op?');
  await vraagNu(p, 'alleen of samen', W);
  await typ('Wat is een toeslagpartner?');
  await p.waitForFunction(() => document.querySelectorAll('#helder-vraag .hg-vraag').length === 2);
  assert.match(await tekst(p.locator(`${W}.hb-gesprek`)), /toeslagpartner.*Woon je alleen of samen met een partner\?.*$/i, 'antwoord, en daarna dezelfde vraag weer');
  await typ('ik woon alleen, verdien 2000 per maand en betaal 750 huur');
  await vraagNu(p, 'kinderen', W);
  assert.match(await tekst(p.locator(`${W}.hg-nodig`)), /Zonder partner.*€ 2\.000 per maand.*€ 750 per maand/);
  await typ('nee');
  await vraagNu(p, 'Hoe oud', W);
  await typ('mijn bsn is 111222333');
  await p.locator(`${W}.hb-helder`, { hasText: 'typ nooit je BSN' }).waitFor();
  await p.locator(`${W}.hg-stop`).click();
  assert.equal(await p.locator(`${W}.hg-nodig`).isHidden(), true);
  await ctx.close();
});

test('gids: een zin over je situatie start het juiste gesprek', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  const p = await open(ctx, s.basis + '/vraag/', fouten);
  const W = '#helder-vraag ';
  const typ = async (t) => { await p.locator(`${W}textarea`).fill(t); await p.locator(`${W}textarea`).press('Enter'); };
  await typ('Ik kan mijn huur niet betalen');
  await vraagNu(p, 'Welke brief kreeg je', W);
  await kies(p, 'Een aanmaning', W);
  await p.locator(`${W}.hg-resultaat`).waitFor();
  assert.match(await tekst(p.locator(`${W}.hg-resultaat`)), /haast.*betalingsregeling.*0800 8115/);
  // Door naar hulp van de gemeente, met een postcode
  await p.locator(`${W}.hg-resultaat [data-hg-doel=gemeente]`).first().click();
  await vraagNu(p, 'postcode of gemeente', W);
  await p.locator(`${W}.hg-form input`).fill('3511 AB');
  await p.locator(`${W}.hg-verder`).click();
  await p.locator(`${W}.hg-resultaat`, { hasText: 'Hulp van de gemeente Utrecht' }).waitFor();
  // Een zelfgekozen brief met datum geeft een termijn
  await p.locator(`${W}.hg-resultaat`).last().locator('[data-hg-doel=brief]').click();
  await kies(p, 'Dienst Toeslagen', W);
  await kies(p, 'Definitieve berekening', W);
  const dag = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  await p.locator(`${W}.hg-form input[type=date]`).fill(dag);
  await p.locator(`${W}.hg-verder`).click();
  await p.locator(`${W}.hg-resultaat`, { hasText: 'Bezwaar maken kan' }).waitFor();
  assert.match(await tekst(p.locator(`${W}.hg-resultaat`).last()), /nog 3[45] dagen/);
  await axe(p, 'licht');
  await ctx.close();
});

test('gids: ballonnetje met een tip, één keer per bezoek; link met een doel; donker', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', bypassCSP: true });
  await kiesThema(ctx, 'dark');
  const p = await open(ctx, s.basis + '/hoger-inkomen-toeslag/', fouten);
  await p.locator('.chat-tip').waitFor({ timeout: 15000 });
  await axe(p, 'tip, donker');
  await p.locator('.chat-tip-tekst').click();
  await vraagNu(p, 'Wat gaat er veranderen');
  assert.equal(await p.locator('.chat-tip').count(), 0);
  await kies(p, 'Ik ga samenwonen');
  await vraagNu(p, 'jij zelf bruto');
  await axe(p, 'gesprek, donker');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-helder-tip')), '1');
  const p2 = await open(ctx, s.basis + '/vraag/#helder-lager', fouten);
  await vraagNu(p2, 'Welke rekening wil je verlagen', '#helder-vraag ');
  await kies(p2, 'Energie', '#helder-vraag ');
  await kies(p2, 'Variabel', '#helder-vraag ');
  await p2.locator('#helder-vraag .hg-resultaat a[href="/energie-besparen/#vergelijk"]').waitFor();
  await ctx.close();
});
