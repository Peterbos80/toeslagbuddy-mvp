// Browsertest combinatiekorting en belasting terugvragen, plus de oude adressen.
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

test('combinatiekorting: bedrag, uitleg bij laag loon en de minstverdienende partner', async () => {
  const p = await open(await mobiel(), `${s.basis}/combinatiekorting-berekenen/`, fouten);
  const uit = p.locator('[data-iack-uit]');
  const reken = () => p.locator('[data-iack] button[type=submit]').click();
  await reken();
  assert.match(await tekst(uit), /Vul het loon van jezelf in/);
  await p.fill('#ia-inkomen', '2400');
  await reken();
  assert.match(await tekst(uit), /per maand/);
  await p.fill('#ia-inkomen', '35.000');
  await reken();
  assert.match(await tekst(uit), /ongeveer € 2\.927 over/);
  await p.fill('#ia-inkomen', '20000');
  await reken();
  assert.match(await tekst(uit), /volgens de tabel € 1\.565/);
  await p.locator('[data-iack] input[name=partner][value=ja]').check();
  await p.fill('#ia-partner', '15000');
  await reken();
  assert.match(await tekst(uit), /geen combinatiekorting.*andersom/);
  await toets(p, 'combinatiekorting');
  await p.close();
});

test('belasting terugvragen: vijf jaren, het oudste vervalt dit jaar', async () => {
  const p = await open(await mobiel(), `${s.basis}/belasting-terugvragen/`, fouten);
  assert.equal(await p.locator('main table').first().locator('tbody tr').count(), 5);
  await toets(p, 'belasting terugvragen');
  await p.close();
});

test('oude adressen komen op de juiste pagina uit', async () => {
  const ctx = await mobiel();
  for (const [van, naar] of [['/iack/', '/combinatiekorting-berekenen/'], ['/zorgtoeslag/', '/zorgtoeslag-berekenen/'], ['/studiefinanciering/', '/toeslagen-student/']]) {
    const p = await ctx.newPage();
    await p.goto(`${s.basis}${van}`);
    await p.waitForURL(`**${naar}`);
    await p.close();
  }
});
