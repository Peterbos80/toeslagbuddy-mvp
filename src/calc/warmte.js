// Warmterekening en Noodfonds Energie: rekenen met officiële bedragen.
// Bronnen (gecontroleerd 24 december 2026):
//  - ACM, maximale warmtetarieven 2026 en 2027
//  - Noodfonds Energie, "Hoe het werkt" (sociaal minimum, 8% en 10%)
//  - Rijksoverheid, 29 september 2026 (helft van het deel boven de grens)
// Werkt in Node en in de browser; er wordt niets verstuurd.

export const WARMTE_BRON = {
  tarieven: 'https://consument.acm.nl/stadsverwarming-en-blokverwarming/warmtetarieven',
  besluit: 'https://www.acm.nl/nl/publicaties/acm-stelt-maximumtarieven-warmte-2027-vast',
  betalen: 'https://consument.acm.nl/stadsverwarming-en-blokverwarming/problemen-bij-de-betaling-van-de-warmterekening',
  rechten: 'https://consument.acm.nl/stadsverwarming-en-blokverwarming/uw-rechten-bij-stadsverwarming-en-blokverwarming',
  rekening: 'https://consument.acm.nl/stadsverwarming-en-blokverwarming/de-warmterekening',
  noodfonds: 'https://www.noodfondsenergie.nl/hoe',
  noodfondsCheck: 'https://www.noodfondsenergie.nl/situatiecheck',
  noodfondsNieuws: 'https://www.rijksoverheid.nl/actueel/nieuws/2026/09/29/noodfonds-energie-gaat-open',
};
export const WARMTE_GECONTROLEERD = '2026-12-24';

// Maximumtarieven inclusief btw: verwarming én warm kraanwater, met gehuurde
// afleverset zonder warmtewisselaar. Dit is een bovengrens.
export const WARMTE = {
  2026: { perGJ: 40.97, vastrecht: 615.66, meten: 33.73, afleverset: 178.51 },
  2027: { perGJ: 59.31, vastrecht: 683.95, meten: 35.51, afleverset: 184.08 },
};

const rond = (n) => Math.round(n * 100) / 100;

/** Het hoogste bedrag dat een warmtebedrijf per jaar mag vragen. */
export function maxWarmtekosten(gj, jaar, { afleverset = true } = {}) {
  const t = WARMTE[jaar];
  if (!t) throw new Error(`geen warmtetarief voor ${jaar}`);
  const verbruik = Math.max(0, Number(gj) || 0) * t.perGJ;
  const vast = t.vastrecht + t.meten + (afleverset ? t.afleverset : 0);
  return { verbruik: rond(verbruik), vast: rond(vast), totaal: rond(verbruik + vast) };
}

// Noodfonds Energie, aanvraagperiode 4 januari t/m 7 mei 2027.
// Bruto per maand, inclusief vakantiegeld, naar het aantal volwassenen.
export const NOODFONDS = {
  open: '2027-01-04',
  dicht: '2027-05-07',
  min: 120,
  max: 1800,
  telefoon: '085 013 23 33',
  grenzen: {
    2025: { 1: [1720, 2230, 3430], 2: [2400, 3120, 4800], 3: [2740, 3560, 5470], 4: [3240, 4220, 6480], 5: [3750, 4880, 7500] },
    2026: { 1: [1800, 2330, 3590], 2: [2510, 3260, 5010], 3: [2870, 3730, 5730], 4: [3410, 4430, 6810], 5: [3940, 5120, 7880] },
  },
};

function toets(inkomen, kosten, [min, g130, g200]) {
  if (inkomen >= g200) return { recht: false, reden: 'inkomen' };
  const reken = Math.max(inkomen, min); // lager dan het sociaal minimum telt als het sociaal minimum
  const grens = reken < g130 ? 0.08 : 0.1;
  const drempel = reken * grens;
  if (kosten < drempel) return { recht: false, reden: 'kosten', grens, drempel: rond(drempel) };
  const jaar = ((kosten - drempel) / 2) * 12;
  return { recht: true, grens, drempel: rond(drempel), steun: Math.round(Math.min(NOODFONDS.max, Math.max(NOODFONDS.min, jaar))) };
}

/**
 * Eerste indruk: kan dit huishouden steun krijgen van het Noodfonds Energie?
 * Het fonds rekent eerst met het inkomen en minimum van 2025 en kijkt bij een
 * afwijzing ook naar 2026.
 * @param {{ volwassenen: number, inkomen: number, kosten: number }} i  bedragen per maand
 */
export function noodfonds({ volwassenen = 1, inkomen = 0, kosten = 0 }) {
  const n = Math.min(5, Math.max(1, Math.round(Number(volwassenen) || 1)));
  const ink = Math.max(0, Number(inkomen) || 0);
  const kst = Math.max(0, Number(kosten) || 0);
  const eerst = toets(ink, kst, NOODFONDS.grenzen[2025][n]);
  if (eerst.recht) return { ...eerst, jaar: 2025 };
  const daarna = toets(ink, kst, NOODFONDS.grenzen[2026][n]);
  return { ...daarna, jaar: 2026 };
}

/** Is het fonds op deze dag open? 'straks' | 'open' | 'dicht' */
export function noodfondsStatus(nu = new Date()) {
  const d = `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;
  if (d < NOODFONDS.open) return 'straks';
  return d > NOODFONDS.dicht ? 'dicht' : 'open';
}
