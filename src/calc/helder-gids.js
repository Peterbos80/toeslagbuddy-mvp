// Helder als gids: een gesprek met een doel. Per doel staat vast wat Helder van
// je nodig heeft; Helder vraagt dat één voor één en rekent of legt daarna uit.
// Geen taalmodel: vragen, antwoorden en teksten liggen vast en zijn te testen.
// De bedragen komen uit dezelfde rekenmotor als de rekenhulpen, de uitleg van
// brieven uit brieflezer.js. Er wordt niets verstuurd of bewaard.
//
// Werkt in Node (tests) en in de browser (plat in /js/).
import { allesCheck, laagInkomen, euro, REKENJAREN } from './toeslagen.js';
import { zorgtoeslagParams, huurtoeslagParams } from './params-officieel.js';
import { herkenSituatie, normaliseer } from './vraagbaak.js';
import { AFZENDERS, soortenVan, uitlegVoor, herkenAfzender } from './brieflezer.js';
import { betalingsregeling, MAX_MAANDEN } from './terugbetalen.js';

export const DOELEN = [
  { id: 'recht', icoon: 'euro', naam: 'Waar heb ik recht op?', uitleg: 'Ik reken je toeslagen uit' },
  { id: 'brief', icoon: 'brief', naam: 'Leg mijn brief uit', uitleg: 'Wat moet je doen, en wanneer?' },
  { id: 'betalen', icoon: 'hand', naam: 'Ik kan iets niet betalen', uitleg: 'Regeling, steun en wie je belt' },
  { id: 'verandert', icoon: 'kalender', naam: 'Er verandert iets', uitleg: 'Werk, wonen, kind of pensioen' },
  { id: 'gemeente', icoon: 'huis', naam: 'Hulp van mijn gemeente', uitleg: 'Lokale regelingen en subsidies' },
  { id: 'lager', icoon: 'bliksem', naam: 'Mijn vaste lasten omlaag', uitleg: 'Energie, internet, zorg' },
];
export const doelVan = (id) => DOELEN.find((d) => d.id === id) || null;

// ── Wat Helder kan vragen ─────────────────────────────────────────────────
// soort: 'keuze' (knoppen) · 'bedrag' · 'leeftijden' · 'datum' · 'plaats'
// keuzes: [waarde, tekst op de knop, woorden waaraan we een getypt antwoord herkennen, korte naam in de lijst]

const JAAR = REKENJAREN[0];
const zorg = () => zorgtoeslagParams(JAAR);
const huurp = () => huurtoeslagParams(JAAR);
const samenVan = (a) => a.wonen === 'samen' || a.verandering === 'samen';

const FASEN = [
  ['begin', 'Nog geen herinnering', /geen herinnering|nog niet|nee|net binnen|eerste/],
  ['herinnering', 'Een herinnering', /herinnering/],
  ['aanmaning', 'Een aanmaning', /aanmaning/],
  ['incasso', 'Incassobureau of deurwaarder', /incasso|deurwaarder|dwangbevel|beslag/],
];

const SCHULDEN = [
  ['toeslag', 'Toeslag terugbetalen', /toeslag|dienst toeslagen/],
  ['energie', 'Energierekening', /energie|stroom|\bgas\b|elektra/],
  ['warmte', 'Stadsverwarming', /warmte|stadsverwarming|blokverwarming/],
  ['huur', 'Huur', /\bhuur|huisbaas|verhuurder|woningcorporatie/],
  ['zorg', 'Zorgverzekering', /zorgverzeker|zorgpremie|premie|eigen risico/],
  ['belasting', 'Belasting', /belasting|aanslag/],
  ['boete', 'Boete', /boete|cjib/],
  ['meer', 'Meerdere rekeningen of iets anders', /meer|alles|anders|schulden|rekeningen/],
];

const VERANDERINGEN = [
  ['hoger', 'Ik ga meer verdienen', /\bmeer (verdien|uren|werk|loon|salaris)|loonsverhoging|nieuwe baan|promotie|hoger (inkomen|loon|salaris)|salaris\w* .*omhoog/],
  ['lager', 'Ik ga minder verdienen', /\bminder (verdien|uren|werk|inkomen|loon)|baan kwijt|ontslag|ontslagen|werkloos|werkeloos|\bww\b|lager (inkomen|loon|salaris)|inkomen .*(daalt|omlaag)/],
  ['pensioen', 'Mijn pensioen of AOW verandert', /pensioen|\baow\b/],
  ['samen', 'Ik ga samenwonen of trouwen', /samenwonen|samen wonen|trouw|bij elkaar/],
  ['apart', 'We gaan uit elkaar', /uit elkaar|scheid|apart|gescheiden|alleen wonen/],
  ['kind', 'Er komt een kind bij', /\bkind|baby|zwanger|bevall/],
  ['huur', 'Ik verhuis of mijn huur verandert', /verhuis|verhuiz|\bhuur|andere woning|nieuwe woning/],
  ['opvang', 'De kinderopvang verandert', /opvang|creche|\bbso\b|gastouder/],
];

const PRODUCTEN = [
  ['energie', 'Energie', /energie|stroom|\bgas\b/],
  ['internet', 'Internet en tv', /internet|wifi|\btv\b|televisie/],
  ['mobiel', 'Mobiel abonnement', /mobiel|telefoon|sim/],
  ['zorg', 'Zorgverzekering', /zorg/],
  ['weetniet', 'Ik wil alles nalopen', /alles|weet ik niet|geen idee/],
];

