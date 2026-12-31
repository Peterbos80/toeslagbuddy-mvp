// Samen regelen: van de bezoeker naar zijn hulpverlener en andersom, zonder account en zonder server
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';
const s = await start();
after(() => s.stop());
const past = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// De Radar invullen zoals iemand dat doet: huurt, alleen, krijgt alleen zorgtoeslag
async function vulRadar(p) {
  // Op het label klikken, zoals een mens: Playwright wacht dan tot de stap niet meer schuift
  const kies = async (naam, w) => { const v = p.locator(`[name=${naam}][value="${w}"]`); await p.locator('label').filter({ has: v }).click(); assert.ok(await v.isChecked(), `${naam}=${w}`); };
  const verder = () => p.locator('[data-radar-form] button[type=submit]:visible').click();
  await kies('partner', 'nee'); await p.fill('[name=leeftijd]', '42'); await verder();
  await kies('wonen', 'huur'); await p.fill('[name=kaleHuur]', '690'); await verder();
  await kies('aantal', '0'); await verder();
  await p.fill('[name=inkomen]', '18500'); await kies('spaargeld', 'laag'); await verder();
  await kies('speelt', 'schulden'); await verder();
  await kies('krijgt', 'zorgtoeslag'); await verder();
  await p.locator('.rd-som').waitFor();
}

for (const [naam, breed] of [['telefoon', 390], ['laptop', 1280]]) {
  test(`${naam}: hulpverlener vraagt, cliënt vult in en deelt, hulpverlener ziet wat er mist`, async () => {
    const c = await s.browser.newContext({ viewport: { width: breed, height: 844 } });
    const p = await c.newPage(), fout = [], verzoeken = [];
    p.on('pageerror', (e) => fout.push(e.message));
    p.on('request', (r) => verzoeken.push(r.url()));
    // 1. Het bericht van de hulpverlener staat klaar, met de link naar de Radar
    await p.goto(`${s.basis}/hulpverleners/`);
    const bericht = await p.locator('#hv-bericht').inputValue();
    const link1 = bericht.match(/https:\/\/www\.toeslagbuddy\.nl(\/\S+)/)[1];
    assert.equal(link1, '/toeslagenradar/?ref=hulpverlener#samen');
    // 2. De cliënt vult in, en ziet dat dit voor zijn hulpverlener is
    await p.goto(`${s.basis}${link1}`);
    await p.locator('.delen-vraag').waitFor();
    assert.doesNotMatch(p.url(), /#/);
    await vulRadar(p);
    assert.equal(await p.locator('.delen').count(), 1);
    assert.match(await p.locator('.delen h3').innerText(), /Stuur je antwoorden/);
    await p.locator('[data-deel-maak]').click();
    const erin = p.locator('.delen-erin');
    await erin.waitFor();
    assert.match(await erin.innerText(), /42 jaar[\s\S]*690[\s\S]*18\.500[\s\S]*zorgtoeslag/);
    assert.doesNotMatch(await erin.innerText(), /schuld|rekeningen/, 'wat er speelt gaat niet mee');
    assert.ok(await past(p), 'niets steekt uit');
    const mail = decodeURIComponent(await p.locator('[data-deel-mail]').getAttribute('href'));
    assert.match(mail, /^mailto:\?subject=/, 'de bezoeker kiest zelf aan wie');
    const link2 = mail.match(/https:\/\/www\.toeslagbuddy\.nl(\/hulpverleners\/\S+)/)[1];
    // 3. De hulpverlener opent de link: ingevuld, met wat er nog bij moet
    await p.goto(`${s.basis}${link2}`);
    const vak = p.locator('.hv-gedeeld');
    await vak.waitFor();
    assert.doesNotMatch(p.url(), /overzicht/, 'de antwoorden blijven niet in het adres staan');
    assert.match(await vak.innerText(), /Hoeveel zorgtoeslag je cliënt nu krijgt/);
    assert.deepEqual(await p.evaluate(() => ['leeftijd', 'inkomen', 'kale_huur', 'huurt', 'partner', 'voorschot_zorgtoeslag'].map((k) => document.querySelector('#hv-een').elements[k].value)), ['42', '18500', '690', 'ja', 'nee', '']);
    await p.locator('#hv-een button[type=submit]').click();
    assert.match(await p.locator('[data-hv-fout]').innerText(), /zorgtoeslag/, 'zonder bedrag geen verkeerde uitkomst');
    await p.fill('#hv-voorschot_zorgtoeslag', '140');
    await p.locator('#hv-een button[type=submit]').click();
    await p.locator('.hv-mist').first().waitFor();
    assert.match(await p.locator('#hv-uitkomst').innerText(), /416/);
    assert.ok(await past(p), 'niets steekt uit');
    // Van deze ene cliënt naar de hele lijst van het kantoor
    await p.locator('[data-hv-naar-lijst]').click();
    assert.ok(await p.locator('#pro-invoer').isVisible(), 'de lijst staat open');
    // Wat iemand invulde, gaat nooit naar een server
    assert.deepEqual(verzoeken.filter((u) => /overzicht=|18500|kaleHuur/.test(u.split('#')[0])), []);
    assert.deepEqual(fout, []);
    await c.close();
  });
}

test('een kapotte link geeft uitleg, en een gewone bezoeker ziet het delen na zijn eerste stappen', async () => {
  const p = await s.browser.newPage();
  await p.goto(`${s.basis}/hulpverleners/#overzicht=abcdefgh`);
  assert.match(await p.locator('.hv-gedeeld').innerText(), /niet compleet/);
  await p.goto(`${s.basis}/toeslagenradar/`);
  assert.equal(await p.locator('.delen-vraag').count(), 0);
  await vulRadar(p);
  assert.match(await p.locator('.delen h3').innerText(), /samen met een hulpverlener/);
  await p.goto(`${s.basis}/mijn-buddy/`);
  await p.locator('[data-deel-maak]').click();
  assert.match(await p.locator('.delen-erin').innerText(), /690/);
  await p.close();
});

test('startpagina, /samen-regelen/ en de pagina voor hulpverleners vertellen hetzelfde verhaal', async () => {
  const p = await s.browser.newPage();
  await p.goto(`${s.basis}/`);
  assert.match(await p.locator('.samen').innerText(), /Je hoeft het niet alleen te doen/);
  const uit = async () => (await p.locator('.tk-uit strong').innerText()).replace(/\s/g, ' ');
  const thuis = await uit();
  for (const u of ['/samen-regelen/', '/hulpverleners/', '/familie/']) assert.ok(await p.locator(`.samen a[href="${u}"]`).count(), u);
  await p.goto(`${s.basis}/samen-regelen/`);
  assert.equal(await uit(), thuis);
  const stappen = await p.locator('.sporen h3').allInnerTexts();
  await p.goto(`${s.basis}/hulpverleners/`);
  assert.deepEqual(await p.locator('.hv-vier strong').allInnerTexts(), stappen);
  assert.match((await p.locator('.hv-vbs').innerText()).replace(/\s/g, ' '), new RegExp(thuis));
  for (const id of await p.locator('.hv-vier a').evaluateAll((l) => l.map((a) => a.hash))) assert.ok(await p.locator(id).count(), id);
  await p.close();
});
