// Browsertests voor DealBuddy (/deals/): filteren, kaarten, productgrafiek,
// prijsalarm → volglijst, vluchtkalender, export/import, jagers, live zoeken
// (met nagebootste SSE) en toegankelijkheid op alle deals-pagina's.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { start, open, axeBron } from './helpers.js';

const DIST = join(import.meta.dirname, '../../dist');
let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ');
before(async () => (s = await start()));
after(async () => {
  await s.stop();
  assert.deepEqual(fouten, [], 'geen JavaScript-fouten');
});

// Alle vaste pagina's, en van de product- en bewijspagina's (honderden, allemaal
// hetzelfde sjabloon) een vaste steekproef verspreid over de lijst.
const steekproef = (lijst, n = 12) => (lijst.length <= n ? lijst : Array.from({ length: n }, (_, i) => lijst[Math.floor((i * lijst.length) / n)]));
async function dealsPaginas() {
  const uit = ['/deals/', '/deals/vluchten/', '/deals/volglijst/', '/deals/jagers/', '/deals/over/'];
  for (const map of ['p', 'bewijs']) {
    const alle = (await readdir(join(DIST, 'deals', map))).sort();
    for (const d of steekproef(alle)) uit.push(`/deals/${map}/${d}/`);
  }
  return uit;
}

test('deals: alles is de start, filteren op categorie en echte korting, zoeken, brug naar toeslagen', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/', fouten);
  const chips = p.locator('.chips .chip');
  assert.equal(await chips.first().innerText(), 'Alles');
  assert.equal(await chips.first().getAttribute('aria-pressed'), 'true');
  // Eerst geld erbij: brug naar de toeslagen
  assert.match(await tekst(p.locator('.brug')), /snelcheck/i);
  const zichtbaar = p.locator('.deal-kaart:visible');
  const nAlles = await zichtbaar.count();
  assert.ok(nAlles > 0);
  assert.equal(await p.locator('[data-teller]').innerText(), String(nAlles));
  // Elke categorie-chip filtert op die categorie
  const tweede = await chips.nth(1).getAttribute('data-cat');
  await chips.nth(1).click();
  for (const c of await zichtbaar.all()) assert.equal(await c.getAttribute('data-categorie'), tweede);
  // Schuif: alleen kaarten met minstens 20% echte korting (en nooit meer dan eerst)
  await p.click('.chip[data-cat=""]');
  await p.locator('#deals-min').fill('20');
  assert.equal(await p.locator('[data-min-uit]').innerText(), '20');
  assert.ok((await zichtbaar.count()) <= nAlles);
  for (const c of await zichtbaar.all()) assert.ok(Number(await c.getAttribute('data-korting')) >= 20);
  await p.locator('#deals-min').fill('0');
  // Zoeken op een woord uit de eerste titel
  const woord = (await zichtbaar.first().locator('h3').innerText()).split(/\s+/).find((w) => w.length > 4) || '';
  await p.locator('#deals-zoek').fill(woord);
  assert.ok((await zichtbaar.count()) >= 1);
  await ctx.close();
});

test('deals: categorie uit de link (?cat=) wordt gekozen', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const eerste = await (async () => { const p = await open(ctx, s.basis + '/deals/', fouten); const c = await p.locator('.chips .chip').nth(1).getAttribute('data-cat'); await p.close(); return c; })();
  const p = await open(ctx, s.basis + `/deals/?cat=${eerste}`, fouten);
  assert.equal(await p.locator(`.chip[data-cat="${eerste}"]`).getAttribute('aria-pressed'), 'true');
  for (const c of await p.locator('.deal-kaart:visible').all()) assert.equal(await c.getAttribute('data-categorie'), eerste);
  await ctx.close();
});

test('deals: kaart toont totaal incl. verzending, gangbare prijs of "nieuw gevolgd", partnerlink en volgen', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/', fouten);
  const kaart = p.locator('.deal-kaart:visible').first();
  const t = await tekst(kaart);
  assert.match(t, /€ \d+,\d\d (incl\. € \d+,\d\d verzending|incl\. gratis verzending|verzendkosten onbekend|Rechtstreeks|.*indicatie)/);
  assert.match(t, /Gangbare prijs: € \d|Nieuw gevolgd/);
  const link = kaart.locator('a.deal-knop');
  if (await link.count()) assert.equal(await link.getAttribute('rel'), 'sponsored nofollow noopener');
  const volg = kaart.locator('.volg-knop');
  const id = await kaart.getAttribute('data-id');
  await volg.click();
  assert.equal(await volg.getAttribute('aria-pressed'), 'true');
  await p.reload();
  assert.equal(await p.locator(`.deal-kaart[data-id="${id}"] .volg-knop`).getAttribute('aria-pressed'), 'true', 'blijft gevolgd na herladen');
  await ctx.close();
});

