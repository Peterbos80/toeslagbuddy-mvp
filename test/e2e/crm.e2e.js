// Het CRM voor kantoren (/crm/): Atomic CRM met onze laag erover, als demo met verzonnen cliënten.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { axeBron, start } from './helpers.js';

let s; const fouten = [], buiten = [];
before(async () => { s = await start(); });
after(async () => { await s.stop(); assert.deepEqual(fouten, []); assert.deepEqual(buiten, [], 'het CRM praat met niemand buiten deze site'); });
const tekst = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
async function open(opties = {}) {
  const ctx = await s.browser.newContext({ viewport: { width: 1360, height: 900 }, ...opties }), p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
  p.on('request', (r) => { if (!r.url().startsWith(s.basis) && !/^(data|blob):/.test(r.url())) buiten.push(r.url()); });
  await p.goto(`${s.basis}/crm/`);
  await p.locator('#naam').waitFor();
  return { ctx, p };
}
async function inloggen(p, naam = 'test', ww = 'test') {
  await p.fill('#naam', naam); await p.fill('#wachtwoord', ww); await p.getByRole('button', { name: 'Inloggen' }).click();
}
async function axe(p, waar) {
  await p.waitForTimeout(400);
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axeBron);
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`), [], waar);
}

test('inloggen met test en test; een ander wachtwoord werkt niet, en zonder inlog zie je niets', async () => {
  const { ctx, p } = await open();
  await p.goto(`${s.basis}/crm/#/contacts`); await p.locator('#naam').waitFor();
  assert.doesNotMatch(await p.locator('body').innerText(), /Voorbeeld|Dossier/);
  await inloggen(p, 'test', 'fout');
  await p.getByRole('alert').filter({ hasText: 'Inloggen lukt niet' }).waitFor();
  await axe(p, 'inloggen');
  await inloggen(p);
  await p.getByRole('link', { name: 'Overzicht' }).click();
  await p.locator('[data-gemist]').waitFor();
  assert.ok(Number(await p.locator('[data-gemist]').getAttribute('data-gemist')) > 1000);
  const alles = await p.locator('body').innerText();
  assert.match(alles, /ToeslagBuddy CRM/); assert.match(alles, /Demo met verzonnen cliënten/);
  assert.doesNotMatch(alles, /Atomic CRM(?! \(open)|Deals|Contacts|Companies|Tasks|\bWon\b|\bat \d|\$/, 'alles is Nederlands en in euro’s');
  await axe(p, 'overzicht');
  await p.getByRole('button', { name: 'Mijn account' }).click();
  await p.getByRole('menuitem', { name: 'Uitloggen' }).click();
  await p.locator('#naam').waitFor();
  await ctx.close();
});

test('cliënt: controle, gegevens wijzigen, actie maken, notitie in het dossier, geen BSN', async () => {
  const { ctx, p } = await open(); await inloggen(p); await p.locator('[data-gemist]').waitFor();
  await p.getByRole('link', { name: /Henk Testman/ }).first().click();
  const kaart = p.locator('[data-toeslagen]'); await kaart.waitFor();
  assert.equal(await kaart.getAttribute('data-toeslagen'), 'mist');
  assert.match(await tekst(kaart), /Zorgtoeslag € 0 € \d+/);
  await axe(p, 'cliënt');
  // Krijgt nu wel alles waar die recht op heeft: dan verandert het oordeel meteen
  await kaart.getByRole('button', { name: 'Gegevens aanpassen' }).click();
  const recht = [...(await tekst(kaart)).matchAll(/toeslag € 0 € (\d+)/g)].map((m) => m[1]);
  await p.fill('#tb-voorschot_zorgtoeslag', recht[0]); await p.fill('#tb-voorschot_huurtoeslag', recht[1]);
  await kaart.getByRole('button', { name: 'Opslaan en controleren' }).click();
  await p.locator('[data-toeslagen]:not([data-toeslagen=mist])').waitFor();
  await kaart.getByRole('button', { name: 'Zet in het dossier' }).click();
  await p.getByText('Controle toeslagen 2027').first().waitFor();
  await kaart.getByRole('button', { name: /Maak een actie/ }).first().click();
  await p.getByText('Toegevoegd bij Acties.').waitFor();
  await p.getByRole('link', { name: 'Acties' }).click();
  await p.getByText('Wacht op besluit').first().waitFor();
  assert.match(await tekst(p.locator('main')), /Gevonden € [\d.]+.*Regeling van de gemeente aanvragen/);
  await axe(p, 'acties');
  // Een burgerservicenummer slaan we niet op
  await p.goBack(); await kaart.waitFor();
  await p.getByPlaceholder('Schrijf een notitie').fill('Het nummer is 123456782');
  await p.getByRole('button', { name: 'Notitie toevoegen' }).click();
  await p.getByText('Hier staat een burgerservicenummer in').waitFor();
  assert.equal(await p.locator('main').getByText('Het nummer is 123456782', { exact: true }).count() <= 1, true);
  // Vernieuwen: de demo begint opnieuw
  await p.reload(); await kaart.waitFor();
  assert.equal(await kaart.getAttribute('data-toeslagen'), 'mist');
  await ctx.close();
});

