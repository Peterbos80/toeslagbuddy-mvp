// Opslag van Mijn Buddy op dit apparaat (localStorage). Eén plek, zodat ook
// BriefBuddy een datum kan bewaren. Nooit stil verlies: wie bewaart, krijgt terug
// of het lukte, en onleesbare gegevens worden eerst apart gezet.
import { schoonProfiel, schoonEigen, PROFIEL_LEEG } from './buddy.js';

export const SLEUTEL = 'toeslagbuddy-buddy-v1';
export const KAPOT = `${SLEUTEL}-kapot`;
export const leeg = () => ({ profiel: schoonProfiel(PROFIEL_LEEG), gedaan: [], eigen: [] });
export const schoon = (d) => ({
  profiel: schoonProfiel(d?.profiel || PROFIEL_LEEG),
  gedaan: Array.isArray(d?.gedaan) ? d.gedaan.filter((x) => typeof x === 'string').slice(0, 500) : [],
  eigen: schoonEigen(d?.eigen),
});
/** Een gegevensbestand van Mijn Buddy heeft een profiel. Al het andere weigeren we. */
export const isBuddy = (d) => !!d && typeof d === 'object' && !!d.profiel && typeof d.profiel === 'object' && !Array.isArray(d.profiel);

/** @returns {{staat:object, toestand:'goed'|'leeg'|'kapot'|'dicht'}} dicht = de browser laat geen opslag toe */
export function lees() {
  let ruw = null;
  try { ruw = localStorage.getItem(SLEUTEL); } catch { return { staat: leeg(), toestand: 'dicht' }; }
  if (ruw === null) {
    try { localStorage.setItem(`${SLEUTEL}-proef`, '1'); localStorage.removeItem(`${SLEUTEL}-proef`); } catch (e) { return { staat: leeg(), toestand: e?.name === 'QuotaExceededError' && localStorage.length ? 'vol' : 'dicht' }; }
    return { staat: leeg(), toestand: 'leeg' };
  }
  try {
    const d = JSON.parse(ruw);
    if (!isBuddy(d)) throw new Error('geen Mijn Buddy');
    return { staat: schoon(d), toestand: 'goed' };
  } catch {
    // Niet weggooien: apart zetten, zodat de bezoeker het nog kan downloaden
    try { localStorage.setItem(KAPOT, ruw); localStorage.removeItem(SLEUTEL); } catch { /* dan blijft het staan */ }
    return { staat: leeg(), toestand: 'kapot' };
  }
}

/** @returns {'goed'|'vol'|'dicht'} */
export function schrijf(staat) {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify({ versie: 1, bijgewerkt: new Date().toISOString(), ...staat }));
    return 'goed';
  } catch (e) {
    return /quota/i.test(e?.name || '') ? 'vol' : 'dicht';
  }
}

/** Een datum uit een andere hulp erbij zetten. @returns {'goed'|'staat-er-al'|'vol'|'dicht'} */
export function voegDatumToe(moment) {
  const [nieuw] = schoonEigen([moment]);
  if (!nieuw) return 'dicht';
  const { staat, toestand } = lees();
  if (toestand === 'dicht' || toestand === 'vol') return toestand;
  if (staat.eigen.some((x) => x.id === nieuw.id)) return 'staat-er-al';
  staat.eigen.push(nieuw);
  return schrijf({ ...staat, eigen: schoonEigen(staat.eigen) });
}
