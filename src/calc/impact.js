// "Geldt dit voor mij?": wat doet een hoger (of lager) inkomen met je toeslagen?
// Rekent twee keer met dezelfde rekenmotor als de rekenhulpen: één keer met het
// inkomen waar je toeslag nu op gebaseerd is, en één keer met het nieuwe inkomen.
// Werkt in Node en in de browser; er wordt niets verstuurd.
import { allesCheck, REKENJAREN } from './toeslagen.js';

const NAMEN = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };
const getal = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };

/** '4, 9 en 15' → [4, 9, 15] (alleen kinderen tot 18) */
export const leeftijden = (tekst) => (String(tekst || '').match(/\d+/g) || []).map(Number).filter((n) => n < 18).slice(0, 10);

/**
 * @param {object} i
 * @param {number} i.inkomen  jaarinkomen (bruto, samen met partner) waar je toeslag nu op gebaseerd is
 * @param {number} i.erbij    bruto per maand erbij; negatief als je inkomen daalt
 * @param {number} [i.vanaf]  maand waarin het ingaat (1 = januari)
 */
export function impact({ inkomen, erbij, vanaf = 1, partner = false, aow = false, huurt = false, kaleHuur = 0, kinderen = [], jaar = REKENJAREN[0] }) {
  const maanden = 13 - Math.min(12, Math.max(1, Math.round(getal(vanaf)) || 1));
  const oudInkomen = Math.max(0, getal(inkomen));
  const nieuwInkomen = Math.max(0, Math.round(oudInkomen + getal(erbij) * maanden));
  const basis = { partner, aow, leeftijd: aow ? 70 : 40, vermogen: 0, huurt, kaleHuur: getal(kaleHuur), kinderen, jaar };
  const voor = allesCheck({ ...basis, inkomen: oudInkomen });
  const na = allesCheck({ ...basis, inkomen: nieuwInkomen });
  const perJaar = (r) => (r && r.recht ? r.perJaar : 0);
  const toeslagen = Object.keys(NAMEN).filter((k) => voor[k] || na[k]).map((k) => {
    const oud = perJaar(voor[k]);
    const nieuw = perJaar(na[k]);
    return { id: k, naam: NAMEN[k], oud: Math.round(oud), nieuw: Math.round(nieuw), verschil: Math.round(nieuw - oud), stopt: oud > 0 && nieuw === 0, begint: oud === 0 && nieuw > 0 };
  });
  const verschil = toeslagen.reduce((s, t) => s + t.verschil, 0);
  const extra = nieuwInkomen - oudInkomen;
  return {
    jaar,
    maanden,
    oudInkomen,
    nieuwInkomen,
    extra,
    toeslagen,
    verschil, // per jaar; negatief = minder toeslag
    perMaand: Math.round(verschil / 12),
    // Zoveel moet je terugbetalen als je het niet doorgeeft
    terug: verschil < 0 ? -verschil : 0,
    // Zoveel loop je mis (of krijg je pas achteraf) als je een daling niet doorgeeft
    mis: verschil > 0 ? verschil : 0,
    per100: extra > 0 ? Math.round((-verschil / extra) * 100) : null,
    recht: toeslagen.some((t) => t.oud > 0 || t.nieuw > 0),
  };
}
