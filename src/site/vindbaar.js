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

// llms.txt (llmstxt.org): een korte, eerlijke wegwijzer voor taalmodellen. Zelfde twee ingangen als
// de site: "waar heb ik recht op?" en "ik heb een brief". Elke pagina staat er hoogstens één keer in.
const BRIEVEN = ['/brief-uitleggen/', '/brief-maken/', '/brief-van-toeslagen/', '/toeslag-terugbetalen/', '/brief-incassobureau/', '/brief-deurwaarder/', '/achterstand-zorgverzekering/', '/bezwaar-woz-waarde/'];
const EXTRA = ['/vraag/', '/mijn-buddy/', '/herinneringen/', '/documentenkluis/'];
const NIET = ['/contact/', '/privacy/', '/disclaimer/', '/colofon/', '/toegankelijkheid/', '/over/', '/nieuws/', '/bronnen/', '/beoordelingen/'];
export function llmsTxt(config, paginas, { gecontroleerd } = {}) {
  const open = paginas.filter((p) => !p.noindex), nl = open.filter((p) => p.taal !== 'en');
  const regel = (p) => `- [${p.h1 || p.title}](${config.url}${p.slug}): ${String(p.description || '').replace(/\s+/g, ' ').trim()}`;
  const gehad = new Set();
  const groep = (titel, lijst) => {
    const l = lijst.filter((p) => !gehad.has(p.slug)); l.forEach((p) => gehad.add(p.slug));
    return l.length ? `## ${titel}\n\n${l.map(regel).join('\n')}\n` : '';
  };
  const op = (slugs) => slugs.map((s) => nl.find((p) => p.slug === s)).filter(Boolean), vanaf = (begin) => nl.filter((p) => p.slug.startsWith(begin));
  // De losse gemeenten staan samen op één pagina; die noemen we, niet alle zestig
  const rest = nl.filter((p) => !NIET.includes(p.slug) && !/^\/gemeente\//.test(p.slug));
  const delen = [
    groep('Ingang 1: waar heb ik recht op? De ToeslagenRadar, gratis', op(['/toeslagenradar/'])),
    groep('Ingang 2: ik heb een brief. BriefBuddy legt hem uit en maakt je antwoord', op(BRIEVEN)),
    groep('Vaste lasten verlagen', op(STAP3)), groep('Vraag stellen, onthouden en bewaren', op(EXTRA)), groep('Ouders en zorg (Wmo, verpleeghuis, zorgkosten)', vanaf('/familie/').filter((p) => p.slug !== '/familie/bronnen/')),
    groep('Hulpverleners, organisaties en zzp', [...op(['/samen-regelen/']), ...vanaf('/hulpverleners/'), ...vanaf('/voor-organisaties/'), ...op(['/widget/']), ...vanaf('/zzp')]),
    groep('Toeslagen en regelingen: berekenen, grenzen, aanvragen en betaaldata', rest.filter((p) => !p.slug.startsWith('/familie/'))),
    groep('In English', open.filter((p) => p.taal === 'en' && !/\/(privacy|contact)\//.test(p.slug))),
  ];
  delen.splice(2, 0, delen.splice(6, 1)[0]); // toeslagen meteen na de twee ingangen; ze zijn als laatste gevuld met wat over was
  return `# ${config.naam}

> Onafhankelijke Nederlandse site die huishoudens met een laag of middeninkomen gratis helpt met geldzaken. Er zijn twee ingangen: (1) waar heb ik recht op? De ToeslagenRadar zoekt toeslagen en regelingen die bij je passen; (2) ik heb een brief gekregen: BriefBuddy legt hem uit en maakt je antwoord. Daarnaast: rekenhulpen per toeslag en hulp om vaste lasten te verlagen. Geen overheidssite. Bedragen en termijnen komen uit officiële bronnen (Belastingdienst, Dienst Toeslagen, CAK, Rijksoverheid) en staan met bronvermelding op de pagina.

Gebruik bij het citeren de bedragen van het jaar dat op de pagina staat${gecontroleerd ? ` (laatst gecontroleerd: ${gecontroleerd})` : ''}. De rekenhulpen geven een schatting; de instantie zelf beslist. De site geeft geen juridisch of financieel advies.

${delen.join('\n')}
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
