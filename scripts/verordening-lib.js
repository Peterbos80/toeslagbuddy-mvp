// Leest uit een officiële gemeentelijke verordening de harde feiten over de
// individuele inkomenstoeslag: bedrag, inkomensgrens en aantal jaren.
// Alles wat niet eenduidig is, blijft weg: liever geen bedrag dan een verkeerd bedrag.
import { ontsnap } from './rss.js';

export function regels(html) {
  const s = String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(p|li|h\d|div|tr|br|ul|ol|table|td|th|dt|dd|section)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return ontsnap(s).replace(/\u00a0/g, ' ').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** [{ kop, tekst }] van de regeling zelf; de toelichting (tweede ronde artikelen) telt niet mee. */
export function artikelen(html) {
  let r = regels(html);
  const begin = r.findLastIndex((l) => l.startsWith('Intitulé'));
  if (begin >= 0) r = r.slice(begin);
  const eind = r.findIndex((l, i) => i > 5 && /^(Nota van )?(Algemene |Artikelsgewijze )?toelichting\b/i.test(l) && l.length < 90);
  if (eind > 0) r = r.slice(0, eind);
  const uit = [];
  let nu = null;
  for (const l of r) {
    if (/^Artikel\s*\d+/i.test(l) && l.length < 140) uit.push((nu = { kop: l, tekst: '' }));
    else if (nu) nu.tekst += `${l} `;
  }
  const gezien = new Set();
  return uit.filter((a) => {
    const nr = a.kop.match(/\d+[a-z]?/i)[0];
    if (gezien.has(nr) || !a.tekst) return false;
    gezien.add(nr);
    return true;
  });
}

const getal = (t) => Number(t.replace(/[\s.]/g, '').replace(/,-+$/, '').replace(',', '.'));
const WIE = [
  ['ouder', /alleenstaande?[nr]?\s*(?:\(?ouders?\)?|met\s+(?:een\s+|één\s+of\s+meer\s+)?(?:ten laste komende\s+)?kind)/i],
  ['samen', /gehuwde?|echtpa|echt\)?par|samenwonend|gezin|partners/i],
  ['alleen', /alleenstaande/i],
];

// Knipt 'a. € 370 voor een alleenstaande; b. …' in stukjes met één bedrag en één groep
function perGroep(tekst, patroon) {
  const uit = {};
  const schoon = tekst
    .replace(/\b(?:gehuwden|echtparen|alleenstaanden?)norm\b|norm(?:en)?\s+(?:voor\s+)?(?:een\s+)?(?:gehuwden|alleenstaande[n]?(?:\s+ouders?)?|echtpa\w+)/gi, 'norm')
    .replace(/,? en voor /gi, '; voor ')
    .replace(/(\d(?:,-+)?),\s*(?=voor )/gi, '$1; ')
    .replace(/\s(?=(?:€|EUR)\s*\d[\d.,-]*\s*voor\s)/g, '; ')
    .replace(/(\d,-|\d)\s(?=(?:Alleenstaande|Gehuwd|Echtpa))/g, '$1; ');
  const stukken = schoon.split(/;|(?:^|\s)[a-e]\s?[.)]\s|(?<![,\d])(?:^|\s)[-•–]\s?(?=voor|€)|\s(?=\d\s?[.)]\s)/i).map((x) => x.trim()).filter(Boolean);
  const zet = (g, w) => (uit[g] !== undefined && uit[g] !== w ? false : ((uit[g] = w), true));
  for (const s of stukken) {
    const b = [...s.matchAll(patroon)];
    if (b.length !== 1 || /inrichting|extra|per [^.;]{0,15}kind|elk[^.;]{0,30}kind/i.test(s)) continue;
    // Hangt het af van de leeftijd van de kinderen? Dan geldt het niet voor iedereen in de groep
    if (!/zonder/i.test(s) && /tussen de \d|(?:jonger dan|onder de|tot) 1[0-7]\b|(?:vanaf|van|ouder dan) 1[0-7]\b/i.test(s)) continue;
    const wie = WIE.filter(([, re]) => re.test(s)).map(([w]) => w);
    const samen = wie.includes('samen');
    const groepen = [];
    if (wie.includes('ouder') && !samen) groepen.push('ouder', ...(/alleenstaande\b(?!\s*(?:ouder|met))/i.test(s) ? ['alleen'] : []));
    else if (samen && /ouders?\)?\s*(?:\/|,|en|of)\s*(?:voor\s+)?(?:gehuwd|echtpa|samenwon)/i.test(s)) groepen.push('ouder', 'samen');
    else if (samen && wie.includes('alleen') && /zonder/i.test(s)) groepen.push('alleen', 'samen');
    else if (wie.length === 1) groepen.push(samen && /\bmet\s[^.;]{0,40}?kind/i.test(s) && !/zonder/i.test(s) ? 'samenkind' : wie[0]);
    for (const g of groepen) if (!zet(g, getal(b[0][1]))) return null; // twee bedragen voor één groep: niet eenduidig
  }
  if (uit.alleen === undefined || uit.samen === undefined || uit.alleen > uit.samen) return null;
  // Een tikfout in de regel zelf (bijv. € 50 waar € 450 bedoeld is) nemen we niet over
  if (uit.ouder !== undefined && uit.ouder < uit.alleen) delete uit.ouder;
  return uit;
}

