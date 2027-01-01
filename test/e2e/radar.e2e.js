// Browsertest ToeslagenRadar: zes korte stappen, uitslag, gemeente, bewaren en
// terugkomen, wissen, antwoorden meenemen vanaf de rekenhulp en Helder.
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

const kies = (p, naam, waarde) => p.locator(`[data-stap]:not([hidden]) input[name=${naam}][value="${waarde}"]`).check();
const verder = (p) => p.click('[data-verder]');
async function toets(p, naam) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${naam}: niet breder dan het scherm`);
  await p.addScriptTag({ content: axeBron });
  for (const kleur of ['licht', 'donker']) {
    await zetThema(p, kleur);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
    assert.deepEqual(r.violations.map((v) => `${naam} ${kleur}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`), []);
  }
  await zetThema(p, 'licht');
}
async function vulGezin(p) {
  await kies(p, 'partner', 'nee'); await p.fill('#rd-leeftijd', '34'); await verder(p);
  await kies(p, 'wonen', 'huur'); await p.fill('#rd-huur', '680'); await verder(p);
  await kies(p, 'aantal', '2'); await p.fill('#rd-k1', '4'); await p.fill('#rd-k2', '9'); await kies(p, 'opvang', 'nee'); await verder(p);
  await p.fill('#rd-inkomen', '26000'); await kies(p, 'spaargeld', 'laag'); await verder(p);
  await kies(p, 'speelt', 'lang'); await kies(p, 'speelt', 'energie'); await verder(p);
  await kies(p, 'krijgt', 'zorgtoeslag');
}

test('zes vragen geven één lijst met bedrag, zekerheid en volgende stap', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await toets(p, 'vraag 1');
  await vulGezin(p);
  await toets(p, 'vraag 6');
  await p.fill('#rd-plaats', 'Utrecht');
  await verder(p);
  const uit = p.locator('.rd-uitslag');
  await uit.waitFor();
  const t = await tekst(uit);
  assert.match(t, /Je laat misschien € ?[\d.]+ per maand liggen/);
  assert.match(t, /Kindgebonden budget/);
  assert.match(t, /krijg je al/);
  assert.match(t, /gemeente Utrecht/);
  assert.ok(await p.locator('.rd-eerst').count() <= 3);
  assert.ok(await p.locator('.rd-rij a[href*="lokaleregelgeving.overheid.nl/CVDR"]').count() > 0, 'regels van Utrecht');
  // De naam van een regeling mag nooit over het bedrag heen staan
  const vakken = await p.locator('[data-rij=huurtoeslag] summary').evaluate((e) => ['.rd-naam', '.rd-bedrag'].map((k) => { const b = e.querySelector(k).getBoundingClientRect(); return [b.top, b.bottom]; }));
  assert.ok(vakken[0][1] <= vakken[1][0], `naam eindigt op ${vakken[0][1]}, bedrag begint op ${vakken[1][0]}`);
  await p.locator('[data-rij=huurtoeslag] summary').click();
  const uitleg = await tekst(p.locator('[data-rij=huurtoeslag] .rd-meer'));
  for (const deel of [/Waarom jij:/, /Voorwaarde:/, /Zo regel je het/, /Dit heb je nodig/, /Kijk opnieuw:/, /Huurtoeslag aanvragen bij Dienst Toeslagen/]) assert.match(uitleg, deel);
  await toets(p, 'uitslag');
  await p.close();
});

test('bewaren gebeurt alleen na een klik; terugkomen, afvinken en wissen werken', async () => {
  const ctx = await mobiel();
  let p = await open(ctx, `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await vulGezin(p);
  await verder(p);
  await p.locator('.rd-uitslag').waitFor();
  const opgeslagen = () => p.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1'));
  assert.equal(await opgeslagen(), null, 'niets bewaard zonder klik');
  await p.locator('.rd-klaar input').first().check();
  await p.getByRole('button', { name: 'Bewaar op dit apparaat' }).click();
  assert.match(await opgeslagen(), /"inkomen":26000/);
  assert.doesNotMatch(await opgeslagen(), /naam|bsn/i);
  await p.goto(`${s.basis}/mijn-buddy/`);
  assert.match(await tekst(p.locator('.naar-radar')), /Je lijst van de ToeslagenRadar Nog \d+ dingen/);
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.locator('.rd-uitslag').waitFor();
  assert.match(await tekst(p.locator('.rd-uitslag')), /Welkom terug/i);
  assert.equal(await p.locator('.rd-klaar input').first().isChecked() || await p.locator('.rd-klaar input:checked').count() === 1, true);
  await p.getByRole('button', { name: 'Wis mijn lijst' }).click();
  assert.equal(await opgeslagen(), null);
  await p.close();
});

