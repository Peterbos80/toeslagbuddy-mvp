// Tekening van de inkomensschuif: gedeeld door de bouw (src/site/inkomensschuif.js) en de browser
// (public/js/inkomensschuif.js), zodat het plaatje zonder JavaScript hetzelfde is als daarna.
export const BREED = 640;
export const HOOG = 220;
const r1 = (n) => Math.round(n * 10) / 10;

/** Alle reeksen van één situatie opgeteld, per inkomen. */
export const samen = (reeksen) => reeksen[0].map((_, i) => reeksen.reduce((s, r) => s + r[i], 0));

/**
 * Gestapelde vlakken met een lijn over de bovenkant. `reeksen` is een lijst per toeslag met één
 * bedrag per inkomensstap; `max` is de hoogste waarde van alle situaties, zodat je het verschil ziet.
 */
export function tekenLijn(reeksen, max, kleuren) {
  const n = reeksen[0].length - 1;
  const x = (i) => r1((i / n) * BREED);
  const y = (w) => r1(HOOG - (w / max) * (HOOG - 12));
  const punten = (l) => l.map((w, i) => `${x(i)} ${y(w)}`);
  let onder = reeksen[0].map(() => 0);
  const vlakken = reeksen.map((r, s) => {
    const boven = r.map((w, i) => onder[i] + w);
    const d = `M${punten(boven).join('L')}L${punten(onder).reverse().join('L')}Z`;
    onder = boven;
    return `<path class="is-vlak is-${kleuren[s]}" d="${d}"/>`;
  });
  return `${vlakken.join('')}<path class="is-lijn" d="M${punten(onder).join('L')}"/>`;
}

/** Hoogte van het bolletje, in procenten vanaf de bovenkant. */
export const hoogte = (waarde, max) => r1(((HOOG - (waarde / max) * (HOOG - 12)) / HOOG) * 100);
