// Documentenkluis op /documentenkluis/: alles versleuteld in de browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { start, open, axeBron, kiesThema } from './helpers.js';

const PDF = Buffer.from('%PDF-1.4\n% ToeslagBuddy testdocument\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const WW = 'een lange zin als wachtwoord';

test('kluis: maken, toevoegen, vergrendelen, openen, downloaden, kopie, verwijderen', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    const p = await open(ctx, `${s.basis}/documentenkluis/`, fouten);
    p.on('dialog', (d) => d.accept());
    const kluis = p.locator('[data-kluis]');
    await kluis.getByRole('heading', { name: 'Maak je kluis' }).waitFor();

    await p.fill('#kl-w1', 'kort');
    await p.fill('#kl-w2', 'kort');
    await kluis.getByRole('button', { name: 'Maak mijn kluis' }).click();
    await p.getByRole('alert').filter({ hasText: 'minstens 10 tekens' }).waitFor();
    await p.fill('#kl-w1', WW);
    await p.fill('#kl-w2', WW);
    await kluis.getByRole('button', { name: 'Maak mijn kluis' }).click();
    await p.getByRole('alert').filter({ hasText: 'Vink aan' }).waitFor();
    await p.check('#kl-begrip');
    await kluis.getByRole('button', { name: 'Maak mijn kluis' }).click();
    await kluis.getByRole('heading', { name: 'Je kluis is open' }).waitFor({ timeout: 20000 });
    assert.equal(await p.evaluate(() => document.activeElement.id), 'kl-kop');

    await kluis.getByRole('button', { name: 'Versleutel en bewaar' }).click();
    await p.getByRole('alert').filter({ hasText: 'Kies eerst een bestand' }).waitFor();
    await p.setInputFiles('#kl-bestand', { name: 'definitief-2025.pdf', mimeType: 'application/pdf', buffer: PDF });
    await p.fill('#kl-titel', 'Definitieve berekening zorgtoeslag');
    await p.selectOption('#kl-cat', 'toeslagen');
    await p.fill('#kl-jaar', '2025');
    await kluis.getByRole('button', { name: 'Versleutel en bewaar' }).click();
    await p.getByRole('status').filter({ hasText: 'staat versleuteld in je kluis' }).waitFor({ timeout: 10000 });
    assert.match(await kluis.innerText(), /Bewaar tot ten minste 31 december 2030/);

    // In de opslag staat niets leesbaars
    const leesbaar = await p.evaluate(() => new Promise((ok) => {
      const r = indexedDB.open('tb-kluis');
      r.onsuccess = () => {
        const t = r.result.transaction('docs').objectStore('docs').getAll();
        t.onsuccess = () => ok(JSON.stringify(t.result.map((d) => [Array.from(d.info.data), Array.from(d.inhoud.data)])));
      };
    }));
    assert.doesNotMatch(leesbaar, /Definitieve/);
    assert.ok(!leesbaar.includes(String(Array.from(Buffer.from('%PDF')))), 'pdf staat niet onversleuteld');

    // Na herladen vergrendeld; verkeerd wachtwoord, dan goed
    await p.reload();
    await kluis.getByRole('heading', { name: 'Open je kluis' }).waitFor();
    await p.fill('#kl-w', 'verkeerd wachtwoord');
    await kluis.getByRole('button', { name: 'Openen' }).click();
    await p.getByRole('alert').filter({ hasText: 'klopt niet' }).waitFor({ timeout: 20000 });
    await p.fill('#kl-w', WW);
    await kluis.getByRole('button', { name: 'Openen' }).click();
    await kluis.getByRole('heading', { name: 'Je kluis is open' }).waitFor({ timeout: 20000 });

    const [dl] = await Promise.all([p.waitForEvent('download'), kluis.getByRole('button', { name: 'Openen Definitieve berekening zorgtoeslag' }).click()]);
    assert.equal(dl.suggestedFilename(), 'definitief-2025.pdf');
    assert.deepEqual(readFileSync(await dl.path()), PDF);

    await kluis.locator('summary', { hasText: 'Kopie maken' }).click();
    const [kopie] = await Promise.all([p.waitForEvent('download'), kluis.getByRole('button', { name: 'Maak een kopie' }).click()]);
    const k = readFileSync(await kopie.path(), 'utf8');
    assert.match(k, /"soort":"toeslagbuddy-kluis"/);
    assert.doesNotMatch(k, /Definitieve|zorgtoeslag/);

    await kluis.getByRole('button', { name: 'Verwijder Definitieve berekening zorgtoeslag' }).click();
    await p.getByRole('status').filter({ hasText: 'is verwijderd' }).waitFor();
    assert.match(await kluis.innerText(), /Nog geen documenten/);

    await kluis.getByRole('button', { name: 'Vergrendel' }).click();
    await kluis.getByRole('heading', { name: 'Open je kluis' }).waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Open je kluis', 'focus op de nieuwe kop');

    // Wachtwoord vergeten: kluis wissen, ook als hij nog in een tweede tabblad openstaat
    const tweede = await ctx.newPage();
    await tweede.goto(p.url());
    await tweede.getByRole('heading', { name: 'Open je kluis' }).waitFor();
    await p.bringToFront();
    await kluis.locator('summary', { hasText: 'Wachtwoord vergeten' }).click();
    await kluis.getByRole('button', { name: 'Wis de kluis op dit apparaat' }).click();
    await p.getByRole('status').filter({ hasText: 'De kluis is gewist' }).waitFor();
    await kluis.getByRole('heading', { name: 'Maak je kluis' }).waitFor();
    await p.reload();
    await kluis.getByRole('heading', { name: 'Maak je kluis' }).waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});

test('kluis: toegankelijk in licht en donker, open en dicht', async () => {
  const s = await start();
  try {
    const fouten = [];
    for (const kleur of ['light', 'dark']) {
      const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
      await kiesThema(ctx, kleur);
      const p = await open(ctx, `${s.basis}/documentenkluis/`, fouten);
      await p.locator('[data-kluis] h2').waitFor();
      await p.addScriptTag({ content: axeBron });
      const axe = () => p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
      assert.deepEqual(await axe(), [], `${kleur}, nieuw`);
      await p.fill('#kl-w1', WW);
      await p.fill('#kl-w2', WW);
      await p.check('#kl-begrip');
      await p.locator('[data-kl-maak] button[type=submit]').click();
      await p.getByRole('heading', { name: 'Je kluis is open' }).waitFor({ timeout: 20000 });
      assert.deepEqual(await axe(), [], `${kleur}, open`);
      await ctx.close();
    }
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});
