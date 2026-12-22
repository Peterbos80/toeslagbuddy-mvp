// Browsertests: elke feature wordt getest vóórdat de site live gaat.
//   npm run build && npm run test:e2e
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, paginas } from './helpers.js';

let s;
// Tekst ophalen met alle soorten spaties (ook vaste spaties in bedragen) als één spatie
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
const fouten = [];
before(async () => (s = await start()));
after(async () => {
  await s.stop();
});

test('home: stappenplan van de complete check', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, s.basis + '/', fouten);
  const f = p.locator('form[data-calc=alles]');
  assert.equal(await tekst(f.locator('.voortgang-tekst')), 'Stap 1 van 4');
  await f.locator('[name=leeftijd]').fill('30');
  await f.locator('[data-volgende]').click();
  // Zonder inkomen mag je niet verder
  await f.locator('[data-volgende]').click();
  assert.ok(await f.locator('.melding').isVisible());
  await f.locator('[name=inkomen]').fill('22.000');
  await f.locator('[data-volgende]').click();
  assert.equal(await tekst(f.locator('.voortgang-tekst')), 'Stap 3 van 4');
  await f.locator('[name=kaleHuur]').fill('650');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=aantalKinderen]').fill('2');
  await f.locator('select[name=kind1]').selectOption('4');
  await f.locator('select[name=kind2]').selectOption('13');
  await f.locator('button[type=submit]').click();
  const uit = await tekst(p.locator('[data-result]').first());
  assert.match(uit, /Zorgtoeslag € 129 p\/m/);
  assert.match(uit, /Huurtoeslag € 396 p\/m/);
  assert.match(uit, /Kindgebonden budget € 765 p\/m/);
  assert.match(uit, /Kwijtschelding/);
  await ctx.close();
});

test('rekenhulpen geven de officiële voorbeeldbedragen', async () => {
  // Zonder animaties, zodat oplopende bedragen meteen hun eindwaarde tonen
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const gevallen = [
    ['/zorgtoeslag-berekenen/', { inkomen: '32000' }, /€ 103 per maand/],
    ['/huurtoeslag-berekenen/', { kaleHuur: '710', inkomen: '29000' }, /€ 307 per maand/],
    ['/kindgebonden-budget-berekenen/', { inkomen: '30000' }, /€ 0|per maand/],
  ];
  for (const [pad, velden, verwacht] of gevallen) {
    const p = await open(ctx, s.basis + pad, fouten);
    const f = p.locator('form[data-calc]');
    for (const [k, v] of Object.entries(velden)) await f.locator(`[name=${k}]`).fill(v);
    await f.locator('button[type=submit]').click();
    assert.match(await tekst(p.locator('[data-result]')), verwacht, pad);
    await p.close();
  }
  // Kinderopvang: uurprijs boven maximum wordt afgetopt
  const k = await open(ctx, s.basis + '/kinderopvangtoeslag-berekenen/', fouten);
  await k.locator('[name=inkomen]').fill('50000');
  await k.locator('[name=uren]').fill('100');
  await k.locator('[name=uurprijs]').fill('12,50');
  await k.locator('button[type=submit]').click();
  assert.match(await tekst(k.locator('[data-result]')), /€ 1\.078,08 per maand/);
  // Kinderbijslag
  const b = await open(ctx, s.basis + '/kinderbijslag-berekenen/', fouten);
  await b.locator('[name=aantalKinderen]').fill('1');
  await b.locator('select[name=kind1]').selectOption('3');
  await b.locator('button[type=submit]').click();
  assert.match(await tekst(b.locator('[data-result]')), /€ 298,40 per kwartaal/);
  // Toetsingsinkomen
  const t = await open(ctx, s.basis + '/toetsingsinkomen/', fouten);
  await t.locator('[name=brutoMaand]').fill('2.500');
  await t.locator('button[type=submit]').click();
  assert.match(await tekst(t.locator('[data-result]')), /€ 32\.400/);
  await ctx.close();
});

test('zzp-toeslagbewaker en agenda-herinnering', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true });
  const p = await open(ctx, s.basis + '/zzp-toeslagen/', fouten);
  const f = p.locator('form[data-calc=zzp]');
  await f.locator('[name=winstTotNu]').fill('27.000');
  await f.locator('select[name=maand]').selectOption('8');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=opgegevenInkomen]').fill('22.000');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=kaleHuur]').fill('780');
  await f.locator('button[type=submit]').click();
  const uit = await tekst(p.locator('[data-result]'));
  assert.match(uit, /waarschijnlijk terugbetalen/);
  assert.match(uit, /€ 34\.309/);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-ics]')]);
  assert.equal(dl.suggestedFilename(), 'toeslagcheck-zzp.ics');
  await ctx.close();
});

