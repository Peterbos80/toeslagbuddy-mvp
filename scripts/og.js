// Maakt de deelafbeeldingen (Open Graph, 1200 × 630) in de huisstijl:
//   CHROMIUM_PATH=… node scripts/og.js
// De uitkomst staat in public/ en gaat mee in git; draai dit alleen opnieuw
// als de huisstijl of de teksten veranderen. De afbeelding per pagina maakt
// scripts/og-paginas.js (zelfde opmaak, uit src/site/og.js).
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ogHtml, OG_KLEUR } from '../src/site/og.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = (naam) => readFileSync(join(ROOT, 'public/fonts', naam)).toString('base64');

export const KAARTEN = [
  { bestand: 'og.png', label: 'Toeslagen', kleur: OG_KLEUR.toeslagen, kop: 'Mis je <em>geld</em> waar je recht op hebt?', tekst: 'Van check tot geregeld: berekenen, aanvragen, brieven begrijpen. Gratis.', punten: ['Zorgtoeslag', 'Huurtoeslag', 'Kindgebonden budget', 'Kinderopvangtoeslag'] },
  { bestand: 'og-familie.png', label: 'Ouders en zorg', kleur: OG_KLEUR.familie, kop: 'Geldzaken regelen voor je <em>ouders</em>', tekst: 'Rekenhulpen, checklists en uitleg in gewone taal.', punten: ['Rekenhulpen', 'Checklist', 'Officiële bronnen'] },
  { bestand: 'og-besparen.png', label: 'Vaste lasten', kleur: OG_KLEUR.deals, kop: 'Je <em>vaste lasten</em> omlaag', tekst: 'Zie stap voor stap waar je elke maand minder kunt betalen.', punten: ['Zorgverzekering', 'Energie', 'Internet en telefoon'] },
  { bestand: 'og-pro.png', label: 'Hulpverleners', kleur: OG_KLEUR.pro, kop: 'Toeslagen van al je cliënten <em>in één keer</em>', tekst: 'Voor bewindvoerders, budgetcoaches en wijkteams.', punten: ['Gemiste toeslagen', 'Risico op terugbetalen', 'Rapport per cliënt'] },
];

const html = (k) => ogHtml(k, { fraunces: font('fraunces-latin-soft-normal.woff2'), figtree: font('figtree-latin-wght-normal.woff2') });

if (import.meta.url === `file://${process.argv[1]}`) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const pagina = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
  for (const k of KAARTEN) {
    await pagina.setContent(html(k));
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.screenshot({ path: join(ROOT, 'public', k.bestand), type: 'png' });
    console.log('✓', k.bestand);
  }
  await browser.close();
}
