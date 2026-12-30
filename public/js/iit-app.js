// Individuele inkomenstoeslag: postcode of gemeente → bedrag en inkomensgrens.
// De postcode blijft op het apparaat: we laden de tabellen en zoeken hier.
import { postcodeGemeente, vindGemeente, lijktPostcode, lokaalUrl } from './lokaal.js';
import { postcodes, feiten } from './gemeente-data.js';
import { bedragVoor, grensVoor, bedragJaar, isOud } from './gemeentefeiten.js';
import { esc, tel } from './hulp-gedeeld.js';
import { overzicht, metGemeente } from './overzicht.js';

const app = document.querySelector('[data-iit]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-iit-uit]');
  const invoer = form.elements.plaats;
  const eur = (n) => `€ ${Math.round(n).toLocaleString('nl-NL')}`;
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
    try { [t, d] = await Promise.all([postcodes(), feiten()]); } catch { return fout('Het zoeken lukt nu even niet. Probeer het zo opnieuw, of kijk in de tabel hieronder.'); }
    const g = lijktPostcode(q) ? postcodeGemeente(t, q) : vindGemeente(t.namen, q);
    if (!g) return fout(lijktPostcode(q) ? 'Deze postcode kennen we niet. Controleer de cijfers, of vul je gemeente in.' : 'Deze gemeente vinden we niet. Woon je in een dorp? Vul dan je postcode in.');
    const wie = form.elements.wie.value;
    const f = d.gemeenten[g];
    const naam = toon(g);
    const x = bedragVoor(f, wie, d.norm);
    const jaar = Number(d.norm.vanaf.slice(0, 4));
    const grens = grensVoor(f, wie.startsWith('samen'), d.norm);
    const pagina = d.paginas[g];
    const kop = x ? `In ${naam} krijg je ${x.geschat ? 'ongeveer ' : ''}${eur(x.bedrag)} per jaar` : `Gemeente ${naam} noemt het bedrag niet duidelijk`;
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>${esc(kop)}</h3>
<p>${x ? (isOud(f, jaar) ? `Dit bedrag komt uit de regel van ${bedragJaar(f, d.norm)}. De gemeente mag het elk jaar verhogen. Waarschijnlijk krijg je nu meer.` : x.geschat ? 'Uitgerekend met het percentage uit de regel en de bijstandsnorm van nu.' : 'Dit bedrag staat in de regel van de gemeente.') : 'De toeslag bestaat wel, want dat staat in de wet. Vraag je gemeente naar het bedrag.'}${f?.k && wie !== 'alleen' ? ' Heb je kinderen? Dan geldt vaak een ander bedrag.' : ''}</p>
${grens ? `<p><strong>Je inkomen mag hoogstens ongeveer ${eur(grens)} netto per maand zijn</strong>, met vakantiegeld. Dat is ${f.g}% van de bijstandsnorm.${f.j ? ` Je inkomen moet al ${f.j} jaar zo laag zijn.` : ''}</p>` : ''}
<p class="bh-acties">${overzicht() && metGemeente(g) ? '<a class="knop" href="/toeslagenradar/">Terug naar mijn overzicht</a>' : `<a class="knop" href="/toeslagenradar/#gemeente=${encodeURIComponent(naam)}">Bekijk alles waar je recht op hebt</a>`}${pagina ? ` <a class="knop-licht" href="${esc(pagina)}">Zo vraag je het aan in ${esc(naam)}</a>` : ` <a class="knop-licht" href="/regelingen-gemeente/">Meer hulp van je gemeente</a>`}</p>
${f?.n ? `<p class="subtiel"><a href="${esc(lokaalUrl(f.n))}" rel="noopener" target="_blank">Lees de officiële regel van ${esc(naam)}</a></p>` : ''}
</div>`;
    if (stil) return;
    uit.querySelector('[data-kop]').focus();
    tel('start-iit', 'Individuele inkomenstoeslag'); // nooit de gemeente of postcode zelf
  });
  // Weten we je gemeente al uit je overzicht? Dan staat die er vast
  const al = overzicht()?.antwoorden;
  if (al?.partner === true) form.elements.wie.value = (al.kinderen || []).length ? 'samenkind' : 'samen';
  else if ((al?.kinderen || []).length) form.elements.wie.value = 'ouder';
  if (al?.gemeente && !invoer.value) { invoer.value = al.gemeente; vanzelf = true; form.requestSubmit(); }
}
