// Individuele inkomenstoeslag per gemeente: rekenen met de feiten die letterlijk
// in de gemeentelijke regel staan (data/gemeente-feiten.json, elke week bijgewerkt
// door scripts/gemeente-feiten.js). Werkt in de browser en bij het bouwen.
//
// Een feit is een lijst om het bestand klein te houden:
//   { s: soort, b: [alleen, ouder, samen, samenkind], g: grens %, j: jaren,
//     n: CVDR-nummer, d: geldig sinds, i: 1 = stijgt elk jaar, p: bedrag van jaar, v: 1 = norm zonder vakantiegeld,
//     k: 1 = met kinderen kan er nog een bedrag bij komen }

export const HUISHOUDENS = { alleen: 'Alleenstaand', ouder: 'Alleen met kinderen', samen: 'Samen', samenkind: 'Samen met kinderen' };
const PLEK = ['alleen', 'ouder', 'samen', 'samenkind'];

/** Het bedrag voor een huishouden: { bedrag, geschat } of null. */
export function bedragVoor(f, wie, norm) {
  if (!f?.b) return null;
  let w = f.b[PLEK.indexOf(wie)];
  if (w === undefined || w === null) w = wie === 'samenkind' ? f.b[2] : null;
  if (w === null || w === undefined) return null;
  if (f.s === 'euro') return { bedrag: w, geschat: false };
  if (!norm) return null;
  const samen = wie === 'samen' || wie === 'samenkind';
  const basis = f.s === 'gehuwdennorm' || (f.s === 'eigen norm' && samen) ? norm.samen : norm.alleen;
  return { bedrag: Math.round((basis * w) / 100 / (f.v ? 1.05 : 1)), geschat: true };
}

/** Hoogste netto inkomen per maand (met vakantiegeld), afgerond. */
export const grensVoor = (f, samen, norm) => (f?.g && norm ? Math.round(((samen ? norm.samen : norm.alleen) * f.g) / 100) : null);

/** Van welk jaar is het bedrag? Percentages rekenen met de norm van nu. */
export const bedragJaar = (f, norm) => (f.s === 'euro' ? f.p || Number(String(f.d || '').slice(0, 4)) || null : Number(String(norm?.vanaf || '').slice(0, 4)) || null);

/** Is het bedrag nog actueel, of is het sindsdien waarschijnlijk verhoogd? */
export const isOud = (f, jaar) => f.s === 'euro' && !!f.i && (bedragJaar(f) || 0) < jaar - 1;

/** Bedragen die nu gelden en dus gepubliceerd mogen worden: een recente regel, of een percentage van de norm van nu. Oplopend. */
export function persFeiten({ gemeenten, norm }, wie = 'alleen') {
  const jaar = Number(norm.vanaf.slice(0, 4));
  return Object.entries(gemeenten).filter(([, f]) => f.b && f.n && !isOud(f, jaar) && (f.s !== 'euro' || (bedragJaar(f, norm) || 0) >= jaar - 3))
    .map(([g, f]) => ({ g, ...bedragVoor(f, wie, norm), jaar: bedragJaar(f, norm), n: f.n })).filter((x) => x.bedrag >= 100).sort((a, b) => a.bedrag - b.bedrag || a.g.localeCompare(b.g, 'nl'));
}
