// Voor organisaties: rekenhulp kinderopvang op andere sites, code met eigen tarief,
// aanvraag, afmelden en de eigen bezoekersteller.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(async () => { await s.stop(); });
const axe = async (p, naam) => {
  await p.addScriptTag({ content: axeBron });
  assert.deepEqual(await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3)}`)), [], naam);
};
// Doe alsof de database er is; vang alles op wat ernaartoe gaat
async function metDatabase(ctx, antwoord = () => 'null') {
  const post = [];
  // De teller slaat testbrowsers en robots over: doe je hier voor als een gewone bezoeker
  await ctx.addInitScript(() => {
    const ua = navigator.userAgent.replace('HeadlessChrome', 'Chrome');
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    Object.defineProperty(navigator, 'userAgent', { get: () => ua });
  });
  await ctx.route((u) => u.origin === new URL(s.basis).origin && /\/$/.test(u.pathname) && !u.pathname.startsWith('/__db'), async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace('"supabaseUrl":""', `"supabaseUrl":"${s.basis}/__db"`).replace('"supabaseAnonKey":""', '"supabaseAnonKey":"publiek"') });
  });
  await ctx.route(`${s.basis}/__db/**`, async (r) => {
    const naam = new URL(r.request().url()).pathname.split('/').pop();
    post.push([naam, r.request().postDataJSON()]);
    await r.fulfill({ status: 200, contentType: 'application/json', body: antwoord(naam) });
  });
  return post;
}

test('rekenhulp kinderopvang: tarief uit het webadres, rekent, meldt fouten, verstuurt niets', async () => {
  const fouten = [];
  const ctx = await s.browser.newContext({ viewport: { width: 360, height: 800 }, bypassCSP: true });
  const post = await metDatabase(ctx);
  const p = await open(ctx, `${s.basis}/widget/kinderopvang/?dagopvang=12.00&bso=%3Cb%3E`, fouten);
  await p.locator('[data-ko]:not([hidden])').waitFor();
  assert.equal(await p.locator('header.site, footer.site, .chat-knop').count(), 0);
  assert.equal(await p.inputValue('[name=tarief1]'), '12,00');
  await p.click('button[type=submit]');
  assert.match(await p.locator('[role=alert]').innerText(), /inkomen per jaar.*uren per maand/s);
  await p.fill('[name=inkomen]', '48.000');
  await p.fill('[name=uren1]', '100');
  await p.click('button[type=submit]');
  const t = (await p.locator('.ko-uitkomst').innerText()).replace(/\s+/g, ' ');
  assert.match(t, /Je betaalt zelf ongeveer € \d+ per maand Kosten van de opvang € 1\.200/);
  assert.match(t, /toeslag tot € 11,60 per uur/);
  // Tweede kind telt mee; het bedrag klopt: eigen deel = kosten − toeslag
  await p.click('[data-ko-extra]');
  await p.fill('[name=uren2]', '50');
  await p.click('button[type=submit]');
  const [zelf, kosten, toeslag] = await p.evaluate(() => [...document.querySelectorAll('.ko-uitkomst strong, .ko-uitkomst dd')].map((x) => Number(x.textContent.replace(/[^\d]/g, ''))));
  assert.equal(kosten, 1800);
  assert.ok(toeslag > 1500 && Math.abs(kosten - toeslag - zelf) <= 1, `${kosten} ${toeslag} ${zelf}`);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await axe(p, 'widget kinderopvang');
  assert.deepEqual([post, fouten], [[], []]);
  await ctx.close();
});

test('pagina kinderopvang: eigen tarief in voorbeeld en code; aanvraag gaat naar de database', async () => {
  const fouten = [];
  const ctx = await s.browser.newContext({ viewport: { width: 1200, height: 900 }, bypassCSP: true, reducedMotion: 'reduce' });
  const post = await metDatabase(ctx);
  const p = await open(ctx, `${s.basis}/voor-organisaties/kinderopvang/?ref=mail`, fouten);
  await p.fill('#tk-dag', '10,75');
  await p.fill('#tk-bso', '9,5');
  await p.waitForFunction(() => document.getElementById('ko-code').textContent.includes('bso=9.50'));
  assert.match(await p.locator('#ko-code').textContent(), /src="https:\/\/www\.toeslagbuddy\.nl\/widget\/kinderopvang\/\?dagopvang=10\.75&amp;bso=9\.50"/);
  await p.waitForFunction(() => document.getElementById('ko-voorbeeld').contentDocument?.querySelector('[name=tarief1]')?.value === '10,75');
  await axe(p, 'voor-organisaties/kinderopvang');
  const f = p.locator('form[data-formulier=organisatie-kinderopvang]');
  await f.locator('[name=organisatie]').fill('Opvang Test');
  await f.locator('[name=email]').fill('info@voorbeeld.nl');
  await f.locator('button[type=submit]').click();
  await f.locator('[data-soort=ok]').waitFor();
  const bericht = post.find(([n]) => n === 'bericht_plaatsen')[1];
  assert.deepEqual([bericht.soort, bericht.email], ['organisatie-kinderopvang', 'info@voorbeeld.nl']);
  assert.match(bericht.tekst, /^Organisatie: Opvang Test/);
  assert.match(await f.innerText(), /hoogstens drie e-mails/);
  assert.deepEqual(post.find(([n]) => n === 'tel_bezoek')[1], { d: { p: '/voor-organisaties/kinderopvang/', b: 'mail', a: 'c' } });
  await p.goto(`${s.basis}/voor-organisaties/`);
  await axe(p, 'voor-organisaties');
  assert.deepEqual(fouten, []);
  await ctx.close();
});

test('rekenhulp op een andere website: telt alleen de domeinnaam en het gebruik, en uitzetten kan', async () => {
  const fouten = [];
  const ctx = await s.browser.newContext({ viewport: { width: 800, height: 900 }, bypassCSP: true, reducedMotion: 'reduce' });
  const post = await metDatabase(ctx);
  // Een nagebootste website van een organisatie met de code erin
  await ctx.route('http://www.opvang-test.nl/**', (r) => r.fulfill({ contentType: 'text/html', body: `<title>x</title><iframe id="a" width="700" height="800" src="${s.basis}/widget/kinderopvang/?dagopvang=10.50${new URL(r.request().url()).search.replace('?', '&')}"></iframe>` }));
  const p = await ctx.newPage();
  await p.goto('http://www.opvang-test.nl/ouders/kosten?tellen=ja');
  const f = p.frameLocator('#a');
  await f.locator('[name=inkomen]').fill('48000');
  await f.locator('[name=uren1]').fill('100');
  await f.locator('button[type=submit]').click();
  await f.locator('.ko-uitkomst').waitFor();
  await f.locator('button[type=submit]').click();
  await p.waitForTimeout(300);
  assert.deepEqual(post, [['tel_bezoek', { d: { p: '/widget/kinderopvang/', b: 'opvang-test.nl' } }], ['tel_bezoek', { d: { p: '/widget/kinderopvang/', b: 'opvang-test.nl', e: 'berekend' } }]]);
  post.length = 0;
  await p.goto('http://www.opvang-test.nl/?tellen=nee');
  await f.locator('[name=inkomen]').waitFor();
  await p.waitForTimeout(300);
  assert.deepEqual(post, [], 'uitgezet is uit');
  // Code kopiëren op onze eigen pagina is te zien, wat erin staat niet
  await ctx.grantPermissions?.(['clipboard-read', 'clipboard-write'], { origin: s.basis }).catch(() => {});
  const q = await open(ctx, `${s.basis}/voor-organisaties/`, fouten);
  await q.locator('[data-kopieer-van]').first().click();
  await q.waitForTimeout(300);
  assert.ok(post.some(([, x]) => x.d?.e === 'code-gekopieerd' && x.d.p === '/voor-organisaties/'), JSON.stringify(post));
  assert.ok(!post.some(([, x]) => String(x.d?.p).startsWith('/widget/')), 'ons eigen voorbeeld telt niet');
  assert.deepEqual(fouten, []);
  await ctx.close();
});

test('teller: pagina, begonnen en afgerond; nooit wat iemand invult, niets op het apparaat', async () => {
  const fouten = [];
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 800 }, bypassCSP: true, reducedMotion: 'reduce' });
  const post = await metDatabase(ctx);
  const p = await open(ctx, `${s.basis}/zorgtoeslag-berekenen/`, fouten);
  await p.locator('form[data-calc] input[name=inkomen]').first().fill('23456');
  await p.locator('form[data-calc] button[type=submit]').first().click();
  await p.locator('[data-result]').first().waitFor();
  await p.waitForTimeout(300);
  const d = post.filter(([n]) => n === 'tel_bezoek').map(([, x]) => x.d);
  assert.deepEqual(d[0], { p: '/zorgtoeslag-berekenen/', b: 'direct', a: 'm' });
  assert.ok(d.some((x) => x.e === 'start-zorgtoeslag') && d.some((x) => x.e === 'event-zorgtoeslag'), JSON.stringify(d));
  assert.doesNotMatch(JSON.stringify(d), /23456/);
  assert.deepEqual(await ctx.cookies(), []);
  // Doorklikken is een weergave, geen nieuw bezoek
  await p.locator('header a[href="/"]').first().click();
  await p.waitForURL(`${s.basis}/`);
  await p.waitForTimeout(300);
  // (Playwright geeft in Firefox de verwijzende pagina niet door als de test antwoorden nabootst)
  if (process.env.TB_BROWSER !== 'firefox') assert.deepEqual(post.map(([, x]) => x.d).find((x) => x?.p === '/' && !x.e), { p: '/' });
  assert.deepEqual(fouten, []);
  await ctx.close();
});

test('afmelden: pas na een klik, en een kapotte link zegt wat je kunt doen', async () => {
  const fouten = [];
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 700 }, bypassCSP: true });
  const post = await metDatabase(ctx, (n) => (n === 'mail_afmelden' ? 'true' : 'null'));
  const code = '0b6f3c1e-1111-4222-8333-abcdefabcdef';
  const p = await open(ctx, `${s.basis}/afmelden/#${code}`, fouten);
  await p.waitForTimeout(300);
  assert.ok(!post.some(([n]) => n === 'mail_afmelden'), 'openen alleen meldt niemand af');
  assert.ok(!JSON.stringify(post).includes(code), 'de code gaat niet mee in de telling');
  await p.click('[data-afmelden-knop]');
  await p.getByText('Gelukt. Je krijgt geen e-mail meer').waitFor();
  assert.deepEqual(post.find(([n]) => n === 'mail_afmelden')[1], { code });
  await axe(p, 'afmelden');
  const q = await open(ctx, `${s.basis}/afmelden/`, fouten);
  await q.getByText('Deze link is niet compleet').waitFor();
  assert.deepEqual(fouten, []);
  await ctx.close();
});
