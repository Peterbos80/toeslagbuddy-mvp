// Bouwt de complete statische site in dist/. Uploaden naar TransIP kan
// daarna met `npm run deploy` of via de GitHub Action.
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { maakZip } from './scripts/zip.js';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './site.config.js';
import { koppelPartners } from './src/site/partners.js';
import { vergelijkerPagina } from './src/site/vergelijkers.js';
// Automatisch gevonden partnerlinks (data/partners) aanvullen vóór het bouwen
const partnersGekoppeld = koppelPartners(config);
import * as params from './src/calc/params.js';
import { pages as pagesNl, nieuws } from './src/site/pages.js';
import { gemeenteLinks, inkomenstoeslagCsv } from './src/site/gemeente-pages.js';
import { hulpCsv, hulpJson } from './src/site/hulp-pages.js';
import { pagesEn } from './src/site/pages-en.js';
import { koppel } from './src/site/talen.js';
import { forms } from './src/site/forms.js';
import { layout, configJson, advertentie, nieuwsbrief, esc, icoon, partnerBlok, uitlegVideo } from './src/site/layout.js';
import { eigenTekst, heeftAdvertentie, zonderAdvertentie, MIN_ADVERTENTIE } from './src/site/eigen-tekst.js';
import { robotsTxt, llmsTxt, vingerafdruk, sleutelGeldig, inhoudAfdruk, wijzigingsdatums } from './src/site/vindbaar.js';
import { teksten } from './src/i18n/i18n.js';
import { leesBeoordelingen, score, scoreRegel } from './src/site/beoordelingen.js';
import { kinderopvangWidget } from './src/site/organisaties.js';
import { metTerugval } from './src/site/css-terugval.js';
import { BB_PAGINAS, BRIEF_LINKS, bbStappen, metFotoLezer } from './src/site/briefbuddy-blok.js';
import { STAP_OP, stappenbalk } from './src/site/stappen.js';
import { bouwFamilie } from './src/site/familie-pages.js';
import { naarRadar } from './src/site/radar-pages.js';
import { naarBrief } from './src/site/naar-brief.js';
import { naarVerhaal } from './src/site/verhalen.js';
import { FOTOS, fotoKop, fotoRij } from './src/site/fotos.js';
import { ingangen, tafelFoto, stappenHome, zoWerktHet } from './src/site/thuis.js';
import { samenHome } from './src/site/samen-regelen.js';
import { beeldVoorPagina, bestandVan } from './src/site/beelden.js';
import { weegThemas, themaVan } from './src/calc/nieuwsthemas.js';
import { ics as agendaIcs } from './src/calc/buddy.js';
import { agendaMomenten } from './src/site/moment-pages.js';
import { schrijfIndex } from './src/site/vraagbaak-index.js';
import { NIEUWSTE_JAAR, KGB_JAAR, LAATSTE_CONTROLE, zorgtoeslagParams, huurtoeslagParams, kinderopvangParams, kgbParams } from './src/calc/params-officieel.js';

// Alle pagina's, Nederlands en Engels, met hreflang-paren en taalschakelaar
const pages = koppel([...pagesNl, ...pagesEn]);

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');

// Alles weg behalve dist/og/: de deelafbeeldingen per pagina
// (scripts/og-paginas.js). Staan ze er al, dan verwijst een pagina er meteen
// naar; het script maakt ze bij elke publicatie opnieuw.
if (existsSync(DIST)) for (const f of readdirSync(DIST)) if (f !== 'og') rmSync(join(DIST, f), { recursive: true, force: true });
mkdirSync(join(DIST, 'js'), { recursive: true });
mkdirSync(join(DIST, 'css'), { recursive: true });

