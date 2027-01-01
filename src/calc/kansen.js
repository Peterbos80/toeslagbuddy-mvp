// Kansencheck: vink je situatie aan en zie al het geld waar je misschien recht
// op hebt, dus niet alleen toeslagen. Elke kans wijst naar de pagina of bron waar
// je het regelt. Een kans is geen toezegging: de instantie beslist.
// Werkt in Node (bouwen, tests, Helder) en in de browser.

export const SITUATIES = {
  huur: 'Ik huur een woning',
  koop: 'Ik heb een koopwoning',
  laag: 'Ik heb een laag inkomen of een uitkering',
  kinderen: 'Ik heb kinderen onder de 18',
  opvang: 'Mijn kind gaat naar de opvang',
  aow: 'Ik krijg AOW of pensioen',
  student: 'Ik studeer',
  inkomen: 'Mijn inkomen verandert',
  energie: 'Mijn energierekening is te hoog',
  warmtenet: 'Ik heb stadsverwarming of een warmtenet',
  laadpaal: 'Ik laad mijn elektrische auto thuis',
  zon: 'Ik heb zonnepanelen',
  verbouwen: 'Ik wil isoleren of een warmtepomp',
  zorgkosten: 'Ik heb hoge zorgkosten',
  schulden: 'Ik kan rekeningen niet betalen',
  zzp: 'Ik werk als zzp’er',
};

