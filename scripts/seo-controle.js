// Controle op vindbaarheid van elke gebouwde pagina en elke doorverwijzing. Leest alleen dist/.
//   node scripts/seo-controle.js                 toont de bevindingen
//   node scripts/seo-controle.js --schrijf       schrijft ook docs/optimalisatie/seo-controle.md
//   node scripts/seo-controle.js --extern=bestand.json  neemt de uitkomst van scripts/seo-extern.js mee in de tabel
// test/seo-regels.test.js draait dezelfde regels bij elke publicatie.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SITE = 'https://www.toeslagbuddy.nl';
export const MAAT = { titelMin: 15, titelMax: 60, omsMin: 70, omsMax: 158, inlinks: 3, tekstlinks: 2 };
export const VERSLAG = 'docs/optimalisatie/seo-controle.md';

const ENT = { amp: '&', quot: '"', lt: '<', gt: '>', euro: '€', nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', rarr: '→', middot: '·', eacute: 'é', euml: 'ë', times: '×' };
export const plat = (t) => String(t).replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&(\w+);/g, (h, n) => ENT[n] ?? h).replace(/\u00a0/g, ' ');
// Zichtbare tekst: zonder code en opmaak, met gewone spaties
export const tekstVan = (html) => plat(html.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const kaal = (t) => plat(String(t).replace(/<[^>]+>/g, '')).replace(/\s+/g, '').toLowerCase();
const pak = (s, r) => plat((s.match(r) || [])[1] || '');
const alle = (s, r) => [...s.matchAll(r)];

/** Alle gebouwde pagina's: {slug: html} */
export function leesPaginas(dist = 'dist') {
  const uit = {};
  const loop = (d) => {
    for (const x of readdirSync(join(dist, d), { withFileTypes: true })) {
      if (x.isDirectory()) loop(join(d, x.name));
      else if (x.name === 'index.html') uit[`/${d ? `${d.replaceAll('\\', '/')}/` : ''}`] = readFileSync(join(dist, d, x.name), 'utf8');
    }
  };
  loop('');
  return uit;
}

/** Wat zoekmachines van één pagina zien */
export function ontleed(slug, html) {
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [''])[0];
  // De lopende inhoud: zonder kruimelpad, zijbalk en hulpblok die op elke pagina hetzelfde zijn
  const inhoud = main.replace(/<nav class="kruimel"[\s\S]*?<\/nav>/g, ' ').replace(/<aside class="(?:zij|hulp|seizoen)"[\s\S]*?<\/aside>/g, ' ');
  const schemas = [], stuk = [];
  for (const [, j] of alle(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { schemas.push(...[JSON.parse(j)].flat()); } catch { stuk.push('gestructureerde gegevens zijn geen geldige JSON'); }
  return {
    slug, html, main, inhoud, schemas, stuk,
    titel: pak(html, /<title>([\s\S]*?)<\/title>/), oms: pak(html, /<meta name="description" content="([^"]*)"/), h1: alle(main, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g).map((m) => tekstVan(m[1])),
    koppen: alle(main, /<h([1-6])\b[^>]*>/g).map((m) => Number(m[1])), taal: pak(html, /<html[^>]* lang="([^"]*)"/), canonical: pak(html, /<link rel="canonical" href="([^"]*)"/), canonicals: alle(html, /<link rel="canonical"/g).length,
    robots: pak(html, /<meta name="robots" content="([^"]*)"/), naar: pak(html, /http-equiv="refresh" content="[^"]*url=([^"]*)"/i),
    hreflang: Object.fromEntries(alle(html, /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g).map((m) => [m[1], m[2]])),
    og: Object.fromEntries(alle(html, /<meta property="og:([\w:]+)" content="([^"]*)"/g).map((m) => [m[1], plat(m[2])])),
    links: alle(html, /<a\b[^>]*?\shref="([^"]+)"/g).map((m) => plat(m[1])), tekstlinks: [...new Set(alle(inhoud, /<a\b[^>]*?\shref="([^"]+)"/g).map((m) => plat(m[1])))],
    ids: new Set(alle(html, /\sid="([^"]+)"/g).map((m) => m[1])), beelden: alle(html, /<img\b([^>]*)>/g).map((m) => m[1]),
  };
}

