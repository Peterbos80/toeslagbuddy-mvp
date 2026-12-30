// BriefBuddy leest een foto van een brief in de browser zelf. De brieven zijn verzonnen; de
// foto's hebben schaduw, ruis en een schuine hoek zoals bij een foto met de telefoon.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './helpers.js';

const FOTO = (n) => new URL(`../fixtures/brieffotos/foto-${n}.jpg`, import.meta.url).pathname;
let s;
const fouten = [];
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

test('foto op de telefoon: brief gelezen, uitgelegd en niets verstuurd', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const naar = [];
  ctx.on('request', (r) => naar.push([r.method(), r.url()]));
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  const knop = await p.locator('.bu-camera').boundingBox();
  assert.ok(knop && knop.y + knop.height <= 700, `de cameraknop staat in het eerste scherm (${knop?.y})`);
  assert.ok(!naar.some(([, u]) => /\/lezer\//.test(u)), 'de leeshulp laadt pas bij een foto');
  await p.setInputFiles('.bu-camera input', FOTO('cjib-gewoon'));
  await p.locator('.bu-uitkomst h2').waitFor({ timeout: 60000 });
  const uit = await p.locator('.bu-uitkomst').innerText();
  assert.match(uit, /Aanmaning van het CJIB/);
  assert.match(uit, /14 december 2026/);
  assert.match(uit, /€\s165/);
  assert.match(uit, /11 januari 2027/);
  assert.match(await p.locator('[data-van-foto]').innerText(), /Vergelijk de datum en de bedragen/);
  assert.match(await p.inputValue('#bu-tekst'), /Eerste aanmaning/);
  assert.ok(naar.every(([m, u]) => m === 'GET' && (u.startsWith(s.basis) || /^(blob|data):/.test(u) || u === 'https://gc.zgo.at/count.js')), JSON.stringify(naar));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  // Zelf de tekst aanpassen: dan is het niet meer 'van je foto'
  await p.locator('#bu-tekst').press('End');
  await p.locator('#bu-tekst').pressSequentially(' ');
  await p.getByRole('button', { name: 'Leg mijn brief uit' }).click();
  assert.equal(await p.locator('[data-van-foto]').count(), 0);
  await ctx.close();
});

test('onscherpe foto: we nemen niets over en zeggen hoe het beter kan', async () => {
  const ctx = await s.browser.newContext();
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.setInputFiles('[data-bu-foto] input[multiple]', FOTO('cjib-slecht'));
  await p.locator('[data-bu-foto-melding]', { hasText: 'niet goed te lezen' }).waitFor({ timeout: 60000 });
  assert.equal(await p.inputValue('#bu-tekst'), '');
  assert.equal(await p.locator('.bu-uitkomst').count(), 0);
  // Twee bladzijden waarvan één onscherp: de goede telt, de andere melden we
  await p.setInputFiles('[data-bu-foto] input[multiple]', [FOTO('gemeente-gewoon'), FOTO('cjib-slecht')]);
  await p.locator('.bu-uitkomst h2').waitFor({ timeout: 60000 });
  assert.match(await p.locator('.bu-uitkomst').innerText(), /€\s612,40/);
  assert.match(await p.locator('[data-bu-foto-melding]').innerText(), /Bladzijde 2 was niet goed/);
  await ctx.close();
});

test('pdf: gewone brief zonder fotolezer, scan met fotolezer, en niets verstuurd', async () => {
  const PDF = (n) => new URL(`../fixtures/briefpdf/${n}.pdf`, import.meta.url).pathname;
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 } }), naar = [];
  ctx.on('request', (r) => naar.push([r.method(), r.url()]));
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await p.setInputFiles('[data-bu-foto] input[multiple]', PDF('incasso'));
  await p.locator('.bu-uitkomst h2').waitFor({ timeout: 60000 });
  const uit = await p.locator('.bu-uitkomst').innerText();
  assert.match(uit, /412,75/);
  assert.match(uit, /11 januari 2027/);
  assert.equal(await p.locator('[data-van-foto]').count(), 0, 'de tekst komt letterlijk uit de pdf: niets te vergelijken');
  assert.ok(!naar.some(([, u]) => /tesseract|traineddata/.test(u)), 'de fotolezer is voor een gewone pdf niet nodig');
  await p.setInputFiles('[data-bu-foto] input[multiple]', PDF('scan'));
  await p.locator('[data-van-foto]').waitFor({ timeout: 90000 });
  assert.match(await p.inputValue('#bu-tekst'), /[Gg]emeente/);
  await p.setInputFiles('[data-bu-foto] input[multiple]', { name: 'kapot.pdf', mimeType: 'application/pdf', buffer: Buffer.from('geen pdf') });
  await p.locator('[data-bu-foto-melding]', { hasText: 'lukt niet' }).waitFor({ timeout: 30000 });
  assert.ok(naar.every(([m, u]) => m === 'GET' && (u.startsWith(s.basis) || /^(blob|data):/.test(u) || u === 'https://gc.zgo.at/count.js')), JSON.stringify(naar));
  await ctx.close();
});