test('ToeslagBuddy Pro: voorbeeldlijst, filter en export', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true });
  const p = await open(ctx, s.basis + '/pro/check/', fouten);
  await p.click('#pro-voorbeeld');
  assert.match(await tekst(p.locator('.tegels')), /Cliënten gecontroleerd 6/);
  assert.ok((await p.locator('article.client').count()) >= 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pro-export')]);
  assert.match(dl.suggestedFilename(), /^actielijst-toeslagen-\d{4}-\d{2}-\d{2}\.csv$/);
  await p.uncheck('#pro-filter');
  assert.equal(await p.locator('article.client').count(), 6);
  await ctx.close();
});

test('mobiel: menu werkt en geen horizontaal scrollen op alle pagina’s', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 360, height: 740 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.goto(s.basis + '/');
  assert.equal(await p.locator('#hoofdmenu').isVisible(), false);
  await p.click('.menu-knop');
  assert.equal(await p.locator('#hoofdmenu').isVisible(), true);
  for (const pad of await paginas()) {
    await p.goto(s.basis + pad);
    const breedte = await p.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(breedte <= 360, `${pad} is ${breedte}px breed`);
  }
  await ctx.close();
});

test('toegankelijkheid (axe, WCAG 2.2 AA en best practices): geen problemen op alle pagina’s', async () => {
  // Meet het eindbeeld (zonder in-vliegende animaties). bypassCSP: de strikte
  // CSP blokkeert anders het inladen van axe zelf.
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  const p = await ctx.newPage();
  const problemen = [];
  for (const pad of await paginas()) {
    await p.goto(s.basis + pad);
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations);
    for (const v of r) {
      problemen.push(`${pad}: ${v.id} – ${v.help} (${v.nodes.length}×) ${v.nodes[0]?.target}`);
    }
  }
  assert.deepEqual(problemen, []);
  await ctx.close();
});


test('zzp-dashboard: check bewaren, blijft na herladen, exporteren', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true });
  const p = await open(ctx, s.basis + '/zzp-toeslagen/', fouten);
  const f = p.locator('form[data-calc=zzp]');
  await f.locator('[name=winstTotNu]').fill('20.000');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=opgegevenInkomen]').fill('25.000');
  await f.locator('[data-volgende]').click();
  await f.locator('button[type=submit]').click();
  await p.click('[data-bewaar]');
  assert.match(await tekst(p.locator('[data-bewaar]')), /Bewaard/);
  await p.reload();
  assert.equal(await p.locator('#mijn-overzicht tbody tr').count(), 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export]')]);
  assert.equal(dl.suggestedFilename(), 'mijn-toeslagbewaker.json');
  await ctx.close();
});

test('persona-uitleg: juiste persona, ondertitels en bediening', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  // Zonder leeftijd: algemene persona Buddy
  await p.locator('[name=inkomen]').fill('20000');
  await p.locator('button[type=submit]').click();
  const speler = p.locator('[data-uitleg] .speler');
  assert.equal(await speler.getAttribute('data-persona'), 'buddy');
  await p.click('[data-uitleg] [data-start]', { force: true });
  await p.waitForFunction(() => /^1\//.test(document.querySelector('[data-uitleg] .speler-teller')?.textContent || ''));
  await p.click('[data-uitleg] [data-volgende]');
  await p.waitForTimeout(600);
  assert.match(await tekst(p.locator('[data-uitleg] .speler-tekst')), /Goed nieuws/);
  assert.match((await p.locator('[data-uitleg] .speler-tekstversie').textContent()).replace(/\s+/g, ' '), /€ 129 per maand/);
  // Met leeftijd 70 in de complete check: Henk
  const h = await open(ctx, s.basis + '/', fouten);
  const f = h.locator('form[data-calc=alles]');
  await f.locator('[name=leeftijd]').fill('70');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=inkomen]').fill('21000');
  await f.locator('[data-volgende]').click();
  await f.locator('[name=kaleHuur]').fill('700');
  await f.locator('[data-volgende]').click();
  await f.locator('button[type=submit]').click();
  assert.equal(await h.locator('[data-uitleg] .speler').getAttribute('data-persona'), 'henk');
  await ctx.close();
});

