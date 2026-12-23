// Officiële bedragen 2027 voor de pagina /toeslagen-2027/. Ze komen uit
// officieel-data.js, dat dagelijks automatisch bij de bron wordt gecontroleerd.
import { zorgtoeslagTabel, huurtoeslagParams, gecontroleerd } from './params-officieel.js';

export const GECONTROLEERD_2027 = gecontroleerd(2027);

export const BRON_ZORGTOESLAG_2027 = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/hoeveel-zorgtoeslag';
export const BRON_HUURTOESLAG_2027 = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/content/hoeveel-huurtoeslag';

// [toetsingsinkomen tot, bedrag per maand]; daarboven: geen zorgtoeslag
export const ZORGTOESLAG_2027_ALLEEN = zorgtoeslagTabel(2027);
export const ZORGTOESLAG_2027_PARTNER = zorgtoeslagTabel(2027, true);

// Zorgtoeslag 2027 volgens de officiële tabel (bedragen afgerond, zoals de Belastingdienst ze geeft)
export function zorgtoeslag2027(inkomen, partner = false) {
  const tabel = partner ? ZORGTOESLAG_2027_PARTNER : ZORGTOESLAG_2027_ALLEEN;
  const rij = tabel.find(([tot]) => Number(inkomen) <= tot);
  return rij ? rij[1] : 0;
}

const H = huurtoeslagParams(2027);
export const HUURTOESLAG_2027 = {
  maximaleHuurgrens: H.maximaleHuurgrens,
  maximaleHuurgrensJong: H.maximaleHuurgrensJong, // iedereen jonger dan 21
  eigenDeelOngeveer: Math.round(H.basishuurMeer / 10) * 10,
};