// Statische bestanden (favicon, og-afbeelding, manifest)
if (existsSync(join(ROOT, 'public'))) cpSync(join(ROOT, 'public'), DIST, { recursive: true });
// CRM voor kantoren: het adres van onze database staat alleen in site.config.js; hier komt het in de pagina
{
  const pad = join(DIST, 'crm/kantoor/index.html'), { supabaseUrl: url, supabaseAnonKey: sleutel } = config.pro, html = readFileSync(pad, 'utf8');
  if (!html.includes(' %SUPABASE%;') || !html.includes('id="tb-config">{}</script>')) throw new Error('crm/kantoor: plek voor het databaseadres ontbreekt');
  writeFileSync(pad, html.replace(' %SUPABASE%;', url ? ` ${new URL(url).origin};` : ';').replace('id="tb-config">{}</script>', `id="tb-config">${JSON.stringify(url ? { supabaseUrl: url, supabaseAnonKey: sleutel } : {}).replace(/</g, '\\u003c')}</script>`));
}
// Leeshulp voor foto's en pdf's van brieven (BriefBuddy en CRM): alles van onze eigen site, laadt pas bij een bestand.
// Zonder 'npm ci' ontbreekt hij; dan staan de fotoknoppen er niet (test/brief-foto.test.js bewaakt de publicatie).
const LEZER = {
  'tesseract.js/dist': ['tesseract.esm.min.js', 'worker.min.js'],
  'tesseract.js-core': ['tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'LICENSE'],
  '@tesseract.js-data/nld/4.0.0_best_int': ['nld.traineddata.gz'],
  // Pdf.js; de extra bestanden openen gescande pdf's (JBIG2, JPEG 2000, kleurprofielen). Scripts in een pdf voeren we niet uit.
  'pdfjs-dist/legacy/build': ['pdf.min.mjs', 'pdf.worker.min.mjs'],
  'pdfjs-dist/wasm': ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm'],
  'pdfjs-dist': ['LICENSE'],
};
for (const [map, namen] of Object.entries(LEZER)) for (const n of namen) if (metFotoLezer()) cpSync(join(ROOT, 'node_modules', map, n), join(DIST, 'lezer', map === 'pdfjs-dist' ? 'LICENSE-pdfjs' : n.replace(/\.mjs$/, '.js')));

// Versie voor cache-busting: hash van alle code en parameters
// styles.css is de basis; ontwerp.css is het ontwerpsysteem (v2) en komt erna.
// Overige bestanden in src/site/css/ worden losse stylesheets (/css/<naam>.css)
// die een pagina laadt met page.css = ['naam'].
const css = readFileSync(join(ROOT, 'src/site/styles.css'), 'utf8') + '\n' + readFileSync(join(ROOT, 'src/site/ontwerp.css'), 'utf8');
const losseCss = {};
if (existsSync(join(ROOT, 'src/site/css'))) {
  for (const f of readdirSync(join(ROOT, 'src/site/css')).filter((f) => f.endsWith('.css'))) losseCss[f] = readFileSync(join(ROOT, 'src/site/css', f), 'utf8');
}
// Alle browser-scripts: rekenmotor (src/calc), teksten (src/i18n), de
// DealBuddy-motor (src/deals) en pagina-scripts (public/js). Ze komen plat in
// /js/, dus namen moeten uniek zijn.
const js = {};
for (const map of ['src/calc', 'src/i18n', 'src/deals', 'src/familie', 'public/js']) {
  if (!existsSync(join(ROOT, map))) continue;
  for (const f of readdirSync(join(ROOT, map)).filter((f) => f.endsWith('.js'))) {
    if (js[f]) throw new Error(`Dubbele scriptnaam ${f} in ${map}: /js/ is plat`);
    js[f] = readFileSync(join(ROOT, map, f), 'utf8');
  }
}
const versie = createHash('sha1').update(css + Object.values(losseCss).join('') + Object.values(js).join('')).digest('hex').slice(0, 8);

writeFileSync(join(DIST, 'css/site.css'), minifyCss(css));
for (const [naam, inhoud] of Object.entries(losseCss)) writeFileSync(join(DIST, 'css', naam), minifyCss(inhoud));
for (let [naam, code] of Object.entries(js)) {
  // '../i18n/nl.js' en './params.js' worden allebei './naam.js?v=…'
  // Nederlandse pagina's laden de Engelse teksten niet: Engelse pagina's zetten die eerst klaar (en-laden.js)
  if (naam === 'i18n.js') {
    if (!code.includes("import en from './en.js';")) throw new Error('i18n.js: import van en.js niet gevonden');
    code = code.replace("import en from './en.js';", 'const en = globalThis.tbEn || nl;');
  }
  const metVersie = code.replace(/(from |import\()'(?:\.\.\/[\w-]+\/|\.\/)([\w-]+)\.js'/g, `$1'./$2.js?v=${versie}'`);
  writeFileSync(join(DIST, 'js', naam), zonderUitleg(metVersie));
}

// Lokale regels en postcodetabel: pas geladen als iemand ze nodig heeft
for (const naam of ['lokaal', 'postcodes']) cpSync(join(ROOT, 'data', `${naam}.json`), join(DIST, 'js', `${naam}.json`));
{
  const d = JSON.parse(readFileSync(join(ROOT, 'data/gemeente-feiten.json'), 'utf8'));
  writeFileSync(join(DIST, 'js/gemeente-feiten.json'), JSON.stringify({ bijgewerkt: d.bijgewerkt, norm: d.norm, gemeenten: d.gemeenten, paginas: gemeenteLinks }));
  mkdirSync(join(DIST, 'data'), { recursive: true });
  writeFileSync(join(DIST, 'data/individuele-inkomenstoeslag.csv'), inkomenstoeslagCsv());
  writeFileSync(join(DIST, 'data/hulp-per-gemeente.csv'), hulpCsv());
  writeFileSync(join(DIST, 'js/gemeente-hulp.json'), JSON.stringify(hulpJson()));
}
const lokaalInfo = (() => {
  const d = JSON.parse(readFileSync(join(ROOT, 'data/lokaal.json'), 'utf8'));
  return { aantal: Object.keys(d.gemeenten).length, datum: new Date(d.bijgewerkt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) };
})();
// Wat speelt er nu? Het nieuws bepaalt de volgorde, de tekst is vooraf gecontroleerd
const speeltNu = weegThemas(nieuws.items, new Date());

const zijbalk = (slug, S) => {
  const z = S.zijbalk;
  // Op de pagina's over vaste lasten hoeft de zijbalk niet naar die pagina's te wijzen
  // Bij schulden wijzen we niet naar overstappen: met een achterstand kan dat vaak niet, en hulp gaat voor
  const bijSchuld = ['/brief-incassobureau/', '/brief-deurwaarder/', '/achterstand-zorgverzekering/'].includes(slug);
  // Bij een brief ook niet: daar leidt het alleen af van wat je moet doen
  const metBesparen = z.besparenKop && STAP_OP[slug] !== 3 && !bijSchuld && !(slug in BB_PAGINAS);
  const bijBrief = slug in BB_PAGINAS || bijSchuld || slug === '/bezwaar-woz-waarde/';
  const links = (bijBrief ? BRIEF_LINKS : z.links).filter(([u]) => u !== slug);
  return `<aside class="zij">
${metBesparen ? `<div class="blok blok-omlaag"><h2>${z.besparenKop}</h2><p>${z.besparenTekst}</p><a class="knop-licht" href="/besparen/">${z.besparenKnop} →</a></div>` : ''}
<div class="blok"><h2>${bijBrief ? 'Hulp bij je brief' : z.meer}</h2><ul>${links.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>
<div class="zij-stil"><h2>${z.bijgewerkt(NIEUWSTE_JAAR)}</h2><p>${z.bronnen}</p></div>
<div class="zij-stil"><h2>${z.nieuw(params.JAAR + 1)}</h2><p>${z.nieuwTekst(params.JAAR + 1)}</p></div>
</aside>`;
};

function bronnenHtml() {
  const datum = (iso) => new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const lijst = (groepen) => groepen
    .filter(([, p]) => p)
    .map(([naam, p]) => `<h3>${naam}</h3><ul>${p.bronnen.map(([t, u]) => `<li><a href="${u}" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>`)
    .join('');
  const nieuw = NIEUWSTE_JAAR > params.JAAR
    ? `<h2>Bedragen ${NIEUWSTE_JAAR}</h2><p>Een computerprogramma haalt deze bedragen elke 6 uur op bij de officiële bron en controleert ze. Laatst gecontroleerd: <strong>${datum(LAATSTE_CONTROLE)}</strong>.</p>${lijst([
      ['Zorgtoeslag', zorgtoeslagParams(NIEUWSTE_JAAR)],
      ['Huurtoeslag', huurtoeslagParams(NIEUWSTE_JAAR)],
      ['Kindgebonden budget', kgbParams(NIEUWSTE_JAAR)],
      ['Kinderopvangtoeslag', kinderopvangParams(NIEUWSTE_JAAR)],
    ])}`
    : '';
  return `${nieuw}<h2>Bedragen ${params.JAAR}</h2><p>Laatst gecontroleerd: <strong>${datum(params.GECONTROLEERD_OP)}</strong>. De kinderbijslag voor 2027 is gecontroleerd op 1 januari 2027. Het kindgebonden budget is op 25 december 2026 opnieuw gecontroleerd en verbeterd: de bedragen voor kinderen vanaf 12 jaar en voor alleenstaande ouders waren te laag.</p>${lijst([
    ['Zorgtoeslag', params.ZORGTOESLAG],
    ['Huurtoeslag', params.HUURTOESLAG],
    ['Kindgebonden budget', params.KINDGEBONDEN_BUDGET],
    ['Kinderopvangtoeslag', params.KINDEROPVANGTOESLAG],
    ['Kinderbijslag 2026 en 2027', params.KINDERBIJSLAG],
  ])}`;
}

function faqHtml(faq, S) {
  if (!faq || !faq.length) return '';
  return `<section class="faq"><h2>${S.faqKop}</h2>${faq
    .map(([q, a]) => `<details><summary>${esc(q)}</summary><div><p>${a}</p></div></details>`)
    .join('')}${S.faqHelder ? `<p class="helder-link"><a href="/vraag/" data-helder><img src="/img/helder.svg" alt="" width="36" height="36" loading="lazy"><span>${S.faqHelder}</span></a></p>` : ''}</section>`;
}

// Snelcheck "Kan ik recht hebben?" bovenaan de startpagina (public/js/snelcheck.js)
function snelcheckHtml(taal) {
  const T = teksten(taal).site.snelcheck;
  const F = teksten(taal).forms;
  const keuze = (name, value, label, type = 'radio') => `<label class="sc-keuze"><input type="${type}" name="${name}" value="${value}"><span>${label}</span></label>`;
  return `<section class="snelcheck" aria-labelledby="sc-kop" data-snelcheck hidden>
<div class="sc-vragen">
<h2 id="sc-kop">${T.kop}</h2>
<p class="sc-sub">${T.sub}</p>
<form>
<fieldset><legend><span class="sc-nr">1</span> ${T.partner}</legend><div class="sc-rij">${keuze('partner', 'ja', F.ja)}${keuze('partner', 'nee', F.nee)}</div></fieldset>
<fieldset><legend><span class="sc-nr">2</span> <span data-sc-inkomen>${T.inkomen(false)}</span></legend><div class="sc-rij sc-klassen">${T.klassen.map((k, i) => keuze('klasse', i, k)).join('')}</div></fieldset>
<fieldset><legend><span class="sc-nr">3</span> <span>${T.situatie}</span></legend><div class="sc-rij">${keuze('huurt', 'ja', T.huurt, 'checkbox')}${keuze('kinderen', 'ja', T.kinderen, 'checkbox')}<span data-sc-opvang hidden>${keuze('opvang', 'ja', T.opvang, 'checkbox')}</span></div></fieldset>
</form>
</div>
<div class="sc-uitkomst" aria-live="polite" data-sc-uitkomst><p class="sc-leeg">${T.leeg}</p>${taal === 'nl' ? `<p><a class="knop" href="/toeslagenradar/" data-sc-radar>${T.radarBegin}</a></p>` : ''}</div>
</section>`;
}

// Oude adressen (eerdere versie van de site, 2025) doorverwijzen naar de nieuwe
// pagina's. GitHub Pages kan geen serverdoorverwijzing; een direct verversende
// pagina behandelt Google als een permanente doorverwijzing. Daarom wijst de canonical
// naar het nieuwe adres en staat er geen noindex: anders telt het oude adres niet mee.
export const DOORVERWIJZINGEN = {
  '/wizard/zorgtoeslag/1/': '/zorgtoeslag-berekenen/',
  '/wizard/': '/',
  '/blog/': '/nieuws/',
  '/blog/2025/08/laatste-week-toeslagen-2024-deadline-1-september/': '/toeslagen-aanvragen/',
  // Adressen van de eerste versie van de site die nog in zoekmachines staan
  '/iack/': '/combinatiekorting-berekenen/',
  '/gemeente/': '/individuele-inkomenstoeslag/',
  '/arbeidskorting/': '/combinatiekorting-berekenen/#arbeidskorting',
  '/zorgtoeslag/': '/zorgtoeslag-berekenen/',
  '/huurtoeslag/': '/huurtoeslag-berekenen/',
  '/kindgebonden-budget/': '/kindgebonden-budget-berekenen/',
  '/kinderopvangtoeslag/': '/kinderopvangtoeslag-berekenen/',
  '/kinderbijslag/': '/kinderbijslag-berekenen/',
  '/energietoeslag/': '/noodfonds-energie/',
  '/studiefinanciering/': '/toeslagen-student/',
  '/blog/2025/08/studiefinanciering-bedragen-2025-hbo---complete/': '/toeslagen-student/',
  // December 2026: de site in drie stappen. Deals en vliegtickets zijn eruit,
  // Pro is gratis 'Voor hulpverleners', Familie is 'Ouders en zorg'.
  '/briefbuddy/': '/brief-uitleggen/',
  '/brievenmaker/': '/brief-maken/',
  '/deals/': '/besparen/',
  '/deals/vluchten/': '/besparen/',
  '/deals/over/': '/besparen/',
  '/deals/jagers/': '/mijn-buddy/',
  '/deals/volglijst/': '/mijn-buddy/',
  '/pro/': '/hulpverleners/',
  '/pro/check/': '/hulpverleners/#check',
  '/pro/aanmelden/': '/hulpverleners/',
  '/pro/inloggen/': '/hulpverleners/',
  '/pro/app/': '/hulpverleners/',
  '/pro/voorwaarden/': '/hulpverleners/',
  '/pro/beveiliging/': '/hulpverleners/',
  '/en/pro/': '/hulpverleners/',
  '/en/terms/': '/en/',
  '/familie/app/': '/familie/',
  '/familie/prijzen/': '/familie/',
  '/familie/partner/': '/familie/',
  '/familie/privacy/': '/privacy/',
  '/familie/voorwaarden/': '/disclaimer/',
  '/familie/rekenhulp/erfbelasting/': '/familie/checklist/na-overlijden/',
  '/familie/rekenhulp/zonnepanelen-2027/': '/energie-besparen/',
  '/familie/gids/erfenis-aanvaarden-of-verwerpen/': '/familie/checklist/na-overlijden/',
  '/familie/gids/wie-erft-zonder-testament/': '/familie/checklist/na-overlijden/',
  '/familie/gids/zonnepanelen-ouders-2027/': '/energie-besparen/',
};
// Een gewone sitepagina (kop, voet, CSP), met een directe verversing naar het nieuwe adres
function doorverwijzing(van, naar, versie) {
  const en = van.startsWith('/en/');
  const html = en
    ? `<section class="hero"><h1>This page has moved</h1><p class="intro">You can find it here: <a href="${naar}"${naar.startsWith('/en/') ? '' : ' hreflang="nl"'}>${config.url}${naar}</a>.</p></section>`
    : `<section class="hero"><h1>Deze pagina is verhuisd</h1><p class="intro">Je vindt het nu hier: <a href="${naar}">${config.url}${naar}</a>.</p></section>`;
  const pagina = layout(en
    ? { slug: van, taal: 'en', title: 'This page has moved', description: 'This page has moved to a new address on ToeslagBuddy.', h1: 'Moved', versie, zonderAds: true, zonderHulp: true }
    : { slug: van, title: 'Deze pagina is verhuisd', description: 'Deze pagina is verhuisd naar een nieuw adres op ToeslagBuddy.', h1: 'Verhuisd', versie, zonderAds: true, zonderHulp: true }, html);
  return pagina.replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${config.url}${naar.replace(/#.*/, '')}">\n<meta http-equiv="refresh" content="0; url=${naar}">`);
}

// Verdienen, eerlijk: een partnerblok op de informatiepagina waar het bij het
// onderwerp past. Een blok verschijnt alleen als de partnerlink is ingevuld
// in site.config.js; rekenhulpen tonen partners pas na de uitkomst.
// Familie krijgt nooit partnerlinks: dat onderdeel leeft van abonnementen.
// Per pagina de onderwerpen op volgorde; het eerste met een goedgekeurde partner komt op de pagina.
// Bij schulden, een rekening die je niet kunt betalen en zorg voor een ouder staat er bewust geen overstaplink.
const PARTNER_OP = {
  '/besparen/': ['zorgverzekering'],
  '/toeslagen-aow/': ['zorgverzekering', 'energie'],
  '/zorgverzekering-overstappen/': ['zorgverzekering', 'energie'],
  '/inkomensgrenzen-toeslagen/': ['energie'],
  '/uitbetaaldatum-toeslagen/': ['energie'],
  '/samenwonen-toeslagen/': ['energie', 'internet'],
  '/hoger-inkomen-toeslag/': ['energie'],
  '/alle-regelingen/': ['energie'],
  '/toeslagen-2027/': ['zorgverzekering'],
  '/regelingen-laag-inkomen/': ['energie'],
  '/toeslagen-student/': ['internet'],
  '/toeslagen-alleenstaande-ouder/': ['kinderopvang', 'energie'],
  '/toeslag-terugbetalen/': ['belastinghulp'],
  '/toetsingsinkomen/': ['belastinghulp'],
  '/zzp-toeslagen/': ['boekhouden'],
};
// Doorverwijzen binnen de eigen site: [onderdeel, url, icoon, kop, tekst, knop]
const KRUIS_OP = {
  '/toeslagen-aow/': ['familie', '/familie/', 'zorg', 'Hulp of zorg nodig?', 'Reken de eigen bijdrage voor de Wmo of het verpleeghuis uit, en kijk of je zorgkosten mag aftrekken.', 'Naar ouders en zorg'],
  '/toeslagpartner/': ['familie', '/familie/checklist/na-overlijden/', 'kaars', 'Partner overleden?', 'De checklist na een overlijden zet alle stappen en termijnen op een rij, ook voor de toeslagen.', 'Naar de checklist'],
  '/regelingen-laag-inkomen/': ['deals', '/besparen/', 'huis', 'Ook je vaste lasten omlaag?', 'Zorgverzekering, energie, internet en mobiel: wanneer je kunt overstappen en waar je op let.', 'Verlaag je vaste lasten'],
  '/zorgverzekering-overstappen/': ['buddy', '/mijn-buddy/', 'kalender', 'Volgend jaar weer op tijd?', 'Zet de overstapdatum en je andere geldmomenten in je agenda met Mijn Buddy.', 'Naar Mijn Buddy'],
  '/toeslag-terugbetalen/': ['pro', '/zzp-toeslagen/', 'grafiek', 'Wisselend inkomen als zzp’er?', 'De toeslagbewaker laat per maand zien of je voorschot nog klopt.', 'Naar Zzp'],
};
function verdienHtml(page, body) {
  if (page.taal !== 'nl') return '';
  const onderwerp = (PARTNER_OP[page.slug] || []).find((o) => config.partners[o]?.url);
  const partner = onderwerp && !/class="partner[ "]/.test(body) ? partnerBlok(onderwerp, 'onderaan') : '';
  const k = KRUIS_OP[page.slug];
  const kruis = k ? `<aside class="kruis o-${k[0]}" aria-label="Ook handig"><span class="o-ico">${icoon(k[2], 'groot')}</span><div><h3>${esc(k[3])}</h3><p>${esc(k[4])}</p><a class="knop-licht" href="${k[1]}">${esc(k[5])} →</a></div></aside>` : '';
  return partner + kruis;
}

// Lees ook: de logische volgende vraag. Zo vinden mensen (en zoekmachines) pagina's
// die anders alleen in de voettekst staan. Teksten: de kop van de pagina zelf.
const LEES_OOK = {
  '/toeslagen-mislopen/': ['/toeslagen-per-inkomen/', '/toeslagen-met-kinderen/', '/toeslagen-aanvragen/'],
  '/toeslagen-met-kinderen/': ['/toeslagen-per-inkomen/', '/combinatiekorting-berekenen/', '/toeslagen-mislopen/'],
  '/toeslagen-per-inkomen/': ['/inkomensgrenzen-toeslagen/', '/toeslagen-2027/', '/toeslagen-mislopen/', '/hoger-inkomen-toeslag/'],
  '/inkomensgrenzen-toeslagen/': ['/toeslagen-per-inkomen/', '/toetsingsinkomen/', '/vermogensgrens-toeslagen/', '/toeslagen-2027/'],
  '/vermogensgrens-toeslagen/': ['/inkomensgrenzen-toeslagen/', '/toeslagen-2027/', '/toeslagen-aanvragen/'],
  '/toeslagen-aanvragen/': ['/toeslagen-mislopen/', '/uitbetaaldatum-toeslagen/', '/brief-van-toeslagen/', '/toeslagen-2027/'],
  '/zorgtoeslag-berekenen/': ['/toeslagen-aanvragen/', '/toeslagen-2027/', '/uitbetaaldatum-toeslagen/', '/inkomensgrenzen-toeslagen/', '/samenwonen-toeslagen/'],
  '/huurtoeslag-berekenen/': ['/toeslagen-aanvragen/', '/toeslagen-2027/', '/uitbetaaldatum-toeslagen/', '/samenwonen-toeslagen/', '/verhuizen-checklist/'],
  '/kindgebonden-budget-berekenen/': ['/toeslagen-2027/', '/toeslagen-met-kinderen/', '/combinatiekorting-berekenen/', '/uitbetaaldatum-toeslagen/', '/uit-elkaar-toeslagen/', '/inkomensgrenzen-toeslagen/'],
  '/kinderopvangtoeslag-berekenen/': ['/toeslagen-2027/', '/toeslagen-met-kinderen/', '/combinatiekorting-berekenen/', '/uitbetaaldatum-toeslagen/', '/uit-elkaar-toeslagen/'],
  '/toeslagpartner/': ['/samenwonen-toeslagen/', '/uit-elkaar-toeslagen/', '/toeslagen-2027/'],
  '/toeslagen-alleenstaande-ouder/': ['/uit-elkaar-toeslagen/', '/toeslagen-met-kinderen/', '/alle-regelingen/'],
  '/toeslag-terugbetalen/': ['/brief-van-toeslagen/', '/brief-uitleggen/', '/toetsingsinkomen/'],
  '/toeslagen-aow/': ['/familie/', '/familie/rekenhulp/wmo/', '/familie/rekenhulp/verpleeghuis/'],
  '/toeslagen-2027/': ['/zorgtoeslag-berekenen/', '/huurtoeslag-berekenen/', '/inkomensgrenzen-toeslagen/', '/vermogensgrens-toeslagen/', '/uitbetaaldatum-toeslagen/', '/toeslagpartner/', '/eigen-risico-berekenen/'],
  '/toetsingsinkomen/': ['/belasting-terugvragen/', '/inkomensgrenzen-toeslagen/', '/hoger-inkomen-toeslag/'],
  '/regelingen-laag-inkomen/': ['/toeslagenradar/', '/alle-regelingen/', '/regelingen-gemeente/', '/brief-deurwaarder/', '/brief-uitleggen/'],
  '/combinatiekorting-berekenen/': ['/belasting-terugvragen/', '/kindgebonden-budget-berekenen/', '/kinderopvangtoeslag-berekenen/'],
  '/belasting-terugvragen/': ['/combinatiekorting-berekenen/', '/toeslagen-aanvragen/', '/toetsingsinkomen/'],
  '/individuele-inkomenstoeslag/': ['/regelingen-gemeente/', '/regelingen-laag-inkomen/', '/kansen/'],
  '/regelingen-gemeente/': ['/individuele-inkomenstoeslag/', '/regelingen-laag-inkomen/', '/kansen/', '/energiesubsidie/', '/bezwaar-woz-waarde/'],
  '/toeslagenradar/': ['/toeslagen-aanvragen/', '/toeslagen-mislopen/', '/kansen/', '/alle-regelingen/'],
  '/kansen/': ['/toeslagenradar/', '/regelingen-gemeente/', '/alle-regelingen/'],
  '/alle-regelingen/': ['/toeslagenradar/', '/regelingen-gemeente/'],
  '/samenwonen-toeslagen/': ['/toeslagpartner/', '/verhuizen-checklist/', '/huurtoeslag-berekenen/'],
  '/uit-elkaar-toeslagen/': ['/toeslagpartner/', '/toeslagen-alleenstaande-ouder/', '/verhuizen-checklist/'],
  '/uitbetaaldatum-toeslagen/': ['/toeslagen-aanvragen/', '/brief-van-toeslagen/', '/herinneringen/'],
  '/besparen/': ['/einde-salderen-thuisbatterij/', '/abonnementen-overzicht/', '/eigen-risico-berekenen/', '/verhuizen-checklist/'],
  '/zorgverzekering-overstappen/': ['/eigen-risico-berekenen/', '/zorgtoeslag-berekenen/', '/achterstand-zorgverzekering/'],
  '/internet-en-mobiel-besparen/': ['/abonnementen-overzicht/', '/verhuizen-checklist/'],
  '/brief-uitleggen/': ['/brief-van-toeslagen/', '/toeslag-terugbetalen/', '/warmterekening-niet-betalen/', '/brief-incassobureau/', '/brief-deurwaarder/', '/bezwaar-woz-waarde/', '/achterstand-zorgverzekering/', '/documentenkluis/'],
  '/brief-maken/': ['/bezwaar-woz-waarde/', '/brief-incassobureau/', '/brief-deurwaarder/', '/achterstand-zorgverzekering/'],
  '/warmterekening-niet-betalen/': ['/brief-incassobureau/', '/brief-deurwaarder/', '/regelingen-laag-inkomen/'],
  '/brief-incassobureau/': ['/brief-deurwaarder/', '/brief-uitleggen/', '/toeslagen-mislopen/'],
  '/brief-deurwaarder/': ['/brief-incassobureau/', '/regelingen-laag-inkomen/', '/toeslagen-mislopen/'],
  '/bezwaar-woz-waarde/': ['/regelingen-gemeente/', '/huurtoeslag-berekenen/', '/brief-uitleggen/'],
  '/achterstand-zorgverzekering/': ['/zorgtoeslag-berekenen/', '/brief-incassobureau/', '/eigen-risico-berekenen/'],
  '/mijn-buddy/': ['/samen-regelen/', '/herinneringen/', '/documentenkluis/', '/abonnementen-overzicht/'],
  '/voor-organisaties/': ['/widget/', '/hulpverleners/', '/hulpverleners/pilot/'],
  '/voor-organisaties/kinderopvang/': ['/voor-organisaties/', '/hulpverleners/'],
  '/samen-regelen/': ['/toeslagenradar/', '/brief-uitleggen/', '/mijn-buddy/', '/toeslagen-aanvragen/'],
  '/hulpverleners/': ['/samen-regelen/', '/bewindvoerder-toeslagen/', '/hulpverleners/overeenkomst/', '/voor-organisaties/', '/brief-uitleggen/', '/regelingen-gemeente/'],
  '/hulpverleners/pilot/': ['/hulpverleners/', '/hulpverleners/overeenkomst/', '/bewindvoerder-toeslagen/', '/voor-organisaties/'],
  '/hulpverleners/overeenkomst/': ['/hulpverleners/', '/privacy/', '/hulpverleners/pilot/'],
  '/bewindvoerder-toeslagen/': ['/toeslagen-mislopen/', '/hoger-inkomen-toeslag/', '/individuele-inkomenstoeslag/'],
  '/en/healthcare-allowance/': ['/en/payment-dates/', '/en/repaying-allowances/'],
  '/en/rent-allowance/': ['/en/payment-dates/', '/en/repaying-allowances/'],
  '/en/child-budget/': ['/en/payment-dates/', '/en/child-benefit/'],
  '/en/payment-dates/': ['/en/healthcare-allowance/', '/en/rent-allowance/', '/en/childcare-allowance/'],
  '/en/assessment-income/': ['/en/healthcare-allowance/', '/en/rent-allowance/', '/en/child-budget/'],
  '/en/childcare-allowance/': ['/en/payment-dates/', '/en/repaying-allowances/'],
};
const koppen = Object.fromEntries([...pages, { slug: '/familie/', h1: 'Zorg voor je ouders: wat betaal je, en waar heb je recht op?' }, { slug: '/familie/rekenhulp/wmo/', h1: 'Eigen bijdrage Wmo' }, { slug: '/familie/rekenhulp/verpleeghuis/', h1: 'Eigen bijdrage verpleeghuis berekenen' }].map((p) => [p.slug, p.h1]));
function leesOok(page) {
  const lijst = (LEES_OOK[page.slug] || []).filter((u) => koppen[u]);
  if (!lijst.length) return '';
  const en = page.taal === 'en';
  return `<nav class="lees-ook" aria-labelledby="lees-ook"><h2 id="lees-ook">${en ? 'Read next' : 'Lees ook'}</h2><ul>${lijst.map((u) => `<li><a href="${u}">${esc(koppen[u])}</a></li>`).join('')}</ul></nav>`;
}

// Uitlegvideo bovenaan de pagina van het onderwerp (scripts/video/uitleg-scenes.js)
const VIDEO_OP = { '/zzp-toeslagen/': 'zzp', '/zorgtoeslag-berekenen/': 'zorgtoeslag' };

// Bovenaan een pagina met een rekenhulp: waarom je dit kunt vertrouwen
const vertrouwenHtml = (page, S) => (page.calc ? `<ul class="vertrouwen" aria-label="${S.vertrouwenLabel}">
${S.vertrouwen(['zorgtoeslag', 'huurtoeslag', 'kinderopvangtoeslag', ...(KGB_JAAR === NIEUWSTE_JAAR ? ['kindgebondenBudget'] : [])].includes(page.calc) ? NIEUWSTE_JAAR : NIEUWSTE_JAAR > params.JAAR ? `${params.JAAR} ${page.taal === 'en' ? 'and' : 'en'} ${NIEUWSTE_JAAR}` : params.JAAR).map((v) => `<li>${v}</li>`).join('')}
</ul>${page.score ? scoreRegel(page.score, config.reviews.minimum) : ''}` : '');
// De uitslag begint met een h3: zonder kop erboven springt een schermlezer van h1 naar h3
const kopBijRekenhulp = (html, kop) => (html.includes('<h2') ? html : `<h2 class="skip">${kop}</h2>\n${html}`);
const voorlees = (S) => `<button type="button" class="voorlees" hidden aria-pressed="false" data-stop="${S.stopLezen}">${S.leesVoor}</button>`;
// Situaties die al een foto hebben, staan niet nog een keer als knopje
const snelHtml = (S) => `<nav class="snel" aria-label="${S.snelLabel}"><span>${S.snelKies}</span> ${S.snel.filter(([u]) => !FOTOS.some((f) => f.start?.[1] === u)).map(([u, n]) => `<a href="${u}">${n}</a>`).join(' ')}</nav>`;

// Startpagina: de vraag, de foto van de keukentafel en de Snelcheck die erop ligt
const heroThuis = (page, S) => `<div class="hero hero-thuis">
<div class="hero-tekst"><h1>${esc(page.h1)}</h1>
<p class="intro">${esc(page.intro)}</p></div>
${tafelFoto(page.taal)}
<div class="hero-check">${page.taal === 'nl' ? ingangen() : ''}${snelcheckHtml(page.taal)}</div>
<div class="hero-meer">${vertrouwenHtml(page, S)}
<p class="hero-knoppen"><a href="#check">${S.startCheck}</a>${page.taal === 'nl' ? '<a href="#samen">Samen met een hulpverlener</a>' : ''}</p>
${page.taal === 'nl' ? '' : snelHtml(S)}${voorlees(S)}</div>
</div>`;

const beoordelingen = leesBeoordelingen();
const sitemap = [];
for (const page of pages) {
  page.versie = versie;
  const S = teksten(page.taal).site;
  const home = page.slug === teksten(page.taal).home;
  // Score van deze rekenhulp (startpagina: van alles samen); alleen in het Nederlands
  if (page.taal === 'nl' && (page.calc || page.toonScore)) page.score = score(beoordelingen, home || page.toonScore ? undefined : page.calc);
  if (page.slug === '/beoordelingen/') page.noindex = page.score.aantal < config.reviews.minimum;
  const body = page.body({ config, beoordelingen, lokaal: lokaalInfo, themas: speeltNu, bronnen: page.bronnen ? bronnenHtml() : '' });
  // Hulp eerst: op pagina's met <!--na-hulp--> staat het invulscherm meteen onder de kop, ook op de
  // telefoon. De stappenbalk en de foto komen er direct onder.
  const NA_HULP = '<!--na-hulp-->';
  const hulpEerst = page.taal === 'nl' && body.includes(NA_HULP);
  const kopFoto = page.taal === 'nl' ? fotoKop(page.slug) : '';
  const foto = hulpEerst ? '' : kopFoto;
  const balk = page.taal === 'nl' && page.slug in STAP_OP ? stappenbalk(STAP_OP[page.slug]) : page.slug in BB_PAGINAS ? bbStappen(BB_PAGINAS[page.slug]) : '';
  const html = `
${home ? heroThuis(page, S) : `<div class="hero">
<div class="hero-grid${foto ? ' hero-foto' : ''}"><div>
${page.calc ? `<span class="bijgewerkt">${S.bijgewerkt(NIEUWSTE_JAAR)}</span>` : ''}
<h1>${esc(page.h1)}</h1>
<p class="intro">${esc(page.intro)}</p>
${vertrouwenHtml(page, S)}
${voorlees(S)}
</div>${foto}
</div>
</div>`}
${home && page.taal === 'nl' ? `${zoWerktHet(S.snelcheck)}${samenHome()}${fotoRij(snelHtml(S))}${stappenHome()}` : ''}
<div class="raster${page.zonderZij ? ' raster-breed' : ''}${home && page.zonderZij ? ' raster-thuis' : ''}">
<div class="inhoud">
${home ? `<div class="check-band"><h2>${S.checkKop}</h2><p>${S.checkTekst}</p>` : ''}
${page.calc ? `<section class="rekenkaart" id="${page.anker || 'rekenhulp'}" aria-label="${S.rekenhulp}">\n<noscript><p class="geen-js">${S.geenJs}</p></noscript>\n${kopBijRekenhulp(forms[page.calc](page.taal), S.rekenhulp)}\n</section>` : ''}
${page.calc && page.taal === 'nl' ? naarBrief(page.slug, body) : ''}
${home ? '</div>' : ''}
${home ? '<div class="hero-buddy buddy-los" data-intro></div>' : ''}
${advertentie('slotInhoud', page)}
${hulpEerst || page.slug === '/mijn-buddy/' ? '' : balk}
${VIDEO_OP[page.slug] ? uitlegVideo(VIDEO_OP[page.slug]) : ''}
${hulpEerst ? body.replace(NA_HULP, `${balk}\n${kopFoto.replace('class="foto', 'class="foto foto-naast')}`) : page.slug === '/mijn-buddy/' ? body.replace('<h2>Waarom Mijn Buddy?</h2>', `${balk}\n<h2>Waarom Mijn Buddy?</h2>`) : body}
${page.taal === 'nl' ? `${naarVerhaal(page.slug)}${page.calc ? '' : naarBrief(page.slug, body)}${naarRadar(page.slug, body)}` : ''}
${leesOok(page)}
${verdienHtml(page, body)}
${faqHtml(page.faq, S)}
${page.taal === 'nl' ? nieuwsbrief(page) : ''}
${advertentie('slotOnder', page)}
</div>
${page.zonderZij ? '' : zijbalk(page.slug, S)}
</div>`;
  const dir = join(DIST, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), layout(page, html));
  if (!page.noindex) sitemap.push(page);
}

