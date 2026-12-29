// Mijn Buddy: de geldmomenten van een huishouden voor de komende 12 maanden.
// Puur rekenwerk (geen DOM), zodat het in de browser én in tests draait.
// Elk moment hoort bij een van de drie stappen van de site:
//   1 = krijg wat je toekomt, 2 = betaal niets terug, 3 = vaste lasten omlaag.
import { aanvraagTot } from './jaarstrook.js';

export const PROFIEL_LEEG = Object.freeze({ huurt: null, toeslag: null, wisselend: null, kinderen: [], contracten: { energie: '', internet: '', mobiel: '' } });

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const twee = (n) => String(n).padStart(2, '0');
export const ymd = (j, m, d) => `${j}-${twee(m)}-${twee(d)}`;
const datumVan = (d) => ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
const plusDagen = (iso, n) => {
  const [j, m, d] = iso.split('-').map(Number);
  return datumVan(new Date(j, m - 1, d + n));
};
export const datumTekst = (iso) => {
  const [j, m, d] = iso.split('-').map(Number);
  return `${d} ${MAANDEN[m - 1]} ${j}`;
};
export const maandTekst = (iso) => {
  const [j, m] = iso.split('-').map(Number);
  return `${MAANDEN[m - 1]} ${j}`;
};
const geldigeDatum = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const geldigeMaand = (s) => typeof s === 'string' && /^\d{4}-\d{2}$/.test(s);

const CONTRACT = {
  energie: { naam: 'energiecontract', url: '/energie-besparen/' },
  internet: { naam: 'internetabonnement', url: '/internet-en-mobiel-besparen/' },
  mobiel: { naam: 'mobiele abonnement', url: '/internet-en-mobiel-besparen/' },
};

