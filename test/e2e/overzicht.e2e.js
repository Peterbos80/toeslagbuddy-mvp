// Browsertest 'Mijn overzicht': je vult iets één keer in. Elke check gebruikt wat er al stond, vult het
// aan en brengt je met één tik terug naar je hele overzicht. Alles blijft in de browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, zetThema } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
const venster = (breed = 360, hoog = 800) => s.browser.newContext({ viewport: { width: breed, height: hoog }, reducedMotion: 'reduce', bypassCSP: true });
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});
const kies = (p, naam, waarde) => p.locator(`[data-stap]:not([hidden]) input[name=${naam}][value="${waarde}"]`).check();
const verder = (p) => p.click('[data-verder]');
/** Alles ingevuld, behalve de gemeente. */
async function totUitslag(p) {
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await kies(p, 'partner', 'nee'); await p.fill('#rd-leeftijd', '34'); await verder(p);
  await kies(p, 'wonen', 'huur'); await p.fill('#rd-huur', '680'); await verder(p);
  await kies(p, 'aantal', '2'); await p.fill('#rd-k1', '4'); await p.fill('#rd-k2', '9'); await kies(p, 'opvang', 'nee'); await verder(p);
  await p.fill('#rd-inkomen', '26000'); await kies(p, 'spaargeld', 'laag'); await verder(p);
  await kies(p, 'speelt', 'lang'); await verder(p);
  await kies(p, 'krijgt', 'zorgtoeslag'); await verder(p);
  await p.waitForSelector('.rd-uitslag');
}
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

test('gemeentecheck na je uitslag: één klik en alles staat in hetzelfde overzicht', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  const eerst = await p.locator('[data-rij]').count();
  assert.match(await tekst(p.locator('.rd-mist')), /in welke gemeente je woont/);
  await p.goto(`${s.basis}/regelingen-gemeente/`);
  const balk = p.locator('.ov-balk');
  await balk.waitFor();
  assert.match(await tekst(balk), /Terug naar mijn overzicht \d+ regelingen, ongeveer € [\d.]+ per maand/);
  await toets(p, 'balk op de telefoon');
  await p.fill('[data-gemeente] [name=plaats]', 'Utrecht');
  await p.click('[data-gemeente] button[type=submit]');
  const knop = p.locator('[data-gemeente-uit] a.knop');
  await knop.waitFor();
  assert.equal(await tekst(knop), 'Terug naar mijn overzicht');
  assert.match(await tekst(p.locator('[data-gemeente-uit] .ov-klaar')), /Utrecht staat in je overzicht/);
  await balk.click(); // ook via de balk is de gemeente toegevoegd
  await p.waitForSelector('.rd-uitslag');
  assert.equal(await p.locator('[data-radar-vragen]').isVisible(), false, 'geen vragen opnieuw');
  assert.match(await tekst(p.locator('.rd-uitslag')), /gemeente Utrecht/);
  assert.match(await tekst(p.locator('.rd-welkom').first()), /Je uitslag is bijgewerkt/);
  assert.match(await tekst(p.locator('.rd-compleet')), /Je overzicht is compleet/);
  assert.ok((await p.locator('[data-rij]').count()) >= eerst, 'wat er stond, staat er nog');
  assert.equal(new URL(p.url()).hash, '', 'de gemeente blijft niet in het adres staan');
  // Herladen: nog steeds het hele overzicht, met de gemeente
  await p.reload();
  await p.waitForSelector('.rd-uitslag');
  assert.match(await tekst(p.locator('.rd-uitslag')), /gemeente Utrecht/);
  await p.goto(`${s.basis}/regelingen-gemeente/`);
  await p.waitForSelector('[data-gemeente-uit] [data-kop]'); // de tweede keer staat het antwoord er meteen
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.waitForSelector('.rd-uitslag');
  assert.equal(await p.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1')), null, 'langer bewaren alleen na een klik');
  await p.close();
});

