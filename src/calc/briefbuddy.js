// BriefBuddy, stap 2: van elke afzender naar een antwoord. Voor Dienst Toeslagen staan de
// brieven in brieven.js (eigen eisen en formulieren); hier staan alle andere afzenders.
// Regels volgens Rijksoverheid.nl (bezwaar, te laat beslissen) en de ACM (rekeningen,
// incasso, energie en warmte), gecontroleerd 24 december 2026. Niets wordt verstuurd.
import { plusDagen, BEZWAAR_DAGEN } from './terugbetalen.js';
import { datumTekst, dagenTot } from './buddy.js';

const RO = 'https://www.rijksoverheid.nl/themas';
const VA = `${RO}/overheid-en-democratie/bezwaar-en-beroep/vraag-en-antwoord`;
const ACM = 'https://consument.acm.nl';
export const BRON = {
  bezwaar: [`${VA}/bezwaar-en-beroep/bezwaar-tegen-beslissing-overheid`, 'Rijksoverheid: bezwaar maken'],
  gemeente: [`${VA}/gemeenten/kan-ik-bezwaar-maken-tegen-de-gemeentelijke-belastingaanslag`, 'Rijksoverheid: bezwaar tegen gemeentelijke belastingen'],
  traag: [`${VA}/bezwaar-en-beroep/beslissing-aanvraag-bezwaar-te-laat`, 'Rijksoverheid: de overheid beslist te laat'],
  belasting: [`${RO}/belastingen-uitkeringen-en-toeslagen/belasting-betalen`, 'Rijksoverheid: belasting betalen'],
  cjib: ['https://www.rijksoverheid.nl/service/contact/contactgids/c/centraal-justitieel-incasso-bureau-cjib', 'Contact met het CJIB'],
  rekening: [`${ACM}/rekeningen-en-incassoprocedures/niet-eens-met-de-rekening-wat-nu`, 'ACM: niet eens met de rekening'],
  energie: [`${ACM}/elektriciteit-en-gas/ik-heb-een-probleem/kan-energierekening-niet-betalen`, 'ACM: energierekening niet betalen'],
  warmte: [`${ACM}/stadsverwarming-en-blokverwarming/problemen-bij-de-betaling-van-de-warmterekening`, 'ACM: warmterekening niet betalen'],
  schulden: [`${RO}/recht-veiligheid-en-defensie/schulden/schulden-aanpakken`, 'Rijksoverheid: schulden aanpakken'],
};

// Aan wie schrijf je? Zelfde codes als de afzenders in brieflezer.js, plus twee algemene.
export const ONTVANGERS = [
  { id: 'toeslagen', naam: 'Dienst Toeslagen', groep: 'Overheid' },
  { id: 'belastingdienst', naam: 'Belastingdienst', groep: 'Overheid', kenmerk: 'Aanslagnummer' },
  { id: 'gemeente', naam: 'Gemeente of waterschap', groep: 'Overheid', kenmerk: 'Aanslagnummer of kenmerk', vraagNaam: 'Naam van je gemeente of waterschap' },
  { id: 'cjib', naam: 'CJIB (boete)', groep: 'Overheid', kenmerk: 'CJIB-nummer', aan: 'Centraal Justitieel Incassobureau (CJIB)' },
  { id: 'cak', naam: 'CAK', groep: 'Overheid', aan: 'CAK' },
  { id: 'svb', naam: 'SVB (AOW, kinderbijslag)', groep: 'Overheid', aan: 'Sociale Verzekeringsbank (SVB)' },
  { id: 'uwv', naam: 'UWV', groep: 'Overheid', aan: 'UWV' },
  { id: 'duo', naam: 'DUO', groep: 'Overheid', aan: 'Dienst Uitvoering Onderwijs (DUO)' },
  { id: 'overheid', naam: 'Andere overheid', groep: 'Overheid', vraagNaam: 'Naam van de organisatie' },
  { id: 'energie', naam: 'Energieleverancier', groep: 'Bedrijven', kenmerk: 'Klantnummer', vraagNaam: 'Naam van je energieleverancier' },
  { id: 'warmte', naam: 'Warmtebedrijf (stadsverwarming)', groep: 'Bedrijven', kenmerk: 'Klantnummer', vraagNaam: 'Naam van je warmtebedrijf' },
  { id: 'zorgverzekeraar', naam: 'Zorgverzekeraar', groep: 'Bedrijven', kenmerk: 'Relatienummer of kenmerk', vraagNaam: 'Naam van je zorgverzekeraar' },
  { id: 'incasso', naam: 'Incassobureau of deurwaarder', groep: 'Bedrijven', kenmerk: 'Dossiernummer', vraagNaam: 'Naam van het incassobureau' },
  { id: 'pensioen', naam: 'Pensioenfonds', groep: 'Bedrijven', vraagNaam: 'Naam van je pensioenfonds' },
  { id: 'bedrijf', naam: 'Ander bedrijf', groep: 'Bedrijven', vraagNaam: 'Naam van het bedrijf' },
];
const OP_ID = Object.fromEntries(ONTVANGERS.map((o) => [o.id, o]));
export const ontvanger = (id) => OP_ID[id] || null;
export const isOverheid = (id) => OP_ID[id]?.groep === 'Overheid';