// als: één hiervan is genoeg · en: deze moeten er allemaal bij · niet: dan juist niet
// soort: 'erbij' (geld erbij) · 'lager' (lagere rekening) · 'let-op' (voorkom terugbetalen)
export const KANSEN = [
  { id: 'zorgtoeslag', soort: 'erbij', naam: 'Zorgtoeslag', altijd: true, wat: 'Een bijdrage voor je zorgverzekering, vanaf 18 jaar.', waarde: 'Elke maand', url: '/zorgtoeslag-berekenen/', knop: 'Bereken je zorgtoeslag' },
  { id: 'huurtoeslag', soort: 'erbij', naam: 'Huurtoeslag', als: ['huur'], wat: 'Een bijdrage in je huur, ook als je huur hoger is dan de oude huurgrens.', waarde: 'Elke maand', url: '/huurtoeslag-berekenen/', knop: 'Bereken je huurtoeslag' },
  { id: 'kgb', soort: 'erbij', naam: 'Kindgebonden budget', als: ['kinderen'], wat: 'Extra geld naast de kinderbijslag. Alleenstaande ouders krijgen meer.', waarde: 'Elke maand', url: '/kindgebonden-budget-berekenen/', knop: 'Bereken het bedrag' },
  { id: 'opvang', soort: 'erbij', naam: 'Kinderopvangtoeslag', als: ['opvang'], wat: 'Je krijgt een groot deel van de opvangkosten terug.', waarde: 'Elke maand', wanneer: 'Aanvragen binnen 3 maanden na de start van de opvang', url: '/kinderopvangtoeslag-berekenen/', knop: 'Bereken het bedrag' },
  { id: 'kinderbijslag', soort: 'erbij', naam: 'Kinderbijslag', als: ['kinderen'], wat: 'Voor elk kind tot 18 jaar. Je inkomen maakt niet uit.', waarde: 'Elk kwartaal', url: '/kinderbijslag-berekenen/', knop: 'Bereken je kinderbijslag' },
  { id: 'iack', soort: 'erbij', naam: 'Combinatiekorting', als: ['kinderen'], wat: 'Je betaalt minder belasting als je werkt en een kind jonger dan 12 hebt.', waarde: 'Elk jaar, via je aangifte', url: '/combinatiekorting-berekenen/', knop: 'Bereken wat je overhoudt' },
  { id: 'belasting', soort: 'erbij', naam: 'Belasting terug over eerdere jaren', als: ['student', 'inkomen', 'kinderen'], wat: 'Nooit aangifte gedaan? Je kunt tot 5 jaar terug belasting terugvragen, bijvoorbeeld na een bijbaan.', waarde: 'Eenmalig, per jaar', url: '/belasting-terugvragen/', knop: 'Zie of je kans maakt' },
  { id: 'aio', soort: 'erbij', naam: 'AIO-aanvulling op je AOW', als: ['aow'], en: ['laag'], wat: 'Een aanvulling tot het sociaal minimum als je AOW niet volledig is.', waarde: 'Elke maand', url: '/regelingen-laag-inkomen/#aio', knop: 'Lees voor wie dit is' },
  { id: 'noodfonds', soort: 'erbij', naam: 'Noodfonds Energie', als: ['energie', 'warmtenet', 'schulden', 'laag'], wat: 'Steun als je veel van je inkomen kwijt bent aan energie. Ook met stadsverwarming.', waarde: '€ 120 tot € 1.800', van: '2027-01-04', tot: '2027-05-07', url: '/noodfonds-energie/', knop: 'Doe de check' },
  { id: 'inkomenstoeslag', soort: 'erbij', naam: 'Individuele inkomenstoeslag', als: ['laag'], niet: ['aow'], wat: 'Een bedrag per jaar van je gemeente als je al langer een laag inkomen hebt.', waarde: 'Elk jaar, bedrag per gemeente', url: '/individuele-inkomenstoeslag/', knop: 'Zoek het bedrag van je gemeente' },
  { id: 'bijzonder', soort: 'erbij', naam: 'Bijzondere bijstand', als: ['laag', 'schulden'], wat: 'Voor kosten die je echt niet zelf kunt betalen. Ook als je werkt.', waarde: 'Wisselt', url: '/regelingen-gemeente/', knop: 'Kijk bij je gemeente' },
  { id: 'kindregelingen', soort: 'erbij', naam: 'Spullen, sport en school voor je kind', als: ['kinderen'], en: ['laag'], wat: 'Een laptop, fiets, schoolreis of sportclub, betaald door je gemeente, Stichting Leergeld of het Jeugdfonds.', waarde: 'Verschilt per gemeente', url: '/regelingen-laag-inkomen/#kinderen', knop: 'Bekijk wat er is' },
  { id: 'studietoeslag', soort: 'erbij', naam: 'Studietoeslag', als: ['student'], en: ['zorgkosten'], wat: 'Elke maand geld van je gemeente als je door een medische beperking niet kunt bijverdienen.', waarde: 'Elke maand', url: '/regelingen-gemeente/', knop: 'Kijk bij je gemeente' },
  { id: 'student', soort: 'erbij', naam: 'Toeslagen voor studenten', als: ['student'], wat: 'Zorgtoeslag vergeten veel studenten. Huurtoeslag kan bij een zelfstandige woning.', waarde: 'Elke maand', url: '/toeslagen-student/', knop: 'Bekijk wat je kunt krijgen' },
  { id: 'laadpaal', soort: 'erbij', naam: 'Vergoeding voor thuisladen', als: ['laadpaal'], wat: 'Sinds 2026 kun je geld krijgen voor de stroom die je thuis in je auto laadt.', waarde: 'Ongeveer € 300 per jaar bij 3.000 kWh, min de kosten van de tussenpersoon', url: '/laadpaal-vergoeding/', knop: 'Bereken je vergoeding' },
  { id: 'piek', soort: 'erbij', naam: 'Vergoeding voor stroom buiten de piekuren', als: ['laadpaal', 'verbouwen'], wat: 'Woon je in Flevoland, Gelderland of Utrecht? Dan kun je geld krijgen als je laadpaal, warmtepomp of batterij de drukke uren vermijdt.', waarde: 'Hangt af van je leverancier', url: '/laadpaal-vergoeding/#piekuren', knop: 'Lees hoe het werkt' },
  { id: 'isde', soort: 'erbij', naam: 'ISDE-subsidie voor je woning', als: ['verbouwen', 'koop'], niet: ['huur'], wat: 'Geld terug voor isolatie, een warmtepomp, zonneboiler of aansluiting op een warmtenet.', waarde: 'Vast bedrag per maatregel', wanneer: 'Aanvragen kan vanaf 5 januari 2027, 12.00 uur', url: '/energiesubsidie/', knop: 'Bekijk de bedragen' },
  { id: 'gemeente-woning', soort: 'erbij', naam: 'Subsidie van je gemeente voor je woning', als: ['verbouwen', 'koop'], niet: ['huur'], wat: 'Veel gemeenten hebben eigen geld voor isolatie, vaak naast de landelijke subsidie.', waarde: 'Verschilt per gemeente', url: '/regelingen-gemeente/', knop: 'Zoek op je postcode' },
  { id: 'zorgkosten', soort: 'erbij', naam: 'Zorgkosten aftrekken van de belasting', als: ['zorgkosten'], wat: 'Sommige zorgkosten mag je aftrekken. Daardoor daalt ook je toetsingsinkomen, en dat kan je toeslag verhogen.', waarde: 'Elk jaar, via je aangifte', url: '/familie/rekenhulp/zorgkosten/', knop: 'Reken het uit' },

  { id: 'warmte', soort: 'lager', naam: 'Hulp bij je warmterekening', als: ['warmtenet'], wat: 'Warmte mag in 2027 veel duurder worden. Zie wat het hoogstens kost en wat je kunt doen als je het niet kunt betalen.', waarde: 'Rekenhulp en brief', url: '/warmterekening-niet-betalen/', knop: 'Bekijk je opties' },
  { id: 'kwijtschelding', soort: 'lager', naam: 'Kwijtschelding van gemeentebelasting', als: ['laag', 'schulden'], wat: 'Je hoeft de afvalstoffenheffing en soms de rioolheffing (deels) niet te betalen.', waarde: 'Elk jaar', url: '/kwijtschelding-gemeentebelasting/', knop: 'Zoek je gemeente op' },
  { id: 'energie', soort: 'lager', naam: 'Je energiecontract vergelijken', als: ['energie', 'zon'], wat: 'Een variabel contract kun je altijd opzeggen. Vergelijk de kosten voor een heel jaar.', waarde: 'Verschilt per contract', url: '/energie-besparen/', knop: 'Zo pak je het aan' },
  { id: 'salderen', soort: 'lager', naam: 'Einde van salderen', als: ['zon'], wat: 'Vanaf 1 januari 2027 streep je teruggeleverde stroom niet meer weg. Reken uit wat dat kost.', waarde: 'Rekenhulp', url: '/einde-salderen-thuisbatterij/', knop: 'Reken het uit' },
  { id: 'zorgverzekering', soort: 'lager', naam: 'Je zorgverzekering vergelijken', altijd: true, van: '2026-11-12', tot: '2026-12-31', wat: 'Je zorgtoeslag verandert niet als je overstapt naar een goedkopere verzekering.', waarde: 'Elke maand', url: '/zorgverzekering-overstappen/', knop: 'Zo stap je over' },
  { id: 'schulden', soort: 'lager', naam: 'Gratis hulp bij schulden', als: ['schulden'], wat: 'Je gemeente helpt gratis, ook als je werkt of een koophuis hebt. Hoe eerder je belt, hoe makkelijker het is.', waarde: 'Gratis', url: '/regelingen-gemeente/', knop: 'Kijk bij je gemeente' },

  { id: 'impact', soort: 'let-op', naam: 'Je inkomen of pensioen gaat omhoog', als: ['inkomen', 'aow'], wat: 'Dan daalt je toeslag vaak. Geef je het niet door, dan moet je later terugbetalen.', waarde: 'Check in 1 minuut', url: '/hoger-inkomen-toeslag/', knop: 'Wat betekent dit voor mij?' },
  { id: 'zzp', soort: 'let-op', naam: 'Je winst schatten als zzp’er', als: ['zzp'], wat: 'Je toeslag gaat uit van je geschatte winst. Hou die elk kwartaal bij.', waarde: 'Toeslagbewaker', url: '/zzp-toeslagen/', knop: 'Open de toeslagbewaker' },
  { id: 'vermogen', soort: 'let-op', naam: 'Je spaargeld op 1 januari', als: ['koop', 'aow'], wat: 'Op die dag telt je vermogen. Kom je boven de grens, dan krijg je het hele jaar geen toeslag.', waarde: 'Check je vermogen', url: '/vermogensgrens-toeslagen/', knop: 'Bekijk de grenzen' },
];

const dag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Welke kansen passen bij de aangevinkte situaties? Meest gericht eerst. */
export function kansenVoor(gekozen = [], nu = new Date()) {
  const s = new Set(gekozen);
  const vandaag = dag(nu);
  return KANSEN.filter((k) => {
    if (k.tot && k.tot < vandaag) return false;
    if (k.id === 'zorgverzekering' && k.van > vandaag) return false;
    if (k.niet?.some((x) => s.has(x)) && !k.als?.some((x) => s.has(x) && x === 'verbouwen')) return false;
    if (k.en && !k.en.every((x) => s.has(x))) return false;
    return k.altijd || k.als.some((x) => s.has(x));
  }).map((k) => ({ ...k, status: k.van && k.van > vandaag ? 'straks' : k.tot ? 'open' : null, treffers: (k.als || []).filter((x) => s.has(x)).length }))
    .sort((a, b) => ['erbij', 'lager', 'let-op'].indexOf(a.soort) - ['erbij', 'lager', 'let-op'].indexOf(b.soort) || b.treffers - a.treffers);
}
