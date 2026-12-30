// Vergelijkers van Daisycon op onze eigen pagina's (energie, internet + tv, sim only,
// boekhoudsoftware). Gratis voor ons en voor de bezoeker; stapt iemand via de vergelijker
// over, dan krijgen wij een vergoeding van de aanbieder.
//
// Privacy en veiligheid:
//  - er laadt niets van een andere partij tot de bezoeker op 'Open de vergelijker' klikt;
//  - de vergelijker draait in een iframe met een sandbox ZONDER allow-same-origin. Hij kan dus
//    niet bij Mijn Buddy, de rekenhulpen of iets anders dat op het apparaat bewaard is;
//  - alleen deze pagina's (/vergelijker/…) mogen scripts van Daisycon laden (eigen CSP).
//
// Welke vergelijkers aan staan, bepaalt de partneragent: alleen als het programma is
// goedgekeurd (data/partners/daisycon.json → tools).
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BESTAND = join(dirname(fileURLToPath(import.meta.url)), '../../data/partners/daisycon.json');

export const VERGELIJKERS = {
  energie: {
    tool: 'energy-nl',
    klasse: 'dc-energy-tool',
    config: { filter: { duration: { enabled: true }, tariffType: { enabled: true }, tariffSort: { enabled: true }, discount: { enabled: true }, providerId: { enabled: true } }, limit: '8', showFilters: true },
    pagina: '/energie-besparen/',
    kop: 'Vergelijk energie op jouw adres',
    tekst: 'Vul je postcode en huisnummer in en zie de prijzen van verschillende leveranciers naast elkaar.',
    knop: 'Open de energievergelijker',
    pak: 'Pak je jaarafrekening erbij: met je echte verbruik klopt de vergelijking beter.',
    hoogte: 900,
  },
  internet: {
    tool: 'all-in-one',
    klasse: 'dc-all-in-one-tool',
    config: { limit: '20', showFilters: true },
    pagina: '/internet-en-mobiel-besparen/',
    anker: 'vergelijk-internet',
    kop: 'Vergelijk internet en tv op jouw adres',
    tekst: 'Zie wat internet, met of zonder tv, gemiddeld per maand kost over de hele looptijd.',
    knop: 'Open de internetvergelijker',
    pak: 'Vul eerst je postcode in: niet elke aanbieder kan op jouw adres leveren.',
    hoogte: 1100,
  },
  mobiel: {
    tool: 'sim-only',
    klasse: 'dc-sim-only-tool',
    config: { filter: [], limit: '8', showFilters: true },
    pagina: '/internet-en-mobiel-besparen/',
    anker: 'vergelijk-mobiel',
    kop: 'Vergelijk sim only',
    tekst: 'Zie de sim-only-abonnementen van meer aanbieders naast elkaar.',
    knop: 'Open de sim-only-vergelijker',
    pak: 'Kijk eerst in de app van je aanbieder hoeveel data je echt gebruikt.',
    hoogte: 1100,
  },
  boekhouden: {
    tool: 'accounting',
    klasse: 'dc-accounting-tool',
    config: { limit: '8', showFilters: true },
    pagina: '/zzp-toeslagen/',
    kop: 'Vergelijk boekhoudprogramma’s',
    tekst: 'Met een boekhoudprogramma zie je elke maand je winst. Zo schat je je jaarinkomen voor je toeslagen beter.',
    knop: 'Open de vergelijker',
    pak: 'Let op de prijs na de proefperiode.',
    hoogte: 1000,
  },
};

export const ankerVan = (k) => VERGELIJKERS[k].anker || 'vergelijk';

