// Samen of apart: wat gebeurt er met jullie toeslagen als je gaat samenwonen of
// trouwen, of juist uit elkaar gaat? Rekent twee keer met dezelfde rekenmotor
// als de rekenhulpen: één keer apart en één keer samen. Er wordt niets verstuurd.
// Regels: Dienst Toeslagen, 'Toeslagpartner voor de toeslagen' (vanaf 1-1-2027)
// en 'Ik ga trouwen of samenwonen' (gelezen 25-12-2026).
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, REKENJAREN } from './toeslagen.js';

// Wanneer ben je toeslagpartner? Alleen in deze situaties (vanaf 2027).
export const SITUATIES = [
  ['getrouwd', 'We zijn (straks) getrouwd', true],
  ['geregistreerd', 'We zijn (straks) geregistreerd partners', true],
  ['contract', 'We hebben een samenlevingscontract bij de notaris', true],
  ['kind', 'We hebben samen een kind, of een van ons heeft het kind van de ander erkend', true],
  ['huis', 'We hebben samen een koopwoning en wonen daar allebei', true],
  ['pensioen', 'Een van ons is partner voor het pensioen van de ander', true],
  ['geen', 'Geen van deze dingen', false],
];
export const wordenPartners = (situatie) => !!SITUATIES.find(([id]) => id === situatie)?.[2];

/** De regel geldt vanaf de 1e van de maand erna; is het zelf de 1e, dan vanaf die dag. */
export function ingangsdatum(...datums) {
  const geldig = datums.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || ''));
  if (!geldig.length) return null;
  const laatste = geldig.sort()[geldig.length - 1];
  const [j, m, d] = laatste.split('-').map(Number);
  if (d === 1) return laatste;
  return m === 12 ? `${j + 1}-01-01` : `${j}-${String(m + 1).padStart(2, '0')}-01`;
}

const n = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0);
const maand = (r) => (r && r.recht ? Math.round(r.perJaar / 12) : 0);
const KOPPEN = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };

function alleen({ inkomen, huur, kinderen = [] }, jaar) {
  return {
    zorgtoeslag: maand(zorgtoeslag({ inkomen: n(inkomen), jaar })),
    huurtoeslag: n(huur) ? maand(huurtoeslag({ inkomen: n(inkomen), kaleHuur: n(huur), personen: 1 + kinderen.length, volwassenen: 1, leeftijd: 40, jaar })) : 0,
    kindgebondenBudget: kinderen.length ? maand(kindgebondenBudget({ inkomen: n(inkomen), partner: false, kinderen, jaar })) : 0,
  };
}

/**
 * @param {{ a: {inkomen:number, huur?:number, kinderen?:number[]}, b: {inkomen:number, huur?:number, kinderen?:number[]}, huurSamen?: number, partners: boolean, jaar?: number }} i
 */
export function samenOfApart({ a, b, huurSamen = 0, partners, jaar = REKENJAREN[0] }) {
  const kinderen = [...(a.kinderen || []), ...(b.kinderen || [])];
  const ikApart = alleen(a, jaar), jijApart = alleen(b, jaar);
  const inkomen = n(a.inkomen) + n(b.inkomen);
  // Huurtoeslag: ook zonder toeslagpartnerschap telt het inkomen van de ander mee, als medebewoner
  const huur = n(huurSamen) ? maand(huurtoeslag({ partner: !!partners, inkomen, kaleHuur: n(huurSamen), personen: 2 + kinderen.length, volwassenen: 2, leeftijd: 40, jaar })) : 0;
  const samen = partners
    ? { zorgtoeslag: maand(zorgtoeslag({ inkomen, partner: true, jaar })), huurtoeslag: huur, kindgebondenBudget: kinderen.length ? maand(kindgebondenBudget({ inkomen, partner: true, kinderen, jaar })) : 0 }
    : { zorgtoeslag: ikApart.zorgtoeslag + jijApart.zorgtoeslag, huurtoeslag: huur, kindgebondenBudget: ikApart.kindgebondenBudget + jijApart.kindgebondenBudget };
  const som = (r) => Object.values(r).reduce((s, x) => s + x, 0);
  const rijen = Object.keys(KOPPEN).map((k) => ({ id: k, naam: KOPPEN[k], ik: ikApart[k], jij: jijApart[k], apart: ikApart[k] + jijApart[k], samen: samen[k] })).filter((r) => r.apart || r.samen);
  const huurApart = n(a.huur) + n(b.huur);
  return {
    jaar, partners, rijen,
    apart: som(ikApart) + som(jijApart), ik: som(ikApart), jij: som(jijApart), samen: som(samen),
    verschil: som(samen) - som(ikApart) - som(jijApart), // per maand; negatief = samen minder toeslag
    // Toeslag is niet het hele verhaal: samen betaal je meestal één keer huur
    huurVerschil: huurApart && n(huurSamen) ? n(huurSamen) - huurApart : null,
  };
}
