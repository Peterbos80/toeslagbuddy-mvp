// Officieel gepubliceerde bedragen voor 2027, letterlijk overgenomen van
// belastingdienst.nl (gecontroleerd op 23 december 2026). Deze tabellen staan
// op de site tot de rekenhulpen zelf met 2027 rekenen.
export const GECONTROLEERD_2027 = '2026-12-23';

export const BRON_ZORGTOESLAG_2027 = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/hoeveel-zorgtoeslag';
export const BRON_HUURTOESLAG_2027 = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/content/hoeveel-huurtoeslag';

// [toetsingsinkomen tot, bedrag per maand]; daarboven: geen zorgtoeslag
export const ZORGTOESLAG_2027_ALLEEN = [
  [30500, 140], [31000, 139], [31500, 134], [32000, 128], [32500, 122], [33000, 116], [33500, 111],
  [34000, 105], [34500, 99], [35000, 93], [35500, 88], [36000, 82], [36500, 76], [37000, 70],
  [37500, 65], [38000, 59], [38500, 53], [39000, 48], [39500, 42], [40000, 36], [40500, 30],
  [41000, 25], [41500, 19], [42000, 13], [42500, 7], [43000, 2],
];
export const ZORGTOESLAG_2027_PARTNER = [
  [30500, 270], [31000, 269], [31500, 263], [32000, 257], [32500, 251], [33000, 246], [33500, 240],
  [34000, 234], [34500, 228], [35000, 223], [35500, 217], [36000, 211], [36500, 206], [37000, 200],
  [37500, 194], [38000, 188], [38500, 183], [39000, 177], [39500, 171], [40000, 165], [40500, 160],
  [41000, 154], [41500, 148], [42000, 142], [42500, 137], [43000, 131], [43500, 125], [44000, 120],
  [44500, 114], [45000, 108], [45500, 102], [46000, 97], [46500, 91], [47000, 85], [47500, 79],
  [48000, 74], [48500, 68], [49000, 62], [49500, 56], [50000, 51], [50500, 45], [51000, 39],
  [51500, 34], [52000, 28], [52500, 22], [53000, 16], [53500, 11], [54000, 5],
];

// Zorgtoeslag 2027 volgens de officiële tabel (bedragen afgerond, zoals de Belastingdienst ze geeft)
export function zorgtoeslag2027(inkomen, partner = false) {
  const tabel = partner ? ZORGTOESLAG_2027_PARTNER : ZORGTOESLAG_2027_ALLEEN;
  const rij = tabel.find(([tot]) => Number(inkomen) <= tot);
  return rij ? rij[1] : 0;
}

export const HUURTOESLAG_2027 = {
  maximaleHuurgrens: 959.71, // 2026: 932,93
  maximaleHuurgrensJong: 517.14, // iedereen jonger dan 21; 2026: 498,20
  eigenDeelOngeveer: 210,
};