test('product: grafiek per winkel, periode, winkel uitzetten, tooltip; alarm naar volglijst', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
  const p = await open(ctx, s.basis + '/deals/p/eau-de-parfum-bloesem-50-ml/', fouten);
  const lijnen = p.locator('[data-pg-teken] .pg-lijn');
  const n = await lijnen.count();
  assert.ok(n >= 4, `${n} winkels`);
  assert.match(await p.locator('[data-pg-teken] svg').getAttribute('aria-label'), /Prijsverloop bij \d winkels/);
  assert.ok(await p.locator('.gr-gangbaar').count());
  assert.ok(await p.locator('.gr-l30').count());
  assert.ok(await p.locator('.badge-demo').first().isVisible());
  // Periode
  await p.click('[data-periode="30"]');
  assert.equal(await p.locator('[data-periode="30"]').getAttribute('aria-pressed'), 'true');
  assert.equal(await p.locator('[data-periode="90"]').getAttribute('aria-pressed'), 'false');
  await p.click('[data-periode="alles"]');
  // Winkel uitzetten
  await p.locator('.pg-winkel').first().click();
  assert.equal(await lijnen.count(), n - 1);
  assert.equal(await p.locator('.pg-winkel').first().getAttribute('aria-pressed'), 'false');
  await p.locator('.pg-winkel').first().click();
  assert.equal(await lijnen.count(), n);
  // Tooltip met aanraken
  const box = await p.locator('[data-pg-teken] svg').boundingBox();
  await p.touchscreen.tap(box.x + box.width * 0.7, box.y + box.height * 0.5);
  const tip = p.locator('[data-pg-tip]');
  assert.ok(await tip.isVisible());
  assert.match(await tekst(tip), /€ \d+,\d\d/);
  assert.match(await tekst(tip), /verzending/);
  // Tekstalternatief
  await p.click('.pg-tabel summary');
  assert.ok((await p.locator('.pg-tabel tbody tr').count()) > 4);
  // Alarm
  await p.locator('#alarm-korting').fill('30');
  assert.equal(await p.locator('[data-alarm-uit]').innerText(), '30');
  await p.locator('#alarm-max').fill('45,50');
  await p.click('[data-alarm] button[type=submit]');
  assert.match(await p.locator('[data-alarm-status]').innerText(), /Bewaard/);
  await p.goto(s.basis + '/deals/volglijst/');
  const item = p.locator('.volg-item').first();
  await item.waitFor();
  assert.match(await tekst(item), /Bloesem/);
  assert.match(await tekst(item), /≥ 30% onder gangbaar · max\. € 45,50/);
  assert.match(await tekst(item), /Nu: € \d/);
  await ctx.close();
});

test('vluchten: prijskalender, andere route kiezen, route volgen', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/vluchten/', fouten);
  assert.ok((await p.locator('.kalender td.kal-dag').count()) >= 28);
  assert.match(await tekst(p.locator('.vlucht-noot')), /indicatie/);
  await p.waitForSelector('[data-vluchten][data-geladen]');
  await p.selectOption('[name=naar]', 'LIS');
  await p.click('[data-vluchten] button[type=submit]');
  assert.match(await tekst(p.locator('.kalender caption')), /Laagste prijs per vertrekdag/);
  assert.match(await tekst(p.locator('[data-vlucht-resultaat] h2').first()), /Amsterdam → Lissabon/);
  assert.match(p.url(), /route=AMS-LIS/);
  const n = await p.locator('.goedkoopst li').count();
  assert.ok(n >= 1 && n <= 5, `${n} vertrekdagen`);
  await p.click('[data-vlucht-alarm]');
  assert.match(await p.locator('[data-vlucht-status]').innerText(), /Gevolgd/);
  // Andere vertrekplaats: alleen bestemmingen die vanaf daar gevolgd worden
  await p.selectOption('[name=van]', 'RTM');
  const naar = await p.$$eval('[name=naar] option', (o) => o.map((x) => x.value));
  assert.ok(!naar.includes('NYC'), 'geen niet-bestaande route te kiezen');
  assert.match(await tekst(p.locator('[data-vlucht-resultaat] h2').first()), /Rotterdam →/);
  // Elke prijs in de kalender is een werkende zoeklink
  assert.match(await p.locator('.kalender .kal-link').first().getAttribute('href'), /^https:\/\//);
  await ctx.close();
});