/** Kaart van de site: {slug: {lastmod, hreflang}} */
export function leesKaart(xml) {
  return new Map(alle(xml, /<url>([\s\S]*?)<\/url>/g).map(([, u]) => [pak(u, /<loc>([^<]*)<\/loc>/).replace(SITE, ''), {
    datum: pak(u, /<lastmod>([^<]*)<\/lastmod>/), beeld: pak(u, /<image:loc>([^<]*)<\/image:loc>/),
    hreflang: Object.fromEntries(alle(u, /hreflang="([^"]+)" href="([^"]+)"/g).map((m) => [m[1], m[2]])),
  }]));
}

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** Uiterste datums die op `dag` al voorbij zijn ("tot en met 31 december 2026" op 1 januari 2027) */
export function verlopen(tekst, dag) {
  const uit = [];
  for (const m of alle(String(tekst), /(tot en met|uiterlijk(?: op)?|vóór|until|before|last day is|by) (\d{1,2}) ([a-z]+) (20\d\d)/gi)) {
    const i = Math.max(MAANDEN.indexOf(m[3].toLowerCase()), MONTHS.indexOf(m[3].toLowerCase()));
    if (i >= 0 && `${m[4]}-${String(i + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}` < dag) uit.push(m[0]);
  }
  return uit;
}

