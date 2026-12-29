// Brieven van Dienst Toeslagen en terugbetalen: wat betekent een brief, welke
// termijn geldt en wat kost een betalingsregeling. Bron: belastingdienst.nl
// (toeslag terugbetalen, betalingsregeling, niet op tijd betaald, mijn toeslag
// klopt niet), gecontroleerd op 23 december 2026.

import { dagenTot } from './buddy.js';

export const RENTE = 0.043; // invorderingsrente, sinds 1 januari 2026
export const MAX_MAANDEN = 24; // standaard betalingsregeling
export const BEZWAAR_DAGEN = 42; // 6 weken na de datum op de brief

const twee = (n) => String(n).padStart(2, '0');
const isDatum = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
export function plusDagen(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${twee(d.getUTCMonth() + 1)}-${twee(d.getUTCDate())}`;
}

// Eindigt een wettelijke termijn in het weekend of op een feestdag, dan loopt hij door tot en met de
// eerstvolgende werkdag (Algemene termijnenwet, artikel 1 en 3; Goede Vrijdag is gelijkgesteld).
function feestdagen(jaar) {
  const [a, b, c] = [jaar % 19, Math.floor(jaar / 100), jaar % 100];
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  const pasen = `${jaar}-${twee(Math.floor(n / 31))}-${twee((n % 31) + 1)}`;
  const koning = new Date(Date.UTC(jaar, 3, 27)).getUTCDay() === 0 ? 26 : 27;
  return [`${jaar}-01-01`, plusDagen(pasen, -2), plusDagen(pasen, 1), `${jaar}-04-${koning}`, `${jaar}-05-05`, plusDagen(pasen, 39), plusDagen(pasen, 50), `${jaar}-12-25`, `${jaar}-12-26`];
}
export function eersteWerkdag(iso) {
  let d = iso;
  while ([0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) || feestdagen(Number(d.slice(0, 4))).includes(d)) d = plusDagen(d, 1);
  return d;
}

/** { uiterlijk, dagenOver, verlopen } bij een bezwaartermijn, met weekend en feestdagen meegerekend. */
export function laatsteDag(streng, nu = new Date()) {
  const uiterlijk = dagenTot(streng, nu) < 0 ? eersteWerkdag(streng) : streng;
  const dagenOver = dagenTot(uiterlijk, nu);
  return { uiterlijk, dagenOver, verlopen: dagenOver < 0 };
}

// Betalingsregeling: in maximaal 24 gelijke delen. De rente is een schatting:
// 4,3% per jaar over wat nog openstaat, na elke betaling minder.
export function betalingsregeling(bedrag, maanden = MAX_MAANDEN) {
  const b = Math.round(Number(bedrag) * 100) / 100;
  if (!Number.isFinite(b) || b <= 0) return { fout: 'Vul het bedrag in dat je moet terugbetalen.' };
  if (b > 1_000_000) return { fout: 'Dat bedrag is te hoog voor deze rekenhulp. Bel de BelastingTelefoon: 0800 0543.' };
  const n = Math.min(MAX_MAANDEN, Math.max(1, Math.round(Number(maanden) || MAX_MAANDEN)));
  const maandbedrag = Math.ceil((b / n) * 100) / 100;
  const minimaal = Math.ceil((b / MAX_MAANDEN) * 100) / 100;
  const rente = n === 1 ? 0 : Math.round(b * (RENTE / 12) * ((n - 1) / 2));
  return { bedrag: b, maanden: n, maandbedrag, minimaal, rente, totaal: Math.round(b + rente) };
}

// De brieven, met wat je moet doen en welke datum telt.
// termijn: 'bezwaar' = 6 weken na de datum op de brief; 'brief' = de datum die in de brief staat
export const BRIEVEN = [
  {
    id: 'voorschot',
    naam: 'Voorschotbeschikking',
    herken: 'Er staat in hoeveel toeslag je per maand krijgt, met de gegevens die zijn gebruikt (inkomen, huur, kinderopvang).',
    stap: 2,
    betekenis: 'Dit is een schatting: zo veel toeslag krijg je voorlopig. Na afloop van het jaar wordt het bedrag definitief berekend. Klopt de schatting dan niet, dan moet je terugbetalen of krijg je nog geld.',
    doen: [
      'Controleer de gegevens in de brief: je verwachte inkomen (en dat van je toeslagpartner), je huur, je kinderen en de uren kinderopvang.',
      'Klopt iets niet? Geef een wijziging door in Mijn toeslagen of de app Toeslagen. Bezwaar maken is meestal niet nodig.',
      'Reken je voorschot na met ToeslagBuddy. Schat je inkomen liever iets te hoog dan te laag.',
    ],
    termijn: null,
    termijnTekst: 'Er is geen harde datum, maar hoe eerder je een fout herstelt, hoe minder je later terugbetaalt. Een verandering geef je binnen 4 weken door.',
    links: [['/#check', 'Reken je voorschot na'], ['/toetsingsinkomen/', 'Bereken je toetsingsinkomen']],
  },
  {
    id: 'definitief',
    naam: 'Definitieve berekening',
    herken: 'Over een heel jaar, meestal na 1 juli van het jaar erna. Er staat hoeveel toeslag je definitief krijgt en hoeveel je al kreeg.',
    stap: 2,
    betekenis: 'Nu staat vast op hoeveel toeslag je recht had, met je echte inkomen. In de brief staat hoeveel je al kreeg, en of je nog geld krijgt of moet terugbetalen. Hoe je terugbetaalt, lees je in de brief over het bedrag.',
    doen: [
      'Vergelijk het inkomen in de brief met je jaaropgave of je aangifte inkomstenbelasting.',
      'Is je inkomen later veranderd (bijvoorbeeld na een gecorrigeerde aanslag)? Dan krijg je vanzelf een nieuwe definitieve berekening.',
      'Klopt er iets anders niet? Maak bezwaar binnen 6 weken na de datum op de brief. Twijfel je, bel dan eerst de BelastingTelefoon: 0800 0543.',
    ],
    termijn: 'bezwaar',
    termijnLabel: 'Bezwaar maken kan tot en met',
    links: [['/toetsingsinkomen/', 'Klopt je toetsingsinkomen?'], ['/toeslag-terugbetalen/', 'Volgende keer niet terugbetalen']],
  },
  {
    id: 'terugbetalen',
    naam: 'Brief dat je moet terugbetalen',
    herken: 'Er staat een bedrag dat je moet betalen, een betaalkenmerk en een datum waarvoor je moet betalen.',
    stap: 2,
    betekenis: 'Je kreeg te veel toeslag. Je kunt in één keer betalen, of in delen in maximaal 24 maanden. Bij betalen in delen betaal je rente (4,3% sinds 1 januari 2026).',
    doen: [
      'In één keer: betaal met iDEAL via Overzicht betalen en ontvangen (inloggen met DigiD), of met de gegevens uit de brief.',
      'In delen: maak het eerste maandbedrag over vóór de datum in de brief. De regeling begint dan vanzelf; je hoeft niet te bellen. Sneller aflossen mag altijd.',
      'Lukt 24 maanden niet, omdat je dan te weinig overhoudt om van te leven? Vraag een persoonlijke betalingsregeling aan. Krijg je nog een andere toeslag, dan kun je ook vragen om het te verrekenen.',
    ],
    termijn: 'brief',
    termijnLabel: 'Betaal (het eerste deel) uiterlijk op',
    rekenhulp: true,
    links: [['#regeling', 'Reken je betalingsregeling uit'], ['/regelingen-laag-inkomen/', 'Hulp bij een laag inkomen']],
  },
  {
    id: 'verrekenen',
    naam: 'Brief over verrekenen',
    herken: 'Er staat dat een bedrag wordt ingehouden op toeslag die je nog krijgt, of op een belastingteruggave.',
    stap: 2,
    betekenis: 'Je moet nog iets terugbetalen. Dienst Toeslagen houdt dat in op geld dat je nog krijgt. Ze kijken of je genoeg overhoudt om van te leven.',
    doen: [
      'Controleer in Mijn toeslagen welk bedrag wordt ingehouden en hoe lang.',
      'Houd je te weinig over om van te leven? Bel de BelastingTelefoon: 0800 0543.',
    ],
    termijn: null,
    termijnTekst: 'Je hoeft niets te betalen: het wordt ingehouden.',
    links: [['/regelingen-laag-inkomen/', 'Regelingen bij een laag inkomen']],
  },
  {
    id: 'herinnering',
    naam: 'Betalingsherinnering',
    herken: 'Je hebt niet (op tijd) betaald. Er staat een nieuwe betaaldatum in.',
    stap: 2,
    betekenis: 'Je hebt nog 10 werkdagen om te betalen. Over de tijd dat je te laat bent, betaal je invorderingsrente.',
    doen: [
      'Heb je een betalingsregeling? Betaal het gemiste bedrag en het volgende bedrag op tijd.',
      'Geen betalingsregeling? Dan moet je in één keer betalen. Lukt dat niet, bel dan zo snel mogelijk voor een betalingsregeling: 0800 0543.',
      'Al betaald? Kijk in Overzicht betalen en ontvangen of de betaling er is.',
    ],
    termijn: 'brief',
    termijnLabel: 'Betaal uiterlijk op',
    links: [['#regeling', 'Reken je betalingsregeling uit']],
  },
  {
    id: 'aanmaning',
    naam: 'Aanmaning',
    herken: 'Na een herinnering. Er staan aanmaningskosten bij het bedrag.',
    stap: 2,
    betekenis: 'Je hebt nog 14 dagen om te betalen. Het bedrag is hoger geworden door aanmaningskosten en rente. Daarna volgt een dwangbevel, en dat kost nog veel meer.',
    doen: [
      'Betaal vóór de datum in de brief.',
      'Lukt het niet? Bel vandaag nog de BelastingTelefoon (0800 0543) en vraag om een betalingsregeling. Houd je BSN en de brief bij de hand.',
      'Heb je meer schulden of geldzorgen? Vraag gratis hulp bij je gemeente of bel Geldfit: 0800 8115.',
    ],
    termijn: 'brief',
    termijnLabel: 'Betaal uiterlijk op',
    spoed: true,
    links: [['/regelingen-laag-inkomen/', 'Hulp bij geldzorgen']],
  },
  {
    id: 'dwangbevel',
    naam: 'Dwangbevel',
    herken: 'Na een aanmaning. Er staan dwangbevelkosten in.',
    stap: 2,
    betekenis: 'Je hebt nog 2 dagen om te betalen. Betaal je niet, dan mag de Belastingdienst het geld van je rekening halen of beslag leggen op je inkomen of spullen. De kosten lopen snel op.',
    doen: [
      'Bel vandaag de BelastingTelefoon: 0800 0543. Samen zoeken ze naar een oplossing.',
      'Vraag ook hulp bij je gemeente (schuldhulp is gratis) of bij Geldfit: 0800 8115.',
    ],
    termijn: 'brief',
    termijnLabel: 'Betaal uiterlijk op',
    spoed: true,
    links: [['/regelingen-laag-inkomen/', 'Hulp bij geldzorgen']],
  },
  {
    id: 'informatie',
    naam: 'Brief: we hebben informatie nodig',
    herken: 'Dienst Toeslagen vraagt om gegevens, bijvoorbeeld een jaaropgave van de kinderopvang of een huurcontract.',
    stap: 1,
    betekenis: 'Er is iets onduidelijk. Met jouw gegevens kan Dienst Toeslagen je toeslag goed berekenen.',
    doen: [
      'Stuur de gevraagde gegevens vóór de datum in de brief. Bewaar een kopie of foto.',
      'Lukt het niet op tijd, of snap je niet wat ze willen? Bel de BelastingTelefoon: 0800 0543.',
    ],
    termijn: 'brief',
    termijnLabel: 'Stuur de gegevens uiterlijk op',
    links: [],
  },
];

// De datum die telt: 6 weken na de brief (bezwaar) of de datum uit de brief
export function termijnVan(brief, datum) {
  if (!brief?.termijn || !isDatum(datum)) return null;
  return brief.termijn === 'bezwaar' ? plusDagen(datum, BEZWAAR_DAGEN) : datum;
}