// Wat iemand kan willen, per ontvanger: [code, titel, uitleg]
export function wensen(van) {
  if (van === 'toeslagen') {
    return [
      ['klopt', 'Het bedrag of de berekening klopt niet', 'Bezwaar maken, of een beslissing laten herzien'],
      ['betalen', 'Ik kan het niet in één keer terugbetalen', 'Betalingsregeling of persoonlijke regeling'],
      ['tijd', 'Ik heb meer tijd nodig', 'Om te betalen, gegevens te sturen of bezwaar te maken'],
      ['traag', 'Ik wacht te lang op een beslissing', 'Dienst Toeslagen in gebreke stellen'],
      ['wijziging', 'Mijn situatie is veranderd', 'Inkomen, huur, opvang of gezin'],
    ];
  }
  const klopt = van === 'cjib' ? ['klopt', 'Ik ben het niet eens met de verkeersboete', 'Beroep instellen, binnen 6 weken']
    : isOverheid(van) ? ['klopt', 'Ik ben het niet eens met de beslissing', 'Bezwaar maken, binnen 6 weken']
      : van === 'pensioen' ? ['klopt', 'Er klopt iets niet', 'Vraag om uitleg of een correctie']
        : ['klopt', 'De rekening klopt niet of is onduidelijk', 'Laat schriftelijk weten waarom je niet betaalt'];
  const situatie = ['situatie', 'Ik wil mijn situatie uitleggen', 'Vertel wat er speelt en vraag wat je moet doen'];
  if (van === 'pensioen') return [klopt, situatie];
  return [
    klopt,
    ['betalen', 'Ik kan het niet in één keer betalen', 'Vraag een betalingsregeling'],
    ['tijd', 'Ik heb meer tijd nodig', isOverheid(van) && van !== 'cjib' ? 'Voorlopig bezwaar: je redenen stuur je later' : 'Vraag om uitstel'],
    situatie,
    ['schuldhulp', 'Ik heb schuldhulp aangevraagd', 'Vraag om uitstel zolang je aanvraag loopt'],
    ...(isOverheid(van) && van !== 'cjib' ? [['traag', 'Ik wacht te lang op een beslissing', 'De overheid in gebreke stellen']] : []),
  ];
}

const AFSLUITEN = { energie: 'stroom en gas', warmte: 'warmte' };

/**
 * De route bij een keuze (niet voor Dienst Toeslagen): een brief, of uitleg als het
 * via een andere weg moet. { brief, titel, doel, bron } of { geen, kop, tekst, bron }
 */