test('Pro: aanmelden, omgeving, proefstatus, tabs en uitloggen (demo)', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/pro/aanmelden/?demo=1', fouten);
  const f = p.locator('form[data-pro-aanmelden]');
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(f.locator('.formulier-status')), /akkoord/);
  await f.locator('[name=naam]').fill('Test Bewindvoerder');
  await f.locator('[name=organisatie]').fill('Bewind BV');
  await f.locator('[name=email]').fill('test@bewind.nl');
  await f.locator('[name=akkoord]').check();
  await f.locator('button[type=submit]').click();
  // Tweede stap: de code van 6 cijfers uit de mail (in de demo altijd 123456)
  const code = p.locator('form[data-pro-code]');
  await code.locator('[name=code]').fill('123456');
  await code.locator('button[type=submit]').click();
  await p.waitForURL('**/pro/app/?demo=1');
  assert.match(await tekst(p.locator('[data-pro-status]')), /Proef: nog 7 dagen/);
  assert.match(await tekst(p.locator('.pro-welkom')), /Test Bewindvoerder/);
  await p.click('#pro-voorbeeld');
  assert.match(await tekst(p.locator('.tegels').first()), /Cliënten gecontroleerd 6/);
  await p.click('[data-pro-tab=account]');
  assert.equal(await p.locator('[data-pro-paneel=account] [name=email]').inputValue(), 'test@bewind.nl');
  // Verlopen proef: geen toegang tot het hulpmiddel
  await p.goto(s.basis + '/pro/app/?demo=1&verlopen=1');
  await p.waitForSelector('[data-pro-scherm=verlopen]:not([hidden])');
  assert.equal(await p.locator('[data-pro-scherm=actief]').isHidden(), true);
  await p.locator('[data-pro-scherm=verlopen] [data-pro-uitloggen]').click();
  await p.waitForURL('**/pro/inloggen/?demo=1');
  // Na uitloggen: omgeving stuurt terug naar inloggen
  await p.goto(s.basis + '/pro/app/?demo=1');
  await p.waitForURL('**/pro/inloggen/?demo=1');
  await ctx.close();
});

test('Pro zonder accounts: nette melding in plaats van fouten', async () => {
  const ctx = await s.browser.newContext();
  const p = await open(ctx, s.basis + '/pro/app/', fouten);
  await p.waitForSelector('[data-pro-scherm=niet-actief]:not([hidden])');
  await ctx.close();
});

test('formulieren: bericht gaat naar de database, zonder privé-e-mailadres', async () => {
  // bypassCSP: de test gebruikt een nep-Supabase-adres dat niet in de CSP staat
  const ctx = await s.browser.newContext({ bypassCSP: true });
  // Alleen echte scriptfouten tellen: mislukte verzoeken zijn hier de bedoeling
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(`/contact/: ${e.message}`));
  await p.goto(s.basis + '/contact/');
  const html = await p.content();
  // Alleen de doorgestuurde adressen (art. 3:15d BW), nooit een privé-adres
  const adressen = [...html.matchAll(/[\w.%+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi)].map((m) => m[0].toLowerCase());
  assert.ok(adressen.every((a) => /^(info|privacy|security)@toeslagbuddy\.nl$/.test(a)), `alleen info@/privacy@/security@: ${adressen}`);
  const f = p.locator('form[data-formulier=contact]');
  await f.locator('[name=naam]').fill('Jan');
  await f.locator('[name=email]').fill('jan@example.nl');
  await f.locator('[name=bericht]').fill('Hallo!');
  // Zonder Supabase: mail naar info@ (als link)
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(f.locator('.formulier-status')), /werkt nog niet/);
  assert.equal(await f.locator('.formulier-status a').getAttribute('href'), 'mailto:info@toeslagbuddy.nl');
  // Met Supabase: naar de functie bericht_plaatsen
  await p.evaluate(async () => {
    const v = document.querySelector('script[src*="site.js"]').src.split('?')[1];
    const m = await import('/js/config.js?' + v);
    Object.assign(m.CONFIG, { supabaseUrl: 'https://test.supabase.co', supabaseAnonKey: 'anon-test' });
  });
  const rpc = 'https://test.supabase.co/rest/v1/rpc/bericht_plaatsen';
  // R1: geen internet → melding, invoer blijft staan
  await p.route(rpc, (r) => r.abort('internetdisconnected'));
  await f.locator('button[type=submit]').click();
  await p.waitForSelector('.formulier-status[data-soort=fout]');
  assert.match(await tekst(f.locator('.formulier-status')), /geen verbinding/);
  assert.equal(await f.locator('[name=bericht]').inputValue(), 'Hallo!');
  await p.unroute(rpc);
  // Te veel berichten: nette melding van de server
  await p.route(rpc, (r) => r.fulfill({ status: 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"message":"te_veel","code":"54000"}' }));
  await f.locator('button[type=submit]').click();
  await p.waitForFunction(() => /over een uur/.test(document.querySelector('form[data-formulier=contact] .formulier-status').textContent));
  await p.unroute(rpc);
  let verzonden = null;
  let kop = null;
  await p.route(rpc, async (r) => {
    verzonden = JSON.parse(r.request().postData());
    kop = r.request().headers();
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"ok":true}' });
  });
  await f.locator('button[type=submit]').click();
  await p.waitForSelector('.formulier-status[data-soort=ok]');
  assert.equal(kop.apikey, 'anon-test');
  assert.equal(verzonden.soort, 'contact');
  assert.equal(verzonden.email, 'jan@example.nl');
  assert.equal(verzonden.naam, 'Jan');
  assert.equal(verzonden.tekst, 'Hallo!');
  assert.equal(verzonden.honeypot, null);
  assert.ok(Date.now() - new Date(verzonden.gestart_op) >= 3000, 'minimale invultijd');
  assert.equal(await f.locator('[name=bericht]').inputValue(), '', 'formulier leeg na versturen');
  await ctx.close();
});