/** Welke vergelijkers staan aan? { media, aan: ['energie', …] } */
export function leesVergelijkers(pad = BESTAND) {
  if (!existsSync(pad)) return { media: 0, aan: [] };
  const { media, tools = {}, links = {} } = JSON.parse(readFileSync(pad, 'utf8'));
  const goed = (k) => Number(tools[k]) > 0 || /^daisycon:/i.test(links[k]?.campagne || '');
  return { media: Number(media) || 0, aan: Number(media) > 0 ? Object.keys(VERGELIJKERS).filter(goed) : [] };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Wie vergelijkt, wat verdienen wij en kloppen de prijzen? In gewone woorden, bij elke vergelijker en op /besparen/. */
export const vergelijkFeiten = (extra = '') => `<ul class="vg-feiten">
<li><strong>Wie vergelijkt?</strong> Daisycon, een ander bedrijf. <strong>Niet alle aanbieders doen mee</strong>, dus kijk ook zelf even verder.</li>
<li><strong>Verdienen wij eraan?</strong> Ja, als je via de vergelijker overstapt. Jij betaalt niets extra.</li>
<li><strong>Kloppen de prijzen?</strong> Ze komen van de aanbieders. Wij controleren ze niet. Lees de prijs en de voorwaarden bij de aanbieder voordat je tekent.</li>${extra}
</ul>`;

/** Het blok op een gewone pagina: uitleg en een knop. Pas na de klik laadt de vergelijker. */
export function vergelijkerHtml(k, { aan }) {
  const v = VERGELIJKERS[k];
  if (!v || !aan.includes(k)) return '';
  return `<section class="vergelijker" id="${ankerVan(k)}" data-vergelijker="${k}" data-partner="vergelijker-${k}" aria-labelledby="vg-${k}">
<p class="partner-label">Partnervergelijker <span>· gratis voor jou, wij krijgen een vergoeding als je via deze vergelijker overstapt</span></p>
<h2 id="vg-${k}">${v.kop}</h2>
<p>${v.tekst}</p>
<p class="vg-pak"><strong>Tip:</strong> ${v.pak}</p>
<button type="button" class="knop groot" data-vg-open>${v.knop}</button>
<div data-vg-venster hidden data-src="/vergelijker/${k}/" data-titel="${esc(v.kop)}" data-hoogte="${v.hoogte}"></div>
<p class="vg-status" data-vg-status role="status"></p>
<div class="let-op" data-vg-mis hidden><p><strong>De vergelijker laadt nu niet.</strong> Er is niets verstuurd en er is niets mis met je apparaat. Vaak helpt het om een reclameblokker uit te zetten.</p><p class="mb-knoppen"><button type="button" class="knop-licht" data-vg-opnieuw>Probeer opnieuw</button> <a href="https://consument.acm.nl/vergelijken-en-overstappen" rel="noopener">Zo vergelijk je zelf (ACM)</a></p></div>
${vergelijkFeiten(`
<li><strong>Je gegevens?</strong> De vergelijker laadt pas als je op de knop klikt. Wat je daar invult, gaat naar Daisycon en de aanbieder die je kiest. Hij kan niet zien wat je op ToeslagBuddy invult.</li>`)}
</section>`;
}

/** Het venster zelf (/vergelijker/<k>/): alleen de vergelijker, met een eigen strenge CSP. */
export function vergelijkerPagina(k, { media, versie, naam }) {
  const v = VERGELIJKERS[k];
  const extern = 'https://daisycon.tools https://static.daisycon.tools https://energie.whitelabeled.nl';
  const csp = [
    "default-src 'none'",
    `script-src 'self' ${extern}`,
    `style-src 'self' 'unsafe-inline' ${extern} https://fonts.googleapis.com`,
    `img-src 'self' data: ${extern} https://images.daisycon.io https://www.unitedconsumers.com`,
    `font-src 'self' data: ${extern} https://fonts.gstatic.com`,
    `connect-src ${extern} https://api.daisycon.tools https://api-energie.whitelabeled.nl`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
  const config = { mediaId: { daisycon: media }, locale: 'nl-NL', language: 'nl', subId: { daisycon: k }, ...v.config };
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="referrer" content="origin">
<title>${esc(v.kop)} | ${esc(naam)}</title>
<base target="_blank">
<link rel="stylesheet" href="/css/vergelijker.css?v=${versie}">
<script src="/js/vergelijker-venster.js?v=${versie}"></script>
</head>
<body>
<main>
<div class="dc-tool ${v.klasse}" data-config="${esc(JSON.stringify(config))}"></div>
</main>
<script src="https://daisycon.tools/${v.tool}/app.js" charset="utf-8" defer data-hoofd></script>
</body>
</html>
`;
}
