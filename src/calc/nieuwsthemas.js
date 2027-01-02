// Van nieuwsbericht naar "geldt dit voor mij?". Elk thema heeft gecontroleerde
// tekst (wat speelt er, wat moet je doen), een check op de site en een officiële
// bron. De titels van het nieuws kiezen alleen WELK thema bovenaan komt; er
// wordt nooit automatisch een regel of bedrag uit een nieuwsbericht overgenomen.
//
// Het gewicht (0-100) is een optelsom:
//   bereik  1 = minder dan 200.000 huishoudens · 2 = tot 1 miljoen · 3 = meer
//   geld    1 = tot € 150 per jaar · 2 = tot € 750 · 3 = meer
//   haast   een datum binnen 60 dagen telt extra mee; 'dringend' ook, zonder datum
//   nieuws  aantal berichten in de laatste 14 dagen
// Gelijk? Dan gaat het grootste officiële aantal (mensen, × 1.000) voor.
// Berichten waar geen thema bij past, gaan naar de behoeftescanner (gaten()).

// Toeslag vraag je aan tot en met 31 december van het jaar erna: dit thema schuift elk jaar vanzelf op
const DIT_JAAR = new Date().getFullYear();

export const THEMAS = [
  {
    // Vooraan: "storing treft toeslagen en leefgeld" gaat over geld van de gemeente, niet over de bedragen van 2027
    id: 'bankstoring', bereik: 2, geld: 3, van: '2026-12-28', tot: '2027-01-15', dringend: true,
    woorden: /\bbng\b|bankstoring|(?=.*(storing|betaalprobleem|betaalproblemen))(?=.*(bank|gemeente|uitkering|bijstand|leefgeld))/i,
    kop: 'Storing bij de BNG Bank: sommige gemeenten betalen later', wie: 'Je krijgt bijstand, leefgeld of ander geld van je gemeente',
    wat: 'Door een storing bij de BNG Bank kunnen sommige gemeenten nu niet op tijd betalen. Zorgtoeslag en huurtoeslag krijg je niet van je gemeente, maar van Dienst Toeslagen.',
    doen: ['Kijk op de website van je gemeente wanneer je geld komt, of bel.', 'Geen geld voor eten of medicijnen? Bel je gemeente meteen en zeg dat het dringend is.', 'Kun je een rekening niet op tijd betalen? Vraag nu al om uitstel.'],
    check: ['/uitbetaaldatum-toeslagen/#gemeente-later', 'Wat kan ik nu doen?'], bron: ['Gemeente Súdwest-Fryslân: mogelijke vertraging door storing BNG Bank', 'https://sudwestfryslan.nl/publicatie/mogelijke-vertraging-betaling-uitkeringen-door-storing-bng-bank/'],
  },
  {
    // Staat vooraan: "zorgtoeslag mislopen" gaat over aanvragen, niet over pensioen of huur
    id: 'mislopen', bereik: 2, geld: 3, van: `${DIT_JAAR}-12-01`, tot: `${DIT_JAAR}-12-31`, datum: [`${DIT_JAAR}-12-31`],
    woorden: /(?=.*toeslag)(?=.*(misl(oop|open)|misgelopen|\bloo?p(t|en)?\b.*\bmis\b|laa?t(en)?\b.*\bliggen|niet[- ]gebruik|geen \w*toeslag\w* (gehad|gekregen|ontvangen|aangevraagd)|nog aanvragen|terugwerkende kracht|\balsnog\b(?!.*(terug|compens))|automatisch\w*\s+(uitbeta|uitgekeer|toegeken|toeken)))/i,
    kop: `Toeslag over ${DIT_JAAR - 1} kun je nog aanvragen tot en met 31 december`, wie: `Je had in ${DIT_JAAR - 1} recht op toeslag, maar kreeg hem niet`,
    wat: `Zorgtoeslag en huurtoeslag krijg je niet automatisch, die vraag je zelf aan. Had je er in ${DIT_JAAR - 1} recht op, dan krijg je na je aanvraag alsnog het geld van dat jaar.`,
    doen: [`Maak de proefberekening van Dienst Toeslagen voor ${DIT_JAAR - 1}.`, 'Recht op toeslag? Vraag hem uiterlijk 31 december aan in Mijn toeslagen.', 'Doe ook de check voor 2027.'],
    check: ['/toeslagen-aanvragen/#terug', 'Zo vraag je het aan'], bron: ['Dienst Toeslagen: tot wanneer kan ik een toeslag aanvragen?', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/tot-wanneer-kan-ik-toeslag-aanvragen'],
  },
  {
    id: 'pensioen-omhoog', mensen: 720, bereik: 2, geld: 3, van: '2026-12-01', tot: '2027-02-28', datum: ['2027-01-01'],
    woorden: /pensioen|gepensioneerd|\baow\b/i,
    kop: 'Je pensioen of AOW gaat omhoog', wie: 'Je krijgt pensioen én een toeslag',
    wat: 'Een hoger pensioen telt mee voor je toeslag. Loopt je toeslag nog op je oude inkomen, dan krijg je te veel en moet je later terugbetalen.',
    doen: ['Reken uit wat het hogere bedrag met je toeslag doet.', 'Pas je inkomen aan in Mijn toeslagen of de app Toeslagen.', 'Weet je het bedrag nog niet precies? Schat het iets hoger.'],
    check: ['/hoger-inkomen-toeslag/#aow', 'Geldt dit voor mij?'], bron: ['Belastingdienst: mijn toeslag klopt niet', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/mijn-toeslag-klopt-niet'],
  },
  {
    id: 'warmtenet', mensen: 700, bereik: 2, geld: 3, van: '2026-12-01', tot: '2027-03-31', datum: ['2027-01-01'],
    woorden: /warmtenet|stadsverwarming|stadswarmte|blokverwarming|warmtetarie|warmterekening|warmteprij/i,
    kop: 'Stadsverwarming mag in 2027 veel duurder worden', wie: 'Je woning zit op een warmtenet',
    wat: 'De hoogste prijs die een warmtebedrijf mag vragen stijgt in 2027 van € 40,97 naar € 59,31 per gigajoule. Je kunt niet overstappen, maar je hebt wel rechten als je de rekening niet kunt betalen.',
    doen: ['Bekijk wat jij hoogstens gaat betalen.', 'Lukt betalen niet? Vraag meteen een betalingsregeling. BriefBuddy zet je brief klaar.', 'Vraag vanaf 4 januari steun aan bij het Noodfonds Energie.'],
    check: ['/warmterekening-niet-betalen/', 'Wat betekent dit voor mij?'], bron: ['ACM: warmtetarieven', 'https://consument.acm.nl/stadsverwarming-en-blokverwarming/warmtetarieven'],
  },
  {
    id: 'noodfonds', mensen: 500, bereik: 2, geld: 3, van: '2026-12-15', tot: '2027-05-07', datum: ['2027-01-04', '2027-05-07'],
    woorden: /noodfonds|energiearmoede|energietoeslag|energierekening|energiekosten|energieprij/i,
    kop: 'Noodfonds Energie: aanvragen van 4 januari tot en met 7 mei', wie: 'Je hebt een laag of middeninkomen en een hoge energierekening',
    wat: 'Van 4 januari tot en met 7 mei 2027 kun je steun aanvragen: € 120 tot € 1.800. Ook als je student bent of stadsverwarming hebt.',
    doen: ['Doe de check met je inkomen en je maandbedrag.', 'Leg je energierekening en DigiD klaar.', 'Vraag het aan vóór 8 mei 2027.'],
    check: ['/noodfonds-energie/', 'Krijg ik steun?'], bron: ['Noodfonds Energie', 'https://www.noodfondsenergie.nl/hoe'],
  },
  {
    id: 'laadpaal', bereik: 2, geld: 2,
    woorden: /laadpaal|thuisladen|laden thuis|thuis laden|\bere\b|\beres\b|ere-|emissiereductie|slim laden/i,
    kop: 'Geld terug voor thuisladen', wie: 'Je laadt je elektrische auto met een eigen laadpaal',
    wat: 'Sinds 2026 kun je een vergoeding krijgen voor de stroom die je thuis in je auto laadt: gemiddeld ongeveer € 0,10 per kWh, min de kosten van de tussenpersoon.',
    doen: ['Reken uit wat het jou oplevert.', 'Controleer of je laadpaal een MID-meter heeft.', 'Vergelijk tussenpersonen: je zit er een heel kalenderjaar aan vast.'],
    check: ['/laadpaal-vergoeding/', 'Wat levert het mij op?'], bron: ['NEa: inboeken voor particulieren', 'https://www.emissieautoriteit.nl/documenten/2026/02/02/inboeken-elektriciteit-particulieren'],
  },
  {
    id: 'subsidie', bereik: 2, geld: 3, van: '2026-12-15', tot: '2027-02-15', datum: ['2026-12-31', '2027-01-05'],
    woorden: /isde|isolatie|isoler|warmtepomp|verduurzam|warmtefonds|energiehuis|energiecoach|woningsubsidie/i,
    kop: 'Subsidie voor isolatie en warmtepomp: nieuwe pot vanaf 5 januari', wie: 'Je hebt een koopwoning en wilt verduurzamen',
    wat: 'Het geld voor 2026 is op. Vanaf 5 januari 2027 kun je weer aanvragen. Voor de meeste warmtepompen en voor triple glas wordt het bedrag lager, voor HR++ glas hoger.',
    doen: ['Bekijk welke bedragen in 2027 gelden.', 'Zoek op je postcode of je gemeente ook subsidie geeft.', 'Bewaar je offerte, factuur en een foto van de klus.'],
    check: ['/energiesubsidie/', 'Waar heb ik recht op?'], bron: ['RVO: wat wijzigt er in 2027', 'https://www.rvo.nl/subsidies-financiering/isde/isde-wat-wijzigt-er-2027'],
  },
  {
    id: 'salderen', bereik: 3, geld: 2, van: '2026-11-01', tot: '2027-02-28', datum: ['2027-01-01'],
    woorden: /salder|zonnepane|terugleve|thuisbatterij/i,
    kop: 'Vanaf 1 januari 2027 niet meer salderen', wie: 'Je hebt zonnepanelen',
    wat: 'Stroom die je teruglevert, streep je niet meer weg tegen stroom die je gebruikt. Je krijgt er een vergoeding voor.',
    doen: ['Reken uit wat het jou per jaar kost.', 'Vergelijk de terugleververgoeding en de terugleverkosten in je contract.', 'Gebruik je stroom zo veel mogelijk zelf.'],
    check: ['/einde-salderen-thuisbatterij/', 'Wat kost het mij?'], bron: ['Rijksoverheid: energie thuis', 'https://www.rijksoverheid.nl/themas/klimaat-milieu-en-natuur/energie-thuis'],
  },
  {
    id: 'zorgpremie', bereik: 3, geld: 2, van: '2026-11-12', tot: '2026-12-31', datum: ['2026-12-31'],
    woorden: /zorgpremie|zorgverzeker|eigen risico|basisverzekering/i,
    kop: 'Zorgverzekering: overstappen kan tot en met 31 december', wie: 'Iedereen vanaf 18 jaar',
    wat: 'Je zorgtoeslag verandert niet als je naar een goedkopere verzekering gaat. Het verschil is dus helemaal voor jou.',
    doen: ['Vergelijk de premie voor dezelfde dekking.', 'Kies ook je eigen risico voor 2027.', 'Sluit uiterlijk 31 december af; je nieuwe verzekeraar zegt de oude op.'],
    check: ['/zorgverzekering-overstappen/', 'Zo stap ik over'], bron: ['Rijksoverheid: zorgverzekering', 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/zorgverzekering'],
  },
  {
    id: 'kinderopvang', bereik: 2, geld: 3,
    woorden: /kinderopvang|gastouder|\bbso\b/i,
    kop: 'Kinderopvang: het nieuwe plan geldt pas vanaf 2029', wie: 'Je kind gaat naar de opvang',
    wat: 'Er ligt een wetsvoorstel om de kinderopvangtoeslag vanaf 2029 te vervangen. Tot die tijd verandert er niets aan hoe je de toeslag aanvraagt.',
    doen: ['Bereken je kinderopvangtoeslag voor 2027.', 'Geef meer of minder opvanguren meteen door.'],
    check: ['/kinderopvangtoeslag-berekenen/', 'Bereken mijn toeslag'], bron: ['Rijksoverheid: plannen kinderopvang', 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/kinderopvang/plannen-kabinet-voor-nieuwe-financiering-kinderopvang'],
  },
  {
    id: 'terugbetalen', bereik: 2, geld: 3,
    woorden: /terugbetal|terugvorder|te veel toeslag|terug moeten|naheffing/i,
    kop: 'Toeslag terugbetalen? Dit zijn je rechten', wie: 'Je kreeg een brief dat je moet terugbetalen',
    wat: 'Je kunt in delen betalen, uitstel vragen of bezwaar maken binnen 6 weken na de datum op de brief.',
    doen: ['Laat je brief uitleggen.', 'Kies: in delen betalen of bezwaar maken.', 'Controleer meteen je voorschot voor dit jaar.'],
    check: ['/brief-uitleggen/', 'Laat je brief uitleggen'], bron: ['Belastingdienst: toeslag terugbetalen', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslag-terugbetalen/content/hoe-kan-ik-toeslag-terugbetalen'],
  },
  {
    id: 'gemeente', bereik: 3, geld: 2,
    woorden: /bijzondere bijstand|inkomenstoeslag|minimabeleid|\bminima\b|armoede|stadspas|kwijtscheld|voedselbank|bijstand/i,
    kop: 'Geld van je gemeente blijft vaak liggen', wie: 'Je hebt een laag inkomen',
    wat: 'Gemeenten hebben eigen regelingen, zoals bijzondere bijstand, een inkomenstoeslag en kwijtschelding. Die moet je meestal zelf aanvragen.',
    doen: ['Zoek op je postcode welke regels er in jouw gemeente zijn.', 'Stuur de kant-en-klare vraag naar je gemeente.'],
    check: ['/regelingen-gemeente/', 'Zoek op mijn postcode'], bron: ['Lokale wet- en regelgeving', 'https://lokaleregelgeving.overheid.nl/'],
  },
  {
    id: 'huur', bereik: 3, geld: 3,
    woorden: /huurtoeslag|huurverhog|huurprij|huurgrens|sociale huur|huren stijgen|huurder/i,
    kop: 'Je huur verandert: wat doet dat met je huurtoeslag?', wie: 'Je huurt een zelfstandige woning',
    wat: 'Bij een hogere huur krijg je vaak ook meer huurtoeslag, maar alleen als je de nieuwe huur doorgeeft.',
    doen: ['Bereken je huurtoeslag met de nieuwe huur.', 'Geef de nieuwe huur door in Mijn toeslagen.'],
    check: ['/huurtoeslag-berekenen/', 'Bereken mijn huurtoeslag'], bron: ['Belastingdienst: huurtoeslag', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/huurtoeslag'],
  },
  {
    id: 'loon', bereik: 3, geld: 2, van: '2026-12-15', tot: '2027-01-31', datum: ['2027-01-01'],
    woorden: /minimumloon|loonsverhog|cao-lo|salaris|lonen stijgen|uitkeringen stijgen|koopkracht/i,
    kop: 'Meer loon of uitkering vanaf januari?', wie: 'Je inkomen stijgt en je krijgt toeslag',
    wat: 'Een hoger inkomen betekent vaak minder toeslag. Geef het door, dan hoef je achteraf niets terug te betalen.',
    doen: ['Reken uit wat je per maand echt overhoudt.', 'Pas je inkomen aan in Mijn toeslagen.'],
    check: ['/hoger-inkomen-toeslag/', 'Geldt dit voor mij?'], bron: ['Belastingdienst: mijn toeslag klopt niet', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/mijn-toeslag-klopt-niet'],
  },
  {
    // Plan, nog geen wet: Kamerstuk 37 102. Wordt het wet of vervalt het, dan hier en op de pagina aanpassen
    id: 'zorgtoeslag-plan', mensen: 200, bereik: 2, geld: 3, van: '2026-12-17', tot: '2027-12-31',
    woorden: /(?=.*zorgtoeslag)(?=.*(verdwijn|afschaf|afgeschaft|schrap|vervalt|kwijt|vermogen|spaargeld|2028))/i,
    kop: 'Plan voor 2028: minder spaargeld toegestaan voor zorgtoeslag', wie: 'Je krijgt zorgtoeslag en je hebt spaargeld',
    wat: 'Het kabinet wil de grens voor spaargeld vanaf 2028 verlagen. Het is nog geen wet. In 2027 blijft je zorgtoeslag gewoon bestaan.',
    doen: ['Nu hoef je niets te doen.', 'Kijk of je spaargeld boven de nieuwe grens zou komen.'],
    check: ['/vermogensgrens-toeslagen/#plan-2028', 'Wat zou er veranderen?'], bron: ['Kamerstuk 37 102: wijziging van de Wet op de zorgtoeslag', 'https://zoek.officielebekendmakingen.nl/kst-1286368.html'],
  },
  {
    id: 'vermogen', bereik: 2, geld: 3, van: '2026-12-01', tot: '2027-01-01', datum: ['2027-01-01'],
    woorden: /vermogensgrens|spaargeld|\bbox ?3\b|vermogen/i,
    kop: 'Op 1 januari telt je spaargeld', wie: 'Je hebt spaargeld of beleggingen',
    wat: 'Heb je op 1 januari te veel vermogen, dan krijg je dat hele jaar geen toeslag.',
    doen: ['Check of je onder de grens blijft.'],
    check: ['/vermogensgrens-toeslagen/', 'Zit ik onder de grens?'], bron: ['Belastingdienst: toeslagen', 'https://www.belastingdienst.nl/toeslagen'],
  },
  // Toeslagenaffaire: eigen, officiële route. Nooit als "actie" bovenaan.
  { id: 'herstel', stil: true, bereik: 1, geld: 3, woorden: /toeslag(en)?-?affaire|toeslagenschandaal|toeslagen-?compensatie|gedupeerde ouder|gedupeerd.*toeslag|toeslag.*gedupeerd|hersteloperatie|toeslagenouder/i, kop: 'Toeslagenaffaire',
    check: ['/toeslag-terugbetalen/#affaire', 'Hulp voor gedupeerde ouders'] },
  {
    id: 'eerste-betaling', bereik: 3, geld: 2, van: '2026-12-18', tot: '2027-01-31',
    woorden: /(?=.*toeslag)(?=.*(eerste\s+(\w+\s+)?(toeslag|betaling)|toeslag\w*\s+(van|voor|in)\s+januari|komen?\s+(er\s+)?binnen|op\s+(je|de|uw)\s+rekening|(ander|lager|hoger)\s+bedrag|bedrag\w*\s+(kan|is|zijn)\s+anders))/i,
    kop: 'Je eerste toeslag voor 2027 is vaak een ander bedrag', wie: 'Je krijgt toeslag, en zag in december een ander bedrag dan je gewend bent',
    wat: 'Er gelden nieuwe bedragen, en Dienst Toeslagen schat je inkomen voor 2027. Klopt die schatting niet, dan krijg je te veel of te weinig.',
    doen: ['Kijk in Mijn toeslagen bij Meldingen met welk inkomen ze rekenen.', 'Vergelijk dat met je loonstrook of uitkering van januari.', 'Klopt het niet? Geef een betere schatting door, liever iets te hoog.'],
    check: ['/uitbetaaldatum-toeslagen/#ander-bedrag', 'Waarom is mijn bedrag anders?'], bron: ['Dienst Toeslagen: met welk inkomen berekenen we je toeslag?', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hoe-wordt-inkomen-toeslagen-nieuwe-jaar-geschat'],
  },
  {
    id: 'bedragen', bereik: 3, geld: 2, van: '2026-11-01', tot: '2027-02-28',
    woorden: /toeslag|kindgebonden|kinderbijslag/i,
    kop: 'De toeslagen van 2027 zijn bekend', wie: 'Je krijgt toeslag, of misschien heb je er recht op',
    wat: 'De bedragen en de inkomensgrenzen veranderen per 1 januari. Wie eerst net te veel verdiende, kan nu wel recht hebben.',
    doen: ['Doe de check met de bedragen van 2027.', 'Klopt je voorschot niet? Pas het meteen aan.'],
    check: ['/#check', 'Waar heb ik recht op?'], bron: ['Belastingdienst: toeslagen', 'https://www.belastingdienst.nl/toeslagen'],
  },
];

const DAG = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

/** Het eerste thema dat bij een bericht past (titel weegt; samenvatting als vangnet). */
export function themaVan(item) {
  const herstel = THEMAS.find((t) => t.id === 'herstel');
  if (herstel.woorden.test(item.titel)) return herstel;
  return THEMAS.find((t) => t.woorden.test(item.titel)) || THEMAS.find((t) => t.woorden.test(item.samenvatting || '')) || null;
}

/** Thema's met gewicht, zwaarste eerst. */
export function weegThemas(items = [], nu = new Date()) {
  const vandaag = iso(nu);
  const tellen = new Map();
  for (const i of items) {
    if (!i.datum || nu - new Date(i.datum) > 14 * DAG) continue;
    const t = themaVan(i);
    if (t) tellen.set(t.id, [...(tellen.get(t.id) || []), i]);
  }
  return THEMAS.filter((t) => !t.stil).map((t) => {
    const berichten = tellen.get(t.id) || [];
    const actueel = !!(t.van && t.van <= vandaag && t.tot >= vandaag);
    const verlopen = !!(t.tot && t.tot < vandaag);
    const volgende = (t.datum || []).filter((d) => d >= vandaag).sort()[0] || null;
    const dagen = volgende ? Math.round((new Date(volgende) - new Date(vandaag)) / DAG) : null;
    const haast = t.dringend ? 20 : dagen === null ? 0 : dagen <= 14 ? 20 : dagen <= 60 ? 12 : 0;
    const gewicht = Math.min(100, t.bereik * 8 + t.geld * 10 + haast + (actueel ? 10 : 0) + Math.min(16, berichten.length * 4));
    return { ...t, berichten, actueel, verlopen, volgende, dagen, gewicht };
  }).filter((t) => !t.verlopen && (t.actueel || t.berichten.length))
    .sort((a, b) => b.gewicht - a.gewicht || (b.mensen || 0) - (a.mensen || 0) || a.id.localeCompare(b.id));
}

/** Berichten waar de site nog geen antwoord op heeft. */
// Nieuws over de overheid zelf (inkoop, software, vacatures): daar hoeft een bezoeker niets mee.
const ORGANISATIE = /sectordag|contractmanag|betaalproces|open ?source|aanbested|vacature|jaarverslag|jaarplan|reorganisatie|benoem|directeur|congres|webinar|symposium|podcast|algoritme|\bict\b/i;
export const nietVoorBezoekers = (i) => ORGANISATIE.test(i?.titel || '');
export const gaten = (items = []) => items.filter((i) => !themaVan(i) && !nietVoorBezoekers(i));
