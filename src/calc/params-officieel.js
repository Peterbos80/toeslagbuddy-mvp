// Officiële bedragen per jaar, automatisch opgehaald en gecontroleerd door
// scripts/officieel.js (dagelijks, zie .github/workflows/officieel.yml).
// 2026 staat vast in params.js; elk later jaar komt uit officieel-data.js
// zodra Dienst Toeslagen, het Ministerie van VRO en de Rijksoverheid alle
// bedragen voor dat jaar hebben gepubliceerd.
import { OFFICIEEL } from './officieel-data.js';
import { HUURTOESLAG, KINDEROPVANGTOESLAG } from './params.js';

export const BASISJAAR = 2026;
export const OFFICIELE_JAREN = Object.keys(OFFICIEEL).map(Number).filter((j) => j > BASISJAAR).sort((a, b) => b - a);
export const NIEUWSTE_JAAR = OFFICIELE_JAREN[0] || BASISJAAR;
// Keuze op de site: het nieuwste jaar en het jaar ervoor (voor terugbetalen)
export const REKENJAREN = [NIEUWSTE_JAAR, NIEUWSTE_JAAR - 1];

const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl';
export const BRONNEN = {
  zorgtoeslag: (j) => [
    [`Dienst Toeslagen – Hoeveel zorgtoeslag krijg ik? (tabellen ${j})`, `${BD}/zorgtoeslag/content/hoeveel-zorgtoeslag`],
    [`Dienst Toeslagen – Maximaal vermogen zorgtoeslag ${j}`, `${BD}/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag`],
  ],
  huurtoeslag: (j) => [
    [`Ministerie van VRO – Huurtoeslagparameters ${j}`, 'https://www.volkshuisvestingnederland.nl/onderwerpen/huren-en-wonen/inkomensgrenzen-huurprijsgrenzen-en-huurtoeslagparameters/huurtoeslagparameters'],
    [`Dienst Toeslagen – Maximaal vermogen huurtoeslag ${j}`, `${BD}/huurtoeslag/content/maximaal-vermogen-huurtoeslag`],
  ],
  kinderopvangtoeslag: (j) => [
    [`Rijksoverheid – Bedragen kinderopvangtoeslag ${j}`, `https://www.rijksoverheid.nl/themas/belastingen-uitkeringen-en-toeslagen/kinderopvangtoeslag/bedragen-kinderopvangtoeslag-${j}`],
  ],
};

const data = (jaar) => OFFICIEEL[Number(jaar)] || null;
export const isOfficieel = (jaar) => Number(jaar) > BASISJAAR && !!data(jaar);
export const gecontroleerd = (jaar) => data(jaar)?.gecontroleerd || null;

export function zorgtoeslagParams(jaar) {
  const o = data(jaar);
  if (!o) return null;
  return { ...o.zorgtoeslag.formule, vermogensgrensAlleen: o.zorgtoeslag.vermogen.alleen, vermogensgrensPartner: o.zorgtoeslag.vermogen.partner, bronnen: BRONNEN.zorgtoeslag(jaar) };
}

export function zorgtoeslagTabel(jaar, partner = false) {
  const o = data(jaar);
  return o ? (partner ? o.zorgtoeslag.partner : o.zorgtoeslag.alleen) : null;
}

export function huurtoeslagParams(jaar) {
  const o = data(jaar);
  return o ? { ...HUURTOESLAG, ...o.huurtoeslag, bronnen: BRONNEN.huurtoeslag(jaar) } : null;
}

export function kinderopvangParams(jaar) {
  const o = data(jaar);
  if (!o) return null;
  const { maxUurprijs, tabel } = o.kinderopvangtoeslag;
  const hoogste = tabel[0][1];
  const laatsteMax = tabel.filter((r) => r[1] === hoogste).at(-1);
  return { ...KINDEROPVANGTOESLAG, maxUurprijs, tabel, inkomenMaximaalPercentage: laatsteMax[0], maximaalPercentage: hoogste, bronnen: BRONNEN.kinderopvangtoeslag(jaar) };
}

export function kgbVermogen(jaar) {
  return data(jaar)?.kindgebondenBudget.vermogen || null;
}
