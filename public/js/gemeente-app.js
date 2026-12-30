// Postcode of gemeente → geldende regels van die gemeente. De postcode blijft op
// het apparaat: we laden één tabel voor heel Nederland en zoeken hier.
import { postcodeGemeente, vindGemeente, lijktPostcode, voorGemeente, vraagAanGemeente, LOKALE_THEMAS } from './lokaal.js';
import { postcodes, lokaal, feiten } from './gemeente-data.js';
import { bedragVoor, bedragJaar } from './gemeentefeiten.js';
import { esc, tel, kopieer } from './hulp-gedeeld.js';
import { overzicht, metGemeente, metOpmaak } from './overzicht.js';

const app = document.querySelector('[data-gemeente]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-gemeente-uit]');
  const invoer = form.elements.plaats;
  // /regelingen-gemeente/#woning zet dat onderwerp bovenaan
  const eerst = LOKALE_THEMAS[location.hash.slice(1)] ? location.hash.slice(1) : null;
  const jaar = (d) => (d ? String(d).slice(0, 4) : '');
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
    let tabel;
    let data;
    uit.innerHTML = '<p class="subtiel">Even zoeken…</p>';
    let bedragen = null;
    try { [tabel, data, bedragen] = await Promise.all([postcodes(), lokaal(), feiten().catch(() => null)]); } catch { return fout('Het zoeken lukt nu even niet. Probeer het zo opnieuw.'); }
    const g = lijktPostcode(q) ? postcodeGemeente(tabel, q) : vindGemeente(tabel.namen, q);
    if (!g) return fout(lijktPostcode(q) ? 'Deze postcode kennen we niet. Controleer de cijfers, of vul je gemeente in.' : 'Deze gemeente vinden we niet. Woon je in een dorp? Vul dan je postcode in.');
    const lijst = voorGemeente(data, g) || voorGemeente({ gemeenten: { [g]: {} } }, g);
    if (eerst) lijst.sort((a, b) => (b.id === eerst) - (a.id === eerst));
    const met = lijst.filter((t) => t.regels.length);
    const zonder = lijst.filter((t) => !t.regels.length);
    // Weten we het bedrag van de inkomenstoeslag? Dan staat het er meteen bij
    const f = bedragen?.gemeenten[g];
    const x = bedragVoor(f, 'alleen', bedragen?.norm);
    const bedrag = (t) => (t.id === 'inkomenstoeslag' && x ? `<p><strong>Vanaf ${x.geschat ? 'ongeveer ' : ''}€ ${Math.round(x.bedrag)} per jaar</strong> (bedrag van ${bedragJaar(f, bedragen.norm)}). <a href="${esc(bedragen.paginas[g] || '/individuele-inkomenstoeslag/')}">Bekijk de inkomensgrens</a></p>` : '');
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>Gemeente ${esc(g)}: ${met.length} soorten hulp met eigen regels</h3>
${overzicht() && metGemeente(g) && metOpmaak() ? `<p class="ov-klaar"><strong>${esc(g)} staat in je overzicht.</strong> <a href="/toeslagenradar/">Terug naar mijn overzicht</a></p>` : ''}
<ul class="kansen-raster">${met.map((t) => `<li class="kans k-erbij"><h4>${esc(t.naam)}</h4><p>${esc(t.uitleg)}</p><p class="kans-wanneer">${esc(t.voor)}</p>${bedrag(t)}
<ul class="gem-regels">${t.regels.map((r) => `<li><a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.titel)}</a>${jaar(r.sinds) ? ` <span class="subtiel">(geldt sinds ${jaar(r.sinds)})</span>` : ''}</li>`).join('')}</ul></li>`).join('')}</ul>
${zonder.length ? `<h3>Vraag hier ook naar</h3><p>Hiervoor vonden we geen aparte regel van jouw gemeente. Dat betekent niet dat het er niet is.</p><ul>${zonder.map((t) => `<li><strong>${esc(t.naam)}</strong>${t.altijd ? ' (bestaat in elke gemeente)' : ''}: ${esc(t.uitleg)}</li>`).join('')}</ul>` : ''}
<h3 id="gem-brief">Stuur deze vraag naar je gemeente</h3>
<textarea class="brief-tekst" rows="16" aria-labelledby="gem-brief" readonly>${esc(vraagAanGemeente(g, lijst.filter((t) => ['inkomenstoeslag', 'bijzonder', 'minima', 'kwijtschelding', 'energie'].includes(t.id)).map((t) => t.id)))}</textarea>
<p class="bh-acties">${overzicht() ? '<a class="knop" href="/toeslagenradar/">Terug naar mijn overzicht</a>' : `<a class="knop" href="/toeslagenradar/#gemeente=${encodeURIComponent(g)}">Bekijk alles waar je recht op hebt</a>`} <button type="button" class="knop-licht" data-kopieer>Kopieer de vraag</button> <a class="knop-licht" href="/kansen/">Bekijk ook de landelijke regelingen</a></p>
<p class="subtiel">Uit de officiële regelingenbank van de overheid. De titels zijn van de gemeente zelf. Vraag altijd na of je nog kunt aanvragen.</p>
</div>`;
    kopieer(uit.querySelector('[data-kopieer]'), () => { tel('gemeente-vraag-gekopieerd', 'Vraag aan gemeente'); return uit.querySelector('textarea').value; });
    if (stil) return;
    uit.querySelector('[data-kop]').focus();
    tel('gemeente-gezocht', 'Regelingen per gemeente'); // nooit de gemeente of postcode zelf
  });
  // Weten we je gemeente al uit je overzicht? Dan staat die er vast
  const al = overzicht()?.antwoorden;
  if (al?.gemeente && !invoer.value) { invoer.value = al.gemeente; vanzelf = true; form.requestSubmit(); }
}
