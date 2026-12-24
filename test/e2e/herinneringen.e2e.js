// Aanmelden voor herinneringen per e-mail op /herinneringen/. De Edge
// Function wordt hier nagebootst; het echte adres gaat naar Brevo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, kiesThema } from './helpers.js';

async function metFunctie(ctx, basis, antwoord) {
  const ontvangen = [];
  await ctx.route(`${basis}/herinneringen/`, async (r) => {
    const res = await r.fetch();
    const html = (await res.text()).replace('<form class="bm-app" data-herinneringen', '<form class="bm-app" data-url="/__test/herinnering" data-herinneringen');
    await r.fulfill({ response: res, body: html });
  });
  await ctx.route(`${basis}/__test/herinnering`, async (r) => {
    ontvangen.push(JSON.parse(r.request().postData() || '{}'));
    const [status, body] = antwoord(ontvangen.length);
    await r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return ontvangen;
}

test('herinneringen: zonder Supabase een nette melding in plaats van het formulier', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await open(ctx, `${s.basis}/herinneringen/`, fouten);
    await p.getByText('Herinneringen per e-mail zijn hier nog niet beschikbaar').waitFor();
    assert.equal(await p.locator('[data-hr-velden]').isHidden(), true);
    assert.ok((await p.locator('main li').count()) >= 9, 'het jaaroverzicht staat erop');
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});

test('herinneringen: controleren, versturen, bevestiging; toegankelijk in licht en donker', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true });
    const ontvangen = await metFunctie(ctx, s.basis, (n) => (n === 1 ? [429, { fout: 'te_veel' }] : [200, { ok: true }]));
    const p = await open(ctx, `${s.basis}/herinneringen/`, fouten);
    const knop = p.getByRole('button', { name: 'Aanmelden' });

    await p.fill('#hr-email', 'geen-adres');
    await knop.click();
    await p.getByRole('alert').filter({ hasText: 'geen geldig e-mailadres' }).waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.id), 'hr-email');
    assert.equal(await p.getAttribute('#hr-email', 'aria-invalid'), 'true');

    await p.fill('#hr-email', 'jan@example.nl');
    await p.uncheck('#hr-toeslagen');
    await p.uncheck('#hr-zorg');
    await knop.click();
    await p.getByRole('alert').filter({ hasText: 'Kies minstens één onderwerp' }).waitFor();

    await p.check('#hr-zorg');
    await p.check('#hr-vastelasten');
    await knop.click();
    await p.getByRole('alert').filter({ hasText: 'net al aanmeldingen' }).waitFor({ timeout: 10000 });
    await knop.click();
    await p.getByText('Bijna klaar: kijk in je mail.').waitFor({ timeout: 10000 });
    assert.equal(await p.locator('[data-hr-velden]').isHidden(), true);
    assert.equal(ontvangen.length, 2);
    const v = ontvangen[1];
    assert.equal(v.email, 'jan@example.nl');
    assert.deepEqual(v.onderwerpen, ['zorg', 'vastelasten']);
    assert.equal(v.website, '');
    assert.ok(Number(v.gestart_op) > 0);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    // De nagebootste 429 staat als netwerkmelding in de console; dat is de bedoeling
    assert.deepEqual(fouten.filter((f) => !/status of 429/.test(f)), []);

    for (const kleur of ['light', 'dark']) {
      const k = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
      await kiesThema(k, kleur);
      await metFunctie(k, s.basis, () => [200, { ok: true }]);
      const q = await open(k, `${s.basis}/herinneringen/`, fouten);
      await q.addScriptTag({ content: axeBron });
      const r = await q.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(', ')}`));
      assert.deepEqual(r, [], kleur);
      await k.close();
    }
  } finally {
    await s.stop();
  }
});
