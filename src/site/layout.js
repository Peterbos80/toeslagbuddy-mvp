import { PRIJS } from '../../agents/prijzen.js';
import { aggregateRating } from './beoordelingen.js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from '../../site.config.js';
import { JAAR, GECONTROLEERD_OP } from '../calc/params.js';
import { NIEUWSTE_JAAR, LAATSTE_CONTROLE } from '../calc/params-officieel.js';
import { partnerKaart } from '../../public/js/partnerkaart.js';
import { vergelijkerHtml } from './vergelijkers.js';
import { teksten } from '../i18n/i18n.js';
import { verificatie } from './vindbaar.js';
import { ogAfbeelding, OG_MAAT } from './og.js';
import { beeldSchema, beeldVoorPagina, bestandVan } from './beelden.js';
import { fotoOg, fotoSchema, fotoVoorPagina } from './fotos.js';
import { seizoen } from './seizoen.js';

// Deelafbeelding: de eigen afbeelding van de pagina (dist/og/, gemaakt door
// scripts/og-paginas.js) als die er al is, anders die van het onderdeel
// (public/og*.png, scripts/og.js). Draait het script pas na de build, dan zet
// het de verwijzing alsnog om; zonder script verwijst de pagina naar de
// afbeelding van het onderdeel en breekt er dus niets.
const DIST = fileURLToPath(new URL('../../dist', import.meta.url));
const inDist = (pad) => existsSync(DIST + pad);

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Menu, voettekst en vaste teksten staan per taal in src/i18n (site).
export const GEEN_JS = teksten('nl').site.geenJs;

// Pro- en beheerpagina's: daar kunnen cliënt- of accountgegevens in de pagina
// staan. Geen scripts van derden (statistieken, advertenties), een strikte CSP
// en een framebuster.
export function afgeschermd(page) {
  const slug = page.slug || '';
  return !!(page.afgeschermd || page.pro || page.beheer || slug.startsWith('/beheer/'));
}

const origin = (u) => {
  try {
    return u ? new URL(u).origin : '';
  } catch {
    return '';
  }
};

