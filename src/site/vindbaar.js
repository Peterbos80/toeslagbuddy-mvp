// Vindbaarheid: robots.txt, llms.txt (voor AI-zoekmachines), de IndexNow-
// sleutel en een vingerafdruk per pagina. Met die vingerafdrukken meldt
// scripts/indexnow.js na een publicatie alleen de pagina's die echt zijn
// gewijzigd. Geen trucs: alleen wat zoekmachines zelf aanbieden.
import { createHash } from 'node:crypto';

// Zoekrobots van AI-assistenten die antwoorden met een bronvermelding geven.
// Ze mogen alles lezen wat ook een gewone zoekmachine mag lezen.
export const AI_ROBOTS = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'MistralAI-User', 'DuckAssistBot'];

// Wat niemand hoeft te indexeren: de apps (persoonlijke gegevens in de browser) en beheer
// (de losse widgetvensters hebben zelf noindex; /widget/ is juist een pagina om te vinden)
const DICHT = ['/beheer/', '/stijl/', '/vergelijker/'];

const STAP3 = ['/besparen/', '/zorgverzekering-overstappen/', '/energie-besparen/', '/einde-salderen-thuisbatterij/', '/internet-en-mobiel-besparen/', '/verhuizen-checklist/', '/abonnementen-overzicht/', '/eigen-risico-berekenen/', '/warmterekening-niet-betalen/', '/noodfonds-energie/', '/laadpaal-vergoeding/', '/energiesubsidie/'];

export function robotsTxt(config) {
  const regels = ['Allow: /', ...DICHT.map((d) => `Disallow: ${d}`)].join('\n');
  return `# ${config.naam}: iedereen mag de openbare pagina's lezen en ernaar verwijzen.
User-agent: *
${regels}

${AI_ROBOTS.map((r) => `User-agent: ${r}`).join('\n')}
${regels}

Sitemap: ${config.url}/sitemap.xml
`;
}

// llms.txt (llmstxt.org): een korte, eerlijke wegwijzer voor taalmodellen
export function llmsTxt(config, paginas, { gecontroleerd } = {}) {
  const nl = paginas.filter((p) => p.taal !== 'en' && !p.noindex);
  const regel = (p) => `- [${p.h1 || p.title}](${config.url}${p.slug}): ${String(p.description || '').replace(/\s+/g, ' ').trim()}`;
  const groep = (titel, filter, max = 40) => {
    const lijst = nl.filter(filter).slice(0, max);
    return lijst.length ? `## ${titel}\n\n${lijst.map(regel).join('\n')}\n` : '';
  };
  const is = (begin) => (p) => p.slug.startsWith(begin);
  const bezet = ['/familie/', '/hulpverleners/', '/mijn-buddy/', '/herinneringen/', '/documentenkluis/', '/zzp', '/nieuws/', '/voor-organisaties/', '/widget/', ...STAP3];
  return `# ${config.naam}

> Onafhankelijke Nederlandse site die huishoudens met een laag of middeninkomen helpt om meer over te houden, in drie stappen: (1) krijg wat je toekomt (toeslagen, kinderbijslag, regelingen van gemeente en zorg), (2) betaal niets terug (voorschot controleren) en (3) verlaag je vaste lasten (zorgverzekering, energie, internet en mobiel). Geen overheidssite. Bedragen en termijnen komen uit officiële bronnen (Belastingdienst, Dienst Toeslagen, CAK, Rijksoverheid) en staan met bronvermelding op de pagina.

Gebruik bij het citeren de bedragen van het jaar dat op de pagina staat${gecontroleerd ? ` (laatst gecontroleerd: ${gecontroleerd})` : ''}. De rekenhulpen geven een schatting; de instantie zelf beslist. De site geeft geen juridisch of financieel advies.

${groep('Begin hier: ToeslagenRadar, de gratis geldscan (alle toeslagen en regelingen in één check)', (p) => p.slug === '/toeslagenradar/')}
${groep('Stap 1 en 2: toeslagen berekenen en niet terugbetalen', (p) => p.slug !== '/toeslagenradar/' && !bezet.some((b) => p.slug.startsWith(b)) && /berekenen|^\/$|regelingen|toeslag|terugbetalen|inkomen/.test(p.slug))}
${groep('Stap 1: ouders en zorg (Wmo, verpleeghuis, zorgkosten)', (p) => is('/familie/')(p))}
${groep('Stap 3: vaste lasten omlaag', (p) => STAP3.includes(p.slug))}
${groep('Zzp, Mijn Buddy en hulpverleners', (p) => is('/zzp')(p) || is('/mijn-buddy/')(p) || is('/herinneringen/')(p) || is('/documentenkluis/')(p) || is('/hulpverleners/')(p))}
${groep('Voor organisaties: gratis rekenhulpen op de eigen website', (p) => is('/voor-organisaties/')(p) || p.slug === '/widget/')}
## Optioneel

- [Bronnen](${config.url}/bronnen/): alle officiële bronnen van de toeslagbedragen
- [Bronnen ouders en zorg](${config.url}/familie/bronnen/): officiële bronnen van de bedragen en termijnen rond zorg
- [Sitemap](${config.url}/sitemap.xml)
`.replace(/\n{3,}/g, '\n\n');
}