test('is er iets veranderd? Alleen die vraag opnieuw, met het verschil erbij', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await vulGezin(p); await verder(p); await p.locator('.rd-uitslag').waitFor();
  assert.equal(await p.locator('[data-anders]').count(), 0, 'de eerste keer geen vraag of er iets is veranderd');
  await p.getByRole('button', { name: 'Bewaar op dit apparaat' }).click();
  await p.reload();
  await p.getByRole('button', { name: 'Inkomen', exact: true }).click();
  assert.equal(await p.locator('[data-verder]').innerText(), 'Bekijk mijn uitslag', 'één vraag, daarna meteen de uitslag');
  await p.fill('#rd-inkomen', '41000'); await verder(p);
  await p.locator('.rd-welkom').waitFor();
  const t = await tekst(p.locator('.rd-welkom'));
  assert.match(t, /Je uitslag is bijgewerkt\. Het totaal is € \d+ per maand lager dan eerst/);
  assert.match(t, /binnen 4 weken door in Mijn toeslagen/);
  assert.match(await p.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1')), /"inkomen":41000/, 'de bewaarde lijst gaat mee');
  // Een ander huishouden: ook het inkomen opnieuw, want dat telt dan samen
  await p.getByRole('button', { name: 'Huishouden' }).click();
  await kies(p, 'partner', 'ja'); await verder(p);
  assert.equal(await p.locator('#rd-inkomen').isVisible(), true);
  await verder(p);
  await p.locator('.rd-welkom').waitFor();
  // Alles aanpassen begint weer gewoon bij vraag 1
  await p.locator('[data-wijzig]').first().click();
  assert.match(await tekst(p.locator('[data-voortgang]')), /Stap 1 van 6/);
  await toets(p, 'na hercontrole');
  await p.close();
});

test('vanaf een andere pagina: de situatie staat alvast ingevuld en blijft in de browser', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagen-alleenstaande-ouder/`, fouten);
  const blok = p.locator('.naar-radar');
  await blok.waitFor();
  assert.equal(await blok.count(), 1);
  await toets(p, 'blok naar de Radar');
  await blok.locator('a.knop').click();
  await p.waitForURL('**/toeslagenradar/#**');
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.equal(new URL(p.url()).search, '', 'niets in het deel dat naar de server gaat');
  assert.equal(await p.locator('[name=partner][value=nee]').isChecked(), true);
  assert.equal(await p.locator('[name=aantal][value="1"]').isChecked(), true);
  await p.close();
  const q = await open(await mobiel(), `${s.basis}/toeslagenradar/#partner=%3Cb%3E&kinderen=99&speelt=onzin`, fouten);
  await q.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.equal(await q.locator('[name=partner]:checked, [name=aantal]:checked, [name=speelt]:checked').count(), 0, 'vreemde waarden doen niets');
  await q.close();
});

test('snelle check op de startpagina: eerst de Radar, met je antwoorden mee', async () => {
  const p = await open(await mobiel(), `${s.basis}/`, fouten);
  const sc = p.locator('[data-snelcheck]');
  await sc.locator('label', { hasText: 'Ja' }).first().click();
  await sc.locator('label', { hasText: 'Tot € 25.000' }).click();
  assert.equal(await sc.locator('[data-sc-uitkomst] a.knop').getAttribute('href'), '/toeslagenradar/');
  assert.equal(await sc.locator('[data-sc-verder]').getAttribute('href'), '#check', 'precies uitrekenen kan nog steeds');
  await sc.locator('[data-sc-radar]').click();
  await p.waitForURL('**/toeslagenradar/');
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.equal(await p.locator('[name=partner][value=ja]').isChecked(), true);
  await p.close();
});

test('vragen overslaan mag: geen bedrag, wel een uitslag', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  for (let i = 0; i < 6; i++) await verder(p);
  const t = await tekst(p.locator('.rd-uitslag'));
  assert.doesNotMatch(t, /NaN|undefined|null|€ 0/);
  await p.close();
});

test('de gewone check geeft je antwoorden door aan de Radar, alleen na een klik', async () => {
  const p = await open(await mobiel(), `${s.basis}/zorgtoeslag-berekenen/`, fouten);
  await p.fill('form[data-calc] [name=inkomen]', '24000');
  await p.click('form[data-calc] button[type=submit]');
  const knop = p.locator('[data-naar-radar]');
  await knop.waitFor();
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-radar-mee')), null);
  await knop.click();
  await p.waitForURL('**/toeslagenradar/');
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.equal(await p.inputValue('#rd-inkomen'), '24000');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-radar-mee')), null, 'na het lezen gewist');
  await p.close();
});