// Content-Security-Policy als <meta> (GitHub Pages kan geen headers sturen).
// Let op: frame-ancestors werkt niet in een meta-tag; daarvoor is framebuster.js.
// style-src staat inline stijlen toe: de rekenhulpen zetten style="--w:…" en
// breedtes via innerHTML. Scripts blijven strikt: geen 'unsafe-inline'.
export function csp(page) {
  const strikt = afgeschermd(page);
  const a = config.analytics;
  const script = ["'self'"];
  const connect = ["'self'"];
  const img = ["'self'", 'data:', 'blob:'];
  const frame = [];
  // Alle formulieren werken via JavaScript. Klikt iemand vóór de code geladen is,
  // dan zou de browser de invoer (inkomen, brief, e-mail) in het webadres zetten.
  // 'none' houdt dat tegen; alleen een externe nieuwsbrief krijgt een uitzondering.
  const formAction = [];
  const supabase = origin(config.pro && config.pro.supabaseUrl);
  if (supabase) connect.push(supabase, supabase.replace(/^https:/, 'wss:'));
  if (!strikt) {
    if (a.plausibleDomain) {
      script.push('https://plausible.io');
      connect.push('https://plausible.io');
    }
    if (a.goatcounterCode) {
      const gc = `https://${a.goatcounterCode}.goatcounter.com`;
      script.push('https://gc.zgo.at');
      connect.push(gc);
      img.push(gc);
    }
    if (config.adsense.client && !zonderAdvertenties(page)) {
      const google = ['https://pagead2.googlesyndication.com', 'https://*.googlesyndication.com', 'https://*.doubleclick.net', 'https://*.google.com', 'https://*.gstatic.com', 'https://*.adtrafficquality.google', 'https://fundingchoicesmessages.google.com'];
      script.push(...google);
      connect.push(...google);
      frame.push(...google);
      img.push('https:');
    }
    if (config.nieuwsbrief.formAction && origin(config.nieuwsbrief.formAction)) formAction.push(origin(config.nieuwsbrief.formAction));
  }
  if (page.frameZelf || page.metVergelijker) frame.push("'self'");
  const regels = {
    'default-src': ["'self'"],
    'script-src': script,
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': img,
    'font-src': ["'self'"],
    'connect-src': connect,
    'media-src': ["'self'"],
    'frame-src': frame.length ? frame : ["'none'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': formAction.length ? formAction : ["'none'"],
  };
  return Object.entries(regels)
    .map(([k, v]) => `${k} ${[...new Set(v)].join(' ')}`)
    .join('; ');
}

// Bedrijfsgegevens (art. 3:15d BW), uit site.config.js → bedrijf
export function bedrijfsgegevens(taal = 'nl') {
  const b = config.bedrijf || {};
  const w = teksten(taal).site.bedrijf;
  const naam = b.naam || b.handelsnaam || config.naam;
  const email = b.email || 'info@toeslagbuddy.nl';
  if (b.particulier) {
    const p = [`<strong>${esc(b.handelsnaam || config.naam)}</strong> ${w.particulier}${b.naam ? ` ${w.door} ${esc(b.naam)}` : ''}`, `${w.email}: <a href="mailto:${esc(email)}">${esc(email)}</a>`];
    return `<p class="bedrijf">${p.join(' · ')}</p>`;
  }
  const delen = [
    `<strong>${esc(naam)}</strong>${b.handelsnaam && b.handelsnaam !== naam ? `, ${w.handelend} ${esc(b.handelsnaam)}` : ''}`,
    b.adres ? esc(b.adres) : b.vestigingsplaats ? `${w.gevestigd} ${esc(b.vestigingsplaats)}` : '',
    `${w.email}: <a href="mailto:${esc(email)}">${esc(email)}</a>`,
    b.kvk ? `${w.kvk} ${esc(b.kvk)}` : '',
    b.btwId ? `${w.btw} ${esc(b.btwId)}` : '',
  ].filter(Boolean);
  return `<p class="bedrijf">${delen.join(' · ')}</p>`;
}

function analytics(page) {
  if (afgeschermd(page)) return '';
  const a = config.analytics;
  let s = '';
  if (a.plausibleDomain) {
    s += `<script defer data-domain="${esc(a.plausibleDomain)}" src="https://plausible.io/js/script.js"></script>\n`;
  }
  if (a.goatcounterCode) {
    s += `<script data-goatcounter="https://${esc(a.goatcounterCode)}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n`;
  }
  return s;
}

// Geen advertenties op Familie (het vertrouwen is het product) en niet op de
// afgeschermde apps.
// Ook niet waar iemand een brief leest of schrijft: daar laden we geen code van een advertentiebedrijf
const metBrief = (page) => [page.script || []].flat().some((s) => /^brief-/.test(s));
// En niet op pagina's die vooral een hulpmiddel, een regelpagina of een contactpagina zijn, of die
// zoekmachines niet hoeven te zien: daar staat Google geen advertenties toe. Pagina's met te
// weinig eigen tekst vallen bij het bouwen vanzelf af (eigen-tekst.js, build.js).
const GEEN_INHOUD = /^\/(en\/)?(contact|privacy|disclaimer|colofon|toegankelijkheid|bronnen|widget|herinneringen|mijn-buddy|documentenkluis|voor-organisaties|pers|gemeente)\//;
export const zonderAdvertenties = (page) => afgeschermd(page) || sectieVan(page) === 'familie' || metBrief(page) || !!page.zonderAds || !!page.noindex || GEEN_INHOUD.test(page.slug || '');

function adsenseHead(page) {
  if (!config.adsense.client || zonderAdvertenties(page)) return '';
  // Het meta-tag is de verificatie van je site in AdSense; het script laadt de advertenties
  // (ook 'automatische advertenties' als je die in AdSense aanzet).
  return `<meta name="google-adsense-account" content="${esc(config.adsense.client)}">\n<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.adsense.client)}" crossorigin="anonymous"></script>\n`;
}

export function advertentie(slot, page = {}) {
  const id = config.adsense[slot];
  if (!config.adsense.client || !id || zonderAdvertenties(page)) return '';
  return `<div class="advertentie"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(config.adsense.client)}" data-ad-slot="${esc(id)}" data-ad-format="auto" data-full-width-responsive="true"></ins></div>`;
}

export function nieuwsbrief(page = {}) {
  const n = config.nieuwsbrief;
  if (!n.formAction || afgeschermd(page)) return '';
  return `<section class="nieuwsbrief"><h2>Krijg een seintje als de bedragen van ${JAAR + 1} bekend zijn</h2>
<p>Eén mail als er iets verandert aan de toeslagen. Geen spam, altijd afmelden.</p>
<form action="${esc(n.formAction)}" method="post" target="_blank"><label class="skip" for="nb-email">E-mailadres</label>
<input id="nb-email" type="email" name="${esc(n.emailVeld)}" placeholder="jouw@email.nl" required autocomplete="email"><button type="submit">Aanmelden</button></form></section>`;
}

// Formulier dat via de database (Supabase, functie bericht_plaatsen) naar de
// beheerder gaat; zie public/js/formulier.js. velden: [naam, label, type, verplicht, autocomplete];
// bij type 'keuze' staan op de laatste plek de antwoorden
export function formulier(soort, onderwerp, velden, knop, noot = '') {
  return `<form class="aanvraag" data-formulier="${esc(soort)}" data-onderwerp="${esc(onderwerp)}" novalidate>
${velden
  .map(([naam, label, type = 'text', verplicht = false, auto = 'off']) => {
    const id = `f-${soort}-${naam}`;
    const veld = type === 'textarea'
      ? `<textarea id="${id}" name="${naam}"${verplicht ? ' required' : ''} rows="5"></textarea>`
      : type === 'keuze'
        ? `<select id="${id}" name="${naam}"><option value="">Kies een antwoord</option>${auto.map((o) => `<option>${esc(o)}</option>`).join('')}</select>`
        : `<input id="${id}" name="${naam}" type="${type}" autocomplete="${auto}"${verplicht ? ' required' : ''}>`;
    return `<div class="veld"><label for="${id}">${esc(label)}${verplicht ? '' : ' <small>(optioneel)</small>'}</label>${veld}</div>`;
  })
  .join('\n')}
<input type="checkbox" name="botcheck" class="skip" tabindex="-1" autocomplete="off" aria-hidden="true">
${noot ? `<p class="subtiel">${esc(noot)}</p>
` : ''}<button class="knop" type="submit">${esc(knop)}</button>
<p class="formulier-status" role="status" aria-live="polite"></p>
</form>`;
}

// Uitlegvideo (motion graphics, scripts/video/uitleg.js). Alleen als de video
// er is; met poster, ingebrande ondertitels en de volledige tekst eronder.
let uitlegManifest = null;
export function uitlegVideo(id, { kop = '' } = {}) {
  if (uitlegManifest === null) {
    try {
      uitlegManifest = JSON.parse(readFileSync(new URL('../../public/video/uitleg/manifest.json', import.meta.url), 'utf8'));
    } catch {
      uitlegManifest = {};
    }
  }
  const v = uitlegManifest[id];
  if (!v) return '';
  const webp = v.poster.replace(/\.jpg$/, '.webp'); // half zo zwaar; de jpg blijft voor Google en deelplaatjes
  const poster = existsSync(new URL(`../../public${webp}`, import.meta.url)) ? webp : v.poster;
  const duur = `${Math.floor(v.duur / 60)}:${String(Math.round(v.duur % 60)).padStart(2, '0')}`;
  // VideoObject: zo kan de video in Google (video-resultaten) en in AI-antwoorden verschijnen
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.titel,
    description: v.transcript.length > 300 ? `${v.transcript.slice(0, 297).replace(/\s+\S*$/, '')}…` : v.transcript,
    thumbnailUrl: `${config.url}${v.poster}`,
    contentUrl: `${config.url}${v.src}`,
    uploadDate: v.gemaakt || GECONTROLEERD_OP,
    duration: `PT${Math.floor(v.duur / 60)}M${Math.round(v.duur % 60)}S`,
    inLanguage: 'nl',
    transcript: v.transcript,
    publisher: { '@type': 'Organization', name: config.naam, url: config.url },
  };
  return `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
<figure class="uitlegvideo">${kop}<div class="uv-beeld"><video controls preload="none" playsinline data-poster="${esc(poster)}" aria-label="${esc(v.titel)} (video, ${duur})"><source src="${esc(v.src)}" type="video/mp4">${v.vtt ? `<track kind="captions" srclang="nl" label="Nederlands" src="${esc(v.vtt)}">` : ''}</video></div>
<figcaption><span>${esc(v.titel)} · ${duur}${v.stem ? ' · computerstem' : ' · met ondertitels, zonder geluid'}${v.ai ? ' · beelden gemaakt met AI' : ''}</span><details><summary>Lees de tekst</summary><p>${esc(v.transcript)}</p></details></figcaption></figure>`;
}

