// Browsertests: elke feature wordt getest vóórdat de site live gaat.
//   npm run build && npm run test:e2e
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, paginas } from './helpers.js';
import { zzpCheck } from '../../src/calc/zzp.js';
import { KINDERBIJSLAG } from '../../src/calc/params.js';
import { NIEUWSTE_JAAR } from '../../src/calc/params-officieel.js';

let s;
// Tekst ophalen met alle soorten spaties (ook vaste spaties in bedragen) als één spatie
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
// Jaar kiezen bovenaan een rekenhulp (standaard staat het nieuwste jaar aan)
const kiesJaar = async (scope, jaar) => {
  await scope.locator('.jaar-keuze label', { hasText: String(jaar) }).click();
  assert.ok(await scope.locator(`input[name=jaar][value="${jaar}"]`).isChecked(), `jaar ${jaar} gekozen`);
};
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
  const { REKENJAREN } = await import('../../src/calc/params-officieel.js');
  assert.deepEqual(await f.locator('input[name=jaar]').evaluateAll((rs) => rs.map((r) => Number(r.value))), REKENJAREN, 'nieuwste jaar en het jaar ervoor');
  assert.ok(await f.locator('input[name=jaar][value="2027"]').isChecked());
  await kiesJaar(f, 2026);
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
  assert.match(uit, /Kindgebonden budget € 775 p\/m/);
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
    await kiesJaar(f, 2026);
    for (const [k, v] of Object.entries(velden)) await f.locator(`[name=${k}]`).fill(v);
    await f.locator('button[type=submit]').click();
    assert.match(await tekst(p.locator('[data-result]')), verwacht, pad);
    await p.close();
  }
  // Kinderopvang: uurprijs boven maximum wordt afgetopt
  const k = await open(ctx, s.basis + '/kinderopvangtoeslag-berekenen/', fouten);
  await kiesJaar(k.locator('form[data-calc]'), 2026);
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
  const kb = (KINDERBIJSLAG.jaren[NIEUWSTE_JAAR] || KINDERBIJSLAG.perKwartaal).tot6;
  assert.ok((await tekst(b.locator('[data-result]'))).includes(`€ ${kb.toFixed(2).replace('.', ',')} per kwartaal`), `kinderbijslag € ${kb}`);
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
  // Het bedrag hangt af van het jaar: elk jaar geldt een andere zelfstandigenaftrek
  const verwacht = zzpCheck({ winstTotNu: 27000, maand: 8, urencriterium: true, opgegevenInkomen: 22000, huurt: true, kaleHuur: 780 }).verwachtInkomen;
  assert.ok(verwacht > 34000 && verwacht < 35000 && uit.includes(`€ ${verwacht.toLocaleString('nl-NL')}`), `${verwacht}: ${uit}`);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-ics]')]);
  assert.equal(dl.suggestedFilename(), 'toeslagcheck-zzp.ics');
  await ctx.close();
});

test('hulpverleners: eerst de uitkomst, één cliënt controleren, notitie voor het dossier en volgende cliënt', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true });
  const p = await open(ctx, s.basis + '/hulpverleners/', fouten);
  // Wat heb je eraan? Dat staat boven het formulier, met echte bedragen
  const vb = await tekst(p.locator('.hv-vbs'));
  assert.match(vb, /Mist geld/);
  assert.match(vb, /Krijgt te veel/);
  assert.match(vb, /€ \d{3} per maand/);
  assert.equal(await p.locator('a[href*="/aanmelden/"], a[href*="/inloggen/"]').count(), 0);
  // Leeg versturen: duidelijke fout, geen uitkomst
  await p.click('#hv-een button[type=submit]');
  assert.match(await tekst(p.locator('[data-hv-fout]')), /Vul de leeftijd van je cliënt in/);
  await p.fill('#hv-leeftijd', '42');
  await p.fill('#hv-inkomen', '18.500');
  await p.click('label[for=hv-huurt-ja]');
  await p.fill('#hv-kale_huur', '690');
  await p.fill('#hv-voorschot_zorgtoeslag', '140');
  await p.click('#hv-een button[type=submit]');
  const uit = await tekst(p.locator('#hv-uitkomst'));
  assert.match(uit, /Deze cliënt mist waarschijnlijk geld/);
  assert.match(uit, /Vraag huurtoeslag aan in Mijn toeslagen\. Over 2027 kan dat tot en met 31 december 2028/);
  assert.match(await p.locator('#hv-notitie').inputValue(), /Controle toeslagen 2027[\s\S]*Huurtoeslag: krijgt nu € 0, recht op ongeveer € \d{3}[\s\S]*\[ \] Vraag huurtoeslag aan/);
  // Een BSN als cliëntnummer mag niet
  await p.evaluate(() => { document.querySelector('.hv-meer').open = true; });
  await p.fill('#hv-clientnr', '111222333');
  await p.click('#hv-een button[type=submit]');
  assert.match(await tekst(p.locator('[data-hv-fout]')), /lijkt op een BSN/);
  await p.fill('#hv-clientnr', 'A-7');
  await p.click('#hv-een button[type=submit]');
  await p.click('[data-hv-volgende]');
  assert.match(await tekst(p.locator('.tegels')), /Cliënten gecontroleerd 1/);
  assert.match(await tekst(p.locator('article.client')), /A-7/);
  assert.equal(await p.inputValue('#hv-inkomen'), '', 'het formulier is leeg voor de volgende cliënt');
  const [agenda] = await Promise.all([p.waitForEvent('download'), p.click('[data-hv-agenda]')]);
  assert.equal(agenda.suggestedFilename(), 'controles-toeslagen.ics');
  await ctx.close();
});

