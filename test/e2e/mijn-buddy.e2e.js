// Mijn Buddy: snapt iemand het op het eerste scherm, en gaat er nooit stil iets verloren?
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, open } from './helpers.js';

let s;
const fouten = [];
const SLEUTEL = 'toeslagbuddy-buddy-v1';
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
before(async () => (s = await start()));
after(async () => { await s.stop(); assert.deepEqual(fouten, [], 'geen JavaScript-fouten'); });
const nieuw = async (viewport = { width: 390, height: 844 }, script = null, waarde = null) => {
  const ctx = await s.browser.newContext({ viewport, reducedMotion: 'reduce', acceptDownloads: true });
  if (script) await ctx.addInitScript(script, waarde);
  const p = await open(ctx, `${s.basis}/mijn-buddy/`, fouten);
  await p.locator('.mb-moment').first().waitFor({ state: 'attached' });
  return { ctx, p };
};

test('eerste scherm: doel, eerste datum en hoe het werkt, op telefoon en laptop', async () => {
  for (const v of [{ width: 390, height: 844 }, { width: 1366, height: 768 }]) {
    const { ctx, p } = await nieuw(v);
    for (const sel of ['h1', '.mb-eerst .knop', '.mb-zo li:last-child']) {
      const b = await p.locator(sel).first().boundingBox();
      assert.ok(b.y + b.height <= v.height, `${sel} staat op het eerste scherm (${v.width})`);
    }
    assert.match(await tekst(p.locator('.mb-zo')), /Klik aan wat bij je past.*Zie jouw datums.*Zet ze in je agenda/);
    assert.ok(await p.locator('.stappenbalk').count(), 'de drie stappen van de site staan er nog, lager');
    assert.ok(await p.locator('.naar-radar').count());
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await ctx.close();
  }
});

test('opslag dicht of vol: duidelijke melding met een kopie, en alles blijft werken', async () => {
  const kapotteOpslag = (naam) => { Storage.prototype.setItem = () => { throw new DOMException('nee', naam); }; };
  for (const [naam, melding] of [['SecurityError', /Je browser bewaart niets/], ['QuotaExceededError', /bewaart niets|niet bewaard/]]) {
    const { ctx, p } = await nieuw(undefined, kapotteOpslag, naam);
    await p.locator('input[name=huurt][value=true]').check({ force: true });
    assert.match(await tekst(p.locator('[data-mb-melding]')), melding);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('[data-mb-melding] [data-mb-export]').click()]);
    assert.equal(JSON.parse(readFileSync(await dl.path(), 'utf8')).profiel.huurt, true, 'de kopie bevat wat je invulde');
    await ctx.close();
  }
});

test('kapotte gegevens: niet stil weggegooid', async () => {
  const { ctx, p } = await nieuw();
  await p.evaluate((k) => localStorage.setItem(k, '{"profiel":{"huurt":tr'), SLEUTEL);
  await p.reload();
  await p.locator('.mb-moment').first().waitFor({ state: 'attached' });
  assert.match(await tekst(p.locator('[data-mb-melding]')), /kunnen we niet lezen.*niet weg/);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator('[data-mb-kapot]').click()]);
  assert.match(readFileSync(await dl.path(), 'utf8'), /"huurt":tr/);
  await p.locator('input[name=huurt][value=true]').check({ force: true });
  await p.reload();
  assert.equal(await p.locator('input[name=huurt][value=true]').isChecked(), true, 'opnieuw invullen wordt bewaard');
  p.once('dialog', (d) => d.accept());
  await p.locator('[data-mb-kapot-weg]').click();
  assert.equal(await tekst(p.locator('[data-mb-melding]')), '');
  await ctx.close();
});

test('kopie naar een ander apparaat; een verkeerd bestand verandert niets', async () => {
  const a = await nieuw();
  await a.p.locator('input[name=wisselend][value=true]').check({ force: true });
  await a.p.locator('.mb-meer summary').click();
  const [dl] = await Promise.all([a.p.waitForEvent('download'), a.p.locator('.mb-meer [data-mb-export]').click()]);
  const inhoud = readFileSync(await dl.path());
  await a.p.locator('[data-mb-import]').setInputFiles({ name: 'iets-anders.json', mimeType: 'application/json', buffer: Buffer.from('{"kluis":1}') });
  await a.p.waitForFunction(() => /niet lezen/.test(document.querySelector('[data-mb-status]').textContent));
  assert.equal(await a.p.locator('input[name=wisselend][value=true]').isChecked(), true);
  const b = await nieuw();
  await b.p.locator('[data-mb-import]').setInputFiles({ name: 'mijn-buddy.json', mimeType: 'application/json', buffer: inhoud });
  await b.p.waitForFunction(() => /teruggezet/.test(document.querySelector('[data-mb-status]').textContent));
  assert.equal(await b.p.locator('input[name=wisselend][value=true]').isChecked(), true);
  await a.ctx.close();
  await b.ctx.close();
});

test('uit de Radar overnemen na een klik: huur, toeslagen en het aantal kinderen (RAD-21)', async () => {
  const { ctx, p } = await nieuw();
  await p.evaluate(() => localStorage.setItem('toeslagbuddy-radar-v1', JSON.stringify({ versie: 1, datum: '2026-12-20', ids: ['zorg'], gedaan: [], antwoorden: { wonen: 'huur', krijgt: ['zorgtoeslag'], speelt: [], kinderen: [3, 7] } })));
  await p.reload();
  await p.locator('[data-mb-radar]').waitFor();
  assert.equal(await p.locator('input[name=huurt][value=true]').isChecked(), false, 'niets zonder klik');
  await p.locator('[data-mb-radar]').click();
  assert.equal(await p.locator('input[name=huurt][value=true]').isChecked(), true);
  assert.equal(await p.locator('input[name=toeslag][value=true]').isChecked(), true);
  assert.equal(await p.locator('[data-kind]').count(), 2);
  assert.equal(await p.locator('[data-mb-radar]').count(), 0, 'daarna is er niets meer over te nemen');
  await ctx.close();
});

test('een datum uit een brief staat na één klik in Mijn Buddy en is daar te wissen (BRF-17)', async () => {
  const { ctx, p } = await nieuw();
  const d = new Date(Date.now() + 5 * 86400000);
  const b = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await b.locator('textarea').first().fill(`Centraal Justitieel Incassobureau\nDagtekening: ${new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}\nAanmaning. U moet € 120,00 betalen. Betaal uiterlijk ${d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}.\nMet vriendelijke groet, CJIB`);
  await b.locator('form button[type=submit]').first().click();
  await b.locator('[data-bu-buddy]').first().click();
  await b.getByText('Deze datum staat in Mijn Buddy').waitFor();
  const bewaard = await b.evaluate((k) => localStorage.getItem(k), SLEUTEL);
  assert.doesNotMatch(bewaard, /120|Geachte|Dagtekening/, 'niets uit de brief zelf');
  // Mijn Buddy stond al open in een ander tabblad en ziet de datum ook
  await p.locator('[data-eigen-weg]').first().waitFor({ state: 'attached' });
  await p.locator('[data-eigen-weg]').first().click();
  assert.equal(await p.locator('[data-eigen-weg]').count(), 0);
  assert.deepEqual(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).eigen, SLEUTEL), []);
  await ctx.close();
});