test('zonder JavaScript staan de vragen en uitleg er gewoon', async () => {
  const ctx = await s.browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(`${s.basis}/toeslagenradar/`);
  assert.match(await tekst(p.locator('main')), /Hoe zeker is de uitslag/);
  assert.ok(await p.locator('noscript').count() > 0 || await p.locator('main a[href="/alle-regelingen/"]').count() > 0);
  await p.close();
});

test('de eerste vraag met de antwoorden staat meteen in beeld, op telefoon en laptop', async () => {
  for (const [width, height] of [[390, 844], [1366, 768]]) {
    const ctx = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const p = await open(ctx, `${s.basis}/toeslagenradar/`, fouten);
    await p.waitForSelector('[data-radar-vragen][data-klaar]');
    const b = await p.locator('[name=partner][value=ja] + span').boundingBox();
    assert.ok(b.y + b.height <= height, `${width}×${height}: het tweede antwoord eindigt op ${Math.round(b.y + b.height)}`);
    assert.equal(await p.locator('main img[src*="/foto/"]').count() > 0, true, 'de foto staat nog op de pagina');
    await ctx.close();
  }
});

test('startknop op de startpagina zonder antwoorden: de Radar vraagt alles zelf en neemt niets aan', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(s.basis + '/');
  await p.locator('[data-sc-uitkomst] .knop').click();
  await p.waitForURL('**/toeslagenradar/');
  assert.equal(await p.evaluate(() => sessionStorage.getItem('tb-radar-mee')), null);
  assert.equal(await p.locator('[data-weet]').isVisible(), false);
  await ctx.close();
});

test('van de Snelcheck naar de Radar: wat je al zei, vraagt hij niet nog eens', async () => {
  const p = await open(await mobiel(), `${s.basis}/`, fouten);
  const sc = p.locator('[data-snelcheck]');
  await sc.locator('input[name=partner][value=nee]').check();
  await sc.locator('label', { hasText: 'Tot € 25.000' }).click();
  await sc.locator('input[name=huurt]').check();
  await sc.locator('[data-sc-radar]').click();
  await p.waitForURL('**/toeslagenradar/');
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.match(await tekst(p.locator('[data-weet]')), /Dit weten we al: geen toeslagpartner, huurwoning, geen kinderen onder de 18/);
  assert.match(await tekst(p.locator('[data-voortgang]')), /Stap 1 van 5/, 'kinderen overgeslagen');
  assert.equal(await p.locator('[name=partner]').first().isVisible(), false);
  await toets(p, 'verder vanaf de Snelcheck');
  await p.fill('#rd-leeftijd', '40'); await verder(p);
  assert.equal(await p.locator('[name=wonen]').first().isVisible(), false);
  await p.fill('#rd-huur', '680,-'); await verder(p);
  assert.match(await tekst(p.locator('[data-klasse]')), /Snelcheck koos je tot € 25\.000 per jaar/);
  await p.fill('#rd-inkomen', '22,000'); await verder(p); await verder(p);
  assert.equal(await p.locator('[data-verder]').innerText(), 'Bekijk mijn uitslag');
  await verder(p);
  const t = await tekst(p.locator('.rd-uitslag'));
  assert.match(t, /indicatie, geen toezegging/);
  assert.match(t, /Dit weten we nog niet: je spaargeld, welke toeslagen je al krijgt en in welke gemeente je woont/);
  // Aanvullen: alleen de stappen waar iets mist, daarna meteen de uitslag
  await p.locator('[data-aanvul]').click();
  await kies(p, 'spaargeld', 'laag'); await verder(p);
  await kies(p, 'krijgt', 'geen'); await p.fill('[data-stap="6"]:not([hidden]) [name=plaats]', '3511'); await verder(p);
  await p.locator('.rd-uitslag').waitFor();
  assert.equal(await p.locator('[data-aanvul]').count(), 0);
  // Door naar de losse rekenhulp: die staat klaar, en zegt hetzelfde
  const bedrag = (await p.locator('[data-rij=huurtoeslag] .rd-bedrag').innerText()).match(/[\d.]+/)[0];
  await p.locator('[data-rij=huurtoeslag] summary').click();
  await p.locator('[data-rij=huurtoeslag] [data-verder-id]').click();
  await p.waitForURL('**/huurtoeslag-berekenen/');
  assert.equal(await p.inputValue('form[data-calc] [name=kaleHuur]'), '680');
  await p.click('form[data-calc] button[type=submit]');
  await p.locator('.resultaat .bedrag').first().waitFor();
  assert.equal((await p.locator('.resultaat .bedrag').first().innerText()).match(/[\d.]+/)[0], bedrag);
  assert.match(await p.locator('.resultaat .volgende a.knop').first().getAttribute('href'), /^https:\/\/www\.belastingdienst\.nl\/.*huurtoeslag-aanvragen$/);
  // En terug: de uitslag staat er nog
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.locator('.rd-uitslag').waitFor();
  await p.close();
});