// Alle momenten voor één kalenderjaar
function vanJaar(j, p) {
  const m = [];
  // tot: de uiterste dag. Is de herinnering al geweest maar kan het nog, dan blijft het moment staan tot die dag
  const voeg = (id, datum, stap, titel, tekst, url, knop, tot = null) => m.push({ id, datum, stap, titel, tekst, url, knop, ...(tot ? { tot } : {}) });
  const toeslag = p.toeslag !== false;
  voeg('voorschot-januari', ymd(j, 1, 5), toeslag ? 2 : 1,
    toeslag ? 'Nieuwe bedragen: klopt je voorschot nog?' : 'Nieuw jaar: heb je nu recht op toeslag?',
    toeslag
      ? 'Op 1 januari veranderen de toeslagbedragen en vaak ook je inkomen. Controleer of je voorschot nog klopt, dan hoef je achteraf niets terug te betalen.'
      : 'De bedragen en inkomensgrenzen veranderen op 1 januari. Doe de check: misschien heb je dit jaar wel recht op toeslag.',
    '/toeslagenradar/', 'Doe de jaarlijkse check');
  voeg('aangifte', ymd(j, 3, 1), 2, `Belastingaangifte over ${j - 1}: kan nu, uiterlijk 1 mei`,
    'Het inkomen op je aangifte is het toetsingsinkomen voor je toeslag. Wijkt het af van wat je aan Dienst Toeslagen doorgaf, pas je toeslag dan aan.',
    '/toetsingsinkomen/', 'Bereken je toetsingsinkomen', ymd(j, 5, 1));
  if (toeslag) {
    voeg('definitief', ymd(j, 7, 1), 2, `Definitieve berekening over ${j - 1} komt eraan: controleer hem binnen 6 weken`,
      `Vanaf 1 juli krijg je de definitieve berekening van je toeslag over ${j - 1}. Klopt er iets niet, maak dan bezwaar binnen 6 weken na de datum op de brief.`,
      '/brief-van-toeslagen/#definitief', 'Zo lees je de brief');
  }
  // In 2026 stond hier te lang de oude uiterste datum (1 september); daarom dat jaar eind december nog een seintje
  voeg('aanvragen-vorig-jaar', j === 2026 ? ymd(j, 12, 27) : ymd(j, 12, 1), 1, `Toeslag over ${j - 1} nog niet aangevraagd? Dat kan tot en met 31 december`,
    `Had je in ${j - 1} recht op zorgtoeslag, huurtoeslag of kindgebonden budget, maar heb je het niet aangevraagd? Dat kan nog tot en met ${aanvraagTot(j - 1)}.`,
    '/toeslagen-aanvragen/#terug', 'Zo vraag je aan', ymd(j, 12, 31));
  voeg('zorgpremies', ymd(j, 11, 12), 3, 'Nieuwe zorgpremies bekend: vergelijk je zorgverzekering',
    'Zorgverzekeraars maken uiterlijk half november hun premies voor volgend jaar bekend. Vergelijk ze: voor dezelfde basisdekking scheelt het al snel € 50 per maand.',
    '/zorgverzekering-overstappen/', 'Vergelijk en stap over');
  voeg('zorg-overstappen', ymd(j, 12, 20), 3, 'Laatste dagen: overstappen van zorgverzekering kan tot en met 31 december',
    'Sluit je vóór 1 januari een nieuwe verzekering af, dan zegt je nieuwe verzekeraar je oude voor je op. Je zorgtoeslag loopt gewoon door.',
    '/zorgverzekering-overstappen/', 'Zo stap je over', ymd(j, 12, 31));
  if (p.huurt) {
    voeg('huur-juli', ymd(j, 7, 1), 1, 'Huur veranderd per 1 juli? Geef het door voor je huurtoeslag',
      'Verhuurders verhogen de huur meestal per 1 juli. Krijg je huurtoeslag, geef de nieuwe huur dan door in Mijn toeslagen. Krijg je nog geen huurtoeslag, reken dan uit of je er nu recht op hebt.',
      '/huurtoeslag-berekenen/', 'Bereken je huurtoeslag');
  }
  if (p.wisselend) {
    for (const [maand, kw] of [[4, 'eerste'], [7, 'tweede'], [10, 'derde']]) {
      voeg(`kwartaal-${maand}`, ymd(j, maand, 1), 2, `Het ${kw} kwartaal is voorbij: klopt je geschatte jaarinkomen nog?`,
        'Bij een wisselend inkomen loopt je voorschot snel uit de pas. Reken je jaarinkomen opnieuw uit en geef een grote afwijking meteen door.',
        '/zzp-toeslagen/', 'Open de toeslagbewaker');
    }
  }
  (p.kinderen || []).forEach((kind, i) => {
    if (!geldigeMaand(kind?.geboren)) return;
    const [gj, gm] = kind.geboren.split('-').map(Number);
    const wie = (kind.naam || '').trim() || (p.kinderen.length > 1 ? `Kind ${i + 1}` : 'Je kind');
    const jarig = (leeftijd) => gj + leeftijd === j;
    if (jarig(6)) voeg(`kind${i}-6`, ymd(j, gm, 1), 1, `${wie} wordt 6: hogere kinderbijslag`, 'Vanaf 6 jaar is de kinderbijslag hoger. De SVB regelt dat vanzelf.', '/kinderbijslag-berekenen/', 'Bekijk de bedragen');
    if (jarig(12)) voeg(`kind${i}-12`, ymd(j, gm, 1), 2, `${wie} wordt 12: meer kinderbijslag en kindgebonden budget`, 'Vanaf 12 jaar zijn de kinderbijslag en het kindgebonden budget hoger. Dat gaat meestal vanzelf. Controleer daarna of je voorschot klopt.', '/kindgebonden-budget-berekenen/', 'Reken het na');
    if (jarig(16)) voeg(`kind${i}-16`, ymd(j, gm, 1), 2, `${wie} wordt 16: kindgebonden budget hoger`, 'Vanaf 16 jaar is het kindgebonden budget hoger. Voor de kinderbijslag van een kind van 16 of 17 gelden extra voorwaarden, bijvoorbeeld over school of werk. Kijk bij de SVB.', '/kindgebonden-budget-berekenen/', 'Reken het na');
    // 18 jaar: een maand vooraf. Jarig in januari? Dan in december van het jaar ervoor.
    if (gm === 1 ? jarig(17) : jarig(18)) {
      const voor = gm === 1 ? ymd(j, 12, 1) : ymd(j, gm - 1, 1);
      m.push({ id: `kind${i}-18`, datum: voor, stap: 1, titel: `${wie} wordt volgende maand 18: zorgverzekering en zorgtoeslag regelen`, tekst: 'Vanaf 18 jaar stoppen kinderbijslag en kindgebonden budget. Je kind heeft dan een eigen zorgverzekering nodig en kan misschien zelf zorgtoeslag krijgen.', url: '/toeslagen-student/', knop: 'Wat je kind kan krijgen' });
    }
  });
  return m;
}

// Contracten: zes weken voor de einddatum vergelijken. Al voorbij? Dan nu.
function contractMomenten(p, vandaag) {
  const m = [];
  for (const [soort, info] of Object.entries(CONTRACT)) {
    const eind = p.contracten?.[soort];
    if (!geldigeDatum(eind)) continue;
    if (eind < vandaag) {
      m.push({ id: `contract-${soort}`, datum: vandaag, stap: 3, nu: true, titel: `Je ${info.naam} is voorbij de einddatum: je kunt elke maand opzeggen`, tekst: 'Na de einddatum loopt je contract meestal door, maar mag je opzeggen. Vergelijk of het goedkoper kan.', url: info.url, knop: 'Vergelijk nu' });
    } else {
      const vergelijk = plusDagen(eind, -42);
      m.push({ id: `contract-${soort}`, datum: vergelijk < vandaag ? vandaag : vergelijk, stap: 3, titel: `Je ${info.naam} loopt af op ${datumTekst(eind)}: vergelijk nu`, tekst: 'Overstappen aan het einde van je contract kost niets. Je nieuwe aanbieder regelt meestal de opzegging.', url: info.url, knop: 'Zo stap je over' });
    }
  }
  return m;
}