const EURO = /(?:€|EUR|euro)\s*(\d[\d. ]*(?:,\d{2}|,-+)?)/gi;
const PROCENT = /(\d{1,3}(?:,\d{1,2})?)\s*(?:%|procent)/gi;
const maal = (x, y) => `${String(Math.round(getal(x) * getal(y)) / 100).replace('.', ',')}%`;
const tussen = (o, van, tot) => Object.values(o).every((b) => b >= van && b <= tot);

function leesHoogte(tekst) {
  let per = null;
  // Alleen het lid met de bedragen: daarna komen uitzonderingen
  const leden = tekst.split(/\s(?=\d\s?[.)]{1,2}\s)|\s(?=Lid \d\b)|\.\s(?=Als |Indien |Wanneer |Voor (?:de )?toepassing)/i);
  let lid = (leden.find((l) => /bedraagt|hoogte/i.test(l) && /(?:€|EUR|euro)\s*\d|\d\s*(?:%|procent)/i.test(l)) || leden[0])
    .replace(/veertig procent/gi, '40 procent')
    // '€ 388,00 [per 1 januari 2027 € 551,00]': het nieuwe bedrag telt
    .replace(/€\s*[\d.,]+-*\s*\[per 1 januari (\d{4})\s*(€\s*[\d.,]+)\s*\]/gi, (_, j, b) => ((per = Number(j)), b))
    // 'voor een alleenstaande; € 410,00 (2022)': het jaar van het bedrag staat erachter
    .replace(/[;:]\s*(€\s*[\d.,]+-*)\s*\((20\d\d)\)/g, (_, b, j) => ((per = Number(j)), ` ${b};`))
    // '38% van 90% van de norm' is 34,2% van de norm
    .replace(/(\d+(?:,\d+)?)\s*(?:%|procent)\s+van\s+(\d+(?:,\d+)?)\s*(?:%|procent)/gi, (_, x, y) => maal(x, y));
  const eerste = lid.match(/(\d+(?:,\d+)?)\s*(?:%|procent)/)?.[1];
  // '90% van het bedrag genoemd onder a' (a is het bedrag voor gehuwden)
  if (eerste && /a\s?[.)]\s*(?:voor\s+)?gehuwd/i.test(lid)) lid = lid.replace(/(\d+(?:,\d+)?)\s*(?:%|procent)\s+van\s+het bedrag\s+(?:als\s+)?(?:genoemd\s+)?onder\s+a\b/gi, (_, x) => maal(eerste, x));
  const losse = [...lid.matchAll(EURO)];
  if (losse.length) {
    if (losse.length === 1 && (/per huishouden/i.test(lid) || (/alleenstaande/i.test(lid) && /gehuwd|echtpa/i.test(lid)))) {
      const alle = getal(losse[0][1]);
      return alle >= 40 && alle <= 2500 ? { soort: 'euro', bedragen: { alle } } : null;
    }
    const euro = perGroep(lid, EURO);
    return euro && tussen(euro, 40, 2500) ? { soort: 'euro', bedragen: euro, ...(per ? { per } : {}) } : null;
  }
  const alle = [...lid.matchAll(PROCENT)];
  if (!alle.length || /(?:%|procent)\s+van\s+(?:het bedrag|\d)/i.test(lid)) return null; // procent van een procent
  const ab = /onder(?:deel)?\s+a\b/i.test(lid) && /onder(?:deel)?\s+b\b/i.test(lid);
  const eigen = ab || /geldende (?:bijstands)?norm|van toepassing zijnde|toepasselijke|norm\s+(?:voor\s+)?(?:een\s+)?alleenstaande|alleenstaanden?norm/i.test(lid);
  const vanB = /artikel ?21\b[^.;]{0,30}(?:onder(?:deel)?|sub),?\s+b\b/i.test(lid) && !/(?:onder(?:deel)?|sub),?\s+a\b/i.test(lid.replace(/bedrag[^.;]{0,20}onder a\b/gi, ''));
  const vanGehuwd = vanB || /gehuwdennorm|echtparennorm|norm\s+(?:voor\s+)?gehuwden/i.test(lid);
  const vanAlleen = /artikel 21\b[^.;]{0,30}onder(?:deel)?\s+a\b/i.test(lid) && !/onder(?:deel)?\s+b\b/i.test(lid);
  const soort = vanAlleen ? 'alleenstaandennorm' : vanB ? 'gehuwdennorm' : eigen ? 'eigen norm' : vanGehuwd ? 'gehuwdennorm' : null;
  if (!soort) return null;
  const extra = /exclusief\s+(?:de\s+)?vakantie/i.test(lid) ? { zonderVakantiegeld: true } : {};
  if (alle.length === 1) {
    const p = getal(alle[0][1]);
    return soort === 'eigen norm' && p >= 5 && p <= 60 ? { soort, bedragen: { alle: p }, ...extra } : null;
  }
  const proc = perGroep(lid, PROCENT);
  return proc && tussen(proc, 5, 60) ? { soort, bedragen: proc, ...extra } : null;
}