export function routeVoor(van, wat) {
  if (!OP_ID[van] || van === 'toeslagen' || !wensen(van).some(([w]) => w === wat)) return null;
  if (wat === 'traag') {
    return { geen: true, kop: 'Gebruik het formulier van de Rijksoverheid', tekst: 'Beslist de overheid te laat op je aanvraag of bezwaar? Dan stel je de organisatie in gebreke met het formulier ingebrekestelling van de Rijksoverheid. Ze krijgen dan nog 2 weken. Daarna heb je vaak recht op een dwangsom. De meeste bezwaren moeten binnen 6 weken zijn beslist, of binnen 12 weken met een adviescommissie. Verlengen met 6 weken mag.', bron: BRON.traag };
  }
  if (wat === 'betalen' && van === 'belastingdienst') {
    return { geen: true, kop: 'Vraag de betalingsregeling aan bij de Belastingdienst', tekst: 'Voor belasting vraag je uitstel of een betalingsregeling aan bij de Belastingdienst zelf, vóór de uiterste betaaldatum. Een eigen brief is niet nodig.', bron: BRON.belasting };
  }
  if (wat === 'betalen' && van === 'cjib') {
    return { geen: true, kop: 'Regel betalen in delen bij het CJIB', tekst: 'Of je een boete in delen mag betalen, regel je rechtstreeks met het CJIB. Doe dat vóór de datum in de brief, want te laat betalen maakt de boete hoger. Een eigen brief is niet nodig.', bron: BRON.cjib };
  }
  if (wat === 'tijd' && van === 'cjib') {
    return { geen: true, kop: 'Regel het met het CJIB, vóór de datum in de brief', tekst: 'Meer tijd om te betalen vraag je rechtstreeks aan het CJIB. Doe dat vóór de datum in de brief, want te laat betalen maakt de boete hoger. Ben je het niet eens met de boete? Dan loopt de termijn van 6 weken voor beroep gewoon door.', bron: BRON.cjib };
  }
  const bron = wat === 'tijd' && isOverheid(van) ? BRON.bezwaar : wat === 'schuldhulp' ? (AFSLUITEN[van] ? BRON[van] : BRON.schulden)
    : isOverheid(van) ? (wat === 'betalen' ? BRON.schulden : wat === 'situatie' ? BRON.bezwaar : van === 'gemeente' ? BRON.gemeente : van === 'cjib' ? BRON.cjib : BRON.bezwaar)
      : BRON[van] || BRON.rekening;
  const titel = wat === 'tijd' ? (isOverheid(van) ? 'Voorlopig bezwaar' : 'Verzoek om uitstel') : wat === 'situatie' ? 'Uitleg over je situatie'
    : wat === 'betalen' ? 'Verzoek om een betalingsregeling' : wat === 'schuldhulp' ? 'Melding: schuldhulp aangevraagd'
    : van === 'cjib' ? 'Beroep tegen een verkeersboete' : isOverheid(van) ? 'Bezwaar tegen een beslissing' : van === 'pensioen' ? 'Vraag om uitleg of correctie' : 'Ik ben het niet eens met de rekening';
  // 'doel' stuurt het AI-model: waar gaat de alinea over
  const doel = wat === 'klopt' ? (isOverheid(van) ? 'bezwaar' : 'betwist') : wat === 'tijd' || wat === 'situatie' ? wat : 'betalen';
  return { brief: true, titel, doel, termijn: (wat === 'klopt' || wat === 'tijd') && isOverheid(van), bron };
}

