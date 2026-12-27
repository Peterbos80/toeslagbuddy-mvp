// Browsertest ToeslagenRadar: zes vragen, uitslag, gemeente, bewaren en
// terugkomen, wissen, antwoorden meenemen vanaf de rekenhulp en Helder.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, zetThema } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
const mobiel = () => s.browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce', bypassCSP: true });
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

const kies = (p, naam, waarde) => p.locator(`[data-stap]:not([hidden]) input[name=${naam}][value="${waarde}"]`).check();
const verder = (p) => p.click('[data-verder]');
async function toets(p, naam) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${naam}: niet breder dan het scherm`);
  await p.addScriptTag({ content: axeBron });
  for (const kleur of ['licht', 'donker']) {
    await zetThema(p, kleur);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
    assert.deepEqual(r.violations.map((v) => `${naam} ${kleur}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), []);
  }
  await zetThema(p, 'licht');
}
async function vulGezin(p) {
  await kies(p, 'partner', 'nee'); await p.fill('#rd-leeftijd', '34'); await verder(p);
  await kies(p, 'wonen', 'huur'); await p.fill('#rd-huur', '680'); await verder(p);
  await kies(p, 'aantal', '2'); await p.fill('#rd-k1', '4'); await p.fill('#rd-k2', '9'); await kies(p, 'opvang', 'nee'); await verder(p);
  await p.fill('#rd-inkomen', '26000'); await kies(p, 'spaargeld', 'laag'); await verder(p);
  await kies(p, 'speelt', 'lang'); await kies(p, 'speelt', 'energie'); await verder(p);
  await kies(p, 'krijgt', 'zorgtoeslag');
}

test('zes vragen geven één lijst met bedrag, zekerheid en volgende stap', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-voortgang]:not([hidden])');
  await toets(p, 'vraag 1');
  await vulGezin(p);
  await toets(p, 'vraag 6');
  await p.fill('#rd-plaats', 'Utrecht');
  await verder(p);
  const uit = p.locator('.rd-uitslag');
  await uit.waitFor();
  const t = await tekst(uit);
  assert.match(t, /Je laat misschien € ?[\d.]+ per maand liggen/);
  assert.match(t, /Kindgebonden budget/);
  assert.match(t, /krijg je al/);
  assert.match(t, /gemeente Utrecht/);
  assert.ok(await p.locator('.rd-eerst').count() <= 3);
  assert.ok(await p.locator('.rd-rij a[href*="lokaleregelgeving.overheid.nl/CVDR"]').count() > 0, 'regels van Utrecht');
  await p.locator('.rd-rij summary').first().click();
  await toets(p, 'uitslag');
  await p.close();
});

test('bewaren gebeurt alleen na een klik; terugkomen, afvinken en wissen werken', async () => {
  const ctx = await mobiel();
  let p = await open(ctx, `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-voortgang]:not([hidden])');
  await vulGezin(p);
  await verder(p);
  await p.locator('.rd-uitslag').waitFor();
  const opgeslagen = () => p.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1'));
  assert.equal(await opgeslagen(), null, 'niets bewaard zonder klik');
  await p.locator('.rd-klaar input').first().check();
  await p.getByRole('button', { name: 'Bewaar op dit apparaat' }).click();
  assert.match(await opgeslagen(), /"inkomen":26000/);
  assert.doesNotMatch(await opgeslagen(), /naam|bsn/i);
  await p.goto(`${s.basis}/mijn-buddy/`);
  assert.match(await tekst(p.locator('.naar-radar')), /Je lijst van de ToeslagenRadar Nog \d+ dingen/);
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.locator('.rd-uitslag').waitFor();
  assert.match(await tekst(p.locator('.rd-uitslag')), /Welkom terug/i);
  assert.equal(await p.locator('.rd-klaar input').first().isChecked() || await p.locator('.rd-klaar input:checked').count() === 1, true);
  await p.getByRole('button', { name: 'Wis mijn lijst' }).click();
  assert.equal(await opgeslagen(), null);
  await p.close();
});

test('vragen overslaan mag: geen bedrag, wel een uitslag', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-voortgang]:not([hidden])');
  for (let i = 0; i < 6; i++) await verder(p);
  const t = await tekst(p.locator('.rd-uitslag'));
  assert.doesNotMatch(t, /NaN|undefined|null|€ 0/);
  await p.close();
});

test('de gewone check geeft je antwoorden door aan de Radar, alleen na een klik', async () => {
  const p = await open(await mobiel(), `${s.basis}/zorgtoeslag-berekenen/`, fouten);
  await p.fill('form[data-calc] [name=inkomen]', '24000');
  await p.click('form[data-calc] button[type=submit]');
  const knop = p.locator('[data-naar-radar]');
  await knop.waitFor();
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-radar-mee')), null);
  await knop.click();
  await p.waitForURL('**/toeslagenradar/');
  await p.waitForSelector('[data-voortgang]:not([hidden])');
  assert.equal(await p.inputValue('#rd-inkomen'), '24000');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-radar-mee')), null, 'na het lezen gewist');
  await p.close();
});

test('zonder JavaScript staan de vragen en uitleg er gewoon', async () => {
  const ctx = await s.browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${s.basis}/toeslagenradar/`);
  assert.match(await tekst(p.locator('main')), /Hoe zeker is de uitslag/);
  assert.ok(await p.locator('noscript').count() > 0 || await p.locator('main a[href="/alle-regelingen/"]').count() > 0);
  await p.close();
});
