// 'Hielp dit je?' na een berekening, na een brief en op /beoordelingen/. De
// Edge Function wordt hier nagebootst.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

async function metFunctie(ctx, basis, antwoord = () => [200, { ok: true, status: 'zichtbaar' }]) {
  const ontvangen = [];
  await ctx.route((u) => u.origin === new URL(basis).origin && /\/$/.test(u.pathname), async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('"supabaseUrl":""', `"supabaseUrl":"${basis}/__test"`) });
  });
  await ctx.route(`${basis}/__test/functions/v1/beoordeling`, async (r) => {
    ontvangen.push(JSON.parse(r.request().postData() || '{}'));
    const [status, body] = antwoord(ontvangen.length);
    await r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return ontvangen;
}

test('beoordelen: zonder Supabase geen sterrenblok', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext();
    const p = await open(ctx, `${s.basis}/beoordelingen/`, fouten);
    assert.equal(await p.locator('.beoordeel').count(), 0);
    await p.getByText('Nog te weinig voor een eerlijk cijfer').waitFor();
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});

test('beoordelen: na een berekening, met het toetsenbord, fout herstellen en daarna niet nog eens vragen', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true, reducedMotion: 'reduce' });
    const ontvangen = await metFunctie(ctx, s.basis, (n) => (n === 1 ? [400, { fout: 'persoonsgegevens' }] : [200, { ok: true, status: 'wacht' }]));
    const p = await open(ctx, `${s.basis}/zorgtoeslag-berekenen/`, fouten);
    const reken = async (inkomen) => {
      await p.locator('form[data-calc] [name=inkomen]').fill(inkomen);
      await p.locator('form[data-calc] button[type=submit]').click();
    };
    await reken('24000');
    const b = p.locator('.beoordeel');
    await b.waitFor();
    assert.equal(await b.getByRole('button').isVisible(), false, 'eerst alleen de sterren');
    // Pijltjestoetsen kiezen een ster
    await b.getByRole('radio', { name: '1 ster, heel slecht' }).focus();
    await p.keyboard.press('ArrowRight');
    assert.equal(await b.getByRole('radio', { name: '2 sterren, slecht' }).isChecked(), true);
    await b.getByLabel(/Wat hielp/).fill('Bel me op 06 12 34 56 78');
    // Opnieuw rekenen gooit de getypte tekst niet weg
    await reken('26000');
    assert.equal(await b.getByLabel(/Wat hielp/).inputValue(), 'Bel me op 06 12 34 56 78');
    await b.getByRole('button', { name: 'Verstuur beoordeling' }).click();
    await b.getByRole('alert').filter({ hasText: 'telefoonnummer' }).waitFor();
    assert.equal(await p.evaluate(() => document.activeElement.name), 'tekst');
    await p.addScriptTag({ content: axeBron });
    for (const kleur of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: kleur });
      const r = await p.evaluate(() => window.axe.run('.beoordeel', { resultTypes: ['violations'] }));
      assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 90)}`), [], kleur);
    }
    await b.getByLabel(/Wat hielp/).fill('Ik snap het nog niet');
    await b.getByRole('button', { name: 'Verstuur beoordeling' }).click();
    await b.getByText('Je tekst lezen we eerst even zelf').waitFor();
    assert.deepEqual(Object.keys(ontvangen[1]).sort(), ['gestart_op', 'onderdeel', 'sterren', 'tekst', 'voornaam', 'website'], 'niets van de berekening gaat mee');
    assert.equal(ontvangen[1].onderdeel, 'zorgtoeslag');
    assert.equal(ontvangen[1].sterren, 2);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await p.reload();
    await reken('24000');
    await p.locator('.meer-overhouden').waitFor();
    assert.equal(await p.locator('.beoordeel').count(), 0, 'niet twee keer vragen');
    assert.deepEqual(fouten.filter((x) => !/400/.test(x)), []);
  } finally {
    await s.stop();
  }
});

test('beoordelen: ook na een brief en op de pagina zelf; niet op de Engelse rekenhulp', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true });
    const ontvangen = await metFunctie(ctx, s.basis);
    const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
    await p.locator('[data-brief-uitleggen] textarea').fill('Dienst Toeslagen\nDatum: 8 december 2026\nDefinitieve berekening zorgtoeslag 2025. U moet € 312 terugbetalen.');
    await p.locator('[data-brief-uitleggen] button[type=submit]').click();
    await p.locator('[data-beoordeel-blok="brief-uitleggen"]').waitFor();
    await p.goto(`${s.basis}/beoordelingen/`);
    await p.locator('.beoordeel label').nth(4).click();
    await p.getByRole('button', { name: 'Verstuur beoordeling' }).click();
    await p.getByText('Je score telt vanaf morgen mee.').waitFor();
    assert.equal(ontvangen.length, 1);
    assert.deepEqual([ontvangen[0].onderdeel, ontvangen[0].sterren, ontvangen[0].tekst], ['site', 5, '']);
    await p.goto(`${s.basis}/en/healthcare-allowance/`).catch(() => {});
    if (await p.locator('form[data-calc]').count()) {
      await p.locator('form[data-calc] [name=inkomen]').fill('24000');
      await p.locator('form[data-calc] button[type=submit]').click();
      await p.locator('.resultaat').first().waitFor();
      assert.equal(await p.locator('.beoordeel').count(), 0);
    }
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});

test('beheer (demo): beoordeling op de site zetten, verbergen en verwijderen; tekst nooit als HTML', async () => {
  const s = await start();
  try {
    const fouten = [];
    const ctx = await s.browser.newContext();
    const p = await open(ctx, `${s.basis}/beheer/?demo=1`, fouten);
    await p.locator('#bh-mail').fill('ik@toeslagbuddy.nl');
    await p.getByRole('button', { name: 'Stuur code' }).click();
    await p.locator('#bh-code').fill('123456');
    await p.getByRole('button', { name: 'Inloggen' }).click();
    const mfa = p.locator('[data-beheer-scherm]:not([hidden]) input[name=code]');
    await p.locator('[data-beheer-scherm="mfa-inschrijven"]:not([hidden]), [data-beheer-scherm="mfa"]:not([hidden])').waitFor();
    await mfa.fill('123456');
    await mfa.press('Enter');
    const eerste = p.locator('[data-beoordeling]').first();
    await eerste.waitFor();
    assert.equal(await eerste.getAttribute('data-status'), 'wacht');
    assert.match(await eerste.innerText(), /<img src=x/);
    assert.equal(await p.evaluate(() => window.__xss), undefined);
    await eerste.getByRole('button', { name: /Zet op de site/ }).click();
    await p.getByText('De tekst komt morgenochtend op de site.').waitFor();
    p.on('dialog', (d) => d.accept());
    const voor = await p.locator('[data-beoordeling]').count();
    await p.locator('[data-beoordeling]').first().getByRole('button', { name: /Verwijder/ }).click();
    await p.getByText('De beoordeling is verwijderd.').waitFor();
    assert.equal(await p.locator('[data-beoordeling]').count(), voor - 1);
    assert.deepEqual(fouten, []);
  } finally {
    await s.stop();
  }
});
