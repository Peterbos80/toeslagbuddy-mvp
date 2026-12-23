// Parameters 2027. Alleen wat officieel is gepubliceerd (gecontroleerd op
// 23 december 2026); wat nog ontbreekt, rekent met 2026 en staat zo op de site.
//
// Bronnen:
// - Huurtoeslag: Ministerie van VRO, huurtoeslagparameters 2026-2027
//   (volkshuisvestingnederland.nl); vermogensgrens: belastingdienst.nl
// - Kinderopvangtoeslag: rijksoverheid.nl, bedragen kinderopvangtoeslag 2027
// - Zorgtoeslag: officiële tabellen 2027 van belastingdienst.nl. De formule
//   hieronder is zo gekozen dat hij elke rij van die tabellen exact
//   reproduceert (zie test/jaar-2027.test.js); vermogensgrenzen: belastingdienst.nl
import { HUURTOESLAG, KINDEROPVANGTOESLAG } from './params.js';

export const JAAR_2027 = 2027;
export const GECONTROLEERD_2027 = '2026-12-23';

export const ZORGTOESLAG_2027 = {
  // Maximale zorgtoeslag per jaar (standaardpremie min normpremie bij het drempelinkomen)
  maxJaarAlleen: 1690.6,
  maxJaarPartner: 3242.6,
  drempelinkomen: 30900, // benadering; de officiële waarde staat in de Regeling 2027
  afbouwpercentage: 0.1376,
  vermogensgrensAlleen: 119122,
  vermogensgrensPartner: 158748,
  bronnen: [
    ['Dienst Toeslagen – Hoeveel zorgtoeslag krijg ik? (tabellen 2027)', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/hoeveel-zorgtoeslag'],
    ['Dienst Toeslagen – Maximaal vermogen zorgtoeslag 2027', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag'],
  ],
};

export const HUURTOESLAG_2027 = {
  ...HUURTOESLAG,
  basishuurEen: 212.7, // minimum basishuur
  basishuurMeer: 210.89,
  inkomensijkpuntEen: 24150, // inkomensgrens minimale eigen bijdrage
  inkomensijkpuntMeer: 32475,
  kwaliteitskortingsgrens: 517.14,
  aftoppingsgrensKlein: 740.12,
  aftoppingsgrensGroot: 793.18,
  maximaleHuurgrens: 959.71,
  maximaleHuurgrensJong: 517.14,
  vermogensgrensPerPersoon: 39480,
  bronnen: [
    ['Ministerie van VRO – Huurtoeslagparameters 2027', 'https://www.volkshuisvestingnederland.nl/onderwerpen/huren-en-wonen/inkomensgrenzen-huurprijsgrenzen-en-huurtoeslagparameters/huurtoeslagparameters'],
    ['Rijksoverheid – Grensbedragen huurtoeslag 2027 bekend', 'https://www.rijksoverheid.nl/actueel/nieuws/2026/12/04/grensbedragen-voor-woningtoewijzing-huurprijzen-en-huurtoeslag-voor-2027-bekend'],
    ['Dienst Toeslagen – Maximaal vermogen huurtoeslag 2027', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/content/maximaal-vermogen-huurtoeslag'],
  ],
};

export const KINDEROPVANGTOESLAG_2027 = {
  ...KINDEROPVANGTOESLAG,
  maxUurprijs: { dagopvang: 11.6, bso: 10.31, gastouder: 8.77 },
  maxUrenPerMaand: 230,
  inkomenMaximaalPercentage: 71903, // tot en met dit inkomen 96% (officiële tabel)
  // Officiële tabel 2027: [toetsingsinkomen tot en met, % eerste kind, % volgend kind]
  tabel: [
    [24987, 0.96, 0.96], [26650, 0.96, 0.96], [28312, 0.96, 0.96], [29978, 0.96, 0.96],
    [31640, 0.96, 0.96], [33306, 0.96, 0.96], [34968, 0.96, 0.96], [36628, 0.96, 0.96],
    [38417, 0.96, 0.96], [40203, 0.96, 0.96], [41994, 0.96, 0.96], [43781, 0.96, 0.96],
    [45574, 0.96, 0.96], [47364, 0.96, 0.96], [49196, 0.96, 0.96], [51029, 0.96, 0.96],
    [52865, 0.96, 0.96], [54698, 0.96, 0.96], [56537, 0.96, 0.96], [58369, 0.96, 0.96],
    [60203, 0.96, 0.96], [62038, 0.96, 0.96], [64043, 0.96, 0.96], [67975, 0.96, 0.96],
    [71903, 0.96, 0.96], [75835, 0.956, 0.96], [79769, 0.933, 0.957], [83698, 0.91, 0.954],
    [87632, 0.888, 0.947], [91562, 0.863, 0.942], [95493, 0.84, 0.937], [99425, 0.818, 0.93],
    [103355, 0.794, 0.924], [107292, 0.772, 0.92], [111222, 0.747, 0.917], [115152, 0.724, 0.91],
    [119084, 0.702, 0.906], [123091, 0.678, 0.901], [127120, 0.657, 0.894], [131145, 0.636, 0.889],
    [135171, 0.615, 0.885], [139195, 0.593, 0.882], [143223, 0.574, 0.875], [147250, 0.555, 0.869],
    [151278, 0.536, 0.865], [155300, 0.516, 0.859], [159325, 0.496, 0.855], [163355, 0.476, 0.848],
    [167379, 0.456, 0.842], [171405, 0.436, 0.832], [175430, 0.416, 0.829], [179458, 0.396, 0.821],
    [183489, 0.391, 0.812], [187511, 0.391, 0.806], [191537, 0.391, 0.797], [195560, 0.391, 0.792],
    [199589, 0.391, 0.784], [203618, 0.391, 0.777], [207645, 0.391, 0.77], [211670, 0.391, 0.76],
    [215691, 0.391, 0.755], [219722, 0.391, 0.748], [223746, 0.391, 0.74], [227773, 0.391, 0.733],
    [231800, 0.391, 0.727], [235824, 0.391, 0.719], [239851, 0.391, 0.711], [243876, 0.391, 0.706],
    [Infinity, 0.391, 0.697],
  ],
  bronnen: [
    ['Rijksoverheid – Bedragen kinderopvangtoeslag 2027', 'https://www.rijksoverheid.nl/themas/belastingen-uitkeringen-en-toeslagen/kinderopvangtoeslag/bedragen-kinderopvangtoeslag-2027'],
  ],
};

// Kindgebonden budget 2027: alleen de vermogensgrenzen zijn al gepubliceerd.
export const KINDGEBONDEN_BUDGET_VERMOGEN_2027 = { alleen: 119122, partner: 158748 };
