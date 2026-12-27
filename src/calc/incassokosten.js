// Hoeveel incassokosten mag een schuldeiser of incassobureau hoogstens vragen aan een consument?
// Bron: Rijksoverheid, 'Hoeveel betaal ik voor incassokosten?' (gecontroleerd 27 december 2026).
export const BRON_INCASSO = 'https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/schulden/vraag-en-antwoord/schulden/hoogte-incassokosten';
export const MINIMUM = 40;
/** [over welk deel van de rekening, percentage] */
export const STAFFEL = [[2500, 15], [2500, 10], [5000, 5], [190000, 1]];
export const HOOGSTE_REKENING = STAFFEL.reduce((s, [b]) => s + b, 0);

/** Hoogste incassokosten bij deze openstaande rekening, zonder btw; null buiten het bereik. */
export function maxIncassokosten(rekening) {
  const r = Number(rekening);
  if (!(r > 0) || r > HOOGSTE_REKENING) return null;
  let rest = r;
  let som = 0;
  for (const [deel, pct] of STAFFEL) {
    som += (Math.min(rest, deel) * pct) / 100;
    rest = Math.max(0, rest - deel);
  }
  return Math.max(MINIMUM, Math.round(som * 100) / 100);
}

/** Vergelijkt wat gevraagd wordt met het maximum. btw = 21% over de kosten, als de schuldeiser niet btw-plichtig is. */
export function toetsKosten(rekening, gevraagd) {
  const max = maxIncassokosten(rekening);
  if (max === null) return null;
  const metBtw = Math.round(max * 121) / 100;
  const g = gevraagd === '' || gevraagd === null || gevraagd === undefined ? null : Number(gevraagd);
  if (g === null || !(g >= 0)) return { max, metBtw, oordeel: '' };
  return { max, metBtw, oordeel: g <= max ? 'mag' : g <= metBtw ? 'btw' : 'te-hoog', teveel: g > max ? Math.round((g - max) * 100) / 100 : 0 };
}