test('volglijst: exporteren en importeren als JSON', async () => {
  const ctx = await s.browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/volglijst/', fouten);
  // Wachten tot de (echte, dus grotere) prijsindex geladen is
  await p.waitForFunction(() => /Je volgt nog niets/.test(document.querySelector('[data-volglijst]').textContent));
  const bestand = JSON.stringify({ soort: 'dealbuddy-volglijst', regels: [{ type: 'vlucht', waarde: 'AMS-BCN', minKorting: 15 }, { type: 'categorie', waarde: 'parfum', minKorting: 10 }, { type: 'onzin' }] });
  await p.locator('[data-import]').setInputFiles({ name: 'v.json', mimeType: 'application/json', buffer: Buffer.from(bestand) });
  await p.waitForFunction(() => /2 regel\(s\) geïmporteerd/.test(document.querySelector('[data-volg-status]').textContent));
  assert.equal(await p.locator('.volg-item').count(), 2);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export]')]);
  const json = JSON.parse(await readFile(await dl.path(), 'utf8'));
  assert.equal(json.regels.length, 2);
  assert.ok(json.regels.some((r) => r.waarde === 'AMS-BCN'));
  await p.locator('.volg-item').first().locator('[data-weg]').click();
  assert.equal(await p.locator('.volg-item').count(), 1);
  // Kapot bestand
  await p.locator('[data-import]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('geen json') });
  await p.waitForFunction(() => /kan ik niet lezen/.test(document.querySelector('[data-volg-status]').textContent));
  await ctx.close();
});

test('jagers: opdracht in gewone taal, bevestigen en aanpassen, rapport en tijdlijn', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/jagers/', fouten);
  await p.locator('#jager-opdracht').fill('Maison Lumière Bloesem 50 ml onder €70 incl. verzending');
  await p.click('[data-jager-form] button[type=submit]');
  const kaart = p.locator('[data-bevestig]');
  assert.match(await tekst(kaart), /Klopt dit\?/);
  assert.equal(await p.locator('#c-maxTotaal').inputValue(), '70');
  assert.equal(await p.locator('#c-merk').inputValue(), 'Maison Lumière');
  assert.equal(await p.locator('#c-inhoud').inputValue(), '50');
  await p.locator('#c-maxTotaal').fill('90');
  assert.match(await tekst(p.locator('[data-samenvatting]')), /max\. € 90 incl\. verzending/);
  await p.click('[data-criteria] button[type=submit]');
  const jager = p.locator('.jager-kaart').first();
  await jager.waitFor();
  assert.match(await tekst(jager), /agent actief/);
  assert.match(await tekst(jager), /bronnen doorzocht/);
  assert.match(await tekst(jager), /Beste prijs nu: € \d/);
  assert.match(await jager.locator('[data-oordeel]').innerText(), /Nu kopen|Wachten|Nep-korting|Nog te weinig data/);
  // Vlucht via voorbeeld
  await p.click('[data-voorbeeld^="vlucht"]');
  assert.equal(await p.locator('#c-van').inputValue(), 'AMS');
  assert.equal(await p.locator('#c-naar').inputValue(), 'LIS');
  await p.click('[data-criteria] button[type=submit]');
  assert.equal(await p.locator('.jager-kaart').count(), 2);
  // Herladen: jagers draaien opnieuw; tijdlijn bestaat
  await p.reload();
  await p.locator('.jager-kaart').first().waitFor();
  assert.equal(await p.locator('.jager-kaart').count(), 2);
  await p.locator('.jager-kaart').nth(1).locator('details summary').click();
  assert.ok((await p.locator('.jager-kaart').nth(1).locator('.tijdlijn li').count()) >= 1);
  // Pauzeren en verwijderen
  await p.locator('.jager-kaart').first().locator('[data-actie=pauze]').click();
  assert.match(await tekst(p.locator('.jager-kaart').first()), /gepauzeerd/);
  await p.locator('.jager-kaart').first().locator('[data-actie=weg]').click();
  assert.equal(await p.locator('.jager-kaart').count(), 1);
  await ctx.close();
});

