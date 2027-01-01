// Zoekindex voor Helder (de vraagbaak), gemaakt uit de gebouwde pagina's in
// dist/. Alleen eigen, gecontroleerde teksten: veelgestelde vragen (uit de
// FAQPage-gegevens), pagina's en hun kopjes, plus de officiële bronlinks die
// op die pagina's staan. Geen teksten van andere sites.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Nieuws komt uit externe feeds en verandert dagelijks: geen gecontroleerde
// tekst, en het zou de antwoorden van Helder per dag laten verschuiven.
// De widget is een kopie van de snelcheck.
const OVERSLAAN = /^\/(en|beheer|stijl|instagram|pro|deals|wizard|nieuws|widget\/snelcheck|familie\/app|familie\/prijzen|familie\/partner|familie\/voorwaarden|familie\/privacy|blog)\b/;
const ZONDER_KOPJES = /^\/(bronnen|familie\/bronnen|familie\/gids|familie|privacy|colofon|disclaimer|toegankelijkheid|contact|over)\/$/;
const OFFICIEEL = /^https:\/\/(www\.)?(belastingdienst\.nl|rijksoverheid\.nl|svb\.nl|overtoeslagen\.nl|duo\.nl|uwv\.nl|nibud\.nl|wetten\.overheid\.nl|juridischloket\.nl|geldfit\.nl|acm\.nl|consument\.acm\.nl|rvo\.nl|noodfondsenergie\.nl|emissieautoriteit\.nl|lokaleregelgeving\.overheid\.nl|zorginstituutnederland\.nl|volkshuisvestingnederland\.nl|hetcak\.nl|government\.nl|toeslagen\.nl)\b/;

const AFZENDER = { 'belastingdienst.nl': 'Dienst Toeslagen', 'overtoeslagen.nl': 'Dienst Toeslagen', 'toeslagen.nl': 'Dienst Toeslagen', 'rijksoverheid.nl': 'Rijksoverheid', 'wetten.overheid.nl': 'Overheid.nl', 'svb.nl': 'SVB', 'hetcak.nl': 'CAK', 'volkshuisvestingnederland.nl': 'Volkshuisvesting Nederland', 'zorginstituutnederland.nl': 'Zorginstituut' };
const ontsnapt = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
export function tekst(html) {
  return String(html || '')
    .replace(/<(script|style|svg|nav|form|aside|figure|button|select|table|video|audio)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#?\w+);/g, (m, e) => ontsnapt[e] ?? (e.startsWith('#') ? String.fromCharCode(Number(e.slice(1))) : m))
    .replace(/\s+/g, ' ')
    .trim();
}
const kort = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);

function paginas(dist) {
  const uit = [];
  const loop = (map, pad) => {
    for (const naam of readdirSync(map)) {
      const vol = join(map, naam);
      if (statSync(vol).isDirectory()) loop(vol, `${pad}${naam}/`);
      else if (naam === 'index.html') uit.push([pad, vol]);
    }
  };
  loop(dist, '/');
  return uit;
}