test('hulpverleners: hele lijst met voorbeeld, filter en export', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true });
  const p = await open(ctx, s.basis + '/hulpverleners/', fouten);
  await p.click('[data-hv=lijst]');
  assert.equal(await p.locator('#hv-een').isVisible(), false);
  await p.click('#pro-voorbeeld');
  assert.match(await tekst(p.locator('.tegels')), /Cliënten gecontroleerd 6/);
  assert.match(await tekst(p.locator('#pro-uitkomst')), /Hier dreigt een terugbetaling/);
  const metActie = await p.locator('article.client').count();
  assert.ok(metActie >= 1 && metActie < 6);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pro-export')]);
  assert.match(dl.suggestedFilename(), /^actielijst-toeslagen-\d{4}-\d{2}-\d{2}\.csv$/);
  await p.uncheck('#pro-filter');
  assert.equal(await p.locator('article.client').count(), 6);
  await ctx.close();
});

test('hulpverleners: alleen netto bedragen, bewaren, en de volgende keer zien wat er is veranderd', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const p = await open(ctx, s.basis + '/hulpverleners/', fouten);
  const verzoeken = []; p.on('request', (r) => verzoeken.push(r.method() + ' ' + r.url()));
  await p.click('[data-hv=lijst]');
  const kop = 'Dossiernummer;Leeftijd;Netto inkomen;Huurwoning;Kale huur;Zorgtoeslag;Huurtoeslag;Gemeente;langdurig_laag_inkomen';
  await p.fill('#pro-invoer', `${kop}\nD-1;45;1300;ja;650;0;0;Enschede;ja\nD-2;61;1390;nee;;140;0;Utrecht;nee`);
  await p.click('#pro-controleer');
  await p.getByText('Enschede geeft ongeveer').waitFor();
  assert.match(await tekst(p.locator('article.client').first()), /D-1.*Minstens € \d+ per maand.*Enschede geeft ongeveer € \d+ per jaar/);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pro-bewaar')]);
  assert.match(dl.suggestedFilename(), /^controle-toeslagen-\d{4}-\d{2}-\d{2}\.csv$/);
  const vorige = await dl.path();
  // De volgende keer: zorgtoeslag geregeld, en er is een cliënt bij
  await p.fill('#pro-invoer', `${kop}\nD-1;45;1300;ja;650;140;0;Enschede;ja\nD-2;61;1390;nee;;140;0;Utrecht;nee\nD-3;30;1200;nee;;0;0;;`);
  await p.click('#pro-controleer');
  await p.locator('#pro-vorige').waitFor();
  await p.setInputFiles('#pro-vorige-bestand', { name: dl.suggestedFilename(), mimeType: 'text/csv', buffer: (await import('node:fs')).readFileSync(vorige) });
  const v = await tekst(p.locator('.hv-verschil'));
  assert.match(v, /1 opgelost 1 nieuw 2 nog open.*€ 1\.680 per jaar meer/);
  assert.equal(await p.locator('article.client').count(), 2, 'D-2 is niet veranderd en staat er dus niet bij');
  assert.match(await tekst(p.locator('article.client').first()), /Opgelost: zorgtoeslag/);
  await p.uncheck('#pro-anders');
  await p.uncheck('#pro-filter');
  assert.equal(await p.locator('article.client').count(), 3);
  // Het verslag noemt iedereen, ook wie in orde is
  assert.equal(await p.locator('.hv-verslag tbody tr').count(), 3);
  assert.equal(await p.locator('.hv-verslag').isVisible(), false, 'alleen bij printen');
  // Een verkeerd bestand: duidelijke melding, de lijst blijft staan
  await p.setInputFiles('#pro-vorige-bestand', { name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('clientnr;inkomen\nZ-9;1') });
  await p.locator('[data-hv-verschil]', { hasText: 'beide lijsten' }).waitFor(); // het bestand wordt eerst ingelezen
  assert.equal(await p.locator('.hv-verslag tbody tr').count(), 3);
  assert.ok(verzoeken.every((r) => r.startsWith(`GET ${s.basis}/`) && !/D-1|1300|Enschede/i.test(r)), 'er gaat niets over een cliënt over de lijn, ook de gemeente niet');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await ctx.close();
});

