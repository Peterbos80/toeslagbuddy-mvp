// Rekenhulp op /brief-incassobureau/: kloppen de incassokosten? Alles op het apparaat, niets gaat weg.
import { toetsKosten, HOOGSTE_REKENING } from './incassokosten.js';
import { euro } from './toeslagen.js';

const form = document.querySelector('[data-incasso]');
const bedrag = (n) => euro(n, Number.isInteger(n) ? 0 : 2);
let geteld = false;

if (form) {
  const uit = form.querySelector('[data-incasso-uitkomst]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const getal = (n) => form.elements[n].value.replace(',', '.').trim();
    const r = toetsKosten(getal('rekening'), getal('kosten') === '' ? null : getal('kosten'));
    if (!r) {
      uit.innerHTML = `<p class="melding" role="alert">Vul het bedrag van de rekening in, zonder de extra kosten. We rekenen tot ${bedrag(HOOGSTE_REKENING)}.</p>`;
      form.elements.rekening.focus();
      return;
    }
    const oordeel = {
      '': '',
      mag: '<p><strong>Dit bedrag mag.</strong> Het is niet hoger dan het maximum.</p>',
      btw: `<p><strong>Dit mag alleen met btw.</strong> Btw over de kosten mag alleen als het bedrijf van de rekening zelf geen btw betaalt. Vraag het incassobureau om dat uit te leggen.</p>`,
      'te-hoog': `<p class="bh-te-laat"><strong>Dit is ${bedrag(r.teveel || 0)} te veel.</strong></p><p>Laat het incassobureau en het bedrijf schriftelijk weten dat je de kosten te hoog vindt. Kom je er samen niet uit? Dan kun je de rekening en alleen het maximum betalen. Laat ook dat schriftelijk weten. Hieronder maak je de brief.</p>`,
    }[r.oordeel];
    uit.innerHTML = `<div class="bm-advies"><p>De incassokosten mogen hoogstens <strong>${bedrag(r.max)}</strong> zijn.</p>${oordeel}</div>`;
    if (!geteld) { geteld = true; try { window.goatcounter.count({ path: 'briefbuddy-stap-incassokosten', title: 'BriefBuddy', event: true }); } catch { /* tellen mag nooit de hulp breken */ } }
  });
}
