// Pagina's voor vaak gezochte brieven: rekenhulp incassokosten, brief met vaste afzender, telefoon en toegankelijkheid
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

let s;
const fouten = [];
before(async () => (s = await start()));
after(async () => { await s.stop(); assert.deepEqual(fouten, [], 'geen JavaScript-fouten'); });
const telefoon = () => s.browser.newContext({ viewport: { width: 390, height: 844 } });

test('incassokosten narekenen: te hoog, goed en leeg', async () => {
  const p = await open(await telefoon(), `${s.basis}/brief-incassobureau/`, fouten);
  // In een verse Firefox levert de testrobot de allereerste klik soms niet af (gemeten: ook geen mousedown). Dan klikken we opnieuw;
  // komt de klik wél aan en doet de knop niets, dan faalt de test gewoon
  const knop = p.getByRole('button', { name: 'Reken na' });
  const druk = async () => { await p.evaluate(() => { window.geklikt = false; window.addEventListener('click', () => { window.geklikt = true; }, { capture: true, once: true }); }); for (let i = 0; i < 3 && !(await p.evaluate(() => window.geklikt)); i++) await knop.click(); };
  await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready);
  const reken = async (a, b) => { await p.fill('#ic-rekening', a); await p.fill('#ic-kosten', b); await druk(); return p.locator('[data-incasso-uitkomst]').innerText(); };
  assert.match(await reken('250', '75'), /hoogstens €\s?40[\s\S]*€\s?35 te veel/);
  assert.match(await reken('250', '40,00'), /Dit bedrag mag/);
  assert.match(await reken('3500', ''), /€\s?475/);
  assert.match(await reken('', ''), /Vul het bedrag/);
  await p.context().close();
});

test('elke pagina: geen horizontaal scrollen, toegankelijk, en de brief staat klaar waar dat hoort', async () => {
  for (const [slug, brief] of [['brief-incassobureau', /./], ['brief-deurwaarder', null], ['bezwaar-woz-waarde', /bezwaar/i], ['achterstand-zorgverzekering', /regeling/i]]) {
    const p = await open(await telefoon(), `${s.basis}/${slug}/`, fouten);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390, slug);
    if (slug === 'brief-incassobureau') await p.locator('.bm-app input[name=wat]').first().check();
    if (brief) assert.match(await p.locator('[data-bm-tekst]').first().innerText(), brief, slug);
    await p.evaluate(axeBron);
    const f = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`));
    assert.deepEqual(f, [], slug);
    if (process.env.SCHERM) await p.screenshot({ path: `${process.env.SCHERM}/${slug}.png`, fullPage: true });
    await p.context().close();
  }
});
