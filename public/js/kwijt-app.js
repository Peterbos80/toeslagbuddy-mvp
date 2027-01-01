// Kwijtschelding: postcode of gemeente → voor welke belastingen kan het hier?
// De postcode blijft op het apparaat: we laden de tabellen en zoeken hier.
import { postcodeGemeente, vindGemeente, lijktPostcode, lokaalUrl } from './lokaal.js';
import { postcodes, hulp } from './gemeente-data.js';
import { ANTWOORD, BELASTINGEN, EXTRA_SPAARGELD, kwijtZin } from './gemeentehulp.js';
import { esc, tel } from './hulp-gedeeld.js';
import { overzicht } from './overzicht.js';

const app = document.querySelector('[data-kwijt]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-kwijt-uit]');
  const invoer = form.elements.plaats;
  const eur = (n) => `€ ${n.toLocaleString('nl-NL')}`;
  const toon = (g) => ({ "'s-Gravenhage": 'Den Haag', "'s-Hertogenbosch": 'Den Bosch' })[g] || g;
  invoer.addEventListener('focus', () => { postcodes().catch(() => {}); }, { once: true });
  let vanzelf = false; // je gemeente stond al in je overzicht: dan zoeken we meteen
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const stil = vanzelf;
    vanzelf = false;
    const q = invoer.value.trim();
    invoer.removeAttribute('aria-invalid');
    const fout = (t) => { invoer.setAttribute('aria-invalid', 'true'); uit.innerHTML = `<p class="melding" role="alert">${t}</p>`; invoer.focus(); };
    if (!q) return fout('Vul je postcode of gemeente in, bijvoorbeeld 3511 AB of Utrecht.');
    let t;
    let d;
    try { [t, d] = await Promise.all([postcodes(), hulp()]); } catch { return fout('Het zoeken lukt nu even niet. Probeer het zo opnieuw, of kijk in de tabel hieronder.'); }
    const g = lijktPostcode(q) ? postcodeGemeente(t, q) : vindGemeente(t.namen, q);
    if (!g) return fout(lijktPostcode(q) ? 'Deze postcode kennen we niet. Controleer de cijfers, of vul je gemeente in.' : 'Deze gemeente vinden we niet. Woon je in een dorp? Vul dan je postcode in.');
    const k = d.gemeenten[g];
    const naam = esc(toon(g));
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>${k?.b ? `Kwijtschelding in ${naam}` : `In ${naam} staat het niet duidelijk in de regel`}</h3>
${k?.b ? `<p>${kwijtZin(k.b)}${k.max ? ` Je krijgt hoogstens ${String(k.max).replace('.', ',')}% van de aanslag kwijt.` : ''}</p>
<ul class="gem-belasting">${Object.entries(k.b).map(([id, v]) => `<li class="gb-${v}"><span>${BELASTINGEN[id]}</span> <strong>${ANTWOORD[v]}</strong></li>`).join('')}</ul>` : '<p>Kwijtschelding bestaat daar meestal wel. Kijk op je aanslag wie de afzender is, en vraag het daar.</p>'}
${k?.s ? `<p><strong>Heb je wat spaargeld?</strong> ${naam} is soepeler dan de landelijke regel.${k.s > 1 ? ` Je mag ${eur(EXTRA_SPAARGELD.alleen)} extra hebben als je alleen woont, en ${eur(EXTRA_SPAARGELD.samen)} als je samenwoont.` : ''}</p>` : ''}
<p class="bh-acties"><a class="knop" href="/toeslagenradar/#gemeente=${encodeURIComponent(toon(g))}">Bekijk alles waar je recht op hebt</a></p>
${k?.n ? `<p class="subtiel"><a href="${esc(lokaalUrl(k.n))}" rel="noopener" target="_blank">Lees de officiële regel van ${naam}</a></p>` : ''}
</div>`;
    if (stil) return;
    uit.querySelector('[data-kop]').focus();
    tel('start-kwijt', 'Kwijtschelding'); // nooit de gemeente of postcode zelf
  });
  const al = overzicht()?.antwoorden;
  if (al?.gemeente && !invoer.value) { invoer.value = al.gemeente; vanzelf = true; form.requestSubmit(); }
}