test('hulpverleners: knop bovenaan, Excel-bestand kiezen, en er wordt alleen geteld dát de controle is gebruikt', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await open(ctx, s.basis + '/hulpverleners/', fouten);
  await p.evaluate(() => { window.gemeld = []; window.goatcounter = { count: (v) => window.gemeld.push(v) }; });
  const buiten = []; p.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith(s.basis)) buiten.push(r.url()); });
  await p.locator('main a[href="#lijst"]').first().click();
  assert.equal(await p.locator('#hv-lijst').isVisible(), true, 'de knop opent de lijst');
  await p.setInputFiles('#pro-bestand', 'test/fixtures/lijst/export.xlsx');
  await p.locator('.tegels').waitFor();
  const gevonden = Number((await tekst(p.locator('.tegels'))).match(/Cliënten gecontroleerd (\d+)/)[1]);
  assert.ok(gevonden >= 2, `${gevonden} cliënten uit Excel`);
  await p.click('[data-hv-start=voorbeeld]');
  assert.match(await tekst(p.locator('.tegels')), /Cliënten gecontroleerd 6/);
  assert.deepEqual(await p.evaluate(() => window.gemeld), ['lijst', 'voorbeeld'].map((n) => ({ path: `hulpverleners-${n}`, title: 'Hulpverleners', event: true })));
  assert.deepEqual(buiten, [], 'niets verlaat het apparaat');
  // Geen Excel: een duidelijke melding met een uitweg. Die blijft staan, ook als de bedragen van de gemeente pas daarna binnenkomen
  const q = await ctx.newPage();
  let door; const wacht = new Promise((r) => { door = r; });
  await q.route(/gemeente-feiten/, async (r) => { await wacht; await r.continue(); });
  await q.goto(s.basis + '/hulpverleners/');
  await q.locator('main a[href="#lijst"]').first().click();
  const gevraagd = q.waitForRequest(/gemeente-feiten/);
  await q.click('[data-hv-start=voorbeeld]');
  await gevraagd;
  await q.setInputFiles('#pro-bestand', { name: 'kapot.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('geen excel') });
  await q.getByText('kunnen dit Excel-bestand niet lezen').waitFor({ timeout: 10000 });
  const binnen = q.waitForResponse(/gemeente-feiten/);
  door(); await (await binnen).finished(); await q.waitForTimeout(300);
  assert.equal(await q.getByText('kunnen dit Excel-bestand niet lezen').isVisible(), true, 'de melding blijft staan');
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
  await p.click('[data-uitleg] [data-start]');
  await p.waitForFunction(() => /^1\//.test(document.querySelector('[data-uitleg] .speler-teller')?.textContent || ''));
  await p.click('[data-uitleg] [data-volgende]');
  await p.waitForTimeout(600);
  assert.match(await tekst(p.locator('[data-uitleg] .speler-tekst')), /Goed nieuws/);
  assert.match((await p.locator('[data-uitleg] .speler-tekstversie').textContent()).replace(/\s+/g, ' '), /€ 140 per maand/);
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
  const manifest = { buddy: Object.fromEntries(Object.keys(SEGMENTEN).map((k) => [k, { src: `/video/buddy/${k}.webm`, stem: 'voxcpm2-man-rustig' }])) };
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  await ctx.route('**/video/manifest.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manifest) }));
  await ctx.route('**/video/buddy/*.webm', (r) => r.fulfill({ status: 200, contentType: 'video/webm', body: clip }));
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  await p.locator('[name=inkomen]').fill('20000');
  await p.locator('button[type=submit]').click();
  await p.waitForSelector('.speler-video');
  assert.match(await tekst(p.locator('.speler-video .ai-label')), /AI-gegenereerde video/);
  await p.click('.speler-video [data-start]');
  assert.equal(await tekst(p.locator('.speler-video .speler-teller')), '1/5');
  await p.click('.speler-video [data-volgende]');
  assert.match(await tekst(p.locator('.video-ondertitel')), /€ 140 per maand/);
  assert.match(await p.locator('.speler-video video').getAttribute('src'), /\/video\/buddy\/ja\.webm$/);
  await ctx.close();
});

test('voorschotcheck: te hoog, klopt en te laag', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  await kiesJaar(p.locator('form[data-calc]'), 2026);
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
  await kiesJaar(p.locator(F), 2026);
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
  assert.match(await tekst(strook), /Aanvragen over 2026 kan tot en met 31 december 2027/);
  // Buddy staat als coach direct onder de uitkomst
  await p.locator('.uitleg-blok .speler').waitFor();
  assert.ok(await p.evaluate(() => document.querySelector('.resultaat.totaal').nextElementSibling.classList.contains('uitleg-blok')));
  const [briefje] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-spiek]')]);
  await briefje.waitForLoadState();
  assert.equal(await briefje.locator('.jaarstrook li').count(), 12);
  assert.equal(await briefje.locator('.speler').count(), 0);
  await ctx.close();
});