test('alle regelingen: filter en zoeken', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/alle-regelingen/', fouten);
  const totaal = Number(await tekst(p.locator('[data-filter-teller]')));
  assert.ok(totaal >= 30);
  await p.click('[data-filter=student]');
  const student = Number(await tekst(p.locator('[data-filter-teller]')));
  assert.ok(student > 0 && student < totaal);
  await p.fill('[data-filter-zoek]', 'studiefinanciering');
  assert.equal(await tekst(p.locator('[data-filter-teller]')), '1');
  await ctx.close();
});

test('realistische AI-video: clips met persoonlijke ondertitels en AI-label', async () => {
  const { readFile } = await import('node:fs/promises');
  const clip = await readFile(new URL('../fixtures/clip.webm', import.meta.url));
  const { SEGMENTEN } = await import('../../src/calc/videoplan.js');
  const manifest = { buddy: Object.fromEntries(Object.keys(SEGMENTEN).map((k) => [k, { src: `/video/buddy/${k}.webm` }])) };
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  await ctx.route('**/video/manifest.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manifest) }));
  await ctx.route('**/video/buddy/*.webm', (r) => r.fulfill({ status: 200, contentType: 'video/webm', body: clip }));
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  await p.locator('[name=inkomen]').fill('20000');
  await p.locator('button[type=submit]').click();
  await p.waitForSelector('.speler-video');
  assert.match(await tekst(p.locator('.speler-video .ai-label')), /AI-gegenereerde video/);
  await p.click('.speler-video [data-start]', { force: true });
  assert.equal(await tekst(p.locator('.speler-video .speler-teller')), '1/5');
  await p.click('.speler-video [data-volgende]');
  assert.match(await tekst(p.locator('.video-ondertitel')), /€ 129 per maand/);
  assert.match(await p.locator('.speler-video video').getAttribute('src'), /\/video\/buddy\/ja\.webm$/);
  await ctx.close();
});

test('voorschotcheck: te hoog, klopt en te laag', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  const reken = async (voorschot) => {
    await p.locator('form[data-calc] [name=inkomen]').fill('32000');
    await p.locator('form[data-calc] [name=voorschot]').fill(voorschot);
    await p.locator('form[data-calc] button[type=submit]').click();
  };
  await reken('150');
  const blok = p.locator('.voorschot-check');
  await blok.waitFor();
  assert.ok(await blok.evaluate((e) => e.classList.contains('te-hoog')));
  assert.match(await tekst(blok), /€ 47 per maand te veel/);
  assert.match(await tekst(blok), /Al \d+ maanden te veel gekregen: ongeveer € \d+/);
  await reken('103');
  assert.ok(await p.locator('.voorschot-check.klopt').count());
  await reken('50');
  assert.match(await tekst(p.locator('.voorschot-check.te-laag')), /€ 53 per maand te weinig/);
  await reken('');
  assert.equal(await p.locator('.voorschot-check').count(), 0);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await ctx.close();
});

