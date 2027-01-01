// Het dossier in het CRM: budget, schulden, termijnen, brieven, gemeente, verantwoording en stukken.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { axeBron, start } from './helpers.js';

let s; const fouten = [], buiten = [];
before(async () => { s = await start(); });
after(async () => { await s.stop(); assert.deepEqual(fouten, []); assert.deepEqual(buiten, [], 'niets gaat naar buiten: geen brief, geen bankafschrift'); });
const tekst = async (l) => (await l.innerText()).replace(/\s+/g, ' ');
async function open(pad, opties = {}) {
  const ctx = await s.browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true, ...opties }), p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
  p.on('request', (r) => { if (!r.url().startsWith(s.basis) && !/^(data|blob):/.test(r.url())) buiten.push(r.url()); });
  await p.goto(`${s.basis}/crm/#${pad}`); await p.locator('#naam').waitFor();
  await p.fill('#naam', 'test'); await p.fill('#wachtwoord', 'test'); await p.getByRole('button', { name: 'Inloggen' }).click();
  await p.locator('[data-dossier],[data-aandacht]').first().waitFor();
  return { ctx, p, d: p.locator('[data-dossier]') };
}
async function axe(p, waar) {
  await p.waitForTimeout(400);
  // Een melding die net vervaagt, heeft heel even te weinig contrast: eerst laten verdwijnen
  await p.waitForFunction(() => !document.querySelector('[data-sonner-toast][data-removed="true"]') && document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 5000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axeBron);
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`), [], waar);
}
const tab = (d, naam) => d.getByRole('tab', { name: naam }).click();

test('overzicht: wat vraagt aandacht, en één klik verder sta je op de juiste plek', async () => {
  const { ctx, p } = await open('/'); const a = p.locator('[data-aandacht]');
  assert.match(await tekst(a), /Tekort van € \d+.* per maand/);
  await a.getByRole('link', { name: /Boedelbeschrijving/ }).first().click();
  await p.locator('[data-termijnen]').waitFor();
  assert.equal(await p.locator('[data-dossier]').getByRole('tab', { name: /Termijnen/ }).getAttribute('aria-selected'), 'true');
  await ctx.close();
});

test('geld en schulden: toevoegen, overnemen, status wijzigen en meteen een brief', async () => {
  const { ctx, p, d } = await open('/contacts/0/show');
  const over = async () => Number(await d.locator('[data-budget]').getAttribute('data-budget')), voor = await over();
  await axe(p, 'geld');
  await d.getByLabel('Post', { exact: true }).selectOption('kinderbijslag'); await d.getByLabel('Bedrag', { exact: true }).fill('300,50'); await d.getByLabel('Hoe vaak').selectOption('kwartaal');
  await d.getByRole('button', { name: 'Voeg toe' }).click(); await p.getByText('Kinderbijslag toegevoegd.').waitFor();
  assert.ok(Math.abs((await over()) - voor - 100.17) < 0.02, 'per kwartaal wordt per maand');
  await d.getByRole('button', { name: 'Kinderbijslag weghalen' }).click(); await p.getByText('Kinderbijslag weggehaald.').waitFor();
  assert.equal(await over(), voor);
  await tab(d, 'Schulden'); await axe(p, 'schulden');
  const schuld = async () => Number(await d.locator('[data-schuld]').getAttribute('data-schuld')), was = await schuld();
  await d.getByLabel('Schuldeiser').fill('Telefoonwinkel Voorbeeld'); await d.getByLabel('Bedrag (mag leeg)').fill('1.250'); await d.getByRole('button', { name: 'Voeg schuld toe' }).click();
  await p.getByText('Telefoonwinkel Voorbeeld toegevoegd.').waitFor(); assert.equal(await schuld(), was + 1250);
  await d.getByLabel('Status van Telefoonwinkel Voorbeeld').selectOption('betaald'); await p.waitForFunction((w) => Number(document.querySelector('[data-schuld]').dataset.schuld) === w, was);
  await d.getByRole('button', { name: 'Maak een brief aan Energiebedrijf Voorbeeld' }).click();
  await d.getByLabel('Bedrag per maand').fill('50'); await d.getByRole('button', { name: 'Maak de brief' }).click();
  const brief = await d.locator('[data-stuk] textarea').inputValue();
  assert.match(brief, /Energiebedrijf Voorbeeld/); assert.match(brief, /€ 1\.285,40/); assert.match(brief, /€ 50/); assert.match(brief, /bewindvoerder van Samira Voorbeeld/);
  const [bestand] = await Promise.all([p.waitForEvent('download'), d.getByRole('button', { name: 'Download voor Word' }).click()]);
  assert.match(bestand.suggestedFilename(), /^brief-regeling-D-101\.doc$/);
  await axe(p, 'brief maken');
  await ctx.close();
});

test('termijnen: afvinken, bij taken zetten, datum aanpassen en de grens van € 2.000', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=termijnen'); await axe(p, 'termijnen');
  const boedel = d.locator('[data-termijn=boedel]');
  await boedel.getByRole('button', { name: /Zet bij taken/ }).click(); await p.getByText('Toegevoegd aan je taken.').waitFor();
  await boedel.getByRole('checkbox').click(); await p.getByText('Afgevinkt.').waitFor();
  assert.match(await tekst(d.locator('[data-termijn=boedel]')), /Klaar/);
  await d.getByLabel('Bedrag voor dit doel, dit jaar').fill('1.900'); assert.match(await tekst(d), /geen toestemming nodig/);
  await d.getByLabel('Bedrag voor dit doel, dit jaar').fill('2.400'); assert.match(await tekst(d), /machtiging van de kantonrechter nodig/);
  await d.getByLabel(/Kan de cliënt dit zelf beslissen/).selectOption('ja'); assert.match(await tekst(d), /toestemming van de cliënt nodig/);
  await d.getByRole('button', { name: 'Aanpassen' }).click(); await d.getByLabel('Soort hulp').selectOption('schuldhulp'); await d.getByRole('button', { name: 'Opslaan', exact: true }).click();
  await d.getByText('gelden geen vaste termijnen').waitFor();
  await ctx.close();
});

test('brieven: een ontvangen brief lezen geeft de soort, de termijn en een taak', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=post');
  // Een brief van tien dagen oud: met een vaste datum loopt deze test vast bij de jaarwisseling
  const dag = (n) => { const x = new Date(Date.now() + n * 864e5), d = (o) => x.toLocaleDateString('nl-NL', { timeZone: 'Europe/Amsterdam', ...o }); return { lang: d({ day: 'numeric', month: 'long', year: 'numeric' }), iso: x.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }) }; };
  const brief = dag(-10), uiterlijk = [32, 33, 34].map((n) => dag(n).lang); // zes weken, en na een weekend de maandag
  await d.getByLabel('Plak de tekst van de brief').fill(`Centraal Justitieel Incassobureau\nLeeuwarden, ${brief.lang}\nVerkeersboete. U heeft een beschikking ontvangen voor een verkeersovertreding. Het bedrag is € 149. CJIB-nummer 1234 5678 9012 3456. Bent u het niet eens met de boete, dan kunt u binnen zes weken beroep instellen bij de officier van justitie.`);
  await d.getByRole('button', { name: 'Lees de brief' }).click();
  const uit = d.locator('[data-lees]'); await uit.getByRole('button', { name: 'Zet bij taken' }).waitFor();
  assert.match(await tekst(uit), new RegExp(uiterlijk.join('|')));
  await uit.getByRole('button', { name: 'Zet bij taken' }).click(); await p.getByText('Toegevoegd aan je taken.').waitFor();
  await axe(p, 'brief gelezen');
  await uit.getByRole('button', { name: 'Schrijf terug' }).click();
  assert.equal(await d.getByLabel('Datum van het besluit').inputValue(), brief.iso);
  await ctx.close();
});

test('gemeente: de regelingen van de woonplaats, en een actie erbij', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=gemeente');
  await d.locator('[data-gemeente=Utrecht]').waitFor(); await axe(p, 'gemeente');
  await d.getByRole('button', { name: 'Maak een actie: Bijzondere bijstand' }).click(); await p.getByText('Toegevoegd bij Acties.').waitFor();
  await d.getByText('Staat bij je acties.').first().waitFor();
  await d.getByLabel('Naam van de gemeente').fill('Enschede'); await d.locator('[data-gemeente=Enschede]').waitFor();
  await ctx.close();
});

const MT = (jaar) => [':20:STAT', ':25:NL00TEST0000000001', ':28C:1', `:60F:C${jaar % 100}0101EUR1000,00`,
  `:61:${jaar % 100}01050105C1480,00NTRFNONREF`, ':86:UWV uitkering januari', `:61:${jaar % 100}01060106D640,00NTRFNONREF`, ':86:Woonstichting Voorbeeld huur januari',
  `:61:${jaar % 100}01070107D25,00NTRFNONREF`, ':86:Kapper Kortknip', `:61:${jaar % 100}02070207D30,00NTRFNONREF`, ':86:Kapper Kortknip', `:62F:C${jaar % 100}0228EUR1785,00`, '-'].join('\r\n');
test('verantwoording: bankbestand inlezen, één post kiezen, saldo klopt, stuk voor de rechtbank', async () => {
  const jaar = new Date().getFullYear() - 1, { ctx, p, d } = await open('/contacts/0/show?d=verantwoording');
  await d.locator('input[type=file]').setInputFiles({ name: 'bank.940', mimeType: 'text/plain', buffer: Buffer.from(MT(jaar)) });
  await d.locator('[data-afschrift="4"]').waitFor(); assert.match(await tekst(d), /Het saldo klopt: begin € 1\.000, eind € 1\.785/);
  await axe(p, 'verantwoording');
  assert.equal(await d.locator('[data-open]').getAttribute('data-open'), '1', 'twee keer dezelfde kapper is één keuze');
  assert.equal(await d.getByRole('button', { name: /Zet de totalen/ }).isDisabled(), true);
  await d.getByLabel(/Post voor/).selectOption('verzorging'); await d.getByText('Alles heeft een post.').waitFor();
  await d.getByRole('button', { name: /Zet de totalen/ }).click(); await p.getByText(`De totalen van ${jaar} staan in het dossier.`).waitFor();
  await tab(d, 'Stukken'); await d.getByLabel('Welk stuk heb je nodig').selectOption('verantwoording'); await d.getByLabel('Jaar', { exact: true }).fill(String(jaar));
  await d.getByRole('button', { name: 'Maak het stuk' }).click();
  const stuk = await d.locator('[data-stuk] textarea').inputValue();
  assert.match(stuk, /Uitkering: € 1\.480/); assert.match(stuk, /Persoonlijke verzorging: € 55/); assert.doesNotMatch(stuk, /Kortknip/, 'losse betalingen bewaren we niet');
  // Een foto of ander bestand: een duidelijke melding
  await tab(d, 'Verantwoording'); await d.locator('input[type=file]').setInputFiles({ name: 'foto.txt', mimeType: 'text/plain', buffer: Buffer.from('geen bank') });
  await d.getByText('Niet gelezen: foto.txt').waitFor();
  await ctx.close();
});

test('stukken: overzicht voor de cliënt in gewone taal, met het adres van het kantoor één keer ingevuld', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=stukken');
  await d.getByRole('button', { name: 'Aanpassen' }).click(); await d.getByLabel('Naam van het kantoor').fill('Kantoor Voorbeeld'); await d.getByLabel('Postcode en plaats').fill('1234 AB Utrecht');
  await d.getByRole('button', { name: 'Opslaan', exact: true }).click(); await d.getByText('Kantoor Voorbeeld, 1234 AB Utrecht').waitFor();
  await d.getByRole('button', { name: 'Maak het stuk' }).click();
  const t = await d.locator('[data-stuk] textarea').inputValue();
  assert.match(t, /^Beste Samira,/); assert.match(t, /Je krijgt € 90 per week/); assert.doesNotMatch(t, /undefined|NaN|null/);
  await axe(p, 'stukken');
  await tab(d, 'Brieven'); await d.getByLabel('Aan wie').fill('Bank Voorbeeld'); await d.getByRole('button', { name: 'Maak de brief' }).click();
  assert.match(await d.locator('[data-stuk] textarea').inputValue(), /^Kantoor Voorbeeld/);
  // Een verzoek aan de rechter, met een bedrag zoals je het typt
  await tab(d, 'Stukken'); await d.getByLabel('Welk stuk heb je nodig').selectOption('machtiging'); await d.getByLabel('Waarvoor is het').fill('een scootmobiel'); await d.getByLabel('Bedrag', { exact: true }).fill('3.450,00');
  await d.getByRole('button', { name: 'Maak het stuk' }).click(); assert.match(await d.locator('[data-stuk] textarea').inputValue(), /een scootmobiel[\s\S]*€ 3\.450\n/);
  await ctx.close();
});

test('startlijst zet de eerste stappen bij de taken, en een klacht komt in het register', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=termijnen');
  await d.getByRole('button', { name: 'Zet de startlijst klaar' }).click(); await p.getByText(/^1\d taken toegevoegd\.$/).waitFor();
  assert.equal(await d.getByRole('button', { name: 'Zet de startlijst klaar' }).count(), 0, 'één keer is genoeg');
  assert.match(await tekst(p.locator('main')), /Nakijken of het in het Centraal curatele- en bewindregister staat/);
  await tab(d, 'Klachten'); await d.getByLabel('Waar gaat de klacht over').fill('Leefgeld kwam een dag te laat'); await d.getByRole('button', { name: 'Voeg klacht toe' }).click();
  await p.getByText('De klacht staat in het register.').waitFor(); await axe(p, 'klachten');
  await p.getByRole('link', { name: 'Overzicht' }).click(); await p.locator('[data-aandacht]').getByRole('link', { name: /Klacht van/ }).click();
  await d.getByRole('button', { name: 'Handel af' }).click(); await d.getByLabel('Wat is er afgesproken').fill('Voortaan op donderdag'); await d.getByRole('button', { name: 'Opslaan', exact: true }).click(); await p.getByText('De klacht is afgehandeld.').waitFor();
  await d.getByRole('button', { name: `Maak het register van ${new Date().getFullYear()}` }).click();
  const reg = await d.locator('[data-stuk] textarea').inputValue();
  assert.match(reg, /Aantal klachten: 1\nNog open: 0/); assert.match(reg, /dossier D-101/); assert.doesNotMatch(reg, /Samira/, 'geen namen in het register');
  await ctx.close();
});

test('telefoon: hetzelfde dossier, zonder opzij schuiven', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?tab=details&d=termijnen', { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  for (const t of ['Termijnen', 'Geld', 'Schulden', 'Brieven', 'Stukken']) {
    await d.getByRole('tab', { name: new RegExp(t) }).click(); await p.waitForTimeout(150);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${t}: past in de breedte`);
  }
  await axe(p, 'telefoon');
  await ctx.close();
});