// De vaste momenten van één jaar voor iemand die toeslag krijgt, zonder
// persoonlijke gegevens (voor de herinneringsmails)
export const vasteMomenten = (j) => vanJaar(j, { ...PROFIEL_LEEG, toeslag: true });

// Eigen datums, bijvoorbeeld de uiterste datum uit een brief. Alleen vaste onderdelen; hoogstens 40.
export function schoonEigen(lijst) {
  const uit = new Map();
  for (const x of Array.isArray(lijst) ? lijst : []) {
    if (!x || !geldigeDatum(x.datum) || typeof x.titel !== 'string' || !x.titel.trim()) continue;
    const id = String(x.id || `eigen-${x.datum}`).replace(/[^\w-]/g, '-').slice(0, 60);
    // Alleen een adres op deze site: een bewaard bestand kan geen link naar buiten meebrengen
    const url = /^\/[a-z0-9][a-z0-9/-]*\/(\?[\w=&-]*)?$/.test(x.url || '') ? x.url : '/mijn-buddy/';
    uit.set(id, { id, datum: x.datum, titel: x.titel.trim().slice(0, 140), tekst: String(x.tekst || '').slice(0, 240), url, knop: String(x.knop || 'Bekijk').slice(0, 40), stap: [1, 2, 3].includes(x.stap) ? x.stap : 2 });
  }
  return [...uit.values()].slice(-40);
}

// De momenten van vandaag tot en met 12 maanden later, op datum
export function momenten(profiel = PROFIEL_LEEG, nu = new Date(), eigen = []) {
  const p = { ...PROFIEL_LEEG, ...profiel, contracten: { ...PROFIEL_LEEG.contracten, ...(profiel?.contracten || {}) } };
  const vandaag = datumVan(nu);
  const tot = plusDagen(vandaag, 365);
  const j = nu.getFullYear();
  return [...vanJaar(j, p), ...vanJaar(j + 1, p), ...contractMomenten(p, vandaag), ...schoonEigen(eigen).map((x) => ({ ...x, eigen: true }))]
    .map((x) => (x.tot && x.datum < vandaag && x.tot >= vandaag ? { ...x, datum: x.tot } : x))
    .filter((x) => x.datum >= vandaag && x.datum <= tot)
    .sort((a, b) => a.datum.localeCompare(b.datum) || a.stap - b.stap)
    .map((x) => ({ ...x, sleutel: `${x.id}@${x.datum.slice(0, 4)}` }));
}

export const dagenTot = (iso, nu = new Date()) => {
  const [j, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(j, m - 1, d) - new Date(nu.getFullYear(), nu.getMonth(), nu.getDate())) / 86400000);
};

// Agenda-bestand (iCalendar, RFC 5545): hele-dag-afspraken met een herinnering om 9 uur
const icsTekst = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function vouw(regel) {
  const uit = [];
  let rest = regel;
  while (rest.length > 74) {
    uit.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  uit.push(rest);
  return uit.join('\r\n');
}
export function ics(lijst, { basis = 'https://www.toeslagbuddy.nl', nu = new Date(), naam = 'Mijn Buddy (ToeslagBuddy)' } = {}) {
  const stempel = nu.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const ev = lijst.map((x) => {
    const start = x.datum.replace(/-/g, '');
    const eind = plusDagen(x.datum, 1).replace(/-/g, '');
    return [
      'BEGIN:VEVENT',
      `UID:${x.id}-${start}@toeslagbuddy.nl`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${eind}`,
      `SUMMARY:${icsTekst(x.titel)}`,
      `DESCRIPTION:${icsTekst(`${x.tekst}\n\n${basis}${x.url}`)}`,
      `URL:${basis}${x.url}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsTekst(x.titel)}`,
      'TRIGGER;RELATED=START:PT9H',
      'END:VALARM',
      'END:VEVENT',
    ].map(vouw).join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ToeslagBuddy//Mijn Buddy//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsTekst(naam)}`, 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}

// Link om één moment in Google Agenda te zetten
export function googleAgendaUrl(x, basis = 'https://www.toeslagbuddy.nl') {
  const start = x.datum.replace(/-/g, '');
  const eind = plusDagen(x.datum, 1).replace(/-/g, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: x.titel, dates: `${start}/${eind}`, details: `${x.tekst}\n\n${basis}${x.url}` });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// Een bewaard profiel netjes maken (ook na importeren van een bestand)
export function schoonProfiel(p) {
  const jaNee = (v) => (v === true || v === false ? v : null);
  const c = p && typeof p.contracten === 'object' && p.contracten ? p.contracten : {};
  return {
    huurt: jaNee(p?.huurt),
    toeslag: jaNee(p?.toeslag),
    wisselend: jaNee(p?.wisselend),
    kinderen: (Array.isArray(p?.kinderen) ? p.kinderen : []).slice(0, 12).map((k) => ({ geboren: geldigeMaand(k?.geboren) ? k.geboren : '', naam: String(k?.naam || '').slice(0, 30) })),
    contracten: Object.fromEntries(Object.keys(CONTRACT).map((k) => [k, geldigeDatum(c[k]) ? c[k] : ''])),
  };
}