/** Feiten of null. */
export function leesInkomenstoeslag(html) {
  const a = artikelen(html);
  const uit = {};
  const hoogte = a.find((x) => /hoogte|bedrag/i.test(x.kop) && !/inkomen\b|vermogen/i.test(x.kop)) || a.find((x) => /inkomenstoeslag bedraagt/i.test(x.tekst));
  if (hoogte) {
    Object.assign(uit, leesHoogte(hoogte.tekst));
    if (uit.soort && /extra toeslag|per [^.;]{0,15}kind|vermeerderd met|elk[^.;]{0,40}kind|kind[^.;]{0,40}(?:jonger|ouder) dan|kind[^.;]{0,30}tussen|jaar[^.;]{0,20}per (?:kind|gezin)/i.test(hoogte.tekst)) uit.meerMetKind = true;
    if (uit.soort === 'euro' && !/niet\s+(?:jaarlijks\s+)?ge[iï]ndexeerd/i.test(hoogte.tekst) && /ge[iï]ndexeerd|indexer|aangepast|bijgesteld/i.test(hoogte.tekst)) uit.stijgt = true;
  }
  const inkomen = a.filter((x) => /laag inkomen|inkomen/i.test(x.kop) || /langdurig,? laag inkomen/i.test(x.tekst));
  const grenzen = new Set();
  for (const x of inkomen) for (const m of x.tekst.matchAll(/(1\d{2})\s*(?:%|procent)[^.;]{0,70}?norm/gi)) grenzen.add(Number(m[1]));
  if (grenzen.size === 1) uit.grens = [...grenzen][0];
  const jaren = new Set();
  const woord = { drie: 3, vier: 4, vijf: 5, twee: 2, een: 1, één: 1 };
  for (const x of a) {
    if (!/referteperiode|laag inkomen/i.test(`${x.kop} ${x.tekst}`)) continue;
    for (const m of x.tekst.matchAll(/(?:periode|gedurende)[^.;]{0,40}?\b(\d{1,2}|twee|drie|vier|vijf)\s+(?:volle\s+|aaneengesloten\s+)*(?:kalender)?(jaar|jaren|maanden)/gi)) {
      const n = woord[m[1].toLowerCase()] || Number(m[1]);
      const j = m[2].toLowerCase() === 'maanden' ? n / 12 : n;
      if ([2, 3, 4, 5].includes(j)) jaren.add(j);
    }
  }
  if (jaren.size === 1) uit.jaren = [...jaren][0];
  return uit.bedragen || uit.grens ? uit : null;
}