test('brief als pdf: gelezen op dit apparaat, en met één klik bij schulden en taken', async () => {
  const { ctx, p, d } = await open('/contacts/0/show?d=post');
  await d.locator('input[type=file]').setInputFiles(new URL('../fixtures/briefpdf/incasso.pdf', import.meta.url).pathname);
  await d.getByText('De pdf is gelezen.').waitFor({ timeout: 60000 }); await d.getByText('11 januari 2027').first().waitFor(); assert.match(await tekst(d), /11 januari 2027/); await axe(p, 'brief gelezen');
  await d.getByRole('button', { name: 'Zet bij schulden' }).click(); await d.locator('[data-uit-brief]').waitFor();
  assert.equal(await d.getByLabel('Bedrag (mag leeg)').inputValue(), '412,75'); assert.match(await d.getByLabel('Kenmerk (mag leeg)').inputValue(), /55512/); await axe(p, 'schuld uit brief');
  const was = Number(await d.locator('[data-schuld]').getAttribute('data-schuld')); if (!(await d.getByLabel('Schuldeiser').inputValue())) await d.getByLabel('Schuldeiser').fill('Incassobureau Voorbeeld');
  await d.getByRole('button', { name: 'Voeg schuld toe' }).click(); await p.waitForFunction((w) => Number(document.querySelector('[data-schuld]').dataset.schuld) > w, was);
  assert.equal(await d.getByLabel('Bedrag (mag leeg)').inputValue(), '', 'het formulier is weer leeg'); await ctx.close();
});