export const SLOTS = {
  wonen: {
    label: 'Alleen of samen', soort: 'keuze',
    vraag: () => 'Woon je alleen of samen met een partner?',
    hulp: 'Partner is iemand met wie je getrouwd bent, of met wie je samenwoont en een samenlevingscontract, een kind, een koophuis of partnerpensioen hebt. Woon je gewoon samen? Kies dan Zonder partner.',
    keuzes: () => [
      ['alleen', 'Zonder partner', /alleen|single|zonder partner|geen partner|gescheiden|nee/],
      ['samen', 'Met partner', /samen|partner|getrouwd|vriend|vriendin|\bman\b|vrouw|\bja\b/],
    ],
  },
  kinderen: {
    label: 'Kinderen', soort: 'leeftijden',
    vraag: (a) => (a.verandering === 'apart' ? 'Welke kinderen onder de 18 blijven bij jou wonen?' : a.verandering === 'kind' ? 'Heb je nu al kinderen onder de 18?' : 'Heb je kinderen onder de 18 die bij je wonen?'),
    hulp: 'Typ hun leeftijden, bijvoorbeeld: 3 en 7.',
    geen: 'Geen kinderen',
  },
  inkomen: {
    label: 'Inkomen', soort: 'bedrag', perJaar: true,
    vraag: (a) => (['samen', 'apart'].includes(a.verandering) ? 'Wat verdien jij zelf bruto?' : samenVan(a) ? 'Wat verdienen jullie samen bruto?' : ['hoger', 'lager', 'pensioen'].includes(a.verandering) ? 'Wat is je bruto inkomen nu?' : 'Wat is je bruto inkomen?'),
    hulp: 'Loon, uitkering, AOW of pensioen. Bruto staat op je loonstrook of uitkeringsbrief. Een schatting is genoeg.',
    snel: (a) => (samenVan(a) && a.verandering !== 'samen' ? [2500, 3500, 4500] : [1500, 2000, 2500, 3000]),
    weetNiet: { hulp: 'Kijk op je loonstrook of uitkeringsbrief bij “bruto”. Heb je die niet bij de hand? Kies het bedrag dat er het dichtst bij komt.' },
  },
  nieuwInkomen: {
    label: 'Nieuw inkomen', soort: 'bedrag', perJaar: true,
    vraag: (a) => (samenVan(a) ? 'En wat wordt jullie bruto inkomen samen?' : 'En wat wordt je bruto inkomen?'),
    hulp: 'Weet je het nog niet precies? Schat het liever iets te hoog dan te laag.',
  },
  inkomenPartner: {
    label: 'Inkomen partner', soort: 'bedrag', perJaar: true, nulMag: true,
    vraag: () => 'Wat verdient je partner bruto?',
    hulp: 'Geen inkomen? Vul 0 in.',
    snel: () => [0, 1500, 2500, 3500],
  },
  woning: {
    label: 'Huur of koop', soort: 'keuze',
    vraag: (a) => (a.verandering === 'samen' ? 'Huur je de woning waar jullie gaan wonen?' : a.verandering === 'apart' ? 'Huur je straks een woning?' : 'Huur je je woning?'),
    keuzes: () => [
      ['huur', 'Ja, ik huur', /\bhuur|\bja\b/, 'Huurwoning'],
      ['koop', 'Nee, koopwoning', /koop|eigen (huis|woning)|hypotheek|\bnee\b/, 'Koopwoning'],
      ['inwonend', 'Nee, ik woon bij iemand in', /inwon|bij (mijn )?ouders|bij iemand|kamer bij/, 'Woont in'],
    ],
  },
  huur: {
    label: 'Kale huur', soort: 'bedrag', min: 100, max: 3000,
    vraag: (a) => (a.verandering === 'huur' ? 'Wat wordt je nieuwe kale huur per maand?' : 'Wat is de kale huur per maand?'),
    hulp: 'Kale huur is zonder gas, water, licht en servicekosten. Het staat in je huurcontract.',
    snel: () => [500, 650, 800, 900],
    weetNiet: { waarde: null, toon: 'Weet ik niet' },
  },
  leeftijd: {
    label: 'Leeftijd', soort: 'keuze',
    vraag: () => 'Hoe oud ben je?',
    keuzes: () => [
      ['jong', '18, 19 of 20 jaar', /\b(18|19|20)\b/],
      ['volwassen', '21 jaar tot AOW-leeftijd', /\b(2[1-9]|[3-5]\d|6[0-6])\b/],
      ['aow', 'Ik heb AOW', /\baow\b|gepensioneerd|\b(6[7-9]|[7-9]\d)\b/, 'AOW'],
    ],
  },
  vermogen: {
    label: 'Spaargeld', soort: 'keuze',
    vraag: (a) => (samenVan(a) ? 'Hoeveel spaargeld en beleggingen hebben jullie samen?' : 'Hoeveel spaargeld en beleggingen heb je?'),
    hulp: 'Het gaat om je vermogen op 1 januari. De waarde van het huis waar je zelf woont, telt niet mee.',
    keuzes: (a) => {
      const hoog = samenVan(a) ? zorg().vermogensgrensPartner : zorg().vermogensgrensAlleen;
      const laag = huurp().vermogensgrensPerPersoon * (samenVan(a) ? 2 : 1);
      return a.woning === 'huur'
        ? [['laag', `Hoogstens ${euro(laag)}`], ['midden', `Tussen ${euro(laag)} en ${euro(hoog)}`], ['hoog', `Meer dan ${euro(hoog)}`]]
        : [['laag', `Hoogstens ${euro(hoog)}`], ['hoog', `Meer dan ${euro(hoog)}`]];
    },
    getal: (n, a) => {
      const hoog = samenVan(a) ? zorg().vermogensgrensPartner : zorg().vermogensgrensAlleen;
      const laag = huurp().vermogensgrensPerPersoon * (samenVan(a) ? 2 : 1);
      return n > hoog ? 'hoog' : a.woning === 'huur' && n > laag ? 'midden' : 'laag';
    },
  },
  afzender: {
    label: 'Van wie', soort: 'keuze',
    vraag: () => 'Van wie is de brief?',
    hulp: 'Of plak de tekst van je brief onderaan in het vak. Dan lees ik hem meteen. De brief blijft op je apparaat.',
    keuzes: () => [
      ...['toeslagen', 'belastingdienst', 'cjib', 'gemeente', 'zorgverzekeraar', 'energie', 'incasso', 'svb', 'uwv', 'cak', 'duo', 'pensioen', 'warmte'].map((id) => {
        const naam = AFZENDERS.find((x) => x.id === id).naam.replace(/^(de|het|je|een) /, '');
        return [id, naam[0].toUpperCase() + naam.slice(1)];
      }),
      ['anders', 'Iemand anders', /anders|weet ik niet|geen idee/],
    ],
    lees: (t) => (/toeslag/i.test(t) ? 'toeslagen' : herkenAfzender(t)?.id || null),
  },
  brief: {
    label: 'Soort brief', soort: 'keuze',
    vraag: () => 'Wat staat er bovenaan de brief?',
    hulp: 'Kies wat er het meest op lijkt.',
    keuzes: (a) => [...soortenVan(a.afzender).map((s) => [s.id, s.naam]), ['anders', 'Iets anders', /anders|weet ik niet|geen idee/]],
  },
  datum: {
    label: 'Datum', soort: 'datum',
    vraag: (a) => (soortenVan(a.afzender).find((s) => s.id === a.brief)?.termijn === 'bezwaar' ? 'Welke datum staat er op de brief?' : 'Vóór welke datum moet je betalen of reageren?'),
    hulp: 'Dan zeg ik precies hoeveel dagen je nog hebt.',
    weetNiet: { waarde: null, toon: 'Weet ik niet' },
  },
  schuld: {
    label: 'Welke rekening', soort: 'keuze',
    vraag: () => 'Wat kun je niet betalen?',
    keuzes: () => SCHULDEN,
  },
  fase: {
    label: 'Hoe ver het is', soort: 'keuze',
    vraag: () => 'Welke brief kreeg je als laatste?',
    hulp: 'Zo weet ik hoeveel haast er is.',
    keuzes: () => FASEN,
  },
  bedrag: {
    label: 'Bedrag', soort: 'bedrag', min: 1, max: 1_000_000,
    vraag: () => 'Hoeveel moet je terugbetalen?',
    hulp: `Je mag toeslag in hoogstens ${MAX_MAANDEN} maanden terugbetalen. Ik reken uit wat dat per maand is.`,
    weetNiet: { waarde: null, toon: 'Weet ik niet' },
  },
  verandering: {
    label: 'Wat er verandert', soort: 'keuze',
    vraag: () => 'Wat gaat er veranderen?',
    keuzes: () => VERANDERINGEN,
  },
  plaats: {
    label: 'Postcode of gemeente', soort: 'plaats',
    vraag: () => 'Wat is je postcode of gemeente?',
    hulp: 'Bijvoorbeeld 3511 AB of Utrecht. Je postcode blijft op je apparaat.',
  },
  product: {
    label: 'Welke rekening', soort: 'keuze',
    vraag: () => 'Welke rekening wil je verlagen?',
    keuzes: () => PRODUCTEN,
  },
  contract: {
    label: 'Je contract', soort: 'keuze',
    vraag: (a) => (a.product === 'energie' ? 'Wat voor energiecontract heb je?' : 'Zit je nog vast aan je contract?'),
    keuzes: (a) => (a.product === 'energie'
      ? [['vrij', 'Variabel of dynamisch', /variabel|dynamisch|flexibel/], ['vast', 'Vast contract', /vast/], ['weetniet', 'Weet ik niet', /weet|geen idee/]]
      : [['vrij', 'Nee, ik kan weg', /nee|vrij|verlopen|afgelopen/], ['vast', 'Ja, nog een tijd', /\bja\b|vast/], ['weetniet', 'Weet ik niet', /weet|geen idee/]]),
  },
};