const woorden = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}€]+/gu, ' ').trim().split(' ');
const schalen = (t, n = 5) => { const w = woorden(t), s = new Set(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };
/** Deel van de woordgroepen dat twee teksten gemeen hebben (0 = niets, 1 = gelijk) */
export function gelijkenis(a, b) { let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.max(1, Math.min(a.size, b.size)); }

/**
 * Loopt elke regel na. @returns {{rijen:Object[], doorverwijzingen:Object[], fouten:string[], dubbel:Array, extern:Map}}
 */
export function controleer({ dist = 'dist', vandaag = new Date().toISOString().slice(0, 10), jaar = Number(vandaag.slice(0, 4)), minimumBeoordelingen = 10 } = {}) {
  const bron = leesPaginas(dist), p = Object.fromEntries(Object.entries(bron).map(([s, h]) => [s, ontleed(s, h)]));
  const kaart = leesKaart(readFileSync(join(dist, 'sitemap.xml'), 'utf8'));
  const dicht = alle(readFileSync(join(dist, 'robots.txt'), 'utf8').split('\n\n')[0], /^Disallow: (\S+)/gm).map((m) => m[1]);
  // Ankers die pas in de browser ontstaan, uit de scripts zelf
  const code = existsSync(join(dist, 'js')) ? readdirSync(join(dist, 'js')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(dist, 'js', f), 'utf8')).join('\n') : '';
  const bestaat = (pad) => existsSync(join(dist, pad)) && (statSync(join(dist, pad)).isFile() || existsSync(join(dist, pad, 'index.html')));
  const isDoor = (s) => !!p[s]?.naar;
  const fouten = [], extern = new Map(), inl = {}, teksten = {};
  const slugs = [...kaart.keys()];
  const titels = new Map(), oms = new Map(), h1s = new Map();
  for (const [s, x] of Object.entries(p)) if (!x.naar) for (const l of new Set(x.links.map((u) => u.replace(/[#?].*$/, '')))) if (l.startsWith('/') && l !== s) (inl[l] ||= new Set()).add(s);
  for (const s of slugs) for (const l of p[s]?.tekstlinks || []) { const d = l.replace(/[#?].*$/, ''); if (d !== s && d.startsWith('/')) (teksten[d] ||= new Set()).add(s); }

  const linkFouten = (x) => {
    const f = [];
    for (const l of new Set(x.links)) {
      if (/^(https?:)?\/\//.test(l)) { const u = l.replace(/#.*$/, ''); if (!u.startsWith(SITE)) (extern.get(u) || extern.set(u, new Set()).get(u)).add(x.slug); else if (!/\/\?ref=|\/(widget|download)\//.test(u)) f.push(`eigen adres voluit geschreven: ${l}`); continue; }
      if (/^(mailto|tel|sms|whatsapp|webcal):/.test(l)) continue;
      const [zonder, anker = ''] = l.split('#'), pad = zonder.replace(/\?.*$/, '') || x.slug;
      if (!pad.startsWith('/')) { f.push(`vreemde link ${l}`); continue; }
      if (!bestaat(pad)) f.push(`kapotte link ${l}`);
      else if (isDoor(pad)) f.push(`link naar een doorverwijzing: ${l}`);
      // Een anker met een = is invoer voor een script (#jaar=2027), geen plek op de pagina
      else if (anker && !anker.includes('=') && p[pad] && !p[pad].ids.has(anker) && !new RegExp(`(id="|id=\\\\?["']|\\.id = ["']|hash[^\\n]{0,40}|["'#])${anker.replace(/[^\w-]/g, '')}["'\\\\ >]`).test(code)) f.push(`anker bestaat niet: ${l}`);
    }
    return f;
  };

  const rijen = [];
  for (const s of slugs) {
    const x = p[s], f = [];
    if (!x) { fouten.push(`${s}: staat in de sitemap maar bestaat niet`); continue; }
    f.push(...x.stuk);
    if (x.titel.length < MAAT.titelMin || x.titel.length > MAAT.titelMax) f.push(`titel is ${x.titel.length} tekens`);
    if (x.oms.length < MAAT.omsMin || x.oms.length > MAAT.omsMax) f.push(`omschrijving is ${x.oms.length} tekens`);
    for (const [naam, kaartje, w] of [['titel', titels, x.titel], ['omschrijving', oms, x.oms], ['kop', h1s, `${x.taal}|${x.h1[0]}`]]) { if (kaartje.has(w)) f.push(`zelfde ${naam} als ${kaartje.get(w)}`); kaartje.set(w, s); }
    const verlopenIn = verlopen(`${x.titel} | ${x.oms}`, vandaag);
    if (verlopenIn.length) f.push(`verlopen datum in titel of omschrijving: ${verlopenIn.join(', ')}`);
    const oud = [...new Set(alle(`${x.titel} ${x.oms}`, /\b20\d\d\b/g).map((m) => Number(m[0])))];
    if (oud.length && Math.max(...oud) < jaar - 1) f.push(`verouderd jaartal ${oud.join(', ')}`);
    if (x.h1.length !== 1 || !x.h1[0]) f.push(`${x.h1.length} h1-koppen`);
    if (x.koppen[0] !== 1) f.push('eerste kop is geen h1');
    x.koppen.forEach((n, i) => { if (i && n > x.koppen[i - 1] + 1) f.push(`kop springt van h${x.koppen[i - 1]} naar h${n}`); });
    if (x.canonical !== SITE + s || x.canonicals !== 1) f.push('canonical klopt niet');
    if (/noindex/.test(x.robots)) f.push('noindex, maar wel in de sitemap');
    if (dicht.some((d) => s.startsWith(d))) f.push('robots.txt houdt de pagina dicht');
    const taal = s === '/en/' || s.startsWith('/en/') ? 'en' : 'nl';
    if (x.taal !== taal) f.push(`taal is ${x.taal}`);
    // Vertalingen: beide kanten op, naar zichzelf, met x-default; sitemap en pagina zeggen hetzelfde
    const h = x.hreflang, k = kaart.get(s);
    if (Object.keys(h).length) {
      if (h[taal] !== SITE + s) f.push('hreflang wijst niet naar zichzelf');
      if (h['x-default'] !== h.nl) f.push('hreflang x-default klopt niet');
      for (const [t, u] of Object.entries(h)) { const a = p[u.replace(SITE, '')]; if (!a || a.hreflang[taal] !== SITE + s) f.push(`hreflang ${t} is niet wederkerig`); }
    }
    if (JSON.stringify(h) !== JSON.stringify(k.hreflang)) f.push('hreflang verschilt van de sitemap');
    if (k.datum && (!/^\d{4}-\d{2}-\d{2}$/.test(k.datum) || k.datum > vandaag)) f.push(`wijzigingsdatum ${k.datum}`);
    if (k.beeld && !bestaat(k.beeld.replace(SITE, ''))) f.push('beeld in de sitemap bestaat niet');
    // Gestructureerde gegevens moeten kloppen met wat er zichtbaar staat
    const zicht = kaal(x.main.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')), typen = x.schemas.map((g) => g['@type']);
    if (!typen.includes('WebSite')) f.push('gestructureerde gegevens ontbreken');
    if (s !== '/' && s !== '/en/' && !typen.includes('BreadcrumbList')) f.push('kruimelpad ontbreekt in de gegevens');
    for (const t of ['FAQPage', 'BreadcrumbList', 'WebApplication']) if (typen.filter((y) => y === t).length > 1) f.push(`${t} staat er dubbel`);
    for (const g of x.schemas) {
      if (g['@type'] === 'FAQPage') for (const q of g.mainEntity) { if (!zicht.includes(kaal(q.name))) f.push(`vraag niet zichtbaar: ${q.name}`); else if (!zicht.includes(kaal(q.acceptedAnswer.text))) f.push(`antwoord wijkt af van de pagina: ${q.name}`); const v = verlopen(q.acceptedAnswer.text, vandaag); if (v.length) f.push(`verlopen datum in antwoord: ${v.join(', ')}`); }
      if (g['@type'] === 'BreadcrumbList') { const l = g.itemListElement; if (l.at(-1).item !== SITE + s) f.push('kruimelpad eindigt niet op de pagina zelf'); l.forEach((i, n) => { if (i.position !== n + 1 || !p[i.item.replace(SITE, '')] || isDoor(i.item.replace(SITE, ''))) f.push(`kruimel klopt niet: ${i.item}`); }); }
      const r = g.aggregateRating; if (r && !(Number(r.ratingCount || r.reviewCount) >= minimumBeoordelingen)) f.push('beoordeling met te weinig stemmen');
      if (g.review) f.push('losse beoordeling in de gegevens');
      for (const d of [g.dateModified, g.datePublished, g.uploadDate]) if (d && d.slice(0, 10) > vandaag) f.push(`datum in de toekomst: ${d}`);
      for (const u of [g.contentUrl, g.thumbnailUrl, g.logo].flat()) if (typeof u === 'string' && u.startsWith(SITE) && !bestaat(u.replace(SITE, ''))) f.push(`bestand in de gegevens bestaat niet: ${u}`);
    }
    for (const a of x.beelden) { const alt = a.match(/\balt="([^"]*)"/); if (!alt) f.push('afbeelding zonder alt'); else if (/\.(jpe?g|png|webp|avif|svg)$|^(afbeelding|foto|image|img)$/i.test(alt[1])) f.push(`alt zegt niets: ${alt[1]}`); const src = pak(a, /\ssrc="([^"]*)"/); if (src.startsWith('/') && !bestaat(src.replace(/\?.*$/, ''))) f.push(`afbeelding bestaat niet: ${src}`); }
    if (!x.og.title || !x.og.description || x.og.url !== SITE + s) f.push('deelgegevens (og) niet compleet');
    if (!x.og.image?.startsWith(SITE) || !bestaat(x.og.image.replace(SITE, ''))) f.push(`deelplaatje bestaat niet: ${x.og.image}`);
    f.push(...linkFouten(x));
    const van = inl[s]?.size || 0, vanTekst = teksten[s]?.size || 0;
    if (van < MAAT.inlinks) f.push(`maar ${van} pagina's linken hierheen`);
    else if (vanTekst < MAAT.tekstlinks) f.push(`maar ${vanTekst} links vanuit de tekst`);
    rijen.push({ slug: s, titel: x.titel, tl: x.titel.length, oms: x.oms, ol: x.oms.length, h1: x.h1[0], hreflang: Object.keys(h).length > 0, typen: [...new Set(typen)].filter((t) => t !== 'WebSite'), faq: x.schemas.filter((g) => g['@type'] === 'FAQPage').reduce((a, g) => a + g.mainEntity.length, 0), van, vanTekst, beelden: x.beelden.length, extern: x.links.filter((l) => /^https?:/.test(l) && !l.startsWith(SITE)).length, woorden: woorden(tekstVan(x.inhoud)).length, fouten: [...new Set(f)] });
  }

  const doorverwijzingen = Object.values(p).filter((x) => x.naar).map((x) => {
    const f = [], [pad, anker = ''] = x.naar.split('#'), doel = p[pad];
    if (!doel) f.push('doel bestaat niet');
    else {
      if (doel.naar) f.push('doel verwijst zelf ook door');
      if (!kaart.has(pad)) f.push('doel staat niet in de sitemap');
      if (anker && !doel.ids.has(anker)) f.push(`anker #${anker} bestaat niet`);
    }
    if (kaart.has(x.slug)) f.push('staat in de sitemap');
    if (x.canonical !== SITE + pad) f.push(`canonical wijst naar ${x.canonical.replace(SITE, '')}`);
    if (/noindex/.test(x.robots)) f.push('noindex: dan telt de doorverwijzing niet mee');
    if (/adsbygoogle/.test(x.html)) f.push('laadt advertenties op een lege pagina');
    if (!x.links.includes(x.naar)) f.push('geen gewone link naar het doel');
    return { slug: x.slug, naar: x.naar, fouten: f };
  });
  // Pagina's die bestaan maar nergens horen: niet in de sitemap, geen doorverwijzing en toch te indexeren
  for (const x of Object.values(p)) if (!kaart.has(x.slug) && !x.naar && !/noindex/.test(x.robots)) fouten.push(`${x.slug}: te indexeren, maar niet in de sitemap`);
  for (const x of Object.values(p)) if (!kaart.has(x.slug) && !x.naar) for (const l of linkFouten(x)) fouten.push(`${x.slug}: ${l}`);
  const zonder = existsSync(join(dist, '404.html')) ? ontleed('/404.html', readFileSync(join(dist, '404.html'), 'utf8')) : null;
  if (!zonder || !/noindex/.test(zonder.robots)) fouten.push('404.html ontbreekt of heeft geen noindex');
  // llms.txt en de nieuwsfeed
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
  const inLlms = new Set(alle(llms, /\]\((https:[^)]+)\)/g).map((m) => m[1].replace(SITE, '')));
  for (const u of inLlms) if (u !== '/sitemap.xml' && !kaart.has(u)) fouten.push(`llms.txt: ${u} staat niet in de sitemap`);
  const feed = readFileSync(join(dist, 'nieuws/feed.xml'), 'utf8');
  if (!/^<\?xml/.test(feed) || !/<rss version="2.0"/.test(feed) || (feed.match(/<item>/g) || []).length !== (feed.match(/<\/item>/g) || []).length || /Invalid Date|undefined|NaN/.test(feed)) fouten.push('nieuws/feed.xml is niet geldig');

  // Lijken twee pagina's te veel op elkaar?
  const sch = slugs.filter((s) => p[s]).map((s) => [s, schalen(tekstVan(p[s].inhoud.replace(/<nav class="(?:lees-ook|stappenbalk)"[\s\S]*?<\/nav>/g, ' ')))]);
  const dubbel = [];
  for (let i = 0; i < sch.length; i++) for (let j = i + 1; j < sch.length; j++) { const g = gelijkenis(sch[i][1], sch[j][1]); if (g > 0.35) dubbel.push([sch[i][0], sch[j][0], Math.round(g * 100)]); }
  dubbel.sort((a, b) => b[2] - a[2]);
  for (const r of rijen) for (const f of r.fouten) fouten.push(`${r.slug}: ${f}`);
  for (const r of doorverwijzingen) for (const f of r.fouten) fouten.push(`${r.slug} → ${r.naar}: ${f}`);
  return { rijen, doorverwijzingen, fouten, dubbel, extern, llms: inLlms, tekstlinks: teksten, vandaag };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = controleer();
  console.log(`${r.rijen.length} pagina's, ${r.doorverwijzingen.length} doorverwijzingen, ${r.extern.size} externe adressen, ${r.fouten.length} bevindingen`);
  for (const f of r.fouten) console.log(`- ${f}`);
}