test('rekenhulp na je uitslag: alvast ingevuld, en je wijziging komt in het overzicht', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  await p.goto(`${s.basis}/zorgtoeslag-berekenen/`);
  await p.waitForSelector('.ov-klaar');
  assert.equal(await p.inputValue('form[data-calc] [name=inkomen]'), '26000');
  await p.fill('form[data-calc] [name=inkomen]', '21000');
  await p.click('form[data-calc] button[type=submit]');
  const knop = p.locator('[data-naar-radar]');
  await knop.waitFor();
  assert.equal(await tekst(knop), 'Zet in mijn overzicht');
  await toets(p, 'rekenhulp met overzicht');
  await knop.click();
  await p.waitForSelector('.rd-uitslag');
  const na = JSON.parse(await p.evaluate(() => sessionStorage.getItem('tb-radar-bezig')));
  assert.equal(na.antwoorden.inkomen, 21000);
  assert.equal(na.antwoorden.kaleHuur, 680, 'de huur is niet gewist');
  assert.deepEqual(na.antwoorden.kinderen, ['4', '9'], 'de kinderen zijn niet gewist');
  assert.deepEqual(na.antwoorden.krijgt, ['zorgtoeslag']);
  await p.close();
});

test('bewaard: weken later staat je overzicht op elke pagina klaar en wordt het bijgewerkt', async () => {
  const c = await venster(1280, 900);
  const p = await open(c, `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  await p.click('[data-bewaar]');
  await p.close();
  const q = await open(c, `${s.basis}/`, fouten); // nieuw tabblad: niets meer in sessionStorage
  await q.locator('.ov-balk').waitFor();
  await toets(q, 'balk op de laptop');
  await q.goto(`${s.basis}/individuele-inkomenstoeslag/`);
  assert.equal(await q.inputValue('#iit-wie'), 'ouder', 'je huishouden staat er al');
  await q.fill('#iit-plaats', 'Utrecht');
  await q.click('[data-iit] button[type=submit]');
  await q.locator('[data-iit-uit] a.knop').click();
  await q.waitForSelector('.rd-uitslag');
  const vast = JSON.parse(await q.evaluate(() => localStorage.getItem('toeslagbuddy-radar-v1')));
  assert.equal(vast.antwoorden.gemeente, 'Utrecht', 'de bewaarde lijst is bijgewerkt');
  assert.equal(vast.antwoorden.inkomen, 26000);
  await q.goto(`${s.basis}/individuele-inkomenstoeslag/`);
  assert.equal(await q.inputValue('#iit-plaats'), 'Utrecht', 'de tweede keer hoef je niets in te vullen');
  await c.close();
});

test('halverwege weg: de Radar gaat verder met wat nog mist; zonder uitslag geen balk', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await kies(p, 'partner', 'nee'); await p.fill('#rd-leeftijd', '34'); await verder(p);
  await p.goto(`${s.basis}/regelingen-gemeente/`);
  assert.equal(await p.locator('.ov-balk').count(), 0);
  await p.fill('[data-gemeente] [name=plaats]', 'Utrecht');
  await p.click('[data-gemeente] button[type=submit]');
  await p.locator('[data-gemeente-uit] a.knop').click();
  await p.waitForSelector('[data-radar-vragen][data-klaar] [data-stap="2"]:not([hidden])');
  assert.equal(await p.inputValue('[name=leeftijd]'), '34');
  assert.equal(await p.inputValue('[name=plaats]'), 'Utrecht');
  await p.close();
});

test('één ding mist: je vult alleen dat in, op dezelfde plek, en bent weer terug bij die regel', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  await p.locator('[data-rij=kwijtschelding] summary').click();
  const knop = p.locator('[data-rij=kwijtschelding] [data-hier]');
  assert.equal(await tekst(knop), 'Vul je gemeente in');
  await knop.click();
  assert.deepEqual(await p.locator('[data-vraag]:visible').evaluateAll((l) => l.map((x) => x.dataset.vraag)), ['plaats'], 'één vraag, niet de hele lijst');
  assert.equal(await tekst(p.locator('[data-stap]:not([hidden]) h3')), 'Vul je overzicht aan');
  await toets(p, 'één vraag');
  await p.click('[data-terug]'); // toch niet: terug zonder iets te verliezen
  await p.waitForSelector('.rd-uitslag');
  assert.equal(await p.locator('[data-rij=kwijtschelding] details').evaluate((d) => d.open), true);
  await p.locator('[data-rij=kwijtschelding] [data-hier]').click();
  await p.fill('[name=plaats]', 'Utrecht');
  assert.equal(await tekst(p.locator('[data-verder]')), 'Zet in mijn overzicht');
  await verder(p);
  await p.waitForSelector('.rd-uitslag');
  assert.equal(await p.locator('[data-rij=kwijtschelding] summary').evaluate((x) => x === document.activeElement), true, 'terug bij dezelfde regel');
  assert.equal(await p.locator('[data-hier]').count(), 0);
  await p.click('[data-bewaar-boven]');
  await p.waitForSelector('.rd-bewaard');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('toeslagbuddy-radar-v1')).antwoorden.gemeente), 'Utrecht');
  await p.click('[data-wijzig]');
  assert.equal(await p.locator('[data-vraag=partner]').isVisible(), true, 'daarna kun je alles weer aanpassen');
  assert.equal(await tekst(p.locator('[data-stap="1"] h3')), 'Over jou');
  await p.close();
});

test('gemeente invullen kan ook in het overzicht zelf, zonder de rest opnieuw', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  await p.click('[data-aanvul]');
  await p.fill('[data-stap="6"]:not([hidden]) [name=plaats]', '3511');
  await verder(p);
  await p.waitForSelector('.rd-uitslag');
  assert.match(await tekst(p.locator('.rd-uitslag')), /gemeente Utrecht/);
  assert.equal(await p.locator('.rd-mist').count(), 0);
  await p.close();
});

test('Snelcheck, Kansencheck, vermogenscheck en Mijn Buddy weten het ook al', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  await p.goto(`${s.basis}/`);
  await p.waitForSelector('.sc-lijst');
  assert.equal(await p.locator('[data-snelcheck] [name=kinderen]').isChecked(), true);
  await p.locator('[data-snelcheck] [data-sc-radar]').click();
  await p.waitForSelector('.rd-uitslag');
  const na = JSON.parse(await p.evaluate(() => sessionStorage.getItem('tb-radar-bezig'))).antwoorden;
  assert.deepEqual([na.kinderen, na.inkomen, na.kaleHuur, na.partner], [['4', '9'], 26000, 680, false], 'de Snelcheck wist niets');
  await p.goto(`${s.basis}/kansen/`);
  await p.waitForSelector('[data-kansen-uit] .kans');
  for (const k of ['huur', 'laag', 'kinderen']) assert.equal(await p.locator(`[data-situatie=${k}]`).getAttribute('aria-pressed'), 'true', k);
  await p.click('[data-situatie=zon]');
  await p.locator('[data-kansen-uit] .naar-radar a.knop').click();
  await p.waitForSelector('.rd-uitslag');
  const erna = JSON.parse(await p.evaluate(() => sessionStorage.getItem('tb-radar-bezig'))).antwoorden;
  assert.deepEqual([erna.speelt.includes('zon'), erna.speelt.includes('lang'), erna.kinderen], [true, true, ['4', '9']]);
  await p.goto(`${s.basis}/mijn-buddy/`);
  assert.match(await tekst(p.locator('.naar-radar')), /Je overzicht staat klaar/);
  await p.close();
});

test('Noodfonds, combinatiekorting, hoger inkomen en zorgkosten: alleen nog invullen wat nieuw is', async () => {
  const p = await open(await venster(), `${s.basis}/toeslagenradar/`, fouten);
  await totUitslag(p);
  for (const [pad, wil] of [
    ['/noodfonds-energie/', { volwassenen: '1', inkomen: '2167', kosten: '' }],
    ['/combinatiekorting-berekenen/', { kind: 'ja', partner: 'nee', inkomen: '26000' }],
    ['/hoger-inkomen-toeslag/', { partner: 'nee', inkomen: '26000', huur: '680', kinderen: '4, 9', erbij: '' }],
    ['/familie/rekenhulp/zorgkosten/', { partner: 'nee', aow: 'nee' }],
  ]) {
    await p.goto(`${s.basis}${pad}`);
    await p.waitForSelector('.ov-klaar');
    const is = await p.evaluate((namen) => { const f = document.querySelector('.ov-klaar').closest('form'); return Object.fromEntries(namen.map((n) => [n, f.elements[n].value])); }, Object.keys(wil));
    assert.deepEqual(is, wil, pad);
    assert.equal(await p.locator('.ov-balk').count(), 1, pad);
  }
  await toets(p, 'zorgkosten met overzicht');
  await p.close();
});