// Widgets: een rekenhulp los, om in een iframe op een andere site te zetten
// (bibliotheek, wijkteam, kinderopvang). Geen kop, geen voet, geen cookies,
// geen advertenties; links openen ToeslagBuddy in een nieuw tabblad. We tellen alleen op welke
// website hij staat en hoe vaak hij wordt gebruikt (public/js/widget-teller.js).
const cspWidget = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'${config.pro.supabaseUrl ? ` ${new URL(config.pro.supabaseUrl).origin}` : ''}; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'`;
for (const w of [
  { pad: 'snelcheck', titel: 'Toeslagen-snelcheck', canoniek: '/widget/', script: 'snelcheck.js', html: snelcheckHtml('nl').replace('data-snelcheck hidden', 'data-snelcheck data-widget hidden'), noot: 'Je antwoorden blijven op je apparaat.' },
  { pad: 'kinderopvang', titel: 'Rekenhulp kinderopvangtoeslag', canoniek: '/voor-organisaties/kinderopvang/', script: 'widget-kinderopvang.js', html: kinderopvangWidget, css: 'kinderopvang-widget', noot: 'Wat je invult, blijft op je apparaat.' },
]) {
  mkdirSync(join(DIST, 'widget', w.pad), { recursive: true });
  writeFileSync(join(DIST, 'widget', w.pad, 'index.html'), `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${cspWidget}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${w.titel} | ${config.naam}</title>