const MAAND = { januari: '01', juli: '07' };
/** De nieuwste bijstandsnorm die geldt (of binnen een maand ingaat) uit de tabel van Rijksoverheid.nl. */
export function leesNorm(html, vandaag) {
  const r = regels(html);
  const straks = new Date(Date.parse(vandaag) + 31 * 864e5).toISOString().slice(0, 10);
  const kolommen = r.map((l) => l.match(/^Hoogte bijstandsnorm per 1 (januari|juli) (\d{4})$/)).filter(Boolean).map((m) => `${m[2]}-${MAAND[m[1]]}-01`);
  const rij = (kop) => {
    const i = r.findIndex((l) => kop.test(l));
    return i < 0 ? [] : r.slice(i + 1, i + 1 + kolommen.length).map((l) => getal(l.replace('€', '')));
  };
  const alleen = rij(/^21 jaar tot AOW-leeftijd en alleenstaande$/);
  const samen = rij(/^21 jaar tot AOW-leeftijd en getrouwd of samenwonend$/);
  const k = kolommen.map((d, i) => ({ vanaf: d, alleen: alleen[i], samen: samen[i] })).filter((x) => x.vanaf <= straks).sort((a, b) => b.vanaf.localeCompare(a.vanaf))[0];
  // Vangnet: alleenstaanden krijgen wettelijk 70% van de norm voor gehuwden
  if (!k || !(k.alleen > 1300 && k.alleen < 2200) || Math.abs(k.samen * 0.7 - k.alleen) > 1) return null;
  return k;
}

/** Per gemeente één feit: het bedrag uit de nieuwste regel met een bedrag, grens en jaren uit de nieuwste regel die ze noemt. */
export function voegSamen(gemeenten, gelezen) {
  const uit = {};
  for (const [naam, g] of Object.entries(gemeenten)) {
    const lijst = (g.inkomenstoeslag || []).map(([, nr]) => ({ nr, ...gelezen[nr] })).filter((x) => x.d);
    const b = lijst.find((x) => x.bedragen);
    const f = {};
    if (b) {
      const w = b.bedragen;
      f.s = b.soort;
      f.b = w.alle !== undefined ? [w.alle, w.alle, w.alle] : [w.alleen, w.ouder ?? null, w.samen, ...(w.samenkind !== undefined ? [w.samenkind] : [])];
      f.n = b.nr;
      f.d = b.d;
      if (b.stijgt) f.i = 1;
      if (b.per) f.p = b.per;
      if (b.zonderVakantiegeld) f.v = 1;
      if (b.meerMetKind) f.k = 1;
    }
    const grens = lijst.find((x) => x.grens);
    const jaren = lijst.find((x) => x.jaren);
    if (grens) { f.g = grens.grens; if (grens.nr !== f.n) f.gn = grens.nr; }
    if (jaren) f.j = jaren.jaren;
    if (f.b || f.g) uit[naam] = f;
  }
  return uit;
}

export function controleerFeiten(nieuw, oud) {
  const tel = (d) => Object.values(d?.gemeenten || {}).filter((f) => f.b).length;
  if (tel(nieuw) < 80) return `te weinig gemeenten met een bedrag (${tel(nieuw)})`;
  if (tel(oud) && tel(nieuw) < tel(oud) * 0.8) return `veel minder bedragen dan vorige keer (${tel(nieuw)} tegen ${tel(oud)})`;
  return null;
}
