// Behoeftescanner: waar hebben mensen behoefte aan, en waar ontbreekt een
// antwoord op de site? Vier signalen, zonder persoonsgegevens:
//   1. Helder: onbeantwoorde vragen, alleen als onderwerp uit een vaste lijst (GoatCounter)
//   2. Nieuws (data/nieuws.json): past er een thema bij, of kan Helder de kop beantwoorden?
//      En: is er een nieuw officieel bericht over een pagina die we al hebben?
//   3. Het jaar: welke momenten komen eraan, en staat de pagina klaar?
//   4. Versheid: pagina's met een oud jaartal in de titel
import { beantwoord, maakZoeker } from '../src/calc/vraagbaak.js';
import { onderwerpenIn } from '../src/calc/onderwerpen.js';
import { nietVoorBezoekers, themaVan, weegThemas } from '../src/calc/nieuwsthemas.js';

const OFFICIEEL = /rijksoverheid|dienst toeslagen|belastingdienst|\bsvb\b|\bacm\b|\brvo\b|emissieautoriteit|noodfonds|\bduo\b|\buwv\b/i;

// Vaste momenten in het toeslagenjaar (maand 1-12) en de pagina die dan klaar moet staan
export const KALENDER = [
  { maanden: [12, 1], onderwerp: 'Voorschot controleren aan het begin van het jaar', pagina: '/toeslag-terugbetalen/' },
  { maanden: [11, 12], onderwerp: 'Zorgverzekering overstappen (tot en met 31 december)', pagina: '/zorgverzekering-overstappen/' },
  { maanden: [12, 1, 2], onderwerp: 'Bedragen van het nieuwe jaar', pagina: '/toeslagen-{jaar}/' },
  { maanden: [12, 1, 2, 3, 4, 5], onderwerp: 'Noodfonds Energie (4 januari tot en met 7 mei 2027)', pagina: '/noodfonds-energie/' },
  { maanden: [12, 1], onderwerp: 'Hoger pensioen of loon doorgeven', pagina: '/hoger-inkomen-toeslag/' },
  { maanden: [12, 1], onderwerp: 'Nieuwe warmtetarieven van de ACM', pagina: '/warmterekening-niet-betalen/' },
  { maanden: [3, 4, 5], onderwerp: 'Belastingaangifte en toetsingsinkomen', pagina: '/toetsingsinkomen/' },
  { maanden: [6, 7], onderwerp: 'Huurverhoging per 1 juli doorgeven', pagina: '/huurtoeslag-berekenen/' },
  { maanden: [7, 8, 9], onderwerp: 'Definitieve berekening en terugbetalen', pagina: '/brief-van-toeslagen/' },
  { maanden: [7, 8, 9, 10], onderwerp: 'Bezwaar tegen de definitieve berekening', pagina: '/brief-maken/' },
  { maanden: [9, 10], onderwerp: 'Prinsjesdag: bedragen van volgend jaar', pagina: '/toeslagen-{volgend}/' },
];

const PERIODE_DAGEN = 30;

/**
 * @param {object} p
 * @param {Array} p.index           vraagbaak-index.json
 * @param {Array} p.nieuws          items uit data/nieuws.json
 * @param {Array} p.hits            GoatCounter-hits [{ path, count }] (mag leeg)
 * @param {Map<string,string>} p.titels  slug → <title> van de gebouwde pagina's
 * @param {number} p.nieuwsteJaar   nieuwste jaar met officiële bedragen
 * @param {Date} p.nu
 */
