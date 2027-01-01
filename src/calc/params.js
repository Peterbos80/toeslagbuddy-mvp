// Parameters voor alle berekeningen. Eén plek om bij te werken als de
// Belastingdienst / Dienst Toeslagen nieuwe bedragen publiceert.
//
// Controleer elk jaar (rond november voor het nieuwe jaar):
// - Toeslagenkaart (belastingdienst.nl/toeslagen)
// - Regeling huurtoeslaggrenzen <jaar> (wetten.overheid.nl)
// - Regeling vaststelling standaardpremie <jaar> (wetten.overheid.nl)
// - Bedragen kinderopvangtoeslag <jaar> (rijksoverheid.nl)
// - Kinderbijslagbedragen (svb.nl), wijzigen per 1 januari en 1 juli

export const JAAR = 2026;
export const GECONTROLEERD_OP = '2026-12-29';

// Awir: een toeslag lager dan € 24 per jaar wordt niet uitgekeerd.
export const MINIMUM_TOESLAG_PER_JAAR = 24;

export const ZORGTOESLAG = {
  standaardpremie: 2119, // per persoon per jaar
  drempelinkomen: 29736,
  normpercentageAlleen: 0.01912,
  normpercentagePartner: 0.04289,
  afbouwpercentage: 0.1373, // over inkomen boven drempelinkomen
  vermogensgrensAlleen: 146011,
  vermogensgrensPartner: 184633,
  // Gepubliceerde grenzen (ter controle in tests)
  maxInkomenAlleen: 40857,
  maxInkomenPartner: 51142,
  bronnen: [
    ['Dienst Toeslagen – Hoeveel zorgtoeslag krijg ik? (tabellen 2026)', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/hoeveel-zorgtoeslag'],
    ['Dienst Toeslagen – Maximaal inkomen voor zorgtoeslag', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/maximaal-inkomen-voor-zorgtoeslag'],
    ['Regeling vaststelling standaardpremie 2026', 'https://wetten.overheid.nl/BWBR0051838/2026-01-01'],
  ],
};

// Maximaal inkomen voor zorgtoeslag [alleen, met toeslagpartner], letterlijk van de pagina
// ‘Maximaal inkomen voor zorgtoeslag’ van Dienst Toeslagen (gelezen op 29 december 2026).
export const MAX_INKOMEN_ZORGTOESLAG = { 2026: [40857, 51142], 2027: [43017, 54290] };

export const HUURTOESLAG = {
  // Vanaf 2026: vaste basishuur + lineaire inkomensafbouw (Wet huurtoeslag, kamerstuk 36608)
  basishuurEen: 202.52,
  basishuurMeer: 200.71,
  inkomensijkpuntEen: 23425,
  inkomensijkpuntMeer: 31500,
  afbouwpercentageEen: 0.27,
  afbouwpercentageMeer: 0.22,
  kwaliteitskortingsgrens: 498.2,
  aftoppingsgrensKlein: 713.02, // 1 of 2 personen
  aftoppingsgrensGroot: 764.14, // 3 of meer personen
  maximaleHuurgrens: 932.93, // 21 jaar en ouder
  maximaleHuurgrensJong: 498.2, // 18 t/m 20 jaar
  leeftijdVolledig: 21,
  percentageTotKwaliteitskorting: 1.0,
  percentageTotAftopping: 0.65,
  percentageBovenAftopping: 0.4, // alleen AOW-huishoudens / aangepaste woning
  vermogensgrensPerPersoon: 38479,
  bronnen: [
    ['Dienst Toeslagen – Bedragen huurtoeslag 2026', 'https://www.overtoeslagen.nl/actueel/nieuws/2025/11/24/bedragen-huurtoeslag-en-andere-toeslagen-2026-bekend'],
    ['Regeling huurtoeslaggrenzen 2026', 'https://wetten.overheid.nl/BWBR0051841/2026-01-01'],
    ['Rijksoverheid – Huurtoeslagparameters 2026', 'https://www.rijksoverheid.nl/actueel/nieuws/2025/11/25/indexering-inkomensgrenzen-woningcorporaties-maximale-huurprijsgrenzen-en-huurtoeslagparameters-2026'],
  ],
};

export const KINDGEBONDEN_BUDGET = {
  bedragPerKind: 2580,
  extra12tot15: 724,
  extra16tot17: 964,
  alleenstaandeOuderkop: 3416,
  drempelinkomenAlleen: 29736, // 108% van 12 x het minimumloon van € 2.294,40
  drempelinkomenPartner: 39141, // + € 9.405
  afbouwpercentage: 0.076,
  vermogensgrensAlleen: 146011,
  vermogensgrensPartner: 184633,
  bronnen: [
    ['Dienst Toeslagen – Hoeveel kindgebonden budget krijg ik?', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/kindgebonden-budget/content/hoeveel-kindgebonden-budget'],
    ['Staatscourant 2025, 43553 – bedragen per 1 januari 2026', 'https://zoek.officielebekendmakingen.nl/stcrt-2025-43553.html'],
    ['Staatsblad 2024, 433 – afbouwpercentages 2026 tot en met 2028', 'https://zoek.officielebekendmakingen.nl/stb-2024-433.html'],
  ],
};

export const KINDEROPVANGTOESLAG = {
  maxUurprijs: { dagopvang: 11.23, bso: 9.98, gastouder: 8.49 },
  maxUrenPerMaand: 230,
  inkomenMaximaalPercentage: 56412,
  maximaalPercentage: 0.96,
  // De volledige officiële tabel 2026: [toetsingsinkomen t/m, eerste kind, volgend kind].
  // Overgenomen op 29 december 2026 van rijksoverheid.nl (zelfde vorm als officieel-data.js).
  tabel: [
    [24149, 0.96, 0.96], [25756, 0.96, 0.96], [27363, 0.96, 0.96], [28973, 0.96, 0.96], [30579, 0.96, 0.96], [32189, 0.96, 0.96],
    [33795, 0.96, 0.96], [35400, 0.96, 0.96], [37129, 0.96, 0.96], [38855, 0.96, 0.96], [40586, 0.96, 0.96], [42313, 0.96, 0.96],
    [44046, 0.96, 0.96], [45776, 0.96, 0.96], [47546, 0.96, 0.96], [49318, 0.96, 0.96], [51092, 0.96, 0.96], [52864, 0.96, 0.96],
    [54641, 0.96, 0.96], [56412, 0.96, 0.96], [58184, 0.955, 0.956], [59957, 0.948, 0.956], [61895, 0.939, 0.956], [65695, 0.924, 0.956],
    [69492, 0.916, 0.952], [73292, 0.905, 0.946], [77094, 0.882, 0.942], [80891, 0.859, 0.939], [84693, 0.837, 0.932], [88491, 0.812, 0.927],
    [92291, 0.789, 0.922], [96091, 0.767, 0.915], [99889, 0.743, 0.909], [103694, 0.721, 0.905], [107492, 0.696, 0.902], [111290, 0.673, 0.895],
    [115090, 0.651, 0.891], [118963, 0.627, 0.886], [122857, 0.606, 0.879], [126747, 0.585, 0.874], [130638, 0.564, 0.87], [134527, 0.542, 0.867],
    [138420, 0.523, 0.86], [142312, 0.504, 0.854], [146205, 0.485, 0.85], [150092, 0.465, 0.844], [153982, 0.445, 0.84], [157877, 0.425, 0.833],
    [161766, 0.405, 0.827], [165657, 0.385, 0.817], [169547, 0.365, 0.814], [173440, 0.365, 0.806], [177335, 0.365, 0.797], [181223, 0.365, 0.791],
    [185114, 0.365, 0.782], [189002, 0.365, 0.777], [192896, 0.365, 0.769], [196789, 0.365, 0.762], [200681, 0.365, 0.755], [204571, 0.365, 0.745],
    [208458, 0.365, 0.74], [212353, 0.365, 0.733], [216242, 0.365, 0.725], [220134, 0.365, 0.718], [224026, 0.365, 0.712], [227915, 0.365, 0.704],
    [231807, 0.365, 0.696], [235697, 0.365, 0.691], [Infinity, 0.365, 0.682],
  ],
  bronnen: [
    ['Rijksoverheid – Bedragen kinderopvangtoeslag 2026', 'https://www.rijksoverheid.nl/themas/belastingen-uitkeringen-en-toeslagen/kinderopvangtoeslag/bedragen-kinderopvangtoeslag-2026'],
    ['Dienst Toeslagen – Maximale uurprijs', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/kinderopvangtoeslag/hoeveel-kinderopvangtoeslag-kan-ik-krijgen/maximaal-uurtarief-voor-de-kinderopvang'],
  ],
};

export const KINDERBIJSLAG = {
  // Bedragen per kwartaal vanaf 1 juli 2026 (SVB). Eerste helft 2026 tussen haakjes.
  perKwartaal: { tot6: 298.4, tot12: 362.35, tot18: 426.29 },
  perKwartaalEersteHelft: { tot6: 295.07, tot12: 358.3, tot18: 421.53 },
  // Per nieuw jaar de bedragen per kwartaal vanaf 1 januari. De SVB past ze op 1 juli opnieuw aan.
  jaren: { 2027: { tot6: 304.88, tot12: 370.21, tot18: 435.54 } },
  // Betaaldagen volgens de SVB (dezelfde bronpagina, gecontroleerd op 30 december 2026)
  betaaldagen: { jaar: 2027, dagen: [['4 januari', '4e kwartaal van 2026'], ['1 april', '1e kwartaal van 2027'], ['1 juli', '2e kwartaal van 2027'], ['4 oktober', '3e kwartaal van 2027']] },
  bronnen: [
    ['Staatscourant 2026, 45674 – kinderbijslag vanaf 1 januari 2027', 'https://zoek.officielebekendmakingen.nl/stcrt-2026-45674.html'],
    ['SVB – Bedragen en betaaldagen kinderbijslag', 'https://www.svb.nl/nl/kinderbijslag/bedragen-betaaldagen/bedragen-kinderbijslag'],
  ],
};

// Zelfstandigenaftrek per jaar (Wet IB 2001, art. 3.76). De mkb-winstvrijstelling is in 2026
// 12,7%; voor 2027 is nog geen andere officiële waarde gevonden, dus die houden we aan.
export const ZELFSTANDIGENAFTREK = { 2026: 1200, 2027: 900 };
export const ZZP = {
  zelfstandigenaftrek: 1200, // bij urencriterium (1.225 uur)
  mkbWinstvrijstelling: 0.127,
  bronnen: [
    ['Belastingdienst – Mkb-winstvrijstelling 2026', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/zakelijk/winst/inkomstenbelasting/veranderingen-inkomstenbelasting-2026/mkb-winstvrijstelling-2026'],
    ['Staatsblad 2022, 532 – Zelfstandigenaftrek tot en met 2027', 'https://zoek.officielebekendmakingen.nl/stb-2022-532.html'],
    ['Belastingdienst – Zelfstandigenaftrek 2026', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/zakelijk/winst/inkomstenbelasting/veranderingen-inkomstenbelasting-2026/ondernemersaftrek-2026/zelfstandigenaftrek-2026'],
  ],
};