// De makers van de stockbeelden in de video's, één keer, voor het colofon
// Welk spraakmodel spreekt de video's in? Uit het manifest, dus altijd wat er echt in zit
const MODELLEN = {
  voxcpm2: '<a href="https://github.com/OpenBMB/VoxCPM" rel="noopener nofollow">VoxCPM2</a> van OpenBMB (licentie Apache 2.0)',
  parkiet: '<a href="https://github.com/pevers/parkiet" rel="noopener nofollow">Parkiet</a> van Peter Evers (licentie RAIL-M)',
};
export function stemModellen() {
  uitlegVideo('');
  const namen = [...new Set(Object.values(uitlegManifest || {}).map((v) => String(v.stem || '').split('-')[0]).filter((n) => MODELLEN[n]))];
  return namen.map((n) => MODELLEN[n]).join(' en ');
}

export function videoMakers() {
  uitlegVideo('');
  const uit = new Map();
  for (const v of Object.values(uitlegManifest || {})) for (const c of v.credits || []) uit.set(`${c.fotograaf}|${c.platform || 'Pexels'}`, { naam: c.fotograaf, platform: c.platform || 'Pexels', url: c.fotograafUrl || c.url });
  return [...uit.values()].sort((a, b) => a.naam.localeCompare(b.naam, 'nl'));
}