export function analyseer({ index, nieuws = [], kandidaten = [], hits = [], titels = new Map(), nieuwsteJaar, nu = new Date() }) {
  const zoeker = maakZoeker(index);

  // 1. Helder: onderwerpen zonder (goed) antwoord
  const helder = new Map();
  for (const h of hits) {
    const m = String(h.path || '').match(/^helder-(geen-antwoord|twijfel)\/([a-z0-9-]+)$/);
    if (!m) continue;
    for (const ow of m[2].split('-')) {
      const x = helder.get(ow) || { onderwerp: ow, geen: 0, twijfel: 0 };
      x[m[1] === 'twijfel' ? 'twijfel' : 'geen'] += Number(h.count) || 0;
      helder.set(ow, x);
    }
  }
  const helderLijst = [...helder.values()].sort((a, b) => b.geen * 2 + b.twijfel - (a.geen * 2 + a.twijfel));

  // 2. Nieuws van de afgelopen 30 dagen dat Helder niet goed kan beantwoorden
  const grens = nu.getTime() - PERIODE_DAGEN * 86400000;
  const nieuwsGaten = [];
  for (const n of nieuws) {
    if (!n?.titel || Date.parse(n.datum) < grens) continue;
    // Een thema met een eigen check op de site is gedekt. Het algemene thema
    // 'bedragen' niet: daar kan ook een nieuwe regeling achter zitten.
    const thema = themaVan(n);
    if ((thema && thema.id !== 'bedragen') || nietVoorBezoekers(n)) continue;
    // "Toeslagen 2027: ..." gaat over de bedragen van dat jaar, en die staan op de site
    if (thema && new RegExp(`toeslag(en)?\\s+${nieuwsteJaar}`, 'i').test(n.titel)) continue;
    // Een bericht dat bedragen stijgen of dat een termijn afloopt, is ook gedekt; een plan om iets af te schaffen niet
    if (thema && GEWOON.test(n.titel) && !INGRIJPEND.test(n.titel)) continue;
    const r = beantwoord(n.titel, zoeker, {}, nu);
    if (r.soort === 'antwoord' && !r.brief) continue;
    nieuwsGaten.push({ titel: n.titel, link: n.link, bron: n.bron, datum: String(n.datum).slice(0, 10), onderwerpen: onderwerpenIn(`${n.titel} ${n.samenvatting || ''}`, 4), beste: r.beste?.u || null, soort: r.soort });
  }

  for (const n of kandidaten) {
    if (!n?.titel || Date.parse(n.datum) < grens || nietVoorBezoekers(n)) continue;
    nieuwsGaten.push({ titel: n.titel, link: n.link, bron: n.bron, datum: String(n.datum).slice(0, 10), onderwerpen: onderwerpenIn(n.titel, 4), beste: null, soort: 'geen thema' });
  }

  // 2b. Wat speelt er het meest, en is er een nieuw officieel bericht dat onze tekst kan veranderen?
  const themas = weegThemas(nieuws, nu).map((t) => ({ id: t.id, kop: t.kop, gewicht: t.gewicht, berichten: t.berichten.length, pagina: t.check[0] }));
  const officieel = nieuws.filter((n) => n?.titel && Date.parse(n.datum) >= nu.getTime() - 7 * 86400000 && OFFICIEEL.test(n.bron || '')).map((n) => ({ n, t: themaVan(n) })).filter((x) => x.t?.check)
    .map(({ n, t }) => ({ titel: n.titel, link: n.link, bron: n.bron, datum: String(n.datum).slice(0, 10), pagina: t.check[0] }));

  // 3. Momenten van deze en volgende maand, en of de pagina klaarstaat
  const maand = nu.getMonth() + 1;
  const volgende = (maand % 12) + 1;
  const jaar = nu.getFullYear();
  const momenten = KALENDER.filter((k) => k.maanden.includes(maand) || k.maanden.includes(volgende)).map((k) => {
    const pagina = k.pagina.replace('{jaar}', String(maand >= 9 ? jaar + 1 : jaar)).replace('{volgend}', String(jaar + 1));
    return { onderwerp: k.onderwerp, pagina, bestaat: titels.has(pagina) };
  });

  // 4. Versheid: een ouder jaartal in de titel, zonder het nieuwste jaar
  const oud = [];
  for (const [slug, titel] of titels) {
    const jaren = [...String(titel).matchAll(/\b(20\d\d)\b/g)].map((m) => Number(m[1]));
    if (jaren.length && !jaren.includes(nieuwsteJaar) && Math.max(...jaren) < nieuwsteJaar) oud.push({ slug, titel });
  }

  return { gemaakt: nu.toISOString().slice(0, 10), helder: helderLijst.slice(0, 25), nieuws: nieuwsGaten.slice(0, 30), themas, officieel, momenten, oud: oud.sort((a, b) => a.slug.localeCompare(b.slug)) };
}

/** Gewoon nieuws over hogere bedragen en termijnen: dat staat op de site. */
const GEWOON = /(hoger|stijg|omhoog)[^.]*(toeslag|budget|kinderbijslag|bedrag)|(toeslag|budget|kinderbijslag)[^.]*(hoger|stijg|omhoog)|deadline[^.]*toeslag|toeslag[^.]*deadline/i;
const INGRIJPEND = /verdwijn|afschaf|afgeschaft|schrap|nieuwe (regeling|toeslag|subsidie)|wetsvoorstel|vervang/i;

/** Het rapport als Markdown, voor het GitHub-issue. */
export function rapportMarkdown(r, { metHelder }) {
  const regels = [`Automatische behoeftescan van ${r.gemaakt}. Dit issue wordt elke dag bijgewerkt; de werksessie pakt de punten op en voegt antwoorden toe met officiële bronnen.`, ''];
  regels.push('## 1. Vragen die Helder niet kon beantwoorden (afgelopen 7 dagen)');
  if (!metHelder) regels.push('_De eigen teller houdt dit bij. Onderwerpen die vaak terugkomen, staan als opdracht op het opdrachtenbord (issue 10)._');
  else if (!r.helder.length) regels.push('Geen onbeantwoorde onderwerpen.');
  else for (const h of r.helder) regels.push(`- [ ] **${h.onderwerp}**: ${h.geen}× geen antwoord, ${h.twijfel}× twijfel`);
  regels.push('', '## 2. Nieuws waar de site nog geen goed antwoord op heeft');
  if (!r.nieuws.length) regels.push('Alles gedekt.');
  else for (const n of r.nieuws) regels.push(`- [ ] ${n.datum} · [${n.titel}](${n.link}) (${n.bron})${n.onderwerpen.length ? ` · onderwerpen: ${n.onderwerpen.join(', ')}` : ''}${n.beste ? ` · dichtstbij: ${n.beste}` : ''}`);
  regels.push('', '## 2b. Nieuw officieel bericht: klopt onze pagina nog?');
  if (!r.officieel?.length) regels.push('Geen nieuwe officiële berichten in de afgelopen 7 dagen.');
  else for (const o of r.officieel) regels.push(`- [ ] ${o.datum} · [${o.titel}](${o.link}) (${o.bron}) · controleer \`${o.pagina}\``);
  regels.push('', '## 2c. Wat speelt er het meest? (bepaalt de volgorde op de startpagina en /nieuws/)');
  for (const t of r.themas || []) regels.push(`- ${t.gewicht}/100 · ${t.kop} (${t.berichten} berichten) → \`${t.pagina}\``);
  regels.push('', '## 3. Momenten van deze en volgende maand');
  for (const m of r.momenten) regels.push(`- [${m.bestaat ? 'x' : ' '}] ${m.onderwerp}: \`${m.pagina}\`${m.bestaat ? '' : ' **ontbreekt**'}`);
  regels.push('', '## 4. Pagina\'s met een oud jaartal in de titel');
  if (!r.oud.length) regels.push('Alles actueel.');
  else for (const o of r.oud) regels.push(`- [ ] \`${o.slug}\`: ${o.titel}`);
  return regels.join('\n');
}