<link rel="canonical" href="${config.url}${w.canoniek}">
<link rel="stylesheet" href="/css/site.css?v=${versie}">${w.css ? `\n<link rel="stylesheet" href="/css/${w.css}.css?v=${versie}">` : ''}
</head>
<body class="widget">
<main id="main">
${w.html}
<p class="widget-voet">Gratis van <a href="${config.url}/?ref=widget" target="_blank" rel="noopener">${config.naam}<span class="skip"> (opent in nieuw tabblad)</span></a>. ${w.noot} <a href="${config.url}/voor-organisaties/?ref=widget" target="_blank" rel="noopener">Ook op jouw website?<span class="skip"> (opent in nieuw tabblad)</span></a></p>
</main>
<script type="application/json" id="tb-config">${configJson({})}</script>
<script type="module" src="/js/widget-teller.js?v=${versie}"></script>
<script type="module" src="/js/${w.script}?v=${versie}"></script>
</body>
</html>
`);
}

// Vensters van de partnervergelijkers (src/site/vergelijkers.js): laden pas na een klik
for (const k of config.vergelijkers.aan) {
  mkdirSync(join(DIST, 'vergelijker', k), { recursive: true });
  writeFileSync(join(DIST, 'vergelijker', k, 'index.html'), vergelijkerPagina(k, { media: config.vergelijkers.media, versie, naam: config.naam }));
}

// Oude adressen doorverwijzen (niet in de sitemap)
for (const [van, naar] of Object.entries(DOORVERWIJZINGEN)) {
  mkdirSync(join(DIST, van), { recursive: true });
  writeFileSync(join(DIST, van, 'index.html'), doorverwijzing(van, naar, versie));
}

// Ouders en zorg (/familie/): rekenhulpen, checklist en gidsen
const familie = bouwFamilie({ dist: DIST, versie, layout });
for (const p of familie.paginas) if (!p.noindex) sitemap.push({ ...p, taal: 'nl' });

// 404-pagina
writeFileSync(
  join(DIST, '404.html'),
  layout(
    { slug: '/404.html', title: 'Pagina niet gevonden', description: 'Deze pagina bestaat niet.', h1: 'Pagina niet gevonden', versie, noindex: true },
    `<div class="hero" data-niet-gevonden><h1>Deze pagina bestaat niet (meer)</h1><p class="intro">Misschien is hij verhuisd. Kies hieronder waar je mee verder wilt.</p>