// Partnerblok in de pagina zelf (niet alleen na een berekening)
export function partnerBlok(sleutel, plek = 'pagina') {
  return partnerKaart(config.partners[sleutel], { sleutel, plek });
}

// Vergelijker op onze eigen pagina; staat die niet aan, dan het gewone partnerblok
export function vergelijkerBlok(sleutel, plek = 'pagina') {
  return vergelijkerHtml(sleutel, config.vergelijkers || { aan: [] }) || partnerBlok(sleutel, plek);
}

// Instellingen voor de browser als JSON (geen inline script: werkt met een strikte CSP).
// Lees ze in de browser met: import { CONFIG } from './config.js'
export function configJson(page) {
  // Supabase-adres en anon key op elke pagina: de formulieren gebruiken ze ook
  const c = { supabaseUrl: config.pro.supabaseUrl, supabaseAnonKey: config.pro.supabaseAnonKey };
  if (config.briefAi && config.pro.supabaseUrl) c.briefAi = true;
  if (config.reviews?.trustpilot) c.trustpilot = config.reviews.trustpilot;
  if (page.calc) c.partners = JSON.parse(partnersJson());
  if (page.pro) c.pro = { proefDagen: config.pro.proefDagen, prijzen: { klein: PRIJS.klein, kantoor: PRIJS.kantoor } };
  return JSON.stringify(c).replace(/</g, '\\u003c');
}

