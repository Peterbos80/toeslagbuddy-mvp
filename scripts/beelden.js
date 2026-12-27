// Tekent de beelden uit src/site/beelden.js naar public/beeld/ (webp voor de pagina, jpg om te delen):
//   CHROMIUM_PATH=… node scripts/beelden.js          alleen wat veranderd is
//   CHROMIUM_PATH=… node scripts/beelden.js --alles  alles opnieuw
//   node scripts/beelden.js --controle               zonder browser: klopt elk plaatje nog met de bedragen?
// Draait bij elke publicatie vóór de bouw (pages.yml). Verandert een officieel bedrag, dan
// komt het nieuwe plaatje dus vanzelf online.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BEELDEN, MATEN, afdrukVan, beeldHtml } from '../src/site/beelden.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), UIT = join(ROOT, 'public/beeld'), STAND = join(ROOT, 'data/beelden.json');
const naam = (b, f, ext) => `${b.bestand}${f === 'staand' ? '-staand' : ''}.${ext}`;
const bestanden = (b) => Object.keys(MATEN).flatMap((f) => ['webp', 'jpg'].map((e) => naam(b, f, e)));

/** Welke plaatjes ontbreken of zijn verouderd? */
export function verouderd(stand, { uit = UIT } = {}) {
  return BEELDEN.filter((b) => stand[b.id] !== afdrukVan(b) || bestanden(b).some((n) => !existsSync(join(uit, n))));
}
const letters = () => [['Fraunces', 'fraunces-latin-soft-normal.woff2', '100 900'], ['Figtree', 'figtree-latin-wght-normal.woff2', '300 900']]
  .map(([n, f, w]) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${readFileSync(join(ROOT, 'public/fonts', f)).toString('base64')}) format('woff2');font-weight:${w}}`).join('');

async function main() {
  const stand = existsSync(STAND) ? JSON.parse(readFileSync(STAND, 'utf8')) : {};
  const werk = process.argv.includes('--alles') ? BEELDEN : verouderd(stand);
  if (process.argv.includes('--controle')) { console.log(werk.length ? `✗ Verouderd: ${werk.map((b) => b.id).join(', ')}` : '✓ Alle beelden kloppen met de bedragen'); process.exit(werk.length ? 1 : 0); }
  mkdirSync(UIT, { recursive: true });
  if (werk.length) {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const pagina = await browser.newPage(), css = letters();
    for (const b of werk) for (const f of Object.keys(MATEN)) {
      const [width, height] = MATEN[f];
      await pagina.setViewportSize({ width, height });
      await pagina.setContent(beeldHtml(b, f, css));
      await pagina.evaluate(() => document.fonts.ready);
      const teveel = await pagina.evaluate(() => { const r = document.querySelector('footer').getBoundingClientRect(); return r.bottom > innerHeight || document.documentElement.scrollWidth > innerWidth; });
      if (teveel) throw new Error(`${b.id} (${f}) past niet in het plaatje`);
      const png = (await pagina.screenshot({ type: 'png' })).toString('base64');
      const maak = (soort, q) => pagina.evaluate(async ([d, s, k]) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL(s, k).split(',')[1]; }, [png, soort, q]);
      writeFileSync(join(UIT, naam(b, f, 'webp')), Buffer.from(await maak('image/webp', 0.86), 'base64'));
      writeFileSync(join(UIT, naam(b, f, 'jpg')), Buffer.from(await maak('image/jpeg', 0.88), 'base64'));
      stand[b.id] = afdrukVan(b);
    }
    await browser.close();
  }
  // Oude jaargangen blijven staan: andere sites kunnen ze gebruiken. Alleen onbekende ids uit de stand.
  for (const id of Object.keys(stand)) if (!BEELDEN.some((b) => b.id === id)) delete stand[id];
  writeFileSync(STAND, `${JSON.stringify(stand, null, 1)}\n`);
  console.log(`✓ ${werk.length} van de ${BEELDEN.length} beelden getekend`);
}
if (import.meta.url === `file://${process.argv[1]}`) await main();
