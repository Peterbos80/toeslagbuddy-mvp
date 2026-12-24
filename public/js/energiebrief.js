// Brief aan je energie- of warmtebedrijf: invullen, kopiëren of downloaden.
import { ENERGIE_BRIEVEN, energieBrief } from './brieven-overig.js';
import { esc, tel, kopieer, download } from './hulp-gedeeld.js';

export function zetEnergiebrief(plek, { warmte = false } = {}) {
  const veld = (id, label, attrs = '') => `<div class="mb-veld"><label for="eb-${id}">${label}</label><input id="eb-${id}" name="${id}" autocomplete="off" ${attrs}></div>`;
  plek.innerHTML = `<form class="bm-app" novalidate><div class="mb-velden">
<div class="mb-veld"><label for="eb-soort">Wat wil je schrijven?</label><select id="eb-soort" name="soort">${Object.entries(ENERGIE_BRIEVEN).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></div>
<div class="mb-veld"><label for="eb-waarvoor">Waarvoor is de rekening?</label><select id="eb-waarvoor" name="waarvoor"><option value="warmte"${warmte ? ' selected' : ''}>Stadsverwarming (warmte)</option><option value="energie"${warmte ? '' : ' selected'}>Stroom en gas</option></select></div>
${veld('bedrijf', 'Naam van het bedrijf')}${veld('klantnummer', 'Je klantnummer')}
${veld('bedrag', 'Bedrag van de rekening (€)', 'inputmode="decimal"')}${veld('perMaand', 'Wat kun je per maand betalen? (€)', 'inputmode="decimal"')}
${veld('naam', 'Je naam')}${veld('plaats', 'Je woonplaats')}
</div></form>
<h3 id="eb-kop">Je brief</h3>
<textarea class="brief-tekst" rows="18" aria-labelledby="eb-kop" readonly></textarea>
<p class="bh-acties"><button type="button" class="knop" data-kopieer>Kopieer de brief</button> <button type="button" class="knop-licht" data-download>Download</button></p>
<p class="subtiel">Stuur de brief per e-mail of post en bewaar een kopie. Zo kun je later bewijzen dat je contact hebt opgenomen. Wij bewaren of versturen niets.</p>`;
  const form = plek.querySelector('form');
  const vak = plek.querySelector('textarea');
  const werkBij = () => {
    const d = Object.fromEntries(new FormData(form));
    vak.value = energieBrief({ ...d, warmte: d.waarvoor === 'warmte' }).tekst;
    form.elements.perMaand.closest('.mb-veld').hidden = d.soort !== 'regeling';
  };
  form.addEventListener('input', werkBij);
  form.addEventListener('submit', (e) => e.preventDefault());
  kopieer(plek.querySelector('[data-kopieer]'), () => { tel('brief-energie', 'Brief energiebedrijf'); return vak.value; });
  download(plek.querySelector('[data-download]'), 'brief-energiebedrijf.txt', () => { tel('brief-energie', 'Brief energiebedrijf'); return vak.value; });
  werkBij();
}
