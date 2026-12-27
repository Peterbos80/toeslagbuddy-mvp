// Voorlezen alleen met stemmen die op het apparaat zelf draaien (localService).
// Netwerkstemmen (zoals de 'Google'-stemmen in Chrome) kunnen de voorgelezen
// tekst, met persoonlijke bedragen, naar een server sturen. Die gebruiken we niet.
// Klinkt de stem van het apparaat als een robot, dan lezen we niet voor (echte-stem.js).
import { kiesLokaleStem } from './echte-stem.js';

const heeftSpraak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

/** De lokale stem in deze browser, of null (dan geen voorleesknop en geen geluid). */
export function lokaleStem(lang = 'nl-NL') {
  if (!heeftSpraak()) return null;
  try {
    return kiesLokaleStem(window.speechSynthesis.getVoices(), lang);
  } catch {
    return null;
  }
}

/** Roept terug zodra de stemmen (opnieuw) geladen zijn; Chrome laadt ze later. */
export function bijStemmen(terug) {
  if (!heeftSpraak()) return;
  terug();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', terug);
  } catch {
    /* oude browsers: alleen de eerste controle */
  }
}

/**
 * Leest een tekst voor, maar alleen met een stem in de juiste taal die op het apparaat zelf staat.
 * Zonder zo'n stem blijft het stil: de standaardstem is vaak Engels en maakt Nederlands onverstaanbaar.
 */
export function leesVoor(tekst, lang = 'nl-NL') {
  const stem = lokaleStem(lang);
  if (!stem) return false;
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = stem.lang.replace('_', '-');
  u.voice = stem;
  u.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

/** Maakt van een knop een voorleesknop: verborgen zonder passende stem, nog een keer drukken stopt. */
export function voorleesKnop(knop, tekst, lang = 'nl-NL') {
  if (!knop) return;
  bijStemmen(() => { knop.hidden = !lokaleStem(lang); });
  knop.addEventListener('click', () => {
    if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
    else if (!leesVoor(tekst(), lang)) knop.hidden = true;
  });
}

// Zinnen die vooraf zijn ingesproken (public/stem/opnames.json, gemaakt met scripts/video/stem_vox.py)
let opnames = null;
/** Geluidsbestanden bij deze zinnen, op volgorde; null als er een zin ontbreekt. */
export async function opnamesVoor(zinnen) {
  if (!opnames) opnames = fetch('/stem/opnames.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const lijst = (await opnames).zinnen || {};
  const uit = zinnen.map((z) => lijst[z]);
  return uit.length && uit.every(Boolean) ? uit : null;
}
