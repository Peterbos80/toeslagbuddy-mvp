// Snelcheck "Kan ik recht hebben?" op de startpagina. Werkt live bij elke keuze;
// Daarna gaat de ToeslagenRadar verder met je antwoorden; wie alleen de bedragen wil, springt
// naar de rekenhulp op dezelfde pagina, die dan ook alvast is ingevuld.
import { snelcheck, KLASSEN } from './snelcheck-motor.js';
import { teksten, paginaTaal } from './i18n.js';

const T = teksten(paginaTaal()).site.snelcheck;
const blok = document.querySelector('[data-snelcheck]');
// In de widget (iframe op een andere site) openen links ToeslagBuddy zelf, in een nieuw tabblad.
const widget = !!blok?.hasAttribute('data-widget');
const BASIS = 'https://www.toeslagbuddy.nl';
const naar = (pad) => (widget ? `${BASIS}${pad.replace(/#.*$/, '')}?ref=widget${pad.includes('#') ? pad.slice(pad.indexOf('#')) : ''}` : pad);
const doel = widget ? ' target="_blank" rel="noopener"' : '';
const nieuw = widget ? '<span class="skip"> (opent in nieuw tabblad)</span>' : '';

if (blok) {
  const form = blok.querySelector('form');
  const uit = blok.querySelector('[data-sc-uitkomst]');
  const opvang = blok.querySelector('[data-sc-opvang]');
  const inkomenKop = blok.querySelector('[data-sc-inkomen]');
  blok.hidden = false;

  const antwoorden = () => {
    const fd = new FormData(form);
    return {
      partner: fd.get('partner'),
      klasse: fd.get('klasse'),
      huurt: fd.get('huurt') === 'ja',
      kinderen: fd.get('kinderen') === 'ja',
      opvang: fd.get('opvang') === 'ja',
    };
  };

  const toon = () => {
    const a = antwoorden();
    inkomenKop.textContent = T.inkomen(a.partner === 'ja');
    opvang.hidden = !a.kinderen;
    if (!a.kinderen) opvang.querySelector('input').checked = false;
    if (!a.partner || a.klasse === null) {
      uit.innerHTML = `<p class="sc-leeg">${T.leeg}</p>${paginaTaal() === 'nl' && !widget ? `<p><a class="knop" href="/toeslagenradar/" data-sc-radar>${T.radarBegin}</a></p>` : ''}`;
      return;
    }
    const lijst = snelcheck({ ...a, partner: a.partner === 'ja', klasse: Number(a.klasse) });
    window.tbMeet?.('snelcheck-klaar');
    if (!route && !widget && paginaTaal() === 'nl') { route = import('./radar-route.js'); route.catch(() => {}); }
    uit.innerHTML = `<h3>${T.uitkomstKop}</h3>
<ul class="sc-lijst">${lijst.map((r) => `<li class="sc-${r.kans}"><a href="${naar(T.urls[r.id])}"${doel}><span class="sc-naam">${T.namen[r.id]}</span><span class="sc-kans">${T.kans[r.kans]}</span>${nieuw}</a></li>`).join('')}</ul>
${paginaTaal() === 'nl' ? `<p><a class="knop" href="${naar('/toeslagenradar/')}"${doel} data-sc-radar>${T.radarKnop} →${nieuw}</a></p>
<p class="sc-radar"><a href="${widget ? naar('/#check') : '#check'}"${doel} data-sc-verder>${T.alleenBedrag}${nieuw}</a></p>` : `<p><a class="knop" href="${widget ? naar('/#check') : '#check'}"${doel} data-sc-verder>${T.verder} →${nieuw}</a></p>`}
<p class="sc-voet">${paginaTaal() === 'nl' ? (widget ? T.voetWidget : T.voetRadar) : T.voet}</p>`;
  };

  // De volledige check alvast invullen met wat we al weten
  const vulIn = () => {
    const a = antwoorden();
    const check = document.querySelector('form[data-calc=alles]');
    if (!check) return;
    const zet = (name, waarde) => {
      const r = check.querySelector(`[name=${name}][value=${waarde}]`);
      if (r && !r.checked) {
        r.checked = true;
        r.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };
    if (a.partner) zet('partner', a.partner);
    zet('huurt', a.huurt ? 'ja' : 'nee');
    const kids = check.querySelector('[name=aantalKinderen]');
    if (kids && a.kinderen && !(Number(kids.value) > 0)) {
      kids.value = '1';
      kids.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (a.opvang) zet('gebruiktOpvang', 'ja');
  };

  form.addEventListener('change', toon);
  let route = null; // pas laden als er een uitkomst staat
  uit.addEventListener('click', async (e) => {
    if (e.target.closest('[data-sc-verder]')) vulIn();
    if (e.target.closest('[data-sc-radar]') && !widget) {
      const a = antwoorden();
      if (!a.partner || a.klasse === null) return; // nog niets te zeggen over kinderen of huur: de Radar vraagt alles zelf
      e.preventDefault();
      try { sessionStorage.setItem('tb-radar-mee', JSON.stringify((await (route || import('./radar-route.js'))).uitSnelcheck(a))); } catch { /* opslag uit */ }
      location.href = '/toeslagenradar/';
    }
  });
  // Heb je al een overzicht? Dan staan die antwoorden hier vast; anders zou een lege keuze ze wissen
  toon();
  if (!widget && paginaTaal() === 'nl') import('./overzicht.js').then((m) => {
    const al = m.overzicht()?.antwoorden;
    if (!al || form.querySelector(':checked')) return;
    const zet = (naam, w) => { const x = form.querySelector(`[name=${naam}][value="${w}"]`); if (x) x.checked = true; };
    if (typeof al.partner === 'boolean') zet('partner', al.partner ? 'ja' : 'nee');
    if (al.wonen === 'huur') zet('huurt', 'ja');
    if (al.kinderen?.length || al.aantal) zet('kinderen', 'ja');
    if (al.opvang) zet('opvang', 'ja');
    if (typeof al.inkomen === 'number') zet('klasse', KLASSEN.findIndex(([van, tot], i) => al.inkomen >= van && (i === KLASSEN.length - 1 || al.inkomen < tot)));
    toon();
  }).catch(() => {});
}
