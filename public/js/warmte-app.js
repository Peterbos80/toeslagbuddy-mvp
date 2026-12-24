// Stadsverwarming: hoogste kosten in 2026 en 2027, en de brief aan het warmtebedrijf
import { maxWarmtekosten } from './warmte.js';
import { zetEnergiebrief } from './energiebrief.js';
import { eur, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';

const brief = document.querySelector('[data-energiebrief]');
if (brief) zetEnergiebrief(brief, { warmte: brief.hasAttribute('data-warmte-brief') });

const app = document.querySelector('[data-warmte]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-warmte-uit]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const gj = getal(d.gj);
    if (meldFouten(form, uit, gj === null || gj <= 0 || gj > 500 ? { gj: 'Vul je verbruik in gigajoule in, bijvoorbeeld 25. Je vindt het op je jaarrekening.' } : {})) return;
    const o = { afleverset: d.afleverset === 'ja' };
    const a = maxWarmtekosten(gj, 2026, o);
    const b = maxWarmtekosten(gj, 2027, o);
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>In 2027 hoogstens ${eur(b.totaal / 12)} per maand</h3>
<p>Dat is hoogstens <strong>${eur((b.totaal - a.totaal) / 12)} per maand meer</strong> dan in 2026.</p>
<dl class="bu-feiten">
<div><dt>Hoogste kosten in 2026</dt><dd>${eur(a.totaal)} per jaar</dd></div>
<div><dt>Hoogste kosten in 2027</dt><dd>${eur(b.totaal)} per jaar</dd></div>
<div><dt>Waarvan vast, ook zonder verbruik</dt><dd>${eur(b.vast)} per jaar</dd></div>
</dl>
<p>Betaal je méér dan dit? Vraag je warmtebedrijf dan om uitleg. <a href="#brief">Maak de brief</a></p>
<p>Is dit te veel voor je? <a href="/noodfonds-energie/">Check of je steun kunt krijgen van het Noodfonds Energie</a>.</p>
<p class="subtiel">Voor verwarming en warm water samen. Je echte prijs staat in de brief van je warmtebedrijf en kan lager zijn.</p>
</div>`;
    naarKop(uit);
    tel('rekenhulp-warmte', 'Rekenhulp stadsverwarming');
  });
}
