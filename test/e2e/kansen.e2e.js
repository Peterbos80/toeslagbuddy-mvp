// Browsertest: kansencheck, postcodezoeker, impactcheck, warmte, noodfonds en
// laadpaal. Op mobiel, met toetsenbordfocus, in licht en donker toegankelijk.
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

async function toets(p, naam) {
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${naam}: niet breder dan het scherm`);
  await p.addScriptTag({ content: axeBron });
  for (const kleur of ['licht', 'donker']) {
    await zetThema(p, kleur);
    const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
    assert.deepEqual(r.violations.map((v) => `${naam} ${kleur} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`), []);
  }
}
const kopFocus = (p) => p.evaluate(() => document.activeElement?.hasAttribute('data-kop'));

test('kansencheck: situatie aanvinken geeft een persoonlijke lijst', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/kansen/`, fouten);
  await p.click('[data-situatie="warmtenet"]');
  await p.click('[data-situatie="laag"]');
  assert.match(await tekst(p.locator('[data-kansen-teller]')), /\d+ kansen voor jouw situatie/);
  const uit = await tekst(p.locator('[data-kansen-uit]'));
  assert.match(uit, /Noodfonds Energie/);
  assert.match(uit, /gemeente/i);
  assert.ok(await p.locator('[data-kansen-uit] a[href="/noodfonds-energie/"]').count());
  assert.equal(await p.getAttribute('[data-situatie="laag"]', 'aria-pressed'), 'true');
  await toets(p, 'kansen');
  await p.click('[data-situatie="warmtenet"]');
  await p.click('[data-situatie="laag"]');
  assert.equal(await p.locator('[data-kansen-uit] li').count(), 0);
  await ctx.close();
});

test('gemeente op postcode: regels, kant-en-klare vraag en de postcode blijft hier', async () => {
  const ctx = await mobiel();
  const verzoeken = [];
  ctx.on('request', (r) => verzoeken.push(r.url() + (r.postData() || '')));
  const p = await open(ctx, `${s.basis}/regelingen-gemeente/`, fouten);
  await p.getByRole('button', { name: 'Zoek' }).click();
  assert.match(await tekst(p.locator('[data-gemeente-uit]')), /Vul je postcode of gemeente in/);
  await p.fill('#gem-invoer', '3511 AB');
  await p.keyboard.press('Enter');
  await p.locator('[data-gemeente-uit] [data-kop]').waitFor();
  assert.match(await tekst(p.locator('[data-gemeente-uit] [data-kop]')), /Gemeente Utrecht/);
  assert.equal(await kopFocus(p), true);
  assert.ok(await p.locator('[data-gemeente-uit] a[href^="https://lokaleregelgeving.overheid.nl/CVDR"]').count() > 3);
  assert.match(await p.inputValue('[data-gemeente-uit] textarea'), /Utrecht/);
  await toets(p, 'gemeente');
  await p.fill('#gem-invoer', 'den bosch');
  await p.keyboard.press('Enter');
  await p.getByRole('heading', { name: /'s-Hertogenbosch/ }).waitFor();
  await p.fill('#gem-invoer', 'Nergenshuizen');
  await p.keyboard.press('Enter');
  await p.locator('[data-gemeente-uit] [role=alert]').waitFor();
  assert.ok(!verzoeken.some((v) => /3511|bosch|nergens/i.test(v)), 'postcode en gemeente staan in geen enkel verzoek');
  await ctx.close();
});

test('impactcheck pensioen: geldt dit voor mij?', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/hoger-inkomen-toeslag/#aow`, fouten);
  assert.equal(await p.inputValue('#imp-aow'), 'ja');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  assert.equal(await p.locator('[aria-invalid=true]').count(), 2);
  await p.fill('#imp-inkomen', '28.000');
  await p.fill('#imp-erbij', '80');
  await p.fill('#imp-huur', '650');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  const uit = await tekst(p.locator('[data-impact-uit]'));
  assert.match(uit, /Ja, dit geldt voor jou/);
  assert.match(uit, /€\s28\.960/);
  assert.equal(await kopFocus(p), true);
  await toets(p, 'impact');
  await p.fill('#imp-inkomen', '95000');
  await p.fill('#imp-huur', '');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  assert.match(await tekst(p.locator('[data-impact-uit]')), /geen toeslag/);
  await ctx.close();
});

test('warmterekening: hoogste kosten en een brief voor een betalingsregeling', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/warmterekening-niet-betalen/`, fouten);
  await p.fill('#wrm-gj', '25');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  assert.match(await tekst(p.locator('[data-warmte-uit]')), /hoogstens €\s\d+ per maand/);
  // Dezelfde BriefBuddy als op /brief-maken/, met het warmtebedrijf al gekozen
  assert.equal(await p.locator('#bm-van').count(), 0);
  await p.fill('[name=perMaand]', '50');
  await p.fill('[name=organisatie]', 'Warmte Best');
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /Aan: Warmte Best[\s\S]*€ 50 per maand betalen[\s\S]*mijn warmte niet afsluit/);
  await p.check('input[name=wat][value=schuldhulp]');
  assert.equal(await p.locator('[name=perMaand]').count(), 0);
  assert.match(await p.locator('[data-bm-tekst]').innerText(), /aangemeld voor schuldhulpverlening/);
  await toets(p, 'warmte');
  await ctx.close();
});

test('noodfonds, laadpaal en energiesubsidie', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/noodfonds-energie/`, fouten);
  await p.fill('#nf-inkomen', '1800');
  await p.fill('#nf-kosten', '300');
  await p.getByRole('button', { name: 'Doe de check' }).click();
  assert.match(await tekst(p.locator('[data-noodfonds-uit]')), /Je maakt kans op ongeveer €/);
  await toets(p, 'noodfonds');
  await p.fill('#nf-kosten', '60');
  await p.getByRole('button', { name: 'Doe de check' }).click();
  assert.match(await tekst(p.locator('[data-noodfonds-uit]')), /geen steun/);
  await p.goto(`${s.basis}/laadpaal-vergoeding/`);
  await p.fill('#lp-kwh', '3.000');
  await p.fill('#lp-deel', '20');
  await p.getByRole('button', { name: 'Reken uit' }).click();
  assert.match(await tekst(p.locator('[data-laadpaal-uit]')), /€\s240 per jaar/);
  await toets(p, 'laadpaal');
  await p.goto(`${s.basis}/energiesubsidie/`);
  await toets(p, 'energiesubsidie');
  await ctx.close();
});