test('telefoon: inloggen, cliënt openen, controle bovenaan bij Gegevens, niets valt buiten beeld', async () => {
  const { ctx, p } = await open({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await inloggen(p); await p.locator('[data-gemist]').waitFor();
  await p.getByRole('link', { name: 'Cliënten' }).click();
  await p.getByText('Samira Voorbeeld').first().click();
  await p.getByRole('tab', { name: 'Gegevens' }).click();
  await p.locator('[data-toeslagen]').waitFor();
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await axe(p, 'telefoon');
  await ctx.close();
});

test('lijst uit Excel: inlezen, bijwerken, acties klaarzetten; een burgerservicenummer komt er niet in', async () => {
  const { ctx, p } = await open(); await inloggen(p);
  await p.getByRole('link', { name: 'Cliënten' }).first().click(); await p.getByRole('button', { name: 'Lijst uit Excel inlezen' }).waitFor();
  const kies = (f) => p.locator('input[data-lijst]').setInputFiles(f), dialoog = p.getByRole('dialog');
  await kies(new URL('../fixtures/lijst/export.xlsx', import.meta.url).pathname); await dialoog.getByRole('heading', { name: /cliënten gevonden/ }).waitFor(); await axe(p, 'lijst gevonden');
  await dialoog.getByRole('button', { name: /in het CRM/ }).click(); await dialoog.locator('[data-lijst-mist]').waitFor(); await axe(p, 'lijst ingelezen');
  await dialoog.getByRole('button', { name: 'Zet de acties klaar' }).click(); await dialoog.getByRole('status').filter({ hasText: 'klaar bij Acties' }).waitFor(); await dialoog.getByRole('button', { name: 'Klaar' }).click();
  // Met namen, een BSN-kolom en een cliënt die er al staat: die wordt bijgewerkt, niet dubbel gemaakt
  const csv = 'Clientnr;Voornaam;Achternaam;BSN;Leeftijd;Inkomen;Gemeente\nN-1;Ada;Lijstman;111222333;44;19000;Delft\nD-102;Henk;Testman;123456782;61;19200;Enschede\n';
  await kies({ name: 'lijst.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await dialoog.getByRole('heading', { name: '2 cliënten gevonden' }).waitFor(); assert.match(await tekst(dialoog), /weggelaten[^.]*BSN/i);
  await dialoog.getByRole('button', { name: /in het CRM/ }).click(); await dialoog.getByText('1 cliënt toegevoegd. 1 cliënt bijgewerkt.').waitFor(); await dialoog.getByRole('button', { name: /^(Nu niet|Klaar)$/ }).click();
  // Klikken, niet p.goto: Safari herlaadt dan de pagina, en de demo onthoudt niets
  // Eerst wachten tot de lijst echt weg is: anders telt de test de namen op het overzicht mee
  const lijstKnop = p.getByRole('button', { name: 'Lijst uit Excel inlezen' });
  await p.getByRole('link', { name: 'Overzicht' }).first().click(); await lijstKnop.waitFor({ state: 'hidden' }); await p.getByRole('link', { name: 'Cliënten' }).first().click(); await lijstKnop.waitFor(); await p.getByText('Ada Lijstman').first().waitFor(); assert.equal(await p.getByRole('link', { name: /Henk Testman/ }).count(), 1); assert.doesNotMatch(await p.locator('body').innerText(), /111222333/);
  await kies({ name: 'foto.xlsx', mimeType: 'application/zip', buffer: Buffer.from('geen excel') }); await dialoog.getByRole('heading', { name: 'Dit lukt nog niet' }).waitFor(); await ctx.close();
});
