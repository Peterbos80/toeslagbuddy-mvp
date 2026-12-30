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
let opmaak = null;
/** De opmaak laden we alleen voor wie een overzicht heeft; alle anderen hoeven hem niet op te halen. */
export function metOpmaak() {
  opmaak ||= new Promise((klaar) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = `/css/overzicht.css?v=${new URL(import.meta.url).searchParams.get('v') || ''}`;
    l.onload = l.onerror = klaar;
    document.head.append(l);
  });
  return opmaak;
}
/** De balk bovenaan elke pagina: met één tik terug naar je overzicht. */
export function zetBalk(o = overzicht()) {
  const kop = document.querySelector('header');
  if (!o || !kop || document.querySelector('.ov-balk') || document.documentElement.lang !== 'nl') return;
  const a = document.createElement('a');
  a.className = 'ov-balk';
  a.href = '/toeslagenradar/';
  a.innerHTML = '<span class="wrap"><span class="ov-terug">Terug naar mijn overzicht</span><span class="ov-som"></span></span>';
  a.querySelector('.ov-som').textContent = `${o.n} ${o.n === 1 ? 'regeling' : 'regelingen'}${o.perMaand >= 1 ? `, ongeveer ${eur(o.perMaand)} per maand` : ''}`;
  metOpmaak().then(() => kop.after(a));
}

const meld = (form) => { metOpmaak(); form.insertAdjacentHTML('afterbegin', '<p class="ov-klaar" role="status">Alvast ingevuld met je antwoorden uit je overzicht. Aanpassen mag.</p>'); };

/** Een formulier alvast invullen met wat we weten: alleen lege velden, en we zeggen het erbij. */
export function vulUit(form, velden) {
  let gedaan = false;
  for (const [naam, w] of Object.entries(velden)) {
    const veld = form.elements[naam];
    if (!veld || w === null || w === undefined || w === '' || (veld.type === 'text' && veld.value) || veld.value === String(w)) continue;
    veld.value = String(w);
    if (veld.value === String(w)) gedaan = true;
  }
  if (gedaan) meld(form);
  return gedaan;
}
export const jaNee = (x) => (x === true ? 'ja' : x === false ? 'nee' : null);

/** Voor de rekenhulpen: velden om in te vullen en het blok onder de uitkomst. null = nog geen overzicht. */
export function voorRekenhulp() {
  const o = overzicht();
  return o && {
    velden: async (calc) => (await import('./radar-route.js')).veldenVoor(calc, o.antwoorden),
    meld,
    blok: `<section class="naar-radar" aria-labelledby="nr-kop"><h3 id="nr-kop">Zet dit in je overzicht</h3>
<p>We vullen aan wat je hier invulde. Je andere antwoorden blijven staan.</p>
<p><a class="knop" href="/toeslagenradar/" data-naar-radar>Zet in mijn overzicht</a></p></section>`,
  };
}

/** De Snelcheck begint met wat we al weten; anders zou een lege keuze een antwoord wissen. */
export function vulSnelcheck(form, klassen) {
  const al = overzicht()?.antwoorden;
  if (!al || form.querySelector(':checked')) return false;
  const zet = (naam, w) => { const x = form.querySelector(`[name=${naam}][value="${w}"]`); if (x) x.checked = true; };
  if (typeof al.partner === 'boolean') zet('partner', al.partner ? 'ja' : 'nee');
  if (al.wonen === 'huur') zet('huurt', 'ja');
  if (al.kinderen?.length || al.aantal) zet('kinderen', 'ja');
  if (al.opvang) zet('opvang', 'ja');
  if (typeof al.inkomen === 'number') zet('klasse', klassen.findIndex(([van, tot], i) => al.inkomen >= van && (i === klassen.length - 1 || al.inkomen < tot)));
  return true;
}
