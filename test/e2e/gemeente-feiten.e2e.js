// Browsertest individuele inkomenstoeslag: zoeken op postcode, gemeentepagina, Radar met bedrag.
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
async function toets(p, naam) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${naam}: niet breder dan het scherm`);
  await p.addScriptTag({ content: axeBron });
  for (const kleur of ['licht', 'donker']) {
    await zetThema(p, kleur);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
    assert.deepEqual(r.violations.map((v) => `${naam} ${kleur}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), []);
  }
}

test('overzicht: postcode geeft het bedrag, de grens en de juiste gemeentepagina', async () => {
  const p = await open(await mobiel(), `${s.basis}/individuele-inkomenstoeslag/`, fouten);
  const uit = p.locator('[data-iit-uit]');
  const zoek = () => p.locator('[data-iit] button[type=submit]').click();
  await zoek();
  assert.match(await tekst(uit), /Vul je postcode of gemeente in/);
  await p.fill('#iit-plaats', '3011 AA');
  await zoek();
  await uit.locator('[data-kop]').waitFor();
  assert.match(await tekst(uit), /In Rotterdam krijg je € 200 per jaar/);
  assert.match(await tekst(uit), /netto per maand/);
  await p.selectOption('#iit-wie', 'samenkind');
  await zoek();
  await p.waitForFunction(() => /450/.test(document.querySelector('[data-iit-uit]').innerText));
  await p.fill('#iit-plaats', 'Amsterdam');
  await zoek();
  await p.waitForFunction(() => /niet duidelijk/.test(document.querySelector('[data-iit-uit]').innerText));
  assert.ok((await p.locator('.gem-tabel tbody tr').count()) > 150);
  await toets(p, 'overzicht');
  await p.close();
});

test('gemeentepagina: bedrag, grens en door naar de Radar met de gemeente ingevuld', async () => {
  const p = await open(await mobiel(), `${s.basis}/gemeente/rotterdam/`, fouten);
  assert.match(await tekst(p.locator('main')), /Alleenstaand € 200/);
  await toets(p, 'gemeentepagina');
  await p.locator('main a.knop[href^="/toeslagenradar/"]').first().click();
  await p.waitForURL('**/toeslagenradar/**');
  assert.equal(await p.locator('[name=plaats]').inputValue(), 'Rotterdam');
  await p.close();
});