${stappenbalk(0)}
<p><a class="knop" href="/">Naar de toeslagen-check</a> <a class="knop-licht" href="/mijn-buddy/">Mijn Buddy</a> <a class="knop-licht" href="/vraag/" data-helder>Vraag het Helder</a></p>
<p lang="en">Page not found. <a href="/en/">Go to the English allowances check</a>.</p></div>`,
  ),
);

// Advertentiecode alleen op pagina's met genoeg eigen tekst (regel van Google, zie eigen-tekst.js)
if (config.adsense.client) {
  const alle = Object.fromEntries(sitemap.map((p) => [p.slug, readFileSync(join(DIST, p.slug, 'index.html'), 'utf8')]));
  const maat = eigenTekst(alle);
  for (const [slug, html] of Object.entries(alle)) if (heeftAdvertentie(html) && maat[slug].eigen < MIN_ADVERTENTIE) writeFileSync(join(DIST, slug, 'index.html'), zonderAdvertentie(html));
}

// Sitemap en robots. De wijzigingsdatum komt uit een vergelijking met de site die nu
// live staat (TB_VORIGE = opgehaalde inhoud.json, zie pages.yml). Zonder die stand: geen datum.
const vandaag = new Date().toISOString().slice(0, 10);
const afdrukken = Object.fromEntries(sitemap.map((p) => [p.slug, inhoudAfdruk(readFileSync(join(DIST, p.slug, 'index.html'), 'utf8'))]));
const vorigeStand = process.env.TB_VORIGE && existsSync(process.env.TB_VORIGE) ? JSON.parse(readFileSync(process.env.TB_VORIGE, 'utf8')) : null;
const datums = wijzigingsdatums(afdrukken, vorigeStand, vandaag);
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemap
  .map((p) => {
    const s = p.slug;
    const prioriteit = s === '/' || s === '/en/' ? '1.0' : s.includes('berekenen') || (p.taal !== 'nl' && p.calc) || s === '/familie/' || s === '/besparen/' || s === '/mijn-buddy/' || s.startsWith('/familie/rekenhulp/') ? '0.9' : '0.6';
    // Bij een vertaling: beide talen plus x-default (Nederlands)
    const alt = p.hreflang
      ? [...Object.entries(p.hreflang), ['x-default', p.hreflang.nl]].map(([t, u]) => `<xhtml:link rel="alternate" hreflang="${t}" href="${config.url}${u}"/>`).join('')
      : '';
    const datum = datums[s] ? `<lastmod>${datums[s]}</lastmod>` : '';
    const beeld = p.taal === 'en' ? null : beeldVoorPagina(s);
    return `<url><loc>${config.url}${s}</loc>${alt}${datum}<priority>${prioriteit}</priority>${beeld ? `<image:image><image:loc>${config.url}${bestandVan(beeld)}</image:loc></image:image>` : ''}</url>`;
  })
  .join('\n')}
</urlset>
`,
);
writeFileSync(join(DIST, 'robots.txt'), robotsTxt(config));
// Zoekindex voor Helder (de vraagbaak), uit de zojuist gebouwde pagina's
{
  const i = schrijfIndex(DIST);
  console.log(`✓ Helder: ${i.docs.length} antwoorden in de zoekindex`);
}
// llms.txt: wegwijzer voor AI-zoekmachines; IndexNow-sleutel; vingerafdruk per pagina
writeFileSync(join(DIST, 'llms.txt'), llmsTxt(config, sitemap, { gecontroleerd: LAATSTE_CONTROLE }));
if (sleutelGeldig(config.vindbaar?.indexnowSleutel)) writeFileSync(join(DIST, `${config.vindbaar.indexnowSleutel}.txt`), config.vindbaar.indexnowSleutel);
writeFileSync(
  join(DIST, 'inhoud.json'),
  JSON.stringify({ paginas: Object.fromEntries(sitemap.map((p) => [p.slug, vingerafdruk(readFileSync(join(DIST, p.slug, 'index.html'), 'utf8'))])), inhoud: afdrukken, datums }),
);

