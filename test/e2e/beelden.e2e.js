// Foto's en plaatjes in de browser: zichtbaar, gelabeld, de knop werkt en het gebruik wordt geteld.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

let s;
before(async () => { s = await start({ traag: true }); });
after(async () => { await s.stop(); });
const open = async (pad, maat) => {
  const c = await s.browser.newContext({ viewport: maat }), p = await c.newPage();
  await p.addInitScript(() => { window.geteld = []; window.goatcounter = { count: (x) => window.geteld.push(x.path) }; });
  await p.goto(s.basis + pad, { waitUntil: 'load' });
  return p;
};

test('plaatje met bedragen: staand op de telefoon, delen en code kopiëren', async () => {
  const p = await open('/uitbetaaldatum-toeslagen/', { width: 390, height: 844 });
  const b = p.locator('[data-beeld="betaaldagen"]');
  await b.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => document.querySelector('[data-beeld] img').naturalWidth > 0);
  assert.match(await b.locator('img').evaluate((i) => i.currentSrc), /-staand\.webp$/);
  assert.ok(await b.locator('[data-beeld-deel]').isVisible());
  await b.locator('summary').click();
  assert.match(await b.locator('textarea').inputValue(), /^<a href="https:\/\/www\.toeslagbuddy\.nl\/uitbetaaldatum-toeslagen\/"><img /);
  await b.locator('[data-beeld-kopieer]').click();
  // Kopiëren gebeurt op de achtergrond: wachten tot de knop het zegt
  await p.waitForFunction(() => document.querySelector('[data-beeld="betaaldagen"] [data-beeld-kopieer]').textContent === 'Gekopieerd', null, { timeout: 5000 });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.context().close();
});

test('foto bij de titel: geladen en met een knop naar de volgende stap', async (t) => {
  const p = await open('/toeslagen-met-kinderen/', { width: 1280, height: 900 });
  const f = p.locator('.foto');
  if (!(await f.count())) { t.skip('nog geen foto gekozen'); return; }
  await p.waitForFunction(() => document.querySelector('.foto img').naturalWidth > 0);
  await f.locator('[data-beeld-knop]').click();
  await p.waitForURL(/toeslagenradar/);
  await p.context().close();
});

test('startpagina: vijf herkenbare situaties, ook op een klein scherm netjes', async (t) => {
  for (const maat of [{ width: 360, height: 740 }, { width: 1280, height: 900 }]) {
    const p = await open('/', maat), k = p.locator('.foto-kaart');
    if (!(await k.count())) { t.skip('nog geen foto gekozen'); await p.context().close(); return; }
    assert.ok((await k.count()) >= 3);
    await k.last().scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll('.foto-kaart img')].every((i) => i.naturalWidth > 0));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.context().close();
  }
});

test('uitlegvideo: het voorbeeldplaatje laadt pas als je er bijna bent', async (t) => {
  const p = await (await s.browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.goto(`${s.basis}/`, { waitUntil: 'load' });
  if (!(await p.locator('video[data-poster]').count())) return t.skip('nog geen uitlegvideo gemaakt');
  const v = p.locator('video[data-poster]').first();
  assert.equal(await v.getAttribute('poster'), null, 'niet meteen laden');
  await v.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => { const x = document.querySelector('video[data-poster]'); return x.poster && x.poster.endsWith(x.dataset.poster); }, null, { timeout: 5000 });
  await p.close();
});

test('startpagina op een trage telefoon: niets verspringt door de check, en alleen de foto bovenaan laadt meteen', async () => {
  const c = await s.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await c.newPage(), fotos = [];
  p.on('request', (r) => r.url().includes('/foto/') && fotos.push(r.url().split('/').pop()));
  // Het script van de check komt een seconde later, zoals op een trage verbinding
  await p.route(/\/js\/snelcheck\.js/, async (r) => { await new Promise((k) => setTimeout(k, 1000)); await r.continue(); });
  const plek = () => p.evaluate(() => Math.round(document.querySelector('.hero-meer').getBoundingClientRect().top + scrollY));
  await p.goto(`${s.basis}/`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  const eerst = await plek();
  assert.ok(await p.locator('[data-snelcheck] form').isVisible(), 'de check staat er meteen');
  await p.waitForFunction(() => !document.querySelector('[data-snelcheck]').hidden, null, { timeout: 8000 });
  await p.waitForTimeout(400);
  assert.ok(Math.abs((await plek()) - eerst) < 20, `verspringt van ${eerst} naar ${await plek()}`);
  // Bovenaan staat één foto, in de kleine uitsnede voor de telefoon; de rest wacht tot je er bijna bent
  assert.ok(fotos.every((f) => /-breed-klein\.webp$/.test(f)), `te vroeg geladen: ${fotos}`);
  // Kom je in de buurt, dan staan de foto's er allemaal, eerst bij 'samen' en daarna in de rij
  for (const blok of ['.samen', '.foto-rij']) {
    await p.locator(blok).scrollIntoViewIfNeeded();
    await p.waitForFunction((b) => [...document.querySelectorAll(`${b} img`)].every((i) => i.offsetWidth > 0 && i.complete && i.naturalWidth > 0), blok, { timeout: 8000 });
    assert.ok(fotos.some((f) => !/-breed/.test(f)));
  }
  await c.close();
});

test('adblocker houdt de teller of een ander script tegen: foto’s en menu werken gewoon', async () => {
  for (const weg of ['teller.js', 'site.js', 'thema.js']) {
    const c = await s.browser.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage();
    await c.route(`**/js/${weg}*`, (r) => r.abort());
    await p.goto(s.basis + '/');
    await p.locator('.foto-rij').scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll('.foto-rij img')].every((i) => { i.scrollIntoView(); return i.offsetWidth > 0 && i.naturalWidth > 0; }), null, { timeout: 8000 });
    if (weg !== 'site.js') {
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('header button').filter({ hasText: 'Menu' }).click();
      assert.ok(await p.locator('header nav a').first().isVisible(), `menu zonder ${weg}`);
    }
    await c.close();
  }
});

test('AdSense laadt vóór ons script en geeft een fout: foto’s, menu en Helder werken gewoon', async () => {
  // Zo gedraagt AdSense zich echt: een eigen verborgen <ins> op de pagina en een TagError bij elke volgende aanvraag
  const adsense = () => addEventListener('readystatechange', () => {
    if (document.querySelector('ins.adsbygoogle-noablate')) return;
    const i = Object.assign(document.createElement('ins'), { className: 'adsbygoogle adsbygoogle-noablate' });
    i.dataset.adsbygoogleStatus = 'done';
    document.documentElement.appendChild(i);
    window.adsbygoogle = { loaded: true, push() { throw new Error('TagError: already have ads in them'); } };
  }, true);
  const c = await s.browser.newContext({ viewport: { width: 1503, height: 700 } }), p = await c.newPage(), fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.addInitScript(adsense);
  await p.goto(s.basis + '/');
  assert.equal(await p.locator('ins.adsbygoogle-noablate').count(), 1);
  await p.locator('.foto-rij').scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.querySelectorAll('.foto-rij img')].every((i) => i.offsetWidth > 0 && i.naturalWidth > 0), null, { timeout: 8000 });
  assert.deepEqual(fouten, []);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.locator('header button').filter({ hasText: 'Menu' }).click();
  assert.ok(await p.locator('header nav a').first().isVisible());
  await c.close();
});