const isDatum = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const kort = (s, max = 120) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export function bedragTekst(s) {
  const t = String(s ?? '').replace(/[€\s]/g, '');
  const n = Number(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.'));
  if (!t || !Number.isFinite(n) || n <= 0) return '';
  return `€ ${n.toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}
/** Eigen verhaal als nette zin(nen): spaties, hoofdletter en een punt. Aan de woorden zelf verandert niets. */
export function alsZin(s) {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const z = t.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  return /[.!?]$/.test(z) ? z : `${z}.`;
}

/** Tot wanneer kan het? Alleen bij bezwaar en beroep: 6 weken na de datum van de brief. */
export function termijnVoor(route, briefdatum, nu = new Date()) {
  if (!route?.termijn || !isDatum(briefdatum)) return {};
  const uiterlijk = plusDagen(briefdatum, BEZWAAR_DAGEN);
  const dagenOver = dagenTot(uiterlijk, nu);
  return { uiterlijk, dagenOver, verlopen: dagenOver < 0 };
}

/** De brief als platte tekst, voor elke ontvanger behalve Dienst Toeslagen. */
export function maakAntwoord(van, wat, g = {}, nu = new Date()) {
  const route = routeVoor(van, wat);
  if (!route?.brief) throw new Error(`geen brief voor ${van}/${wat}`);
  const o = OP_ID[van];
  const overheid = isOverheid(van);
  const label = / of /.test(o.kenmerk || '') ? 'Kenmerk' : o.kenmerk || 'Kenmerk';
  const kenmerk = kort(g.nummer, 60) || `[${label.toLowerCase().replace('cjib', 'CJIB')}, staat op de brief]`;
  const datum = isDatum(g.briefdatum) ? datumTekst(g.briefdatum) : '[datum van de brief]';
  const bedrag = bedragTekst(g.bedrag);
  const maand = bedragTekst(g.perMaand);
  const verhaal = alsZin(g.toelichting);
  const levering = AFSLUITEN[van];
  const aan = kort(g.organisatie) || o.aan || (van === 'belastingdienst' ? 'Belastingdienst' : `[${(o.vraagNaam || 'naam van de organisatie').toLowerCase()}]`);
  const naam = kort(g.naam, 80) || '[je naam]';

  let betreft; let romp;
  if (wat === 'klopt' && overheid) {
    const beroep = van === 'cjib';
    betreft = beroep ? 'beroep tegen een verkeersboete' : 'bezwaar tegen uw beslissing';
    romp = [
      beroep ? `Hierbij stel ik beroep in tegen de beschikking van ${datum}.` : `Hierbij maak ik bezwaar tegen uw beslissing van ${datum}.`,
      `Ik ben het niet eens met deze beslissing. ${verhaal || '[Leg in je eigen woorden uit waarom.]'}`,
      beroep ? 'Ik verzoek u de beschikking opnieuw te beoordelen en de boete te laten vervallen.' : 'Ik verzoek u uw beslissing opnieuw te beoordelen en aan te passen.',
      'Een kopie van uw brief stuur ik mee.',
    ];
  } else if (wat === 'klopt') {
    betreft = van === 'pensioen' ? 'vraag over mijn pensioen' : 'ik ben het niet eens met uw rekening';
    romp = [
      `Ik ben het niet eens met uw brief van ${datum}${bedrag ? `, waarin u ${bedrag} vraagt` : ''}. ${verhaal || '[Leg in je eigen woorden uit wat er niet klopt.]'}`,
      ...(levering ? ['Wilt u mij een duidelijke berekening sturen, met de meterstanden, de tarieven en de vaste kosten?'] : []),
      ...(van === 'warmte' ? ['Wilt u daarbij ook laten zien dat uw tarieven niet hoger zijn dan de maximumtarieven van de Autoriteit Consument en Markt (ACM)?'] : []),
      ...(van === 'incasso' ? ['Wilt u mij schriftelijk laten weten namens wie u dit bedrag vraagt, waarop het is gebaseerd en hoe het is opgebouwd, met de incassokosten apart?'] : []),
      ...(['zorgverzekeraar', 'pensioen', 'bedrijf'].includes(van) ? ['Wilt u dit opnieuw bekijken en mij schriftelijk uitleggen hoe u hieraan komt?'] : []),
      ...(van === 'pensioen' ? [] : [levering ? `Zolang u mijn klacht behandelt, vraag ik u om geen extra kosten te rekenen en mijn ${levering} niet af te sluiten.` : 'Zolang ik geen duidelijk antwoord heb, betaal ik het deel waar ik het niet mee eens ben nog niet. Wilt u in die tijd geen extra kosten rekenen?']),
    ];
  } else if (wat === 'tijd' && overheid) {
    betreft = 'voorlopig bezwaar tegen uw beslissing';
    romp = [
      `Hierbij maak ik bezwaar tegen uw beslissing van ${datum}. Dit is een voorlopig bezwaar.`,
      `Ik ben het niet eens met deze beslissing, maar ik heb meer tijd nodig om mijn redenen op te schrijven en mijn bewijs te verzamelen.${verhaal ? ` ${verhaal}` : ''}`,
      'Wilt u mij laten weten vóór welke datum ik mijn redenen kan aanvullen?',
      'Een kopie van uw brief stuur ik mee.',
    ];
  } else if (wat === 'tijd') {
    const tot = isDatum(g.uitstelTot) ? datumTekst(g.uitstelTot) : '[datum die voor jou haalbaar is]';
    betreft = 'verzoek om uitstel';
    romp = [
      `Ik heb uw brief van ${datum} ontvangen${bedrag ? `, waarin u ${bedrag} vraagt` : ''}. Het lukt mij niet om op tijd te betalen of te reageren.`,
      ...(verhaal ? [verhaal] : []),
      `Ik vraag u om uitstel tot ${tot}.`,
      'Wilt u mij schriftelijk laten weten of dat kan, en tot die tijd geen extra kosten rekenen?',
    ];
  } else if (wat === 'situatie') {
    betreft = 'uitleg over mijn situatie';
    romp = [
      `Ik heb uw brief van ${datum} ontvangen. Voordat u verdergaat, wil ik u mijn situatie uitleggen.`,
      verhaal || '[Leg in je eigen woorden uit wat er speelt.]',
      'Wilt u hier rekening mee houden en mij schriftelijk laten weten wat ik nu moet doen?',
      'Heeft u meer informatie nodig? Neem dan contact met mij op.',
    ];
  } else if (wat === 'betalen') {
    betreft = 'verzoek om een betalingsregeling';
    romp = [
      `Ik kan het bedrag${bedrag ? ` van ${bedrag}` : ''} uit uw brief van ${datum} niet in één keer betalen. Ik wil het wel betalen en vraag u daarom om een betalingsregeling.`,
      ...(verhaal ? [verhaal] : []),
      maand ? `Ik kan ${maand} per maand betalen${levering ? ', naast mijn gewone maandbedrag' : ''}.` : 'Ik bespreek graag met u welk bedrag per maand voor mij haalbaar is.',
      'Wilt u mij schriftelijk laten weten of u akkoord bent, en tot die tijd geen extra kosten rekenen?',
      ...(levering ? [`Omdat ik met u in overleg ben over een betalingsregeling, ga ik ervan uit dat u mijn ${levering} niet afsluit.`] : []),
    ];
  } else {
    betreft = 'ik heb schuldhulp aangevraagd';
    romp = [
      `Ik kan het bedrag${bedrag ? ` van ${bedrag}` : ''} uit uw brief van ${datum} nu niet betalen. Ik heb mij aangemeld voor schuldhulpverlening bij mijn gemeente. Het bewijs van die aanmelding stuur ik mee.`,
      ...(verhaal ? [verhaal] : []),
      levering ? `Wilt u mijn ${levering} niet afsluiten zolang mijn aanvraag loopt, en mij dit schriftelijk bevestigen?` : 'Wilt u mij uitstel van betaling geven zolang mijn aanvraag loopt, en mij dit schriftelijk bevestigen?',
      'Heeft u meer informatie nodig? Neem dan contact met mij op.',
    ];
  }

  const tekst = [
    naam, kort(g.adres) || '[straat en huisnummer]', kort(g.postcode) || '[postcode en woonplaats]', `Telefoon: ${kort(g.telefoon, 30) || '[telefoonnummer]'}`, '',
    `Aan: ${van === 'cjib' && wat === 'klopt' ? 'de officier van justitie, via het adres op de beschikking' : aan}`, '',
    `${kort(g.plaats, 60) || '[plaats]'}, ${datumTekst(`${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`)}`, '',
    `Betreft: ${betreft}`, `${label}: ${kenmerk}`, '',
    'Geachte heer, mevrouw,', '',
    ...romp.flatMap((r) => [r, '']),
    'Met vriendelijke groet,', '', '', ...((wat === 'klopt' || wat === 'tijd') && overheid ? ['[handtekening]'] : []), naam,
  ].join('\n');

  const checklist = wat === 'tijd' && overheid ? [
    'Verstuur dit voorlopige bezwaar binnen de 6 weken. Meer tijd krijg je alleen voor je redenen, niet voor het bezwaar zelf.',
    'Meestal krijg je een brief met een datum waarvóór je je redenen moet opsturen. Zet die in je agenda: ben je te laat, dan telt je bezwaar meestal niet mee.',
    'Zet je handtekening onder de brief en stuur een kopie van de beslissing mee.',
    'Op de brief staat waar je je bezwaar naartoe stuurt. Stuur aangetekend, dan kun je bewijzen dat je op tijd was.',
    'Moet je ook betalen? Dan loopt die datum gewoon door. Vraag de afzender om uitstel van betaling.',
  ] : wat === 'situatie' && overheid ? [
    'Dit is geen bezwaar. Ben je het niet eens met een beslissing? Kies dan ‘Ik ben het niet eens met de beslissing’; de termijn van 6 weken loopt door.',
    'Staat er een datum in de brief? Reageer vóór die datum, ook als je nog geen antwoord hebt op deze uitleg.',
    'Stuur de brief naar het adres op de brief die je kreeg, en bewaar een kopie.',
  ] : wat === 'klopt' && overheid ? [
    'Zet je handtekening onder de brief. Zonder handtekening is je bezwaar niet compleet.',
    `Op de brief staat waar je je ${van === 'cjib' ? 'beroep' : 'bezwaar'} naartoe stuurt en of het ook online kan. Neem dat adres over.`,
    'Stuur een kopie mee van de brief en van je bewijs. Bewaar zelf ook een kopie.',
    'Stuur aangetekend, dan kun je bewijzen dat je op tijd was.',
  ] : [
    'Stuur de brief per e-mail of post naar het adres op de rekening. Bewaar een kopie: zo kun je bewijzen dat je op tijd reageerde.',
    ...(wat === 'tijd' ? ['Verstuur je verzoek vóór de uiterste datum in de brief. Het bedrijf hoeft geen uitstel te geven: betaal of reageer op tijd zolang je geen ‘ja’ op papier hebt.'] : []),
    ...(wat === 'situatie' ? ['Staat er een uiterste datum in de brief? Die blijft gelden. Kun je niet betalen, vraag dan ook een betalingsregeling.'] : []),
    ...(wat === 'schuldhulp' ? ['Stuur het bewijs van je aanmelding bij schuldhulp mee.'] : []),
    ...(wat === 'betalen' ? ['Klopt de rekening niet? Kies dan ‘De rekening klopt niet’. Met deze brief zeg je dat je het bedrag wilt betalen.'] : []),
    ...(wat === 'betalen' && van === 'gemeente' ? ['Heb je een laag inkomen en weinig spaargeld? Vraag dan eerst kwijtschelding aan bij je gemeente of waterschap.'] : []),
    ...(wat === 'klopt' && van !== 'pensioen' ? ['Betaal het deel waar je het wél mee eens bent op tijd.'] : []),
    ...(van === 'incasso' ? ['Krijg je een dagvaarding? Reageer altijd en bel Het Juridisch Loket of je gemeente voor gratis hulp.'] : []),
  ];
  return { titel: route.titel, tekst, checklist, bron: route.bron };
}

// ── Van brief lezen naar antwoord maken ──
/** Waarmee iemand begint, in gewone taal: [code, tekst]. 'begrijpen' is alleen uitleg. */
export const DOELEN = [
  ['begrijpen', 'Ik snap de brief niet'],
  ['klopt', 'Ik ben het er niet mee eens'],
  ['betalen', 'Ik kan het niet betalen'],
  ['tijd', 'Ik heb meer tijd nodig'],
  ['situatie', 'Ik wil mijn situatie uitleggen'],
];
const STAP_TEKST = {
  klopt: 'Maak je brief: ik ben het er niet mee eens', betalen: 'Regel het betalen', tijd: 'Vraag om meer tijd', situatie: 'Leg je situatie uit',
};
const EERSTE_BRIEF = 'De 6 weken tellen vanaf de datum van de beslissing zelf, niet vanaf een herinnering of aanmaning. Pak die eerste brief erbij.';
// Brieven waarbij een eigen brief niet de goede weg is: [soort, doel] → uitleg
const ANDERS = {
  'toeslagen-informatie/klopt': 'Dienst Toeslagen heeft nog niets beslist en vraagt eerst om gegevens. Stuur die vóór de datum in de brief op.',
  'ib-voorlopig/klopt': 'Een voorlopige aanslag pas je aan in Mijn Belastingdienst. Een brief is niet nodig.',
  'ib-aangifte/klopt': 'In deze brief staat nog geen beslissing. De Belastingdienst vraagt je om aangifte te doen.',
  'ib-aangifte/betalen': 'In deze brief gaat het om je aangifte, nog niet om betalen.',
  'ib-aangifte/tijd': 'Vraag vóór de datum in de brief uitstel aan bij de Belastingdienst.',
};
/**
 * De volgende stap bij wat iemand wil: { url, tekst, uitleg, zonderDatum }, of null bij
 * 'begrijpen'. zonderDatum: de datum van deze brief telt niet voor de 6 weken, dus niet overnemen.
 */
export function stapVoor(doel, { van = '', soort = null } = {}) {
  if (!STAP_TEKST[doel]) return null;
  if (!OP_ID[van]) return { url: `/brief-maken/?van=kies&wat=${doel}`, tekst: STAP_TEKST[doel], uitleg: '' };
  const anders = soort && ANDERS[`${soort.id}/${doel}`];
  if (anders) return { url: '', tekst: '', uitleg: anders };
  const naar = (wat, tekst, rest = {}) => ({ url: `/brief-maken/?van=${van}&wat=${wat}`, tekst, uitleg: '', ...rest });
  if (van === 'toeslagen') {
    const besluit = /^toeslagen-(definitief|terugbetalen|voorschot)$/.test(soort?.id || '');
    if (doel === 'situatie') return naar('wijziging', 'Geef je nieuwe situatie door');
    return naar(doel, STAP_TEKST[doel], doel === 'klopt' && !besluit ? { uitleg: EERSTE_BRIEF, zonderDatum: true } : {});
  }
  const kan = wensen(van).map(([w]) => w);
  if (!kan.includes(doel)) return naar('situatie', STAP_TEKST.situatie);
  if (!isOverheid(van)) return naar(doel, STAP_TEKST[doel]);
  const besluit = soort?.termijn === 'bezwaar';
  if (doel === 'tijd') {
    if ((soort && !besluit) || van === 'cjib') return naar('betalen', STAP_TEKST.betalen, { uitleg: 'Bij deze brief gaat het om betalen. Regel dat vóór de datum in de brief.' });
    return naar('tijd', 'Maak een voorlopig bezwaar', { uitleg: `Zo ben je op tijd en stuur je je redenen later. ${besluit ? 'Gaat het je om betalen? Vraag dan een betalingsregeling of uitstel van betaling.' : EERSTE_BRIEF}`, zonderDatum: !besluit });
  }
  return naar(doel, STAP_TEKST[doel], doel === 'klopt' && !besluit ? { uitleg: EERSTE_BRIEF, zonderDatum: true } : {});
}

const GEEN_BETALEN = ['ib-aangifte'];
/** De antwoorden die bij een herkende brief horen: [[url, tekst], …], hoogstens twee. */
export function antwoordenBij(afzender, soort) {
  if (!afzender || !soort || afzender === 'toeslagen' || GEEN_BETALEN.includes(soort.id)) return [];
  const uit = [];
  const naar = (wat, tekst) => { if (routeVoor(afzender, wat)?.brief) uit.push([`/brief-maken/?van=${afzender}&wat=${wat}`, tekst]); };
  if (isOverheid(afzender)) {
    if (soort.termijn === 'bezwaar') naar('klopt', afzender === 'cjib' ? 'Niet mee eens? Maak je beroepschrift' : 'Niet mee eens? Maak je bezwaarbrief');
    if (soort.betaaltermijn || /achterstand|aflossen|bijdrage|wanbetaler/.test(soort.id)) naar('betalen', 'Kun je niet betalen? Vraag een betalingsregeling');
  } else if (soort.termijn === 'betalen') {
    naar('betalen', 'Kun je niet betalen? Vraag een betalingsregeling');
    naar('klopt', 'Klopt de rekening niet? Maak je brief');
  }
  return uit.slice(0, 2);
}
