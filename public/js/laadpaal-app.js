// Vergoeding voor thuisladen
import { laadvergoeding } from './laadpaal.js';
import { eur, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';

const app = document.querySelector('[data-laadpaal]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-laadpaal-uit]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const kwh = getal(d.kwh);
    const deel = d.deel ? getal(d.deel) : 0;
    const afname = d.afname ? getal(d.afname) : 0;
    const fouten = {};
    if (kwh === null || kwh <= 0 || kwh > 100000) fouten.kwh = 'Vul in hoeveel kWh je per jaar thuis laadt, bijvoorbeeld 3000.';
    if (afname === null || afname < 0) fouten.afname = 'Vul je totale afname in als getal, of laat het leeg.';
    if (deel === null || deel < 0 || deel > 100) fouten.deel = 'Vul een percentage in tussen 0 en 100, of laat het leeg.';
    if (meldFouten(form, uit, fouten)) return;
    const r = laadvergoeding({ kwh, afname, deel });
    uit.innerHTML = `<div class="bu-uitkomst"><h3 tabindex="-1" data-kop>Ongeveer ${eur(r.netto)} per jaar${deel ? '' : ', vóór de kosten van de tussenpersoon'}</h3>
<dl class="bu-feiten"><div><dt>Stroom die meetelt</dt><dd>${r.telt.toLocaleString('nl-NL')} kWh</dd></div><div><dt>Opbrengst bij € 0,10 per kWh</dt><dd>${eur(r.bruto)}</dd></div>${deel ? `<div><dt>Deel van de tussenpersoon</dt><dd>${eur(r.kosten)}</dd></div>` : ''}</dl>
${r.begrensd ? '<p>Je laadt meer dan je van het net afneemt. Alleen de stroom die je van het net haalt, telt mee.</p>' : ''}
<p>Vraag de tussenpersoon welk bedrag per kWh je echt krijgt en wanneer je het krijgt. Je zit er minstens een kalenderjaar aan vast.</p>
<p class="subtiel">Schatting met het gemiddelde dat de Rijksoverheid noemt. De prijs verandert met de markt.</p></div>`;
    naarKop(uit);
    tel('rekenhulp-laadpaal', 'Rekenhulp thuisladen');
  });
}
