// Uitbetaaldata, samenwonen en uit elkaar: de rekenhulp, de agenda en de telefoon
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(async () => { await s.stop(); });
const pagina = async (url, opties = {}) => {
  const fouten = [];
  const ctx = await s.browser.newContext(opties);
  return { p: await open(ctx, s.basis + url, fouten), fouten };
};
const schoon = (t) => t.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');

test('uitbetaaldata: de volgende betaling, de tabel en de agenda', async () => {
  const { p, fouten } = await pagina('/uitbetaaldatum-toeslagen/');
  await p.locator('tr.nu').waitFor();
  assert.match(schoon(await p.locator('[data-betaaldata]').innerText()), /(vandaag|morgen|over \d+ dagen), voor \w+ 20\d\d/);
  assert.match(await p.locator('[data-agenda=abonneren]').getAttribute('href'), /^webcal:\/\//);
  const ics = await p.evaluate(async () => (await fetch('/agenda/toeslagen.ics')).text());
  assert.match(ics, /BEGIN:VCALENDAR[\s\S]*Toeslag op je rekening[\s\S]*END:VCALENDAR/);
  assert.deepEqual(fouten, []);
});

test('samenwonen: toeslagpartners of niet geeft een andere uitkomst, met datum en stappen', async () => {
  const { p, fouten } = await pagina('/samenwonen-toeslagen/');
  await p.click('[data-samen] button[type=submit]');
  assert.match(schoon(await p.locator('[data-samen]').innerText()), /Vul je eigen jaarinkomen in/);
  await p.selectOption('#sa-situatie', 'contract');
  await p.fill('#sa-datum', '2027-05-17');
  await p.fill('#sa-ia', '24.000'); await p.fill('#sa-ib', '28000');
  await p.fill('#sa-ha', '650'); await p.fill('#sa-hb', '700'); await p.fill('#sa-hs', '700');
  await p.click('[data-samen] button[type=submit]');
  const uit = p.locator('[data-samen-uit]');
  let t = schoon(await uit.innerText());
  assert.match(t, /Jullie krijgen samen ongeveer € \d[\d.]* per maand minder toeslag/);
  assert.match(t, /1 juni 2027/);
  const totaal = async () => Number((await uit.locator('tbody tr').last().locator('td').last().innerText()).replace(/\D/g, ''));
  const partners = await totaal();
  await p.selectOption('#sa-situatie', 'geen');
  await p.click('[data-samen] button[type=submit]');
  t = schoon(await uit.innerText());
  assert.match(t, /geen toeslagpartners/);
  assert.ok(await totaal() > partners);
  assert.deepEqual(fouten, []);
});

test('uit elkaar: rekent andersom en past op een telefoon', async () => {
  const { p, fouten } = await pagina('/uit-elkaar-toeslagen/', { viewport: { width: 360, height: 740 } });
  await p.selectOption('#sa-situatie', 'getrouwd');
  await p.fill('#sa-ia', '26000'); await p.fill('#sa-ib', '38000');
  await p.fill('#sa-ha', '700'); await p.fill('#sa-hs', '700'); await p.fill('#sa-ka', '6');
  await p.click('[data-samen] button[type=submit]');
  const t = schoon(await p.locator('[data-samen-uit]').innerText());
  assert.match(t, /meer toeslag/);
  assert.match(t, /Kindgebonden budget/);
  assert.match(t, /Vraag de scheiding aan bij de rechtbank/);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.deepEqual(fouten, []);
});