function bronlinks(html) {
  const uit = [];
  for (const m of html.matchAll(/<a\b[^>]*href="(https:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (!OFFICIEEL.test(m[1])) continue;
    let t = tekst(m[2]);
    // Zonder afzender in de linktekst: zet de organisatie ervoor
    const org = Object.entries(AFZENDER).find(([d]) => m[1].includes(d))?.[1];
    if (t && org && !t.toLowerCase().includes(org.toLowerCase().split(' ')[0]) && !/^(svb|duo|uwv|nibud|cak)\b/i.test(t)) t = `${org}: ${t}`;
    if (t && !uit.some((x) => x[1] === m[1])) uit.push([kort(t, 80), m[1]]);
  }
  return uit.slice(0, 3);
}

let bronnenCache = null;
function bronnenVan(dist) {
  if (bronnenCache?.dist === dist) return bronnenCache.lijst;
  let lijst = [];
  try {
    const html = readFileSync(join(dist, 'bronnen', 'index.html'), 'utf8');
    lijst = bronlinks((html.match(/<main[\s\S]*?<\/main>/i) || [''])[0]).length ? [...html.matchAll(/<a\b[^>]*href="(https:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].filter((m) => OFFICIEEL.test(m[1])).map((m) => [kort(tekst(m[2]), 80), m[1]]) : [];
  } catch { /* geen bronnenpagina: dan geen extra bron */ }
  bronnenCache = { dist, lijst };
  return lijst;
}

export function maakIndex(dist) {
  const docs = [];
  for (const [slug, bestand] of paginas(dist)) {
    // Gemeentepagina's lijken op elkaar: Helder zoekt het bedrag zelf op bij de gemeente
    if (OVERSLAAN.test(slug) || slug.startsWith('/gemeente/')) continue;
    const html = readFileSync(bestand, 'utf8');
    if (/name="robots"[^>]*noindex|http-equiv="refresh"/i.test(html)) continue;
    const titel = tekst((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]).replace(/\s*[|–-]\s*ToeslagBuddy.*$/, '');
    const h1 = tekst((html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]);
    const omschrijving = ((html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    // 'Dit speelt nu' wisselt elke dag: niet in de antwoorden van Helder
    const main = ((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '').replace(/<section class="speelt-nu"[\s\S]*?<\/section>/, '')
      // Bedachte rekenvoorbeelden en de maker onder de pagina zijn geen antwoord op een vraag
      .replace(/<section class="voorbeelden"[\s\S]*?<\/section>/g, '').replace(/<p class="redactie">[\s\S]*?<\/p>/g, '')
      // Vragen en velden van een rekenhulp zijn geen antwoord; eruit vóór het knippen op kopjes
      .replace(/<form\b[\s\S]*?<\/form>/gi, ' ');
    const paginaBronnen = bronlinks(main);
    // Rekenhulpen zonder bron in de tekst: de officiële bron van dat onderwerp uit /bronnen/
    if (!paginaBronnen.length) {
      const onderwerp = (slug.match(/^\/(zorgtoeslag|huurtoeslag|kindgebonden-budget|kinderopvangtoeslag|kinderbijslag)-/) || [])[1];
      if (onderwerp) paginaBronnen.push(...bronnenVan(dist).filter(([t, u]) => `${t} ${u}`.toLowerCase().includes(onderwerp.replace('-', ' ')) || u.includes(onderwerp)).slice(0, 2));
    }
    const kop = h1 || titel;
    docs.push({ s: 'pagina', t: kop, p: omschrijving, u: slug, ...(paginaBronnen.length ? { b: paginaBronnen } : {}) });

    // Veelgestelde vragen uit de gestructureerde gegevens
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      let data;
      try { data = JSON.parse(m[1]); } catch { continue; }
      for (const d of [data, ...(data['@graph'] || [])]) {
        if (d && d['@type'] === 'FAQPage') {
          for (const q of d.mainEntity || []) {
            const v = tekst(q.name);
            const a = tekst(q.acceptedAnswer && q.acceptedAnswer.text);
            if (v && a && !/^waarom staat dit op/i.test(v)) docs.push({ s: 'faq', v, a, t: kop, u: slug, ...(paginaBronnen.length ? { b: paginaBronnen.slice(0, 2) } : {}) });
          }
        }
      }
    }

    // Kopjes met de tekst eronder (tot het volgende kopje). Niet op
    // overzichtspagina's (die herhalen de gidsen) en bronnenlijsten.
    const delen = ZONDER_KOPJES.test(slug) ? [] : main.split(/(?=<h[23]\b)/i).slice(1);
    for (const deel of delen) {
      const km = deel.match(/^<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/i);
      if (!km) continue;
      const t = tekst(km[3]);
      if (!t || /^(veelgestelde vragen|stap \d|\d+\.?\s|bronnen|meer weten|lees ook|ook handig|ook je|check ook|jouw situatie|uitkomst|resultaat|deel deze|bekijk ook|verder lezen|waarom staat dit op)/i.test(t)) continue;
      const id = (km[2].match(/\bid="([^"]+)"/) || [])[1];
      const p = kort(tekst(deel.slice(km[0].length)), 700);
      if (p.length < 40) continue;
      // Eigen bronnen van het kopje, anders die van de pagina
      const eigen = bronlinks(deel);
      const b = eigen.length ? eigen : paginaBronnen.slice(0, 2);
      docs.push({ s: 'sectie', t, p, pt: kop, u: id ? `${slug}#${id}` : slug, ...(b.length ? { b } : {}) });
    }
  }
  return { gemaakt: new Date().toISOString().slice(0, 10), docs };
}

export function schrijfIndex(dist) {
  const index = maakIndex(dist);
  // Dezelfde bron hoort bij tientallen antwoorden: één keer opslaan en ernaar
  // verwijzen met een nummer. maakZoeker (src/calc/vraagbaak.js) zet het terug.
  const bronnen = [];
  const nummer = new Map();
  // De titel van de pagina staat al bij de pagina zelf: niet herhalen bij elke vraag en elk kopje
  const kort = (d) => { const { t, pt, ...rest } = d; return d.s === 'faq' ? rest : d.s === 'sectie' ? { ...rest, t } : d; };
  const docs = index.docs.map(kort).map((d) => {
    if (!d.b) return d;
    return { ...d, b: d.b.map((b) => {
      const sleutel = JSON.stringify(b);
      if (!nummer.has(sleutel)) nummer.set(sleutel, bronnen.push(b) - 1);
      return nummer.get(sleutel);
    }) };
  });
  writeFileSync(join(dist, 'js', 'vraagbaak-index.json'), JSON.stringify({ ...index, bronnen, docs }));
  return index;
}