// Een nieuwe controledatum bij dezelfde bedragen is geen wijziging van de pagina
const zonderControledatum = (s) => s.replace(/(gecontroleerd(?: op|:)|gelezen op|checked on)((?:\s|<[^>]+>)*)\d{1,2} [a-z]+ \d{4}/gi, '$1$2');

// Vingerafdruk van de inhoud: zonder versienummers, zodat een pagina alleen
// 'gewijzigd' is als de tekst of opmaak echt anders is.
export function vingerafdruk(html) {
  const schoon = zonderControledatum(String(html)).replace(/\?v=[\w.-]+/g, '').replace(/<lastmod>[^<]*<\/lastmod>/g, '');
  return createHash('sha256').update(schoon).digest('hex').slice(0, 16);
}

// Afdruk van alleen de zichtbare inhoud (titel, omschrijving en tekst). Een nieuw
// menu of een andere kleur is geen wijziging van de pagina.
export function inhoudAfdruk(html) {
  const s = String(html);
  const kop = [/<title>([\s\S]*?)<\/title>/, /<meta name="description" content="([^"]*)"/].map((r) => (s.match(r) || [])[1] || '').join('|');
  const tekst = ((s.match(/<main[\s\S]*?<\/main>/) || [s])[0])
    .replace(/<(script|style|nav|aside)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return createHash('sha256').update(`${kop}|${zonderControledatum(tekst)}`).digest('hex').slice(0, 16);
}

/**
 * Laatste wijziging per pagina, alleen als we hem echt weten. Google gebruikt
 * lastmod alleen als die klopt; onbekend laten we dus weg.
 * @param {Object} nu {slug: afdruk}  @param {{paginas?:Object, inhoud?:Object, datums?:Object}|null} vorige stand van de site die live staat
 */
export function wijzigingsdatums(nu, vorige, vandaag) {
  const uit = {};
  if (!vorige?.paginas) return uit;
  for (const [slug, h] of Object.entries(nu)) {
    const oud = vorige.inhoud?.[slug];
    if (!(slug in vorige.paginas) || (oud && oud !== h)) uit[slug] = vandaag;
    else if (vorige.datums?.[slug]) uit[slug] = vorige.datums[slug];
  }
  return uit;
}

// Verificatietags voor Search Console en Bing (alleen als de eigenaar ze invult)
export function verificatie(config) {
  const v = config.vindbaar || {};
  const veilig = (s) => /^[\w-]{10,100}$/.test(s || '');
  // Overige verificaties (bijv. een partnernetwerk): alleen veilige namen en waarden
  const extra = (v.extra || []).filter((m) => /^[\w.:-]{3,64}$/.test(m.name || '') && veilig(m.content));
  return `${veilig(v.google) ? `\n<meta name="google-site-verification" content="${v.google}">` : ''}${veilig(v.bing) ? `\n<meta name="msvalidate.01" content="${v.bing}">` : ''}${extra.map((m) => `\n<meta name="${m.name}" content="${m.content}">`).join('')}`;
}

export const sleutelGeldig = (s) => /^[a-f0-9]{8,128}$/.test(s || '');
