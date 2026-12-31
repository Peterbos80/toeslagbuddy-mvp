// Gedeelde hulpfuncties voor de browsertests: start een lokale server op
// dist/ en een Chromium-browser.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { chromium, webkit, firefox } from 'playwright';
import { verschoven } from '../../scripts/klok.mjs';

const DIST = join(import.meta.dirname, '../../dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.vtt': 'text/vtt' };

export async function start({ traag = false } = {}) {
  const server = createServer(async (req, res) => {
    let bestand = join(DIST, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, ''));
    try {
      if ((await stat(bestand)).isDirectory()) bestand = join(bestand, 'index.html');
      res.writeHead(200, { 'Content-Type': TYPES[extname(bestand)] || 'application/octet-stream' });
      res.end(await readFile(bestand));
    } catch {
      res.writeHead(404, { 'Content-Type': TYPES['.html'] });
      res.end(await readFile(join(DIST, '404.html')));
    }
  });
  await new Promise((r) => server.listen(0, r));
  const basis = `http://localhost:${server.address().port}`;
  // TB_BROWSER=webkit (Safari, iPhone, iPad) of firefox: zie .github/workflows/apparaten.yml
  const soort = { webkit, firefox }[process.env.TB_BROWSER];
  // Chrome haalt foto's op een trage verbinding veel eerder op. Zelf schat hij die snelheid per computer anders in, dus een
  // te zware pagina viel pas op GitHub op (31-12-2026). Tests over gewicht en foto's meten daarom met { traag: true }.
  const opties = soort ? {} : { ...(traag ? { args: ['--force-effective-connection-type=3G'] } : {}), ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) };
  const browser = await (soort || chromium).launch(opties);
  // Een vers gestarte Firefox levert soms een van de eerste muisklikken van de testrobot niet af (gemeten op 30-12-2026:
  // geen enkel muissignaal, ook geen mousedown), vooral na het invullen van een veld. Daarom eerst opwarmen zoals een test het doet:
  // veld invullen en klikken, tot drie klikken achter elkaar aankomen.
  if (soort === firefox) {
    const c = await browser.newContext(); const p = await c.newPage(); await p.goto(`${basis}/404.html`);
    await p.evaluate(() => { document.body.innerHTML = '<form><input id="v" type="email" autocomplete="email"><input id="w" inputmode="numeric"><button type="button" id="k">Klik</button></form>'; window.n = 0; document.getElementById('k').addEventListener('click', () => { window.n++; }); });
    let goed = 0, kwijt = 0;
    for (let k = 0; k < 20 && goed < 3; k++) {
      const voor = await p.evaluate(() => window.n);
      await p.fill(k % 2 ? '#w' : '#v', k % 2 ? '12' : 'a@b.nl'); await p.click('#k'); await p.waitForTimeout(80);
      if (await p.evaluate(() => window.n) > voor) goed++; else { goed = 0; kwijt++; }
    }
    console.log(`# Firefox opgewarmd, ${kwijt} klik(ken) kwijt`);
    await c.close();
  }
  // Statistieken (GoatCounter) nooit echt laden in tests: geen telling, geen netwerk
  const nieuw = browser.newContext.bind(browser);
  browser.newContext = async (o = {}) => {
    const { isMobile, ...rest } = o;
    const ctx = await nieuw(process.env.TB_BROWSER === 'firefox' ? rest : o);
    if (soort) ctx.grantPermissions = async () => {}; // kopiëren mag daar na een klik altijd
    // De verwachte bedragen in deze tests zijn die van 2027. Komt er later
    // automatisch een nieuwer jaar bij (officieel-data.js), dan rekenen de
    // tests toch met 2027: dat jaar staat bij het laden aan als het er is.
    await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
      for (const r of document.querySelectorAll('input[name=jaar][value="2027"]')) r.checked = true;
    }));
    // TB_KLOK: de browser denkt dat het een latere dag is (scripts/klok.mjs, jaarcheck.yml)
    if (process.env.TB_KLOK) await ctx.addInitScript(`(() => { const v = ${verschoven}; window.Date = v(Date, ${JSON.stringify(process.env.TB_KLOK)}); })()`);
    await ctx.route(/^https?:\/\/(gc\.zgo\.at|[\w-]+\.goatcounter\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    // AdSense: in tests niets van Google laden (geen echte advertenties, geen netwerk)
    await ctx.route(/^https?:\/\/([\w-]+\.)*(googlesyndication\.com|doubleclick\.net|adtrafficquality\.google)\//, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
    return ctx;
  };
  return {
    basis,
    browser,
    async stop() {
      await browser.close();
      server.close();
    },
  };
}

// Opent een pagina en verzamelt JavaScript-fouten
export async function open(ctx, url, fouten) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fouten.push(`${url}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && fouten.push(`${url}: ${m.text()}`));
  await page.goto(url);
  // formulier.js wordt los geladen: pas daarna doet de verzendknop iets
  if (await page.locator('form[data-formulier]').count()) await page.locator('form[data-formulier][data-klaar]').first().waitFor({ state: 'attached' });
  return page;
}

const require = createRequire(import.meta.url);
export const axeBron = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8');

export async function paginas() {
  const xml = await readFile(join(DIST, 'sitemap.xml'), 'utf8');
  const extra = ['/instagram/', '/404.html', '/beheer/'];
  const alle = [...xml.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  // DealBuddy-productpagina's (honderden, allemaal hetzelfde sjabloon): een vaste steekproef
  const producten = alle.filter((u) => u.startsWith('/deals/p/'));
  const steek = producten.length <= 12 ? producten : Array.from({ length: 12 }, (_, i) => producten[Math.floor((i * producten.length) / 12)]);
  return alle.filter((u) => !u.startsWith('/deals/p/')).concat(steek, extra);
}

// Donkere weergave is een keuze van de bezoeker (knop onderaan de pagina), niet
// van het apparaat. kiesThema: vooraf voor een hele context; zetThema: op een open pagina.
export const kiesThema = (ctx, kleur) => ctx.addInitScript((k) => localStorage.setItem('tb-thema', k === 'dark' ? 'donker' : 'licht'), kleur);
export const zetThema = async (page, kleur) => {
  await page.evaluate((k) => {
    if (k === 'dark') document.documentElement.dataset.thema = 'donker';
    else delete document.documentElement.dataset.thema;
  }, kleur);
  await page.waitForTimeout(300); // kleurovergangen afwachten
};
