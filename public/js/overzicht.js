// Mijn overzicht: je uitslag van de ToeslagenRadar. Alle andere checks lezen hier wat je al invulde
// en vullen het aan, zodat je niets twee keer hoeft in te vullen. Alles staat op dit apparaat: in dit
// tabblad, of langer als je zelf op 'Bewaar' klikte.
const json = (opslag, sleutel) => { try { return JSON.parse(opslag().getItem(sleutel) || 'null'); } catch { return null; } };

// De gemeente die je elders op de site opzocht, komt vanzelf in je overzicht zodra je dat opent
export const GEMEENTE = 'tb-overzicht-gemeente';
export const metGemeente = (g) => { try { sessionStorage.setItem(GEMEENTE, JSON.stringify(g)); return true; } catch { return false; } };

/** @returns {null | {antwoorden: object, n: number, perMaand: number}} null = nog geen uitslag */
export function overzicht() {
  const o = lees();
  const g = o && json(() => sessionStorage, GEMEENTE);
  if (typeof g === 'string') o.antwoorden = { ...o.antwoorden, gemeente: g };
  return o;
}
function lees() {
  const tab = json(() => sessionStorage, 'tb-radar-bezig');
  if (tab?.waar === 'uit' && tab.antwoorden) return { antwoorden: { ...tab.antwoorden, kinderen: (tab.antwoorden.kinderen || []).map((x) => (x === '' || Number.isNaN(Number(x)) ? null : Number(x))) }, n: Number(tab.n) || 0, perMaand: Number(tab.perMaand) || 0 };
  const vast = json(() => localStorage, 'toeslagbuddy-radar-v1');
  return vast?.antwoorden && Array.isArray(vast.ids) ? { antwoorden: vast.antwoorden, n: vast.ids.length, perMaand: Number(vast.perMaand) || 0 } : null;
}

const eur = (x) => `€\u00a0${Math.round(x).toLocaleString('nl-NL')}`;
/** De balk bovenaan elke pagina: met één tik terug naar je overzicht. */
export function zetBalk(o = overzicht()) {
  const kop = document.querySelector('header');
  if (!o || !kop || document.querySelector('.ov-balk') || document.documentElement.lang !== 'nl') return;
  const a = document.createElement('a');
  a.className = 'ov-balk';
  a.href = '/toeslagenradar/';
  a.innerHTML = '<span class="wrap"><span class="ov-terug">Terug naar mijn overzicht</span><span class="ov-som"></span></span>';
  a.querySelector('.ov-som').textContent = `${o.n} ${o.n === 1 ? 'regeling' : 'regelingen'}${o.perMaand >= 1 ? `, ongeveer ${eur(o.perMaand)} per maand` : ''}`;
  kop.after(a);
}

/** Een formulier alvast invullen met wat we weten: alleen lege velden, en we zeggen het erbij. */
export function vulUit(form, velden) {
  let gedaan = false;
  for (const [naam, w] of Object.entries(velden)) {
    const veld = form.elements[naam];
    if (!veld || w === null || w === undefined || w === '' || (veld.type === 'text' && veld.value) || veld.value === String(w)) continue;
    veld.value = String(w);
    if (veld.value === String(w)) gedaan = true;
  }
  if (gedaan) form.insertAdjacentHTML('afterbegin', '<p class="ov-klaar" role="status">Alvast ingevuld met je antwoorden uit je overzicht. Aanpassen mag.</p>');
  return gedaan;
}
export const jaNee = (x) => (x === true ? 'ja' : x === false ? 'nee' : null);