test('terugknop van de browser, herladen en foute invoer kosten geen antwoorden', async () => {
  const p = await open(await mobiel(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await kies(p, 'partner', 'nee'); await p.fill('#rd-leeftijd', '200'); await verder(p);
  assert.match(await tekst(p.locator('.rd-veld:has(#rd-leeftijd) [data-fout]')), /tussen 16 en 110/, 'de melding staat bij het veld');
  assert.match(await p.getAttribute('#rd-leeftijd', 'aria-describedby'), /rd-fout/);
  await p.fill('#rd-leeftijd', '34'); await verder(p);
  await kies(p, 'wonen', 'huur'); await p.fill('#rd-huur', 'veel'); await verder(p);
  assert.match(await tekst(p.locator('[data-fout]')), /Vul alleen een bedrag in/);
  await p.fill('#rd-huur', '1.050,50'); await verder(p);
  await kies(p, 'aantal', '1'); await p.fill('#rd-k1', '7');
  await p.goBack();
  assert.match(await tekst(p.locator('[data-voortgang]')), /Stap 2 van 6/, 'één stap terug, niet van de pagina af');
  assert.equal(await p.inputValue('#rd-huur'), '1.050,50');
  await p.goForward();
  await p.reload();
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.match(await tekst(p.locator('[data-voortgang]')), /Stap 3 van 6/);
  assert.equal(await p.inputValue('#rd-k1'), '7');
  await verder(p); await p.fill('#rd-inkomen', '2100');
  assert.match(await tekst(p.locator('[data-omgerekend]')), /Bedoel je misschien per maand\?/);
  assert.equal(await p.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1')), null, 'langer bewaren alleen na een klik');
  assert.equal(new URL(p.url()).search + new URL(p.url()).hash, '', 'niets in het adres');
  await p.close();
});

test('je inkomen gaat niet via het adres naar de rekenhulp', async () => {
  const p = await open(await mobiel(), `${s.basis}/toetsingsinkomen/`, fouten);
  await p.fill('form[data-calc] [name=brutoMaand]', '2000');
  await p.click('form[data-calc] button[type=submit]');
  await p.locator('[data-inkomen]').click();
  await p.waitForURL(`${s.basis}/#check`);
  assert.equal(await p.inputValue('form[data-calc=alles] [name=inkomen]'), '25920');
  await p.goto('about:blank');
  await p.goto(`${s.basis}/?inkomen=31000#check`); // een oude link of bladwijzer
  assert.equal(await p.inputValue('form[data-calc=alles] [name=inkomen]'), '31000');
  assert.equal(new URL(p.url()).search, '');
  await p.close();
});

test('van de Kansencheck naar de Radar, met je keuzes', async () => {
  const p = await open(await mobiel(), `${s.basis}/kansen/`, fouten);
  await p.click('[data-situatie=huur]'); await p.click('[data-situatie=energie]');
  await p.evaluate(() => scrollTo(0, 0)); // anders ligt de vaste kop over een knop en meet axe hem te klein
  await toets(p, 'kansencheck met keuzes');
  await p.locator('[data-kansen-uit] a.knop[href^="/toeslagenradar/"]').click();
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  assert.equal(await p.locator('[name=wonen][value=huur]').isChecked(), true);
  assert.equal(await p.locator('[name=speelt][value=energie]').isChecked(), true);
  await p.close();
});

test('na de uitslag is de eerste stap de groene knop, en die brengt je er meteen heen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  const p = await open(ctx, `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await vulGezin(p); await verder(p); await p.locator('.rd-uitslag').waitFor();
  const knop = p.locator('[data-naar-eerst]');
  assert.match(await knop.innerText(), /^Begin met \S/);
  await knop.click();
  await p.waitForTimeout(600);
  const plek = await p.evaluate(() => { const r = document.querySelector('.rd-eerst h4').getBoundingClientRect(), k = document.querySelector('header').getBoundingClientRect(); return { boven: r.top, kop: k.bottom, focus: document.activeElement === document.querySelector('.rd-eerst h4') }; });
  assert.ok(plek.boven >= plek.kop && plek.boven < 400 && plek.focus, JSON.stringify(plek));
  await ctx.close();
});