test('foto van een brief in het dossier: gelezen, met de waarschuwing om te vergelijken', async () => {
  const { ctx, d } = await open('/contacts/0/show?tab=details&d=post', { viewport: { width: 390, height: 844 } });
  await d.locator('input[type=file]').setInputFiles(new URL('../fixtures/brieffotos/foto-cjib-gewoon.jpg', import.meta.url).pathname);
  await d.getByText('Gelezen van een foto. Vergelijk de datum en de bedragen met de brief.').waitFor({ timeout: 90000 });
  // De uitleg verschijnt net na de melding: erop wachten in plaats van meteen kijken
  for (let i = 0; i < 50 && !/CJIB[\s\S]*11 januari 2027/.test(await tekst(d)); i++) await new Promise((r) => setTimeout(r, 200));
  assert.match(await tekst(d), /CJIB[\s\S]*11 januari 2027/); await ctx.close();
});

test('lijst uit een ander pakket: kolommen herkend, zelf aan te passen, en voor elke cliënt een link', async () => {
  const { ctx, p } = await open('/'); await p.getByRole('link', { name: 'Cliënten' }).first().click(); await p.getByRole('button', { name: 'Lijst uit Excel inlezen' }).waitFor();
  const csv = 'DossierNumber;FirstName;LastName;Bsn;DateOfBirth;PostalCode;EmailAddress;Startdatum;Vrij veld 1\nX-1;Ada;Overstap;111222333;3-4-1980;3511 AB;ada@voorbeeld.nl;1-10-2026;650\nX-2;Bo;Overstap;123456782;5-6-1950;2611 AA;;;480\n', dlg = p.getByRole('dialog');
  await p.locator('input[data-lijst]').setInputFiles({ name: 'export.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await dlg.getByRole('heading', { name: '2 cliënten gevonden' }).waitFor();
  const t = await tekst(dlg); assert.match(t, /Weggelaten[^.]*Bsn/); assert.match(t, /Niet herkend: Vrij veld 1/); assert.match(t, /Bij 2 cliënten ontbreekt het inkomen/); assert.doesNotMatch(t, /111222333/);
  await dlg.getByText('Zo lezen we de 9 kolommen').click(); await axe(p, 'kolommen'); await dlg.getByLabel(/Vrij veld 1/).selectOption('kale_huur'); await dlg.getByText('Niet herkend').waitFor({ state: 'detached' });
  await dlg.getByRole('button', { name: /in het CRM/ }).click(); await dlg.locator('[data-lijst-zonder="2"]').waitFor(); await axe(p, 'lijst zonder inkomen');
  const [bestand] = await Promise.all([p.waitForEvent('download'), dlg.getByRole('button', { name: 'Maak 2 links' }).click()]), { readFile } = await import('node:fs/promises'), regels = (await readFile(await bestand.path(), 'utf8')).trim().split('\r\n');
  assert.equal(regels.length, 3); assert.match(regels[1], /^X-1;Ada;Overstap;ada@voorbeeld\.nl;http.*\/invullen\/#[0-9a-f-]{36}\./); await dlg.getByRole('button', { name: 'Klaar' }).click();
  await p.getByText('Ada Overstap').first().click(); await p.locator('[data-dossier]').waitFor(); await p.locator('[data-verzoek]').waitFor(); assert.match(await tekst(p.locator('body')), /ada@voorbeeld\.nl/);
  await p.locator('[data-dossier]').getByRole('tab', { name: /Termijnen/ }).click(); const [agenda] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Zet in mijn agenda' }).click()]), ics = await readFile(await agenda.path(), 'utf8');
  assert.match(ics, /SUMMARY:X-1: Boedelbeschrijving indienen/); assert.match(ics, /DTSTART;VALUE=DATE:20270201/); assert.doesNotMatch(ics, /Overstap|Ada/, 'geen naam in de agenda');
  await ctx.close();
});