test('jagers: "Ik ben er weer" na een vorig bezoek met een ander rapport', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(`jagers: ${e.message}`));
  await p.addInitScript(() => {
    if (sessionStorage.getItem('klaar')) return;
    sessionStorage.setItem('klaar', '1');
    const c = { tekst: 'yogamat', soort: 'product', zoekterm: 'yogamat', merk: null, inhoud: null, variant: null, categorie: 'sport', maxTotaal: null, minKorting: null, inclusiefVerzending: true, vlucht: null, uitsluiten: [] };
    const oud = { tijd: '2026-01-01T10:00:00Z', beste: { titel: 'Yogamat extra dik 8 mm', winkel: 'Oud', totaal: 99, pagina: '/deals/' }, oordeel: { soort: 'wachten', tekst: 'Wachten', reden: '' }, cijfers: { bronnen: 1, prijzen: 1 }, alternatieven: [], trend: { richting: 'stabiel' }, spark: [] };
    localStorage.setItem('dealbuddy-jagers', JSON.stringify([{ id: 'j1', omschrijving: 'yogamat', criteria: c, aangemaakt: '2026-01-01', actief: true, rapporten: [oud] }]));
    localStorage.setItem('dealbuddy-bezoek', JSON.stringify('2026-01-01T10:00:00Z'));
  });
  await p.goto(s.basis + '/deals/jagers/');
  const terug = p.locator('[data-terug]');
  await terug.waitFor();
  assert.match(await tekst(terug), /Ik ben er weer/);
  assert.match(await tekst(terug), /gedaald van € 99,00/);
  await ctx.close();
});

