// Van netto per maand naar bruto per jaar, als bandbreedte. Software voor
// bewindvoerders kent vaak alleen wat er op de rekening komt; toeslagen rekenen met
// bruto. Het echte bedrag hangt af van heffingskortingen, dus geven we twee grenzen:
//   van: er is geen belasting ingehouden (bruto = netto)
//   tot: alle belasting is ingehouden, zonder één heffingskorting, plus 8% vakantiegeld
// Tarieven box 1, jonger dan de AOW-leeftijd (het hoogste tarief, dus ook veilig voor AOW'ers).
// Bron, gelezen op 30 december 2026: belastingdienst.nl, Inkomstenbelasting, Boxen en tarieven, Box 1.
export const BOX1 = {
  2026: { tot: [38883, 78426], pct: [0.3575, 0.3756, 0.495] },
  2027: { tot: [39337, 80819], pct: [0.3584, 0.3802, 0.495] },
};
const VAKANTIEGELD = 0.08;

/** Netto per maand zonder vakantiegeld en toeslagen → { van, tot } bruto per jaar. */
export function brutoTussen(nettoPerMaand, jaar) {
  const netto = Math.max(0, Number(nettoPerMaand) || 0) * 12;
  const t = BOX1[jaar] || BOX1[Math.max(...Object.keys(BOX1).map(Number))];
  let over = netto;
  let bruto = 0;
  let onder = 0;
  for (let i = 0; i < t.pct.length; i++) {
    const breed = (t.tot[i] ?? Infinity) - onder;
    const past = breed * (1 - t.pct[i]);
    if (over <= past) { bruto += over / (1 - t.pct[i]); break; }
    bruto += breed;
    over -= past;
    onder = t.tot[i];
  }
  return { van: Math.round(netto), tot: Math.ceil(bruto * (1 + VAKANTIEGELD)) };
}