export function partnersJson() {
  const actief = {};
  for (const [k, p] of Object.entries(config.partners)) if (p.url) actief[k] = p;
  return JSON.stringify(actief).replace(/</g, '\\u003c');
}

// Bij welk onderdeel van de site hoort een pagina? Bepaalt het actieve
// menu-item, het sectiemenu en de accentkleur (body.sectie-…).
// Seizoensbalk (src/site/seizoen.js) op de toeslag- en zzp-pagina's in het Nederlands
const ZONDER_SEIZOEN = ['/privacy/', '/disclaimer/', '/colofon/', '/contact/', '/toegankelijkheid/', '/over/', '/stijl/', '/bronnen/', '/toeslagenradar/', '/'];
function seizoenHtml(page) {
  const z = seizoen();
  if (!z || page.taal === 'en' || afgeschermd(page) || !['toeslagen', 'zzp'].includes(sectieVan(page)) || ZONDER_SEIZOEN.includes(page.slug) || z.url.replace(/#.*/, '') === page.slug) return '';
  return `<aside class="seizoen"${z.tot ? ` data-tot="${z.tot}"` : ''} aria-label="Nu belangrijk"><div class="wrap"><p>${z.tekst}${z.knop ? ` <a href="${z.url}${z.anker || ''}">${z.knop}</a>` : ''}</p></div></aside>\n`;
}

// Stap 3 (vaste lasten): deze pagina's horen bij het onderdeel Besparen
export const BESPAREN = ['/besparen/', '/zorgverzekering-overstappen/', '/energie-besparen/', '/einde-salderen-thuisbatterij/', '/internet-en-mobiel-besparen/', '/verhuizen-checklist/', '/abonnementen-overzicht/', '/eigen-risico-berekenen/', '/warmterekening-niet-betalen/', '/noodfonds-energie/', '/laadpaal-vergoeding/', '/energiesubsidie/'];
export function sectieVan(page) {
  if (page.sectie) return page.sectie;
  const s = page.slug || '';
  if (s.startsWith('/familie/')) return 'familie';
  if (BESPAREN.includes(s)) return 'deals';
  if (s.startsWith('/hulpverleners/') || s.startsWith('/beheer/')) return 'pro';
  if (s.startsWith('/mijn-buddy/') || s.startsWith('/samen-regelen/') || s.startsWith('/herinneringen/') || s.startsWith('/documentenkluis/')) return 'buddy';
  if (['/brief-uitleggen/', '/brief-van-toeslagen/', '/brief-maken/'].includes(s)) return 'brieven';
  if (s.startsWith('/vraag/')) return 'vraag';
  if (s.startsWith('/zzp')) return 'zzp';
  if (s.startsWith('/nieuws/')) return 'nieuws';
  return 'toeslagen';
}

// Icoon uit de sprite /img/iconen.svg (lijniconen, 24 px raster)
export const icoon = (naam, klasse = '') => `<svg class="ico${klasse ? ` ${klasse}` : ''}" aria-hidden="true" focusable="false"><use href="/img/iconen.svg#${naam}"/></svg>`;

// Link in de voettekst; een derde element is de taal van het doel (hreflang)
const voetLink = ([u, n, taal]) => `<li><a href="${u}"${taal ? ` hreflang="${taal}"` : ''}>${n}</a></li>`;

// hreflang-alternatieven (alleen bij echte vertalingen) met x-default = Nederlands
function alternatieven(page) {
  const h = page.hreflang;
  if (!h) return '';
  return [...Object.entries(h), ['x-default', h.nl]].map(([taal, slug]) => `\n<link rel="alternate" hreflang="${taal}" href="${config.url}${slug}">`).join('');
}

const TABEL_SCROLL = /<div class="tabel-scroll">/g;
const TABEL_SCROLL_A11Y = '<div class="tabel-scroll" tabindex="0" role="region" aria-label="Tabel (scroll opzij voor alle kolommen)">';

// Een bedrag breekt nooit af tussen het euroteken en het getal. Alleen in lopende tekst, niet in scripts of attributen.
const vasteBedragen = (html) => {
  const b = html.indexOf('<body');
  return html.slice(0, b) + html.slice(b).split(/(<(?:script|style|textarea)\b[\s\S]*?<\/(?:script|style|textarea)>|<[^>]*>)/).map((d) => (d[0] === '<' ? d : d.replace(/€ (?=\d)/g, '€\u00a0'))).join('');
};

export function layout(page, body) {
  let tabelNr = 0;
  page.metVergelijker = body.includes('data-vergelijker=');
  if (page.metVergelijker) page.css = [...new Set([page.css || [], 'vergelijker-blok'].flat())];
  body = body.replace(TABEL_SCROLL, () => TABEL_SCROLL_A11Y.replace('aria-label="Tabel', `aria-label="Tabel ${++tabelNr}`));
  const taal = page.taal || 'nl';
  const T = teksten(taal);
  const S = T.site;
  const url = config.url + page.slug;
  const thuis = page.slug === T.home;
  // Merknaam alleen erachter als de titel dan niet afgekapt wordt in Google (± 60 tekens)
  const titel = thuis || page.title.includes(config.naam) || page.title.length + config.naam.length + 3 > 60 ? page.title : `${page.title} | ${config.naam}`;
  const kruimel = page.kruimel || (thuis ? [] : [[T.home, S.home], [page.slug, page.kort || page.h1]]);
  const wissel = page.wissel || teksten(S.wissel.naar).home;
  const sectie = sectieVan(page);
  const sub = (S.sub[sectie] || []).filter(([u]) => !page.zonderSub);
  const actie = S.kopActie[sectie];
  const logo = `<a class="logo" href="${T.home}"><span aria-hidden="true">€</span><b>${config.naam}<small>${S.slogan}</small></b></a>`;
  const beeld = taal === 'nl' ? beeldVoorPagina(page.slug) : null, foto = taal === 'nl' && !beeld ? fotoVoorPagina(page.slug) : null;
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: config.naam,
      url: config.url + T.home,
      inLanguage: T.inLanguage,
      ...(config.instagram.account ? { sameAs: [`https://www.instagram.com/${config.instagram.account}/`] } : {}),
    },
    ...(thuis
      ? [{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: config.naam,
          url: config.url + '/',
          logo: config.url + '/og.png',
          email: config.contactEmail,
          slogan: S.slogan,
          description: T.site.merkregel || undefined,
          disambiguatingDescription: S.nietVerwarren,
          areaServed: 'NL',
        }]
      : []),
    ...(kruimel.length
      ? [{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          // Een stap die een plek op dezelfde pagina is (#rekenhulpen), is voor zoekmachines geen pagina
          itemListElement: kruimel.filter(([u]) => !u.includes('#')).map(([u, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: config.url + u })),
        }]
      : []),
    ...(page.calc || page.toonScore
      ? [{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: thuis || page.toonScore ? config.naam : page.h1,
          url: page.toonScore ? config.url + '/' : url,
          ...(page.score && aggregateRating(page.score, config.reviews.minimum) ? { aggregateRating: aggregateRating(page.score, config.reviews.minimum) } : {}),
          applicationCategory: 'FinanceApplication',
          operatingSystem: S.besturingssysteem,
          inLanguage: T.inLanguage,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
          dateModified: GECONTROLEERD_OP,
        }]
      : []),
    ...(page.faq && page.faq.length
      ? [{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: page.faq.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') },
          })),
        }]
      : []),
    ...(page.schemas || []),
    // Eén WebPage per pagina: wie maakt hem, wanneer is hij nagekeken, en het beeld als dat er is
    ...(page.noindex && !beeld && !foto ? [] : [{
      '@context': 'https://schema.org', '@type': 'WebPage', url,
      ...(beeld ? beeldSchema(beeld, config.url, page.slug) : foto ? fotoSchema(foto, config.url, page.slug) : {}),
      name: (page.h1 || page.title).replace(/<[^>]+>/g, ''), inLanguage: T.inLanguage, lastReviewed: LAATSTE_CONTROLE,
      author: { '@type': 'Person', name: config.bedrijf.naam, url: `${config.url}/over/` },
      publisher: { '@type': 'Organization', name: config.naam, url: `${config.url}/` },
    }]),
  ];
  // Een plaatje met het antwoord of een foto van de situatie gaat vóór het deelplaatje met alleen tekst
  const deel = beeld ? bestandVan(beeld, 'breed', 'jpg') : foto ? fotoOg(foto) : null;

  return vasteBedragen(`<!doctype html>
<html lang="${taal}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${esc(csp(page))}">
${afgeschermd(page) ? `<script src="/js/framebuster.js?v=${page.versie}"></script>\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${url}">${alternatieven(page)}\n<meta name="robots" content="${page.noindex ? 'noindex' : 'max-image-preview:large'}">${thuis ? verificatie(config) : ''}
<meta name="theme-color" content="#e3f1fd">
<meta property="og:type" content="website">
<meta property="og:locale" content="${T.ogLocale}">\n<meta property="og:locale:alternate" content="${teksten(S.wissel.naar).ogLocale}">
<meta property="og:site_name" content="${config.naam}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${config.url}${deel || ogAfbeelding(page, sectie, inDist)}">
<meta property="og:image:width" content="${OG_MAAT.breedte}">
<meta property="og:image:height" content="${deel ? 675 : OG_MAAT.hoogte}">${deel ? `\n<meta property="og:image:alt" content="${esc(beeld ? beeld.naam : foto.alt)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${S.rss}" href="/nieuws/feed.xml">
<link rel="preload" href="/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/fraunces-latin-kop.woff2" as="font" type="font/woff2" crossorigin>
<script src="/js/thema.js?v=${page.versie}"></script>
<link rel="stylesheet" href="/css/site.css?v=${page.versie}">${[].concat(page.css || []).map((c) => `\n<link rel="stylesheet" href="/css/${c}.css?v=${page.versie}">`).join('')}
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`).join('\n')}
${analytics(page)}${adsenseHead(page)}</head>
<body class="sectie-${sectie}${page.bodyKlasse ? ` ${esc(page.bodyKlasse)}` : ''}">
<a class="skip" href="#main">${S.naarInhoud}</a>
<header class="site"><div class="wrap">
${logo}
<button type="button" class="menu-knop" aria-expanded="false" aria-controls="hoofdmenu">${S.menu}</button>
<nav class="hoofd" id="hoofdmenu" aria-label="${S.hoofdmenu}">${S.secties.map(([k, u, n, uitleg]) => `<a href="${u}"${k === 'pro' ? ' class="voor-beroep"' : ''}${u === page.slug ? ' aria-current="page"' : k === sectie ? ' aria-current="true"' : ''}>${n}${uitleg ? `<small>${uitleg}</small>` : ''}</a>`).join('')}${sub.length ? `<div class="menu-sub"><p>${S.menuSub || 'Veel gebruikt'}</p>${sub.map(([u, n]) => `<a href="${u}"${u === page.slug ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div>` : ''}<button type="button" class="groter-knop in-menu" aria-pressed="false"><span aria-hidden="true">A<span>A</span></span> ${S.groterLezen}</button></nav>
<button type="button" class="groter-knop" aria-pressed="false" title="${S.groterLezen}"><span aria-hidden="true">A<span>A</span></span><span class="verborgen-tekst">${S.groterLezen}</span></button>
<a class="taalwissel" href="${wissel}" hreflang="${S.wissel.naar}" lang="${S.wissel.naar}"><span class="taal-lang">${S.wissel.tekst}</span><span class="taal-kort" aria-hidden="true">${S.wissel.naar.toUpperCase()}</span></a>
${actie && !page.zonderKopActie ? `<a class="kop-actie" href="${actie[0]}">${actie[1]}</a>` : ''}
</div>${sub.length ? `
<nav class="sub" aria-label="${S.sectiemenu}"><div class="wrap">${sub.map(([u, n]) => `<a href="${u}"${u === page.slug ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</div></nav>` : ''}
</header>
<main id="main">
${seizoenHtml(page)}<div class="wrap">
${!page.calc && (afgeschermd(page) || page.script) && !page.leesbaarZonderJs ? `<noscript><p class="geen-js">${S.geenJsAlgemeen}</p></noscript>\n` : ''}${kruimel.length ? `<nav class="kruimel" aria-label="${S.kruimelpad}">${kruimel.map(([u, n], i) => (i < kruimel.length - 1 ? `<a href="${u}">${esc(n)}</a> › ` : esc(n))).join('')}</nav>` : ''}
${body}
${page.zonderHulp || page.noindex || afgeschermd(page) ? '' : `<p class="redactie">${S.redactie(new Date(LAATSTE_CONTROLE).toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>\n`}${page.zonderHulp ? '' : `<aside class="hulp" aria-label="${S.hulpLabel}">
${S.hulp}
</aside>`}
</div>
</main>
<footer class="site"><div class="wrap">
<div class="voet-top">
<div class="voet-merk">${logo}<p>${S.merkregel}</p>${S.hulplijnen ? `<p class="hulplijnen">${S.hulplijnen}</p>` : ''}</div>
<div class="kolommen">${S.footer.map(([kop, links]) => `<div><h2>${kop}</h2><ul>${links.map(voetLink).join('')}</ul></div>`).join('')}</div>
</div>
${config.instagram.account ? `<p>${S.instagram(`https://www.instagram.com/${esc(config.instagram.account)}/`, esc(config.instagram.account))}</p>` : ''}
<p class="thema-regel"><button type="button" class="thema-knop" aria-pressed="false">${S.donker}</button></p>
${bedrijfsgegevens(taal)}
<p class="disclaimer">${S.disclaimer(config.naam, NIEUWSTE_JAAR > JAAR ? `${JAAR} ${taal === 'en' ? 'and' : 'en'} ${NIEUWSTE_JAAR}` : JAAR, new Date(LAATSTE_CONTROLE).toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
</div></footer>
<script type="application/json" id="tb-config">${configJson(page)}</script>
${taal === 'en' ? `<script type="module" src="/js/en-laden.js?v=${page.versie}"></script>
` : ''}<script type="module" src="/js/site.js?v=${page.versie}"></script>
${page.calc ? `<script type="module" src="/js/app.js?v=${page.versie}"></script>` : ''}${page.pro && config.pro.supabaseUrl ? `\n<script src="/js/vendor/supabase.js"></script>` : ''}${[].concat(page.script || [], page.metVergelijker ? 'vergelijker.js' : []).map((sc) => `\n<script type="module" src="/js/${sc}?v=${page.versie}"></script>`).join('')}
</body>
</html>
`);
}

// Prijsproef zonder verkoop (businessplan, week 2): we vragen of mensen voor een
// uitbreiding zouden betalen en tellen alleen de gekozen knop. Niets wordt verkocht.
export function interesseBlok(id, vraag, uitleg, opties = [['ja-299', 'Ja, voor € 2,99 per maand'], ['alleen-gratis', 'Alleen als het gratis is'], ['nee', 'Nee, niet nodig']]) {
  return `<aside class="interesse" data-interesse="${id}" aria-label="Korte vraag">
<div data-interesse-vraag><p class="interesse-kop"><strong>${vraag}</strong></p><p class="subtiel">${uitleg}</p>
<p class="interesse-knoppen">${opties.map(([k, t]) => `<button type="button" class="knop-licht" data-keuze="${k}">${t}</button>`).join(' ')}</p>
<p class="subtiel interesse-klein">Je koopt niets. We tellen alleen hoe vaak elke knop wordt gekozen, zonder iets over jou.</p></div>
<p data-interesse-dank hidden tabindex="-1"><strong>Dank je!</strong> We bouwen dit alleen als genoeg mensen het willen.</p>
</aside>`;
}

