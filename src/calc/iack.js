// Inkomensafhankelijke combinatiekorting (IACK): de korting volgens de tabel van
// de Belastingdienst, en wat je er in de praktijk aan overhoudt. Een korting
// krijg je namelijk nooit terug boven de belasting die je betaalt.
// Bron van alle tabellen: belastingdienst.nl (gecontroleerd op 27 december 2026).
export const IACK = {
  2026: {
    drempel: 6239, vol: 32711, perc: 0.1145, max: 3032,
    schijven: [[38883, 0.3575], [78426, 0.3756], [Infinity, 0.495]],
    ahk: { max: 3115, vanaf: 29736, perc: 0.06398, nul: 78426 },
    ak: [[11965, 0, 0.08324, 0], [25845, 996, 0.31009, 11965], [45592, 5300, 0.0195, 25845], [132920, 5685, -0.0651, 45592]],
  },
  2027: {
    drempel: 6336, vol: 31891, perc: 0.1145, max: 2927,
    schijven: [[39337, 0.3584], [80819, 0.3802], [Infinity, 0.495]],
    ahk: { max: 3164, vanaf: 30910, perc: 0.0634, nul: 80819 },
    ak: [[12438, 0, 0.08273, 0], [26865, 1029, 0.30297, 12438], [47784, 5400, 0.01869, 26865], [136740, 5791, -0.0651, 47784]],
  },
};
export const IACK_JAREN = Object.keys(IACK).map(Number);
// Wat de korting in eerdere jaren hoogstens was (tabellen Belastingdienst)
export const IACK_MAX = { 2025: 2986, 2026: 3032, 2027: 2927 };

export function belastingBox1(inkomen, jaar) {
  let onder = 0;
  let som = 0;
  for (const [tot, perc] of IACK[jaar].schijven) {
    if (inkomen > onder) som += (Math.min(inkomen, tot) - onder) * perc;
    onder = tot;
  }
  return som;
}
export function arbeidskorting(inkomen, jaar) {
  for (const [tot, vast, perc, vanaf] of IACK[jaar].ak) if (inkomen <= tot) return Math.max(0, vast + perc * (inkomen - vanaf));
  return 0;
}
export function algemeneHeffingskorting(inkomen, jaar) {
  const a = IACK[jaar].ahk;
  return inkomen > a.nul ? 0 : Math.max(0, a.max - Math.max(0, inkomen - a.vanaf) * a.perc);
}
export function iackTabel(inkomen, jaar) {
  const t = IACK[jaar];
  if (inkomen <= t.drempel) return 0;
  return inkomen >= t.vol ? t.max : Math.min(t.max, t.perc * (inkomen - t.drempel));
}

/**
 * Voor werknemers met alleen loon, jonger dan de AOW-leeftijd.
 * @param {{ jaar: number, inkomen: number, partner: boolean, inkomenPartner?: number, kind: boolean, thuis: boolean }} v
 *   kind = op 1 januari jonger dan 12; thuis = minstens 6 maanden in je huishouden (of co-ouder)
 */
export function iack({ jaar = 2027, inkomen = 0, partner = false, inkomenPartner = 0, kind = true, thuis = true } = {}) {
  const t = IACK[jaar];
  if (!t) throw new Error(`geen tabel voor ${jaar}`);
  if (!kind) return { recht: false, reden: `Je kind moet op 1 januari ${jaar} jonger zijn dan 12 jaar.` };
  if (!thuis) return { recht: false, reden: 'Je kind moet minstens 6 maanden van het jaar bij jouw huishouden horen, of jullie zijn co-ouder.' };
  if (inkomen <= t.drempel) return { recht: false, reden: `Je verdient in ${jaar} niet meer dan € ${t.drempel.toLocaleString('nl-NL')} met werk.` };
  if (partner && inkomen > inkomenPartner) return { recht: false, bijPartner: inkomenPartner > t.drempel, reden: 'De korting is voor de partner met het laagste inkomen uit werk.' };
  const korting = Math.round(iackTabel(inkomen, jaar));
  const zonder = Math.max(0, belastingBox1(inkomen, jaar) - algemeneHeffingskorting(inkomen, jaar) - arbeidskorting(inkomen, jaar));
  const voordeel = Math.min(korting, Math.round(zonder));
  return { recht: true, jaar, korting, belasting: Math.round(zonder), voordeel, beperkt: voordeel < korting, perMaand: Math.round(voordeel / 12), gelijk: partner && inkomen === inkomenPartner };
}
