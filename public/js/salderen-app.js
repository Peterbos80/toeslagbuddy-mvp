// Rekenhulp einde salderen: wat kost het je vanaf 2027, en wat levert zelf
// meer stroom gebruiken (of een thuisbatterij) op? Alles blijft in de browser.
import { salderen } from './salderen.js';

const app = document.querySelector('[data-salderen]');
const euro = (x) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(x);
const cent = (x) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x);
const NAMEN = { terug: 'teruggeleverde stroom', afname: 'stroom van het net', prijs: 'stroomprijs', vergoeding: 'terugleververgoeding', kosten: 'terugleverkosten' };

if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-salderen-uitkomst]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const r = salderen(d);
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (r.fouten.length) {
      r.fouten.forEach((f) => form.elements[f]?.setAttribute('aria-invalid', 'true'));
      uit.innerHTML = `<p class="melding" role="alert">Vul een geldig getal in bij: ${r.fouten.map((f) => NAMEN[f]).join(', ')}. Prijzen in euro per kWh, bijvoorbeeld 0,28.</p>`;
      form.elements[r.fouten[0]]?.focus();
      return;
    }
    const meer = r.verschilPerJaar > 0;
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-salderen-kop>${meer ? `Vanaf 2027 ongeveer ${euro(r.verschilPerJaar)} per jaar duurder` : 'Vanaf 2027 verandert er voor jou weinig'}</h3>
<p>${meer ? `Dat is ongeveer <strong>${euro(r.verschilPerMaand)} per maand</strong>, als je evenveel stroom opwekt, gebruikt en teruglevert als nu.` : 'Met deze bedragen levert terugleveren je vanaf 2027 ongeveer evenveel op als nu.'}</p>
<dl class="bu-feiten">
<div><dt>Waarde van je teruglevering tot en met 2026</dt><dd>${euro(r.waardeOud)} per jaar</dd></div>
<div><dt>Waarde vanaf 2027</dt><dd>${euro(r.waardeNieuw)} per jaar</dd></div>
<div><dt>Eén teruggeleverde kWh levert vanaf 2027 op</dt><dd>${cent(r.netto)}</dd></div>
</dl>
${r.nettoNegatief ? '<p class="bh-spoed"><strong>Terugleveren kost je geld:</strong> je terugleverkosten zijn hoger dan je vergoeding. Vergelijk contracten en gebruik je stroom zo veel mogelijk zelf.</p>' : ''}
<h3>Zelf meer stroom gebruiken</h3>
<p>Elke kWh die je zelf gebruikt in plaats van teruglevert, scheelt je <strong>${cent(r.perExtraKwh)}</strong>: je hoeft die stroom dan niet te kopen, en je mist alleen de netto vergoeding.</p>
${r.extra > 0 ? `<p>Gebruik je ${r.extra.toLocaleString('nl-NL')} kWh per jaar extra zelf, dan bespaar je ongeveer <strong>${euro(r.besparingExtra)} per jaar</strong>.${r.terugverdienjaren ? ` Een thuisbatterij van die prijs verdien je zo in ongeveer <strong>${String(r.terugverdienjaren).replace('.', ',')} jaar</strong> terug.` : ''}</p>
<p class="subtiel">Ruwe schatting: zonder het verlies bij het opslaan in een batterij, slijtage en prijsveranderingen. Vraag de leverancier hoeveel kWh de batterij per jaar echt verschuift en hoe lang hij meegaat.</p>` : '<p class="subtiel">Vul hierboven in hoeveel kWh je extra zelf kunt gebruiken (en eventueel de prijs van een thuisbatterij) om te zien wat het oplevert.</p>'}
<p class="subtiel">Dit is een indicatie met de bedragen die je zelf invult. Je echte kosten hangen af van je contract.</p>
</div>`;
    uit.querySelector('[data-salderen-kop]').focus();
    try { window.goatcounter?.count?.({ path: 'rekenhulp-salderen', title: 'Rekenhulp einde salderen', event: true }); } catch { /* meten mag niets breken */ }
  });
}
