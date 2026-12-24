// Vergoeding voor thuisladen (emissiereductie-eenheden, ERE's).
// Bronnen (gecontroleerd 24 december 2026):
//  - Rijksoverheid, "Kan ik geld verdienen met mijn eigen laadpaal?"
//  - NEa, "Inboeken elektriciteit particulieren" en nieuws van 1 december 2026
export const LAADPAAL_BRON = {
  rijk: 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/energie-thuis/kan-ik-geld-verdienen-met-mijn-eigen-laadpaal',
  nea: 'https://www.emissieautoriteit.nl/documenten/2026/02/02/inboeken-elektriciteit-particulieren',
  plafond: 'https://www.emissieautoriteit.nl/actueel/nieuws/2026/12/01/verduidelijking-regels-voor-het-inboeken-van-elektriciteit-bij-thuisladen',
  lijst: 'https://www.emissieautoriteit.nl/documenten/2026/11/26/overzicht-rekeninghouders-november-2026',
  piek: 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/energie-thuis/hoe-krijg-ik-een-vergoeding-als-ik-stroom-verbruik-buiten-de-piekuren',
};
// Gemiddelde volgens de Rijksoverheid; de prijs verandert met de markt
export const PER_KWH = 0.1;
const getal = (x) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };

/**
 * @param {{ kwh: number, afname?: number, prijs?: number, deel?: number }} i
 *   kwh: geladen thuis per jaar; afname: totaal van het net per jaar (0 = onbekend);
 *   prijs: opbrengst per kWh; deel: percentage dat de inboekdienstverlener houdt
 */
export function laadvergoeding({ kwh, afname = 0, prijs = PER_KWH, deel = 0 }) {
  const geladen = getal(kwh);
  const net = getal(afname);
  // Je kunt nooit meer laten meetellen dan je huishouden van het net afneemt
  const telt = net ? Math.min(geladen, net) : geladen;
  const bruto = telt * (getal(prijs) || PER_KWH);
  const kosten = bruto * (Math.min(100, getal(deel)) / 100);
  return { telt: Math.round(telt), begrensd: telt < geladen, bruto: Math.round(bruto), kosten: Math.round(kosten), netto: Math.round(bruto - kosten) };
}