test('live zoeken: index direct, daarna live bronnen samengevoegd, chips en time-out', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  // Supabase-adres in de pagina zetten (de echte site heeft er nog geen)
  await ctx.route('**/deals/', async (route) => {
    const r = await route.fetch();
    const html = (await r.text()).replace(/("supabaseUrl":)"[^"]*"/, '$1"https://test.supabase.co"').replace(/("supabaseAnonKey":)"[^"]*"/, '$1"anon"');
    await route.fulfill({ response: r, body: html });
  });
  let loslaten;
  const wacht = new Promise((r) => (loslaten = r));
  let verzoek = null;
  await ctx.route('https://test.supabase.co/functions/v1/deals-zoek', async (route) => {
    verzoek = JSON.parse(route.request().postData());
    await wacht;
    const ev = (e, d) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`;
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*' },
      body:
        ev('start', { bronnen: ['bol', 'verificatie', 'Winkel X'] }) +
        ev('bron', { bron: 'bol', status: 'ok', ms: 812, aanbiedingen: [{ titel: 'Over-ear koptelefoon ANC Pro', winkel: 'bol.com', totaal: 99.99, verzendkosten: 0, url: 'https://bol.example/p' }] }) +
        ev('bron', { bron: 'verificatie', status: 'ok', ms: 1210, aanbiedingen: [{ product: '2000000010090', titel: 'Over-ear koptelefoon ANC Pro', winkel: 'ElektroDirect', totaal: 150, geverifieerd: '2026-11-08T13:05:00Z' }] }) +
        ev('bron', { bron: 'Winkel X', status: 'timeout', ms: 2500, aanbiedingen: [] }) +
        ev('klaar', {}),
    });
  });
  const p = await open(ctx, s.basis + '/deals/', fouten);
  await p.locator('#deals-zoek').fill('koptelefoon');
  await p.click('[data-filter] button[type=submit]');
  const lijst = p.locator('[data-live-lijst] .live-regel:not(.skelet)');
  await lijst.first().waitFor();
  // Direct uit de index, terwijl live nog loopt
  assert.match(await tekst(lijst.first()), /uit de index/);
  assert.ok(await p.locator('.live-regel.skelet').count(), 'skeletkaart tijdens het wachten');
  assert.match(await tekst(p.locator('[data-live-chips]')), /onze index ✓/);
  loslaten();
  await p.locator('.live-chip[data-status=timeout]').waitFor();
  assert.equal(verzoek.q, 'koptelefoon');
  const chips = await tekst(p.locator('[data-live-chips]'));
  assert.match(chips, /bol\.com ✓ 0,8 s/);
  assert.match(chips, /winkels nagekeken ✓ 1,2 s/);
  assert.match(chips, /Winkel X ✗ time-out/);
  // Live resultaat staat erin, en alles is gesorteerd op totaalprijs (laag → hoog).
  // Niet afhankelijk van de inhoud van de index: die verandert elk uur.
  assert.match(await tekst(p.locator('[data-live-lijst]')), /bol\.com/);
  const prijzen = (await lijst.allInnerTexts()).map((t) => Number((t.replace(/\s+/g, ' ').match(/€ ([\d.]+,\d{2})(?!.*€)/) || [])[1]?.replace(/\./g, '').replace(',', '.'))).filter((n) => Number.isFinite(n));
  assert.ok(prijzen.length >= 2, 'prijzen in de lijst');
  assert.deepEqual(prijzen, [...prijzen].sort((a, b) => a - b), `gesorteerd op prijs: ${prijzen.join(', ')}`);
  assert.match(await tekst(p.locator('[data-live-lijst]')), /nu geverifieerd \d\d:\d\d/);
  assert.equal(await p.locator('.live-regel.skelet').count(), 0);
  await ctx.close();
});

test('live zoeken zonder Supabase: alleen de index, met uitleg', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce' });
  const p = await open(ctx, s.basis + '/deals/', fouten);
  await p.locator('#deals-zoek').fill('parfum');
  await p.click('[data-filter] button[type=submit]');
  await p.locator('[data-live-lijst] .live-regel').first().waitFor();
  assert.match(await p.locator('[data-live-noot]').innerText(), /staat nog niet aan/);
  await ctx.close();
});

test('alle deals-pagina’s: toegankelijk (axe), niet breder dan het scherm, geen consolefouten', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true, viewport: { width: 360, height: 800 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(`${p.url()}: ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && fouten.push(`${p.url()}: ${m.text()}`));
  const problemen = [];
  for (const pad of await dealsPaginas()) {
    await p.goto(s.basis + pad);
    await p.waitForLoadState('networkidle');
    const breedte = await p.evaluate(() => document.documentElement.scrollWidth);
    if (breedte > 360) problemen.push(`${pad}: ${breedte}px breed`);
    await p.addScriptTag({ content: axeBron });
    const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations);
    for (const v of r.filter((v) => ['serious', 'critical'].includes(v.impact))) problemen.push(`${pad}: ${v.id} – ${v.help} (${v.nodes.length}×) ${v.nodes[0]?.target}`);
  }
  // Ook in donkere modus de hoofdpagina's
  const donker = await s.browser.newContext({ colorScheme: 'dark', reducedMotion: 'reduce', bypassCSP: true });
  const d = await donker.newPage();
  const eersteProduct = (await readdir(join(DIST, 'deals', 'p'))).sort()[0];
  for (const pad of ['/deals/', `/deals/p/${eersteProduct}/`, '/deals/vluchten/', '/deals/jagers/']) {
    await d.goto(s.basis + pad);
    await d.addScriptTag({ content: axeBron });
    const r = await d.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations);
    for (const v of r.filter((v) => ['serious', 'critical'].includes(v.impact))) problemen.push(`donker ${pad}: ${v.id} – ${v.help} (${v.nodes.length}×) ${v.nodes[0]?.target}`);
  }
  assert.deepEqual(problemen, []);
  await donker.close();
  await ctx.close();
});

test('deals-data: JSON klopt en bewijspagina’s staan niet in de sitemap', async () => {
  const data = JSON.parse(await readFile(join(DIST, 'deals/data/deals.json'), 'utf8'));
  assert.ok(data.deals.length > 10);
  assert.ok(data.deals.every((d) => d.pagina && Number.isFinite(d.totaal)));
  const sitemap = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /\/deals\/<\/loc>/);
  assert.ok(!/\/deals\/bewijs\//.test(sitemap));
  const bewijs = await readFile(join(DIST, 'deals/bewijs/eau-de-parfum-bloesem-50-ml/index.html'), 'utf8');
  assert.match(bewijs, /<meta name="robots" content="noindex">/);
});