test('snelcheck: drie vragen, kansen per toeslag en de check alvast ingevuld', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  const sc = p.locator('[data-snelcheck]');
  await sc.waitFor();
  assert.match(await tekst(sc.locator('[data-sc-uitkomst]')), /eerste twee vragen/);
  await sc.locator('label', { hasText: 'Ja' }).first().click();
  assert.match(await tekst(sc.locator('legend', { hasText: 'verdienen jullie' })), /samen/);
  await sc.locator('label', { hasText: 'Tot € 25.000' }).click();
  await sc.locator('label', { hasText: 'Ik huur mijn woning' }).click();
  const lijst = await tekst(sc.locator('.sc-lijst'));
  assert.match(lijst, /Zorgtoeslag Grote kans/);
  assert.match(lijst, /Huurtoeslag Grote kans/);
  assert.doesNotMatch(lijst, /Kinderbijslag/);
  await sc.locator('label', { hasText: 'Ik heb kinderen onder 18' }).click();
  await sc.locator('label', { hasText: 'Mijn kind gaat naar de opvang' }).waitFor();
  await sc.locator('[data-sc-verder]').click();
  const check = p.locator('form[data-calc=alles]');
  assert.equal(await check.locator('[name=partner][value=ja]').isChecked(), true);
  assert.equal(await check.locator('[name=aantalKinderen]').inputValue(), '1');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await ctx.close();
});

test('jaarstrook: bij de complete check en in het spiekbriefje', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  const F = 'form[data-calc=alles]';
  await p.locator(`${F} [name=leeftijd]`).fill('36');
  await p.locator(`${F} [data-volgende]`).click();
  await p.locator(`${F} [name=inkomen]`).fill('26000');
  await p.locator(`${F} [data-volgende]`).click();
  await p.locator(`${F} [name=kaleHuur]`).fill('700');
  await p.locator(`${F} [data-volgende]`).click();
  await p.locator(`${F} button[type=submit]`).click();
  const strook = p.locator('.strook-blok');
  await strook.waitFor();
  assert.equal(await strook.locator('.jaarstrook li').count(), 12);
  assert.equal(await strook.locator('.jaarstrook li.js-nu').count(), new Date().getFullYear() === 2026 ? 1 : 0);
  assert.match(await tekst(strook), /Aanvragen over 2026 kan tot 1 september 2027/);
  // Buddy staat als coach direct onder de uitkomst
  await p.locator('.uitleg-blok .speler').waitFor();
  assert.ok(await p.evaluate(() => document.querySelector('.resultaat.totaal').nextElementSibling.classList.contains('uitleg-blok')));
  const [briefje] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-spiek]')]);
  await briefje.waitForLoadState();
  assert.equal(await briefje.locator('.jaarstrook li').count(), 12);
  assert.equal(await briefje.locator('.speler').count(), 0);
  await ctx.close();
});

test('meer overhouden: na de uitkomst geld erbij én kosten omlaag, met de juiste dealcategorie', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/kindgebonden-budget-berekenen/', fouten);
  await p.locator('form[data-calc] [name=inkomen]').fill('24000');
  const kids = p.locator('form[data-calc] [name=aantalKinderen]');
  if (await kids.count()) {
    await kids.fill('1');
    await kids.dispatchEvent('input');
  }
  await p.locator('form[data-calc] button[type=submit]').click();
  const mo = p.locator('.meer-overhouden');
  await mo.waitFor();
  assert.match(await tekst(mo), /geld erbij/i);
  assert.match(await tekst(mo), /kosten omlaag/i);
  assert.equal(await mo.locator('a[href^="/deals/?cat="]').getAttribute('href'), '/deals/?cat=speelgoed');
  assert.equal(await mo.locator('a[href="/zorgverzekering-overstappen/"]').count(), 1);
  await ctx.close();
});

test('geen JavaScript-fouten tijdens de tests', () => {
  assert.deepEqual(fouten, []);
});

test('groter lezen blijft aan en het spiekbriefje bevat uitkomst en volgende stap', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  await p.click('header.site > .wrap > .groter-knop');
  assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).fontSize), '20px');
  await p.reload();
  assert.equal(await p.getAttribute('header.site > .wrap > .groter-knop', 'aria-pressed'), 'true');
  await p.locator('form[data-calc] [name=inkomen]').fill('32000');
  await p.locator('form[data-calc] button[type=submit]').click();
  const [briefje] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-spiek]')]);
  await briefje.waitForLoadState();
  const t = (await briefje.locator('main').innerText()).replace(/\s+/g, ' ');
  assert.match(t, /€ 103 per maand/);
  assert.match(t, /gratis/);
  assert.match(t, /Betaal geen bureau/);
  assert.equal(await briefje.locator('button, .speler, .delen').count(), 0);
  await ctx.close();
});