test('startpagina en nieuws: van trend naar "geldt dit voor mij?"', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/`, fouten);
  assert.equal(await p.locator('.speelt-nu .thema').count(), 3);
  assert.ok(await p.locator('.missie').count());
  await toets(p, 'home');
  await p.goto(`${s.basis}/nieuws/`);
  assert.ok(await p.locator('.thema.groot').count() >= 3);
  assert.match(await tekst(p.locator('.thema.groot').first()), /Wat moet ik nu doen\?/);
  await toets(p, 'nieuws');
  await p.goto(`${s.basis}/over/`);
  assert.match(await tekst(p.locator('main')), /Onze missie/);
  await toets(p, 'over');
  await ctx.close();
});

test('Helder zoekt de hulp van je gemeente erbij', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/vraag/`, fouten);
  const veld = p.locator('#helder-vraag textarea');
  await veld.fill('Welke hulp geeft de gemeente Eindhoven?');
  await p.keyboard.press('Enter');
  await p.getByText('Hulp van de gemeente Eindhoven').first().waitFor();
  await veld.fill('subsidie isolatie postcode 3511');
  await p.keyboard.press('Enter');
  await p.getByText('Hulp van de gemeente Utrecht').first().waitFor();
  assert.ok(await p.locator('a[href^="/regelingen-gemeente/"]').count() >= 2);
  await ctx.close();
});

test('video: geen lijst met makers onder de video, wel in het colofon', async () => {
  const ctx = await mobiel();
  const p = await open(ctx, `${s.basis}/zorgtoeslag-berekenen/`, fouten);
  assert.doesNotMatch(await tekst(p.locator('body')), /Pixabay|Pexels/);
  await p.goto(`${s.basis}/colofon/`);
  assert.match(await tekst(p.locator('main')), /Met dank aan de makers/);
  await ctx.close();
});