// Agenda met de betaaldata: mensen abonneren zich, nieuwe data komen er vanzelf bij
mkdirSync(join(DIST, 'agenda'), { recursive: true });
writeFileSync(join(DIST, 'agenda/toeslagen.ics'), agendaIcs(agendaMomenten(), { naam: 'Betaaldagen toeslagen (ToeslagBuddy)' }));

// Eigen RSS-feed met het nieuws
{
  const x = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Elk bericht krijgt mee wat je kunt doen, als we er een gecontroleerd antwoord op hebben
  const actie = (i) => { const t = themaVan(i); return t && t.check ? ` Wat betekent dit voor jou? ${t.check[1]}: ${config.url}${t.check[0]}` : ''; };
  writeFileSync(
    join(DIST, 'nieuws/feed.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>ToeslagBuddy – nieuws over toeslagen</title><link>${config.url}/nieuws/</link><description>Dagelijks nieuws over toeslagen en inkomen</description><language>nl</language>
${nieuws.items.map((i) => `<item><title>${x(i.titel)}</title><link>${x(i.link)}</link>${i.datum ? `<pubDate>${new Date(i.datum).toUTCString()}</pubDate>` : ''}<description>${x(`${i.samenvatting || ''}${actie(i)}`.trim())}</description><guid>${x(i.link)}</guid></item>`).join('\n')}
</channel></rss>
`,
  );
}

// ads.txt (verplicht voor AdSense-inkomsten)
if (config.adsense.client) {
  writeFileSync(join(DIST, 'ads.txt'), `google.com, ${config.adsense.client.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
}

// CNAME voor GitHub Pages (eigen domein)
// WordPress-plugin: één zip met een vaste naam, zodat websites hem kunnen installeren
{
  const map = join(ROOT, 'wordpress/toeslagbuddy-rekenhulp');
  mkdirSync(join(DIST, 'download'), { recursive: true });
  writeFileSync(join(DIST, 'download/toeslagbuddy-rekenhulp.zip'), maakZip(readdirSync(map).sort().map((n) => [`toeslagbuddy-rekenhulp/${n}`, readFileSync(join(map, n))])));
}
writeFileSync(join(DIST, 'CNAME'), `${new URL(config.url).host}\n`);

// .htaccess voor Apache (TransIP webhosting)
const host = new URL(config.url).host;
writeFileSync(
  join(DIST, '.htaccess'),
  `# Gegenereerd door build.js – niet met de hand aanpassen
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html

RewriteEngine On
# Altijd https en altijd ${host}
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} !^${host.replace(/\./g, '\\.')}$ [NC]
RewriteRule ^(.*)$ https://${host}/$1 [R=301,L]

# Map-URLs altijd met slash aan het eind
RewriteCond %{REQUEST_FILENAME} -d
RewriteCond %{REQUEST_URI} !/$
RewriteRule ^(.*)$ https://${host}/$1/ [R=301,L]

<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "geolocation=(), camera=(), microphone=()"
  Header always set X-Frame-Options "SAMEORIGIN"
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript application/json image/svg+xml application/xml text/plain application/manifest+json
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresDefault "access plus 1 hour"
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType text/javascript "access plus 1 year"
  ExpiresByType image/png "access plus 1 month"
  ExpiresByType image/svg+xml "access plus 1 month"
</IfModule>

AddType application/manifest+json .webmanifest
AddType text/javascript .js
`,
);

if (partnersGekoppeld.length) console.log(`✓ Partnerlinks van de partneragent: ${partnersGekoppeld.join(', ')}`);
console.log(`✓ ${pages.length} pagina's gebouwd in dist/ (versie ${versie}), plus ${familie.paginas.length} pagina's voor ouders en zorg (${familie.regels} regels, ${familie.gidsen} gidsen) en ${Object.keys(DOORVERWIJZINGEN).length} doorverwijzingen`);

// security.txt (RFC 9116) moet een geldige 'Expires' hebben
{
  const bestand = join(DIST, '.well-known/security.txt');
  const verloopt = existsSync(bestand) && readFileSync(bestand, 'utf8').match(/^Expires:\s*(\S+)/m);
  if (!verloopt) console.warn('⚠ WAARSCHUWING: dist/.well-known/security.txt ontbreekt of heeft geen Expires.');
  else if (new Date(verloopt[1]) - Date.now() < 30 * 864e5) console.warn(`⚠ WAARSCHUWING: security.txt verloopt op ${verloopt[1]}. Zet 'Expires' in public/.well-known/security.txt een jaar vooruit.`);
}

// Bedrijfsgegevens zijn wettelijk verplicht op de site (art. 3:15d BW)
{
  const b = config.bedrijf || {};
  const mist = [['kvk', 'KvK-nummer'], ['btwId', 'btw-id'], ['vestigingsplaats', 'vestigingsplaats'], ['naam', 'naam']].filter(([k]) => !b[k]).map(([, n]) => n);
  if (b.particulier) {
    if (!b.naam) console.warn('⚠ WAARSCHUWING: site.config.js → bedrijf.naam (naam van de beheerder) ontbreekt. Nodig in de privacyverklaring (AVG art. 13).');
  } else if (!b.kvk) console.warn(`⚠ WAARSCHUWING: bedrijfsgegevens niet compleet in site.config.js → bedrijf (ontbreekt: ${mist.join(', ')}). Verplicht vóór livegang (art. 3:15d BW).`);
  else if (mist.length) console.warn(`⚠ WAARSCHUWING: in site.config.js → bedrijf ontbreekt nog: ${mist.join(', ')}.`);
}

/** Uitleg voor ons hoeft de bezoeker niet te downloaden: hele regels commentaar gaan eruit, de code zelf verandert niet. */
function zonderUitleg(js) {
  return js.replace(/^[ \t]*(\/\/(?!#).*|\/\*\*?[^*]*(\*(?!\/)[^*]*)*\*\/[ \t]*)\n/gm, '');
}

function minifyCss(s) {
  return metTerugval(klein(s));
}
function klein(s) {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':') // niet vóór de dubbele punt: `.a :is(.b)` is iets anders dan `.a:is(.b)`
    .replace(/;}/g, '}')
    .trim();
}