test('jagers met account: inloglink, terug met token, jagers naar de server, afmelden via mail', async () => {
  const ctx = await s.browser.newContext({ reducedMotion: 'reduce', bypassCSP: true });
  await ctx.route('**/deals/jagers/**', async (route) => {
    const r = await route.fetch();
    const html = (await r.text()).replace(/("supabaseUrl":)"[^"]*"/, '$1"https://test.supabase.co"').replace(/("supabaseAnonKey":)"[^"]*"/, '$1"anon"');
    await route.fulfill({ response: r, body: html });
  });
  const verzoeken = [];
  const servers = [];
  await ctx.route('https://test.supabase.co/**', async (route) => {
    const req = route.request();
    const url = req.url();
    verzoeken.push({ url, methode: req.method(), body: req.postData(), auth: req.headers().authorization });
    const json = (d, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(d) });
    if (url.endsWith('/auth/v1/otp')) return json({});
    if (url.endsWith('/functions/v1/deals-zoek')) return route.fulfill({ status: 200, headers: { 'Content-Type': 'text/event-stream', 'Access-Control-Allow-Origin': '*' }, body: 'event: start\ndata: {"bronnen":[]}\n\nevent: klaar\ndata: {}\n\n' });
    if (url.endsWith('/auth/v1/user')) return json({ email: 'ann@voorbeeld.nl' });
    if (url.includes('/rest/v1/rpc/deals_afmelden')) return json({ ok: true, afgemeld: true });
    if (url.includes('/rest/v1/deals_jachten') && req.method() === 'POST') {
      servers.push(JSON.parse(req.postData()));
      return route.fulfill({ status: 201, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' });
    }
    if (url.includes('/rest/v1/deals_jachten')) return json(servers.map((x, i) => ({ id: String(i), omschrijving: x.omschrijving, frequentie: x.frequentie, actief: true, laatst_gedraaid: null })));
    return json({}, 404);
  });
  const p = await open(ctx, s.basis + '/deals/jagers/', fouten);
  // Inloglink vragen: eerst toestemming
  await p.locator('#acc-email').fill('ann@voorbeeld.nl');
  await p.click('[data-login] button[type=submit]');
  assert.match(await p.locator('[data-account-status]').innerText(), /Vink aan/);
  await p.check('#acc-ok');
  await p.click('[data-login] button[type=submit]');
  await p.waitForFunction(() => /inloglink/.test(document.querySelector('[data-account-status]').textContent));
  const otp = verzoeken.find((v) => v.url.endsWith('/auth/v1/otp'));
  assert.equal(JSON.parse(otp.body).email, 'ann@voorbeeld.nl');
  // Een jager in de browser maken
  await p.locator('#jager-opdracht').fill('airfryer onder 80 euro');
  await p.click('[data-jager-form] button[type=submit]');
  await p.click('[data-criteria] button[type=submit]');
  await p.locator('.jager-kaart').first().waitFor();
  // Terug van de inloglink
  await p.goto('about:blank');
  await p.goto(s.basis + '/deals/jagers/#access_token=tok123&type=magiclink');
  await p.locator('[data-sync]').waitFor();
  assert.match(await tekst(p.locator('[data-account-inhoud]')), /Ingelogd als ann@voorbeeld\.nl/);
  assert.ok(!p.url().includes('access_token'), 'token uit de adresbalk');
  await p.selectOption('[data-freq]', 'week');
  await p.click('[data-sync]');
  await p.locator('[data-account-inhoud] h3').waitFor();
  assert.equal(servers.length, 1);
  assert.equal(servers[0].frequentie, 'week');
  assert.equal(servers[0].criteria.zoekterm, 'airfryer');
  assert.ok(servers[0].toestemming);
  assert.ok(verzoeken.filter((v) => v.url.includes('deals_jachten')).every((v) => v.auth === 'Bearer tok123'));
  // Afmelden via de link in de mail
  await p.goto(s.basis + '/deals/jagers/?afmelden=00000000-0000-4000-8000-000000000001');
  await p.waitForFunction(() => /Gelukt/.test(document.querySelector('[data-account-status]').textContent));
  await ctx.close();
});