test('meer overhouden: na de uitkomst geld erbij, kosten omlaag en Mijn Buddy', async () => {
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
  assert.match(await tekst(mo), /vaste lasten omlaag/i);
  assert.equal(await mo.locator('a[href="/mijn-buddy/"]').count(), 1);
  assert.equal(await mo.locator('a[href="/brief-uitleggen/"]').count(), 1);
  assert.equal(await mo.locator('a[href="/zorgverzekering-overstappen/"]').count(), 1);
  assert.equal(await mo.locator('a[href^="/deals/"]').count(), 0);
  await ctx.close();
});

test('kop en menu passen op elke breedte, ook met groter lezen', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  for (const groot of [false, true]) {
    if (groot) await p.evaluate(() => document.documentElement.classList.add('groot'));
    for (const breed of [320, 390, 768, 901, 1024, 1199, 1200, 1280, 1366, 1440, 1920]) {
      await p.setViewportSize({ width: breed, height: 800 });
      const uit = await p.evaluate(() => [...document.querySelectorAll('header.site > .wrap a, header.site > .wrap button')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.textContent.trim()));
      assert.deepEqual(uit, [], `${breed}px${groot ? ' (groter lezen)' : ''}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `geen zijwaarts schuiven op ${breed}px${groot ? ' (groter lezen)' : ''}`);
    }
  }
  await ctx.close();
});

test('startpagina: de vragen van de Snelcheck staan in het eerste scherm, met de foto erboven', async () => {
  for (const [width, height, vragen] of [[1366, 768, 3], [1280, 720, 3], [390, 844, 1], [360, 740, 1]]) {
    const ctx = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    for (const pad of ['/', '/en/']) {
      const p = await open(ctx, s.basis + pad, fouten);
      await p.evaluate(() => document.fonts.ready);
      const onder = await p.locator('[data-snelcheck] fieldset').evaluateAll((l) => l.map((f) => { const r = f.querySelector('.sc-keuze').getBoundingClientRect(); return Math.round(r.bottom); }));
      assert.ok(onder.slice(0, vragen).every((y) => y <= height), `${pad} ${width}x${height}: ${onder}`);
      if (await p.locator('.tafel img').count()) assert.ok(await p.locator('.tafel img').evaluate((i) => i.complete && i.naturalWidth > 0 && i.alt.length > 40), pad);
      await p.close();
    }
    await ctx.close();
  }
});

test('startpagina: de twee ingangen staan in het eerste scherm, en daaronder zie je hoe het werkt', async () => {
  for (const [width, height] of [[1280, 900], [1366, 768], [768, 1024], [390, 844], [360, 740]]) {
    const ctx = await s.browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const p = await open(ctx, s.basis + '/', fouten);
    await p.evaluate(() => document.fonts.ready);
    const in1 = await p.locator('.ingangen a').evaluateAll((l) => l.map((e) => ({ t: e.textContent, u: e.getAttribute('href'), onder: e.getBoundingClientRect().bottom, past: e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight + 1 })));
    assert.deepEqual(in1.map((x) => [x.t, x.u]), [['Waar heb ik recht op? ToeslagenRadar', '#sc-kop'], ['Een brief gekregen? BriefBuddy', '/brief-uitleggen/']]);
    assert.ok(in1.every((x) => x.onder < height && x.past), `${width}x${height}: ${JSON.stringify(in1)}`);
    // De belofte en de knop naar de Radar: ook zonder een vraag te beantwoorden
    assert.equal(await p.locator('h1').innerText(), 'Laat geen geld liggen');
    const start = p.locator('[data-sc-uitkomst] .knop');
    if (height >= 900 && width > 1000) assert.ok((await start.boundingBox()).y + 40 < height, `${width}: startknop in het eerste scherm`);
    assert.deepEqual([await start.innerText(), await start.getAttribute('href')], ['Start de gratis ToeslagenRadar', '/toeslagenradar/']);
    assert.deepEqual(await p.locator('.zo-werkt h3').allTextContents(), ['Beantwoord een paar vragen', 'Zie waar je kans op maakt', 'Regel het met onze hulp']);
    // Het voorbeeld in elk plaatje past erin
    assert.ok(await p.locator('.zw-beeld').evaluateAll((l) => l.every((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)), `${width}: plaatje loopt over`);
    await ctx.close();
  }
});

test('menu: elke naam zegt op de telefoon wat je er doet', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  await p.locator('.menu-knop').click();
  const punten = p.locator('#hoofdmenu > a');
  assert.deepEqual(await punten.evaluateAll((l) => l.map((e) => e.getAttribute('href'))), ['/', '/brief-uitleggen/', '/besparen/', '/familie/', '/mijn-buddy/', '/vraag/', '/hulpverleners/']);
  assert.ok(await punten.locator('small').evaluateAll((l) => l.length === 7 && l.every((e) => e.offsetHeight > 0 && e.textContent.length > 10)));
  await ctx.close();
});

test('startpagina: laat meteen zien wat er na het bedrag komt', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  const v = p.locator('#stappen');
  for (const u of ['/toeslagenradar/', '/regelingen-gemeente/', '/toeslagen-aanvragen/', '/brief-uitleggen/', '/brief-maken/', '/herinneringen/']) assert.equal(await v.locator(`a[href="${u}"]`).count(), 1, u);
  assert.match(await tekst(v), /Bezwaar maken kan tot en met \d+ [a-z]+ 20\d\d/);
  await ctx.close();
});

test('drie manieren: home, de balk op de onderdelen en het menu vertellen hetzelfde verhaal', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/', fouten);
  // Elke manier heeft precies één groene knop; de rest zijn gewone links
  const delen = p.locator('#stappen .stap-deel');
  assert.deepEqual(await delen.locator('h3').allTextContents(), ['Krijg wat je toekomt', 'Betaal niets terug', 'Verlaag je vaste lasten']);
  assert.deepEqual(await delen.locator('.knop').evaluateAll((els) => els.map((e) => e.getAttribute('href'))), ['/toeslagenradar/', '/brief-uitleggen/', '/besparen/']);
  for (const u of ['#check', '/toeslag-terugbetalen/', '/zorgverzekering-overstappen/']) assert.equal(await delen.locator(`a[href="${u}"]`).count(), 1, u);
  assert.equal(await p.locator('#stappen a[href="/mijn-buddy/"]').count(), 1);
  for (const [pad, stap] of [['/zorgtoeslag-berekenen/', 1], ['/toeslag-terugbetalen/', 2], ['/besparen/', 3], ['/energie-besparen/', 3]]) {
    await p.goto(s.basis + pad);
    assert.equal(await p.locator('.stappenbalk .sb-stap.nu').count(), 1, pad);
    assert.match(await tekst(p.locator('.stappenbalk .sb-stap.nu')), new RegExp(['Krijg wat je toekomt', 'Betaal niets terug', 'Vaste lasten omlaag'][stap - 1]), pad);
  }
  // Geen verwijzingen meer naar onderdelen die weg zijn
  for (const pad of ['/', '/besparen/', '/familie/', '/mijn-buddy/']) {
    await p.goto(s.basis + pad);
    assert.equal(await p.locator('a[href^="/deals/"], a[href^="/pro/"], a[href="/familie/app/"], a[href="/familie/prijzen/"]').count(), 0, pad);
  }
  // Oude adressen komen uit bij het nieuwe onderdeel (een eigen tabblad: een
  // onbekend oud adres geeft eerst bewust een 404)
  const oud = await ctx.newPage();
  for (const [van, naar] of [['/deals/', '/besparen/'], ['/deals/jagers/', '/mijn-buddy/'], ['/pro/check/', '/hulpverleners/'], ['/familie/app/', '/familie/'], ['/deals/p/bestaat-niet/', '/besparen/']]) {
    await oud.goto(s.basis + van);
    await oud.waitForURL((u) => u.pathname === naar);
  }
  await ctx.close();
});

test('snel verder scrollen na een tik in een veld: de pagina springt niet terug', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/mijn-buddy/', fouten);
  await p.locator('[data-kind-erbij]').click();
  await p.locator('#mb-kind-0').focus();
  await p.evaluate(() => scrollTo({ top: document.body.scrollHeight / 2, behavior: 'instant' }));
  const y = await p.evaluate(() => scrollY);
  await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => scrollY), y);
  await ctx.close();
});

test('Mijn Buddy: na het typen van een naam meteen afvinken werkt, met muis en met vinger', async () => {
  const over3 = new Date(); over3.setMonth(over3.getMonth() + 3, 1); // over drie maanden 12 jaar
  const geboren = `${over3.getFullYear() - 12}-${String(over3.getMonth() + 1).padStart(2, '0')}`;
  for (const vinger of [false, true]) {
    const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: vinger });
    const p = await open(ctx, s.basis + '/mijn-buddy/', fouten);
    await p.locator('[data-kind-erbij]').click();
    await p.locator('#mb-kind-0').fill(geboren);
    await p.locator('[data-kindnaam]').first().pressSequentially('Sam');
    const vak = p.locator('[data-gedaan]').first();
    const id = await vak.getAttribute('id');
    const label = p.locator('.mb-gedaan').first();
    if (vinger) await label.tap(); else await label.click({ delay: 60 });
    await p.locator('.mb-teller', { hasText: '1 gedaan' }).waitFor();
    assert.equal(await p.locator('[data-gedaan]:checked').count(), 1);
    assert.match(await p.locator('[data-mb-tijdlijn]').textContent(), /Sam wordt 12/, 'de naam staat bij de datums');
    assert.equal(await p.evaluate(() => document.activeElement?.id), id, 'je blijft op het vinkje staan');
    await ctx.close();
  }
});

test('Mijn Buddy: profiel invullen geeft momenten, bewaard na herladen, agendabestand en wissen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', acceptDownloads: true });
  const p = await open(ctx, s.basis + '/mijn-buddy/', fouten);
  const app = p.locator('[data-mijn-buddy]');
  await app.locator('[data-mb-tijdlijn] .mb-moment').first().waitFor();
  const zonder = await app.locator('.mb-moment').count();
  await app.locator('input[name=huurt][value=true]').check({ force: true });
  await app.locator('[data-kind-erbij]').click();
  await p.locator('#mb-kind-0').fill('2015-05');
  await p.locator('#mb-kind-0').dispatchEvent('change');
  const met = await app.locator('.mb-moment').count();
  assert.ok(met > zonder, `${met} momenten met huur en kind, ${zonder} zonder`);
  // textContent: verderop in het jaar staat een moment ingeklapt onder 'Toon ook de … datums daarna'
  assert.match(await app.locator('[data-mb-tijdlijn]').textContent(), /Huur veranderd per 1 juli/);
  // Elk moment heeft een stapkleur en een knop naar de rekenhulp
  assert.equal(await app.locator('.mb-moment:not(.s1):not(.s2):not(.s3)').count(), 0);
  assert.equal(await app.locator('.mb-moment a[href^="https://calendar.google.com/"]').count(), met);
  // Afvinken telt mee en blijft na herladen
  await app.locator('[data-gedaan]').first().check({ force: true });
  await p.reload();
  await p.locator('[data-mb-tijdlijn] .mb-moment').first().waitFor();
  assert.equal(await p.locator('input[name=huurt][value=true]').isChecked(), true);
  assert.equal(await p.locator('#mb-kind-0').inputValue(), '2015-05');
  assert.equal(await p.locator('[data-gedaan]:checked').count(), 1);
  assert.match(await tekst(p.locator('.mb-teller')), /1 gedaan/);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-mb-ics]')]);
  assert.equal(dl.suggestedFilename(), 'mijn-buddy.ics');
  const { readFileSync } = await import('node:fs');
  const ics = readFileSync(await dl.path(), 'utf8');
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, met - 1);
  assert.ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
  p.once('dialog', (d) => d.accept());
  await p.click('.mb-meer summary');
  await p.click('[data-mb-wis]');
  assert.equal(await p.evaluate(() => localStorage.getItem('toeslagbuddy-buddy-v1')), null);
  assert.equal(await p.locator('input[name=huurt][value=true]').isChecked(), false);
  await ctx.close();
});

test('brief van Toeslagen: brief kiezen, termijn in de agenda en betalingsregeling', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', acceptDownloads: true });
  const p = await open(ctx, s.basis + '/brief-van-toeslagen/', fouten);
  const app = p.locator('[data-brief-hulp]');
  await app.locator('input[name=brief]').first().waitFor({ state: 'attached' });
  assert.equal(await app.locator('input[name=brief]').count(), 8);
  // Zonder force: dan scrolt de browser ook als de Helder-knop erboven zweeft, net als een bezoeker
  const kies = (w) => app.locator('label.bh-keuze', { has: p.locator(`input[value=${w}]`) }).click();
  await kies('definitief');
  assert.match(await tekst(app.locator('[data-bh-uitleg]')), /Definitieve berekening/);
  assert.match(p.url(), /#definitief$/);
  // 6 weken na de datum op de brief, in de toekomst
  const d = new Date(Date.now() + 5 * 864e5);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await p.locator('#bh-datum').fill(iso);
  await p.locator('#bh-datum').dispatchEvent('change');
  assert.match(await tekst(app.locator('.bh-datum')), /Bezwaar maken kan tot en met .* Nog 47 dagen/);
  assert.match(await app.locator('.bh-datum a[href^="https://calendar.google.com/"]').getAttribute('href'), /bezwaar/i);
  const [dl] = await Promise.all([p.waitForEvent('download'), app.locator('[data-bh-ics]').click()]);
  assert.equal(dl.suggestedFilename(), 'toeslagen-definitief.ics');
  // Aanmaning: spoed en hulplijn
  await kies('aanmaning');
  assert.match(await tekst(app.locator('.bh-spoed')), /0800 0543/);
  // Betalingsregeling
  const f = p.locator('[data-bh-regeling]');
  await f.locator('[name=bedrag]').fill('1200');
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(f.locator('[data-bh-uitkomst]')), /€ 50 .*24 maanden.*rente: € 49.*€ 1\.249/);
  await f.locator('[name=bedrag]').fill('');
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(f.locator('[role=alert]')), /Vul het bedrag in/);
  assert.ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
  // Direct naar een brief via de link
  const p2 = await open(ctx, s.basis + '/brief-van-toeslagen/#dwangbevel', fouten);
  await p2.locator('[data-bh-uitleg]').waitFor();
  assert.equal(await p2.locator('input[name=brief][value=dwangbevel]').isChecked(), true);
  assert.equal(await p2.locator('details#dwangbevel').getAttribute('open'), '');
  await ctx.close();
});

test('eigen risico: snelkeuze, winst en verlies', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/eigen-risico-berekenen/', fouten);
  const f = p.locator('[data-eigen-risico]');
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(f.locator('[role=alert]')), /korting per maand/);
  await f.locator('[name=korting]').fill('20');
  await f.locator('button[type=submit]').click();
  const uit = f.locator('[data-er-uitkomst]');
  assert.match(await tekst(uit), /win je € 240/);
  assert.match(await tekst(uit), /onder € 640/);
  await f.locator('[data-kosten="900"]').click();
  assert.match(await tekst(uit), /kost het je € 260 extra/);
  await f.locator('input[name=extra][value="100"]').check({ force: true });
  assert.match(await tekst(uit), /Vul de korting in die bij € 100 hoort/);
  await f.locator('[name=korting]').fill('5');
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(uit), /€ 100 vrijwillig/);
  assert.ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
  await ctx.close();
});

test('jaarkeuze: 2027 met de officiële tabellen, 2026 voor terugbetalen', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/zorgtoeslag-berekenen/', fouten);
  const f = p.locator('form[data-calc]');
  await f.locator('[name=inkomen]').fill('30500');
  await f.locator('button[type=submit]').click();
  // Officiële tabel 2027 (Dienst Toeslagen): tot € 30.500 alleenstaand € 140
  assert.match(await tekst(p.locator('[data-result] .resultaat').first()), /€ 140 per maand .*indicatie 2027/);
  await kiesJaar(f, 2026);
  await f.locator('button[type=submit]').click();
  assert.match(await tekst(p.locator('[data-result] .resultaat').first()), /indicatie 2026/);
  await p.close();
  // Kinderopvang 2027: maximale uurprijs dagopvang € 11,60, tot € 71.903 96%
  const k = await open(ctx, s.basis + '/kinderopvangtoeslag-berekenen/', fouten);
  const kf = k.locator('form[data-calc]');
  await kf.locator('[name=inkomen]').fill('40000');
  const rij = kf.locator('[data-opvang-rij]').first();
  if (!(await rij.count())) await kf.locator('[data-opvang-erbij]').click();
  await kf.locator('[data-opvang-rij] [name=uren]').first().fill('100');
  await kf.locator('[data-opvang-rij] [name=uurprijs]').first().fill('12');
  await kf.locator('button[type=submit]').click();
  assert.match(await tekst(k.locator('[data-result] .resultaat').first()), /€ 1\.113,60 per maand/);
  // Kindgebonden budget 2027: de bedragen uit de Staatscourant (€ 2.716 per kind, met toeslagpartner)
  const g = await open(ctx, s.basis + '/kindgebonden-budget-berekenen/', fouten);
  const gf = g.locator('form[data-calc]');
  await gf.locator('[name=inkomen]').fill('25000');
  await gf.locator('[name=aantalKinderen]').fill('1');
  await gf.locator('button[type=submit]').click();
  const kgb = await tekst(g.locator('[data-result]'));
  assert.match(kgb, /€ 226 per maand/);
  assert.match(kgb, /indicatie 2027/);
  assert.doesNotMatch(kgb, /nog niet bekend/);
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
  await kiesJaar(p.locator('form[data-calc]'), 2026);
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

test('klikken voordat de code geladen is zet nooit invoer in het webadres', async () => {
  const ctx = await s.browser.newContext();
  await ctx.route(/\/js\/.*\.js/, (r) => r.abort());
  for (const [pad, veld] of [['/zorgtoeslag-berekenen/', '[name=inkomen]'], ['/contact/', '[name=email]'], ['/brief-uitleggen/', 'textarea']]) {
    const p = await ctx.newPage();
    await p.goto(s.basis + pad);
    const f = p.locator('main form').filter({ has: p.locator(veld) }).first();
    await f.locator(veld).first().fill(veld === '[name=inkomen]' ? '24000' : 'geheim@example.nl');
    await f.evaluate((el) => el.requestSubmit());
    await p.waitForTimeout(300);
    assert.equal(p.url(), s.basis + pad);
    await p.close();
  }
  await ctx.close();
});

test('licht is de standaard, ook als het apparaat donker staat; donker is een eigen keuze', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  const p = await ctx.newPage();
  const achtergrond = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.goto(s.basis + '/');
  assert.equal(await achtergrond(), 'rgb(255, 255, 255)');
  const knop = p.getByRole('button', { name: 'Donkere weergave' });
  assert.equal(await knop.getAttribute('aria-pressed'), 'false');
  await knop.click();
  assert.equal(await knop.getAttribute('aria-pressed'), 'true');
  assert.equal(await achtergrond(), 'rgb(15, 28, 40)');
  await p.goto(s.basis + '/zorgtoeslag-berekenen/');
  assert.equal(await achtergrond(), 'rgb(15, 28, 40)');
  await p.getByRole('button', { name: 'Donkere weergave' }).click();
  await p.reload();
  assert.equal(await achtergrond(), 'rgb(255, 255, 255)');
  await ctx.close();
});

test('een melding met een laatste dag verdwijnt de dag erna, ook zonder nieuwe bouw', async () => {
  const ctx = await s.browser.newContext(), p = await ctx.newPage();
  await p.route('**/contact/', async (r) => {
    const a = await r.fetch();
    await r.fulfill({ response: a, body: (await a.text()).replace(/<main[^>]*>/, (m) => `${m}<p id="oud" data-tot="2020-12-31">voorbij</p><p id="nog" data-tot="2099-12-31">geldt nog</p>`) });
  });
  await p.goto(`${s.basis}/contact/`);
  await p.locator('#oud').waitFor({ state: 'hidden' });
  assert.equal(await p.locator('#nog').isVisible(), true);
  await ctx.close();
});

test('niet meetellen: de link zet het tellen uit op dit apparaat, en weer aan als je dat wilt', async () => {
  const ctx = await s.browser.newContext();
  const geteld = [];
  await ctx.route(/rpc\/tel_bezoek/, (r) => { geteld.push(r.request().postData()); return r.fulfill({ status: 200, body: '' }); });
  await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); const u = navigator.userAgent.replace('Headless', ''); Object.defineProperty(navigator, 'userAgent', { get: () => u }); });
  const p = await ctx.newPage();
  await p.goto(`${s.basis}/privacy/#niet-meetellen`);
  await p.waitForFunction(() => /telt niet mee/.test(document.querySelector('[data-meetellen]')?.innerText || ''));
  await p.waitForTimeout(400);
  assert.ok(await p.locator('[data-meetellen]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'de bevestiging staat in beeld');
  await p.goto(`${s.basis}/over/`);
  await p.waitForTimeout(600);
  assert.deepEqual(geteld, [], 'geen enkele telling');
  await p.goto(`${s.basis}/privacy/`);
  await p.click('[data-meetellen] button');
  assert.match(await p.innerText('[data-meetellen]'), /Dit apparaat telt mee/);
  assert.equal(await p.evaluate(() => localStorage.length), 0, 'er blijft niets achter');
  await ctx.close();
});