/** Welke gegevens Helder voor dit doel nodig heeft, afhankelijk van wat je al vertelde. */
export function nodig(doel, a = {}) {
  const wonen = (x) => [...x, 'woning', ...(a.woning === 'huur' ? ['huur'] : [])];
  switch (doel) {
    case 'recht': return [...wonen(['wonen', 'kinderen', 'inkomen']), ...(a.woning === 'huur' ? ['leeftijd'] : []), 'vermogen'];
    case 'brief': {
      if (!a.afzender) return ['afzender', 'brief', 'datum'];
      if (a.afzender === 'anders') return ['afzender'];
      const s = soortenVan(a.afzender).find((x) => x.id === a.brief);
      return ['afzender', 'brief', ...(a.brief && !(s?.termijn || s?.betaaltermijn) ? [] : ['datum'])];
    }
    case 'betalen': return ['schuld', ...(a.schuld === 'meer' ? [] : ['fase']), ...(a.schuld === 'toeslag' ? ['bedrag'] : [])];
    case 'verandert':
      switch (a.verandering) {
        case undefined: return ['verandering'];
        case 'opvang': return ['verandering'];
        case 'hoger': case 'lager': case 'pensioen': return wonen(['verandering', 'wonen', 'kinderen', 'inkomen', 'nieuwInkomen']);
        case 'samen': case 'apart': return wonen(['verandering', 'inkomen', 'inkomenPartner', 'kinderen']);
        case 'kind': return wonen(['verandering', 'wonen', 'kinderen', 'inkomen']);
        case 'huur': return ['verandering', 'wonen', 'kinderen', 'inkomen', 'huur'];
        default: return ['verandering'];
      }
    case 'gemeente': return ['plaats'];
    case 'lager': return ['product', ...(['zorg', 'weetniet'].includes(a.product) ? [] : ['contract'])];
    default: return [];
  }
}

const bekend = (a, id) => a[id] !== undefined;

/** De volgende vraag, of null als Helder alles weet. */
export const volgende = (doel, a) => nodig(doel, a).find((id) => !bekend(a, id)) || null;

