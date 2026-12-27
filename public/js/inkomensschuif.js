// Inkomensschuif: laat de lijn, het bolletje en het bedrag meebewegen. De bedragen staan al in de
// pagina (src/site/inkomensschuif.js). Er wordt niets opgeslagen of verstuurd; alleen dat iemand
// de schuif gebruikte telt één keer mee, zonder het gekozen inkomen.
import { tekenLijn, samen, hoogte } from './inkomenslijn.js';
import { tel } from './hulp-gedeeld.js';

document.querySelectorAll('[data-schuif]').forEach((el) => {
  const d = JSON.parse(el.querySelector('[data-is-data]').textContent);
  const schuif = el.querySelector('input[type=range]'), svg = el.querySelector('svg'), nu = el.querySelector('.is-nu'), punt = nu.querySelector('i');
  const zin = el.querySelector('[data-is-zin]'), uit = el.querySelector('[data-is-bedrag]'), na = el.querySelector('[data-is-na]');
  const geld = (n) => (d.taal === 'en' ? `€${n.toLocaleString('en-GB')}` : `€\u00a0${n.toLocaleString('nl-NL')}`);
  const gekozen = (naam) => Number(el.querySelector(`input[name="is-${d.id}-${naam}"]:checked`)?.value || 0);
  let geteld = false;
  const toon = (nieuweLijn) => {
    const s = gekozen('situatie'), reeksen = d.data[s][gekozen('huur')], i = Number(schuif.value), waarde = samen(reeksen)[i];
    if (nieuweLijn) svg.innerHTML = tekenLijn(reeksen, d.max, d.kleuren);
    const inkomen = geld(d.van + i * d.stap), bedrag = d.eenheid === 'maand' ? geld(waarde) : `${String(Math.round(waarde * 10) / 10).replace('.', d.taal === 'en' ? '.' : ',')}%`;
    nu.style.left = `${(i / schuif.max) * 100}%`;
    schuif.style.setProperty('--deel', `${(i / schuif.max) * 100}%`);
    punt.style.top = `${hoogte(waarde, d.max)}%`;
    zin.innerHTML = (d.samen[s] ? d.t.metSamen : d.t.met).replace('{i}', inkomen);
    uit.textContent = bedrag;
    na.textContent = waarde ? d.t.na : d.t.niets;
    uit.hidden = !waarde;
    schuif.setAttribute('aria-valuetext', `${inkomen}: ${waarde ? `${bedrag} ${d.t.na}` : d.t.niets}`);
  };
  el.addEventListener('input', (e) => {
    toon(e.target !== schuif);
    if (!geteld) { geteld = true; tel(`schuif-${d.id}`, 'Inkomensschuif gebruikt'); }
  });
  el.querySelectorAll('.is-keuze').forEach((k) => { k.hidden = false; });
  schuif.hidden = false;
  el.classList.add('aan');
  toon(true);
});