/** De lijst 'Dit heb ik van je nodig', met wat al bekend is. */
export function lijst(doel, a) {
  const nu = volgende(doel, a);
  return nodig(doel, a).map((id) => ({ id, label: SLOTS[id].label, klaar: bekend(a, id), nu: id === nu, waarde: bekend(a, id) ? toon(id, a) : '' }));
}

const kiesTekst = (id, a, w) => { const k = SLOTS[id].keuzes(a).find((x) => x[0] === w); return k ? k[3] || k[1] : ''; };

/** Een antwoord zoals je het in het gesprek terugziet. */
export function toon(id, a) {
  const w = a[id];
  const s = SLOTS[id];
  if (w === null) return s.weetNiet?.toon || 'Weet ik niet';
  if (s.soort === 'keuze') return kiesTekst(id, a, w);
  if (s.soort === 'bedrag') return s.perJaar ? `${euro(w.bedrag)} per ${w.per}` : id === 'huur' ? `${euro(w)} per maand` : euro(w);
  if (s.soort === 'leeftijden') return w.length ? `${w.length === 1 ? '1 kind' : `${w.length} kinderen`} (${w.join(', ')} jaar)` : 'Geen kinderen';
  if (s.soort === 'datum') return new Date(`${w}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return String(w);
}

// ── Een getypt antwoord lezen ─────────────────────────────────────────────

function getal(tekst) {
  const m = String(tekst).replace(/(\d)\s+(?=\d{3}\b)/g, '$1').match(/\d[\d.,]*(\s*k\b)?/i);
  if (!m) return NaN;
  let t = m[0].replace(/[.,]+$/, '').trim();
  let maal = 1;
  if (/k$/i.test(t)) { maal = 1000; t = t.replace(/\s*k$/i, ''); }
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');
  else t = t.replace(/,/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n * maal : NaN;
}

const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
function datumUit(tekst, nu) {
  const t = String(tekst).toLowerCase();
  let r = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  let j; let m; let d;
  if (r) [j, m, d] = r.slice(1).map(Number);
  else if ((r = t.match(/\b(\d{1,2})[-/. ](\d{1,2})(?:[-/. ](\d{4}))?\b/))) { d = Number(r[1]); m = Number(r[2]); j = Number(r[3]) || nu.getFullYear(); }
  else if ((r = t.match(/\b(\d{1,2})\s+([a-z]{3,})\.?(?:\s+(\d{4}))?/))) { d = Number(r[1]); m = MAANDEN.indexOf(r[2].startsWith('maa') ? 'mrt' : r[2].slice(0, 3)) + 1; j = Number(r[3]) || nu.getFullYear(); }
  else return null;
  const x = new Date(Date.UTC(j, m - 1, d, 12));
  if (!m || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d || j < 2015 || j > 2040) return null;
  return x.toISOString().slice(0, 10);
}

const WEETNIET = /^(ik )?(weet (ik )?(het |dat )?niet|geen idee|weet niet|geen flauw idee|\?+)$/;

/**
 * Lees een getypt of gezegd antwoord op één vraag.
 * @returns {{waarde:any}|{hulp:string}|{fout:string}|null} null = dit is geen antwoord op de vraag
 */
export function leesAntwoord(id, tekst, a = {}, nu = new Date()) {
  const s = SLOTS[id];
  const n = normaliseer(tekst);
  if (!n && !/\d/.test(tekst)) return null;
  const keuzes = s.soort === 'keuze' ? s.keuzes(a) : [];
  if (WEETNIET.test(n)) {
    const k = keuzes.find((x) => x[0] === 'weetniet' || x[0] === 'anders');
    if (k) return { waarde: k[0] };
    if (s.weetNiet) return s.weetNiet.hulp ? { hulp: s.weetNiet.hulp } : { waarde: s.weetNiet.waarde };
    return { hulp: s.hulp || 'Kies wat er het dichtst bij komt.' };
  }
  if (s.soort === 'keuze') {
    const precies = keuzes.find((k) => normaliseer(k[1]) === n);
    if (precies) return { waarde: precies[0] };
    if (s.lees) { const w = s.lees(tekst, a); if (w && keuzes.some((k) => k[0] === w)) return { waarde: w }; }
    if (s.getal && /\d/.test(tekst)) { const g = getal(tekst); if (Number.isFinite(g)) return { waarde: s.getal(g, a) }; }
    const hit = keuzes.find((k) => k[2]?.test(n)) || keuzes.find((k) => n.length > 3 && normaliseer(k[1]).includes(n));
    return hit ? { waarde: hit[0] } : null;
  }
  if (s.soort === 'leeftijden') {
    if (/\b(geen|nee|niet)\b/.test(n)) return { waarde: [] };
    const alle = (tekst.match(/\d+/g) || []).map(Number);
    if (!alle.length) return /\b(ja|wel|kind)/.test(n) ? { hulp: 'Hoe oud zijn ze? Typ de leeftijden, bijvoorbeeld: 3 en 7.' } : null;
    const jong = alle.filter((x) => x < 18).slice(0, 10);
    return jong.length ? { waarde: jong } : { fout: 'Ik reken met kinderen onder de 18. Heb je die niet, kies dan “Geen kinderen”.' };
  }
  if (s.soort === 'bedrag') {
    let b = getal(tekst);
    if (!Number.isFinite(b)) return s.nulMag && /\b(niets|niks|geen|nul)\b/.test(n) ? { waarde: { bedrag: 0, per: 'maand' } } : null;
    b = Math.round(b);
    if (s.perJaar) {
      const per = /jaar/.test(n) ? 'jaar' : /maand|p ?m\b/.test(n) ? 'maand' : b >= 8000 ? 'jaar' : 'maand';
      if (b === 0 && !s.nulMag) return { waarde: { bedrag: 0, per: 'maand' } };
      if (b > (per === 'jaar' ? 1_000_000 : 80_000)) return { fout: 'Dat bedrag is wel erg hoog. Klopt het?' };
      return { waarde: { bedrag: b, per } };
    }
    if (b < (s.min || 0) || b > (s.max || Infinity)) return { fout: `Vul een bedrag in tussen ${euro(s.min || 0)} en ${euro(s.max)}.` };
    return { waarde: b };
  }
  if (s.soort === 'datum') { const d = datumUit(tekst, nu); return d ? { waarde: d } : null; }
  if (s.soort === 'plaats') return tekst.trim().length >= 3 && tekst.trim().length <= 60 ? { waarde: tekst.trim() } : null;
  return null;
}

// ── Vrije tekst omzetten naar een gesprek ─────────────────────────────────

/** Wat iemand in een gewone zin al vertelt ("ik woon samen en verdien 2000"). */
export function uitZin(tekst) {
  const s = herkenSituatie(tekst);
  const a = {};
  if (s.partner !== undefined) a.wonen = s.partner ? 'samen' : 'alleen';
  if (s.kinderen && !s.kinderenOnbekend) a.kinderen = s.kinderen;
  if (s.inkomen !== undefined) a.inkomen = s.inkomenPerMaand ? { bedrag: Math.round(s.inkomen / 12), per: 'maand' } : { bedrag: s.inkomen, per: 'jaar' };
  if (s.huur !== undefined) { a.woning = 'huur'; a.huur = s.huur; }
  if (s.aow) a.leeftijd = 'aow';
  else if (s.leeftijd !== undefined) a.leeftijd = s.leeftijd < 21 ? 'jong' : 'volwassen';
  return a;
}

const kies = (lijstje, n) => lijstje.find((k) => k[2]?.test(n))?.[0];

/**
 * Past een zin bij een van de doelen? Alleen als iemand zijn situatie vertelt of
 * er letterlijk om vraagt; een gewone vraag gaat naar de vraagbaak.
 * @returns {{doel:string, antwoorden:object}|null}
 */
export function herkenDoel(tekst) {
  const n = normaliseer(tekst);
  if (!n || n.length > 200) return null;
  const vraagzin = /^(hoe|wanneer|waarom|wat|welke|wie|kan|mag|moet|krijg|is|zijn|telt)\b/.test(n) && !/\bwat (nu|moet ik doen)$/.test(n);
  if (/\b(niet|nauwelijks|onmogelijk|amper)\b.{0,25}\b(betalen|betaald krijgen|opbrengen)\b|\bbetalingsachterstand\b|\b(ik heb|met) (veel |grote )?schulden\b|\brekening\w* te hoog\b/.test(n) && !/^(hoe|wanneer|waarom|welke|mag|telt)\b/.test(n)) {
    const schuld = /\bschulden\b|rekeningen/.test(n) ? 'meer' : kies(SCHULDEN, n);
    const fase = kies(FASEN.slice(1), n);
    return { doel: 'betalen', antwoorden: { ...(schuld && { schuld }), ...(fase && { fase }) } };
  }
  if (/\b(waar heb ik( allemaal)? recht op|waar ik recht op heb|welke toeslagen (kan|krijg|heb)|hoeveel toeslag|heb ik recht op toeslag|krijg ik toeslag|bereken mijn toeslag|reken (het|alles) uit)\b/.test(n)) return { doel: 'recht', antwoorden: uitZin(tekst) };
  if (/\b(hulp|regeling\w*|subsidie\w*) van (de|mijn) gemeente\b/.test(n) && !vraagzin) return { doel: 'gemeente', antwoorden: {} };
  if (/\bbrief\b/.test(n) && /\b(gekregen|kreeg|ontvangen|gehad|snap|begrijp|uitleg\w*|leg)\b/.test(n) && !vraagzin) {
    const afzender = /\b(van|dienst) (de )?toeslagen\b/.test(n) ? 'toeslagen' : herkenAfzender(tekst)?.id;
    return { doel: 'brief', antwoorden: afzender ? { afzender } : {} };
  }
  if (!vraagzin && /\b(ik ga|ik ben|we gaan|wij gaan|ik krijg|we krijgen|ik word|er komt|ik raak|mijn|onze)\b/.test(n)) {
    if (/\b(omhoog|omlaag|verandert|gaat|ga|gaan|krijg|krijgen|kwijt|zwanger|ontslagen|werkloos|werkeloos|word|komt)\b/.test(n)) {
      const v = kies(VERANDERINGEN, n);
      // "Mijn kind gaat naar school" is geen gezinsuitbreiding
      if (v && !(v === 'kind' && !/\b(krijg|krijgen|komt|zwanger|baby|bevall\w*)\b/.test(n))) return { doel: 'verandert', antwoorden: { verandering: v, ...uitZin(tekst) } };
    }
  }
  if (/\b(goedkoper\w*|besparen|minder betalen|overstappen|vaste lasten)\b/.test(n) && !vraagzin) {
    const product = kies(PRODUCTEN, n);
    return { doel: 'lager', antwoorden: product ? { product } : {} };
  }
  return null;
}

// ── Rekenen en het resultaat ──────────────────────────────────────────────

const perJaar = (x) => (x ? x.bedrag * (x.per === 'maand' ? 12 : 1) : 0);
const VERMOGEN = (a) => {
  if (!a.vermogen || a.vermogen === 'laag') return 0;
  const hoog = samenVan(a) ? zorg().vermogensgrensPartner : zorg().vermogensgrensAlleen;
  return a.vermogen === 'hoog' ? hoog + 1 : hoog;
};

function invoer(a, anders = {}) {
  return {
    partner: a.wonen === 'samen',
    inkomen: perJaar(a.inkomen),
    vermogen: VERMOGEN(a),
    kinderen: a.kinderen || [],
    huurt: !!a.huur && a.woning !== 'koop' && a.woning !== 'inwonend',
    kaleHuur: a.huur || 0,
    leeftijd: { jong: 19, aow: 70 }[a.leeftijd] || 40,
    aow: a.leeftijd === 'aow' || a.verandering === 'pensioen',
    jaar: JAAR,
    ...anders,
  };
}

const TOESLAGEN = [
  ['zorgtoeslag', 'Zorgtoeslag', '/zorgtoeslag-berekenen/'],
  ['huurtoeslag', 'Huurtoeslag', '/huurtoeslag-berekenen/'],
  ['kindgebondenBudget', 'Kindgebonden budget', '/kindgebonden-budget-berekenen/'],
  ['kinderbijslag', 'Kinderbijslag', '/kinderbijslag-berekenen/'],
];

/** Tussenstand zodra je inkomen bekend is: wat je tot nu toe per maand krijgt. */
export function tussenstand(doel, a) {
  if (doel !== 'recht' || !a.inkomen || !a.wonen) return null;
  const r = allesCheck(invoer(a));
  return TOESLAGEN.reduce((s, [k]) => s + (r[k]?.recht ? r[k].perMaand : 0), 0);
}

function rechtResultaat(a) {
  const r = allesCheck(invoer(a));
  const rijen = TOESLAGEN.filter(([k]) => r[k]).map(([k, naam, url]) => ({ id: k, naam, url, recht: r[k].recht, perMaand: r[k].perMaand, reden: r[k].reden }));
  const laag = laagInkomen(perJaar(a.inkomen), a.wonen === 'samen');
  const noten = [];
  if (a.woning === 'huur' && a.huur === null) noten.push('Je kale huur weet ik nog niet. Kijk in je huurcontract; dan reken ik ook je huurtoeslag uit.');
  if (a.woning === 'huur') noten.push('Woon je met anderen in huis? Hun inkomen telt mee voor de huurtoeslag. Reken het dan na met de complete check.');
  if ((a.kinderen || []).some((l) => l < 13)) noten.push('Gaat je kind naar de opvang? Dan kun je ook kinderopvangtoeslag krijgen.');
  return { soort: 'recht', jaar: JAAR, totaal: rijen.reduce((s, x) => s + (x.recht ? x.perMaand : 0), 0), rijen, laag, noten, opvang: (a.kinderen || []).some((l) => l < 13),
    // Wat de ToeslagenRadar kan overnemen (gaat alleen mee na een klik, op dit apparaat)
    mee: { partner: a.wonen === 'samen', leeftijd: a.leeftijd === 'aow' ? 67 : null, wonen: { huur: 'huur', koop: 'koop', inwonend: 'anders' }[a.woning] || null, kaleHuur: a.huur || null, kinderen: a.kinderen || [], inkomen: perJaar(a.inkomen) || null } };
}

const DOORGEVEN = 'Geef de verandering binnen 4 weken door in Mijn toeslagen of de app Toeslagen.';
const VERANDER = {
  hoger: { stappen: [DOORGEVEN, 'Zet het geld dat je te veel krijgt opzij tot je voorschot is aangepast.'], links: [['/hoger-inkomen-toeslag/', 'Reken het per maand uit']] },
  lager: { stappen: [DOORGEVEN, 'Ben je je baan kwijt? Vraag bij UWV een WW-uitkering aan. Die telt ook mee als inkomen.', 'Vraag bij je gemeente naar hulp bij een laag inkomen.'], links: [['/regelingen-laag-inkomen/', 'Hulp bij een laag inkomen']] },
  pensioen: { stappen: [DOORGEVEN, 'Tel AOW, pensioen en vakantiegeld bij elkaar op. Alles telt bruto mee.'], links: [['/hoger-inkomen-toeslag/', 'Reken het per maand uit'], ['/toeslagen-aow/', 'Toeslagen met AOW']] },
  samen: { stappen: ['Kijk of jullie toeslagpartners worden. Dat hoeft niet altijd zo te zijn.', DOORGEVEN], links: [['/toeslagpartner/', 'Wanneer ben je toeslagpartner?']] },
  apart: { stappen: ['Verhuist een van jullie? Geef het nieuwe adres door aan de gemeente.', DOORGEVEN], links: [['/toeslagpartner/', 'Wanneer ben je geen toeslagpartner meer?'], ['/toeslagen-alleenstaande-ouder/', 'Toeslagen als alleenstaande ouder']] },
  kind: { stappen: ['Na de geboorte stuurt de SVB je meestal automatisch een formulier voor kinderbijslag.', 'Krijg je kinderbijslag en zorgtoeslag? Dan krijg je het kindgebonden budget meestal automatisch. Controleer het wel.'], links: [['/kindgebonden-budget-berekenen/', 'Kindgebonden budget'], ['/kinderopvangtoeslag-berekenen/', 'Kinderopvangtoeslag']] },
  huur: { stappen: [`Verhuis je? Je adres geef je door aan de gemeente. Je nieuwe huur geef je zelf door, binnen 4 weken, in Mijn toeslagen of de app Toeslagen.`, 'De gewone huurverhoging op 1 juli geeft je verhuurder meestal zelf door. Controleer of het klopt.'], links: [['/verhuizen-checklist/', 'Verhuischecklist'], ['/huurtoeslag-berekenen/', 'Huurtoeslag berekenen']] },
};

function veranderResultaat(a) {
  if (a.verandering === 'opvang') {
    return { soort: 'stappen', kop: 'De kinderopvang verandert', stappen: ['Geef nieuwe uren, een nieuw uurtarief of een andere opvang binnen 4 weken door in Mijn toeslagen of de app Toeslagen. Stop je met de opvang, geef dat dan ook door.', 'Reken na wat je nieuwe toeslag wordt.'], links: [['/kinderopvangtoeslag-berekenen/', 'Kinderopvangtoeslag berekenen']] };
  }
  const v = VERANDER[a.verandering];
  let voor; let na;
  const eigen = perJaar(a.inkomen);
  const beide = eigen + perJaar(a.inkomenPartner);
  if (['hoger', 'lager', 'pensioen'].includes(a.verandering)) { voor = invoer(a); na = invoer(a, { inkomen: perJaar(a.nieuwInkomen) }); }
  else if (a.verandering === 'samen') { voor = invoer(a, { partner: false, inkomen: eigen }); na = invoer(a, { partner: true, inkomen: beide }); }
  else if (a.verandering === 'apart') { voor = invoer(a, { partner: true, inkomen: beide }); na = invoer(a, { partner: false, inkomen: eigen }); }
  else if (a.verandering === 'kind') { voor = invoer(a); na = invoer(a, { kinderen: [...(a.kinderen || []), 0] }); }
  else { voor = null; na = invoer(a, { huurt: true }); }
  const rv = voor && allesCheck(voor);
  const rn = allesCheck(na);
  const mnd = (r, k) => (r?.[k]?.recht ? r[k].perMaand : 0);
  const rijen = TOESLAGEN.map(([k, naam, url]) => ({ id: k, naam, url, voor: rv ? mnd(rv, k) : null, na: mnd(rn, k) })).filter((x) => x.voor || x.na);
  const verschil = rv ? rijen.reduce((s, x) => s + x.na - x.voor, 0) : null;
  return { soort: 'verandert', wat: a.verandering, jaar: JAAR, rijen, voor: rv ? rijen.reduce((s, x) => s + x.voor, 0) : null, na: rijen.reduce((s, x) => s + x.na, 0), verschil, stappen: v.stappen, links: v.links, noten: [...(a.woning === 'huur' && a.huur === null ? ['Je huurtoeslag zit hier niet bij, want ik weet je kale huur nog niet.'] : []), `Ik ga ervan uit dat je weinig spaargeld hebt (${euro(huurp().vermogensgrensPerPersoon)} per persoon of minder).`] };
}

const HULP = [
  ['Gratis hulp bij schulden', 'Je gemeente helpt gratis bij schulden, ook als je werkt.', '/regelingen-gemeente/#schulden', 'Hulp in mijn gemeente'],
];

// Per rekening: welke uitleg uit brieflezer.js past, en waar je de brief of regeling maakt
function betalenResultaat(a) {
  const laat = a.fase && a.fase !== 'begin';
  const uit = { soort: 'stappen', spoed: ['aanmaning', 'incasso'].includes(a.fase), hulp: HULP, bel: [['08008115', '0800 8115', 'Geldfit, gratis hulp bij geldzorgen']] };
  if (a.fase === 'incasso' && a.schuld !== 'toeslag') {
    const s = soortenVan('incasso').find((x) => x.id === 'deurwaarder');
    return { ...uit, kop: 'Er is een incassobureau of deurwaarder', uitleg: 'Dit heeft haast. Reageer altijd, ook als je niet kunt betalen.', stappen: s.doen, links: s.links };
  }
  const van = (afz, id) => soortenVan(afz).find((x) => x.id === id);
  switch (a.schuld) {
    case 'toeslag': {
      const id = { herinnering: 'herinnering', aanmaning: 'aanmaning', incasso: 'dwangbevel' }[a.fase] || 'terugbetalen';
      const s = van('toeslagen', `toeslagen-${id}`);
      const reg = a.bedrag && id === 'terugbetalen' ? betalingsregeling(a.bedrag) : null;
      return { ...uit, kop: s.naam === 'Brief dat je moet terugbetalen' ? 'Toeslag terugbetalen' : `Toeslag terugbetalen: ${s.naam.toLowerCase()}`, uitleg: s.betekenis, regeling: reg, stappen: s.doen, links: [['/brief-maken/?wat=klopt&brief=terugbetalen', 'Klopt het bedrag niet? Maak bezwaar'], ...s.links], bel: [['08000543', '0800 0543', 'BelastingTelefoon, gratis'], ...uit.bel] };
    }
    case 'energie': case 'warmte': {
      const s = van(a.schuld, `${a.schuld}-achterstand`);
      return { ...uit, kop: a.schuld === 'warmte' ? 'Je warmterekening niet kunnen betalen' : 'Je energierekening niet kunnen betalen', uitleg: laat ? s.betekenis : 'Wacht niet tot er een herinnering komt. Vraag nu al om een betalingsregeling.', stappen: s.doen, links: s.links };
    }
    case 'huur': return { ...uit, kop: 'Je huur niet kunnen betalen', uitleg: 'Neem contact op met je verhuurder voordat de achterstand groter wordt.', stappen: ['Vraag je verhuurder schriftelijk om een betalingsregeling. Spreek een bedrag af dat je echt kunt missen.', 'Meld je bij je gemeente voor gratis schuldhulp. Doe dat ook als je pas één maand achterloopt.', 'Kijk of je huurtoeslag klopt, of vraag hem aan.'], links: [['/huurtoeslag-berekenen/', 'Huurtoeslag berekenen'], ['/regelingen-laag-inkomen/', 'Hulp bij een laag inkomen']] };
    case 'zorg': { const s = van('zorgverzekeraar', 'zorg-achterstand'); return { ...uit, kop: 'Je zorgverzekering niet kunnen betalen', uitleg: s.betekenis, stappen: s.doen, links: s.links }; }
    case 'belasting': return { ...uit, kop: 'Een belastingaanslag niet kunnen betalen', uitleg: 'Van wie is de aanslag? Bij de Belastingdienst bel je de BelastingTelefoon. Bij gemeente- of waterschapsbelasting neem je contact op met de afzender.', stappen: ['Vraag vóór de uiterste betaaldatum om een betalingsregeling of uitstel.', 'Heb je een laag inkomen? Vraag bij gemeente en waterschap om kwijtschelding. Dan hoef je soms niets of minder te betalen.', 'Klopt de aanslag niet? Maak bezwaar binnen 6 weken na de datum op de aanslag.'], links: [['/regelingen-gemeente/#kwijtschelding', 'Kwijtschelding in mijn gemeente']], bel: [['08000543', '0800 0543', 'BelastingTelefoon, gratis'], ...uit.bel] };
    case 'boete': { const s = van('cjib', laat ? 'cjib-aanmaning' : 'cjib-boete'); return { ...uit, kop: 'Een boete niet kunnen betalen', uitleg: s.betekenis, stappen: s.doen, links: s.links || [] }; }
    default: return { ...uit, kop: 'Meerdere rekeningen niet kunnen betalen', uitleg: 'Je hoeft dit niet alleen op te lossen. Hulp bij schulden is gratis.', stappen: ['Leg al je rekeningen en brieven bij elkaar. Schrijf op wat je moet betalen en vóór wanneer.', 'Meld je bij je gemeente voor gratis schuldhulp, of bel Geldfit.', 'Kijk of je alle toeslagen en regelingen krijgt waar je recht op hebt.'], links: [['/kansen/', 'Bekijk al je kansen'], ['/regelingen-laag-inkomen/', 'Hulp bij een laag inkomen']] };
  }
}

const LAGER = {
  energie: { kop: 'Je energierekening omlaag', vergelijk: ['/energie-besparen/#vergelijk', 'Vergelijk energiecontracten'], vrij: 'Een variabel contract kun je altijd opzeggen, maar de prijs kan stijgen en dalen. Je kunt dus nu vergelijken.', vast: 'Een vast contract geeft zekerheid over de prijs. Zeg je eerder op, dan kan je leverancier een opzegvergoeding rekenen. Kijk eerst wanneer je contract afloopt.', extra: [['/energiesubsidie/', 'Subsidie voor isolatie of warmtepomp']] },
  internet: { kop: 'Je internet en tv goedkoper', vergelijk: ['/internet-en-mobiel-besparen/#vergelijk-internet', 'Vergelijk internet en tv'], vrij: 'Is je eerste contractperiode voorbij? Dan kun je overstappen of om een beter aanbod vragen.', vast: 'Tussentijds opzeggen kan geld kosten. Zet de einddatum in je overzicht, dan vergelijk je op tijd.', extra: [['/abonnementen-overzicht/', 'Zet je einddatum in je overzicht']] },
  mobiel: { kop: 'Je mobiele abonnement goedkoper', vergelijk: ['/internet-en-mobiel-besparen/#vergelijk-mobiel', 'Vergelijk sim only'], vrij: 'Is je toestel afbetaald? Dan heb je genoeg aan sim only: een abonnement zonder toestel.', vast: 'Tussentijds opzeggen kan geld kosten. Zet de einddatum in je overzicht, dan vergelijk je op tijd.', extra: [['/abonnementen-overzicht/', 'Zet je einddatum in je overzicht']] },
};

function lagerResultaat(a) {
  if (a.product === 'zorg') return { soort: 'stappen', kop: 'Je zorgverzekering goedkoper', uitleg: 'Je mag elk jaar overstappen. Sluit uiterlijk 31 december een nieuwe verzekering af; je nieuwe verzekeraar zegt je oude meestal voor je op.', stappen: ['Kijk of je je aanvullende verzekering echt gebruikt.', 'Reken uit of een hoger eigen risico bij je past.', 'Check of je zorgtoeslag krijgt.'], links: [['/zorgverzekering-overstappen/', 'Zo stap je over'], ['/eigen-risico-berekenen/', 'Eigen risico berekenen'], ['/zorgtoeslag-berekenen/', 'Zorgtoeslag berekenen']] };
  const l = LAGER[a.product];
  if (!l) return { soort: 'stappen', kop: 'Al je vaste lasten nalopen', uitleg: 'Begin bij de rekening die het hoogst is.', stappen: ['Vergelijk je energiecontract.', 'Kijk of je internet, tv en mobiel goedkoper kunnen.', 'Loop je abonnementen na en zeg op wat je niet gebruikt.'], links: [['/besparen/', 'Alle vaste lasten'], ['/abonnementen-overzicht/', 'Mijn abonnementen']] };
  return { soort: 'stappen', kop: l.kop, uitleg: a.contract === 'vast' ? l.vast : a.contract === 'vrij' ? l.vrij : 'Kijk op je laatste rekening of in je account wanneer je contract afloopt.', stappen: a.contract === 'vast' ? ['Zoek de einddatum van je contract op.', 'Vergelijk een paar weken voor die datum.', 'Je nieuwe aanbieder regelt meestal de opzegging.'] : ['Houd je laatste rekening bij de hand, met je verbruik en maandbedrag.', 'Vergelijk de totale kosten per jaar, niet alleen de korting.', 'Je nieuwe aanbieder regelt meestal de opzegging.'], links: [l.vergelijk, ...l.extra] };
}

/** Het antwoord als Helder alles weet. Voor 'gemeente' zoekt de browser de regels erbij. */
export function resultaat(doel, a, nu = new Date()) {
  switch (doel) {
    case 'recht': return rechtResultaat(a);
    case 'brief': return { soort: 'brief', brief: uitlegVoor(a.afzender === 'anders' ? null : a.afzender, a.brief, a.datum || null, nu) };
    case 'betalen': return betalenResultaat(a);
    case 'verandert': return veranderResultaat(a);
    case 'gemeente': return { soort: 'gemeente', plaats: a.plaats };
    case 'lager': return lagerResultaat(a);
    default: return null;
  }
}

/** Wat je in dit gesprek al vertelde en Helder ook voor een ander doel mag gebruiken. */
export function hergebruik(a) {
  const uit = {};
  if (['samen', 'apart', 'kind', 'huur', 'hoger', 'lager', 'pensioen'].includes(a.verandering)) return uit; // de situatie is dan net aan het veranderen
  for (const k of ['wonen', 'kinderen', 'inkomen', 'woning', 'huur', 'leeftijd', 'vermogen']) if (a[k] !== undefined && a[k] !== null) uit[k] = a[k];
  return uit;
}
