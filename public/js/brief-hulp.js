// Keuzehulp "Brief van Dienst Toeslagen": kies je brief, zie wat je moet doen
// en vóór welke datum, en zet die datum in je agenda. Plus de rekenhulp voor
// de betalingsregeling. Alles draait op het apparaat; er gaat niets weg.
import { BRIEVEN, termijnVan, betalingsregeling, MAX_MAANDEN } from './terugbetalen.js';
import { ics, googleAgendaUrl, datumTekst, dagenTot } from './buddy.js';
import { euro } from './toeslagen.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bedrag = (n) => euro(n, Number.isInteger(n) ? 0 : 2);
const app = document.querySelector('[data-brief-hulp]');

function download(naam, inhoud, type) {
  const url = URL.createObjectURL(new Blob([inhoud], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: naam });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let gekozen = null;
let datum = '';

const keuzes = () => `<fieldset class="bh-keuzes"><legend><span class="mb-nr" aria-hidden="true">1</span> Welke brief heb je?</legend>
<div class="bh-raster">${BRIEVEN.map((b) => `<label class="bh-keuze${b.spoed ? ' spoed' : ''}"><input type="radio" name="brief" value="${b.id}"${gekozen?.id === b.id ? ' checked' : ''}><span><strong>${esc(b.naam)}</strong><small>${esc(b.herken)}</small></span></label>`).join('')}</div></fieldset>`;

function moment(b, t) {
  return { id: `brief-${b.id}`, datum: t, stap: b.stap, titel: b.termijn === 'bezwaar' ? 'Laatste dag: bezwaar maken tegen je definitieve berekening' : `Toeslagen: ${b.termijnLabel.toLowerCase()} vandaag`, tekst: `${b.naam}. ${b.betekenis}`, url: `/brief-van-toeslagen/#${b.id}` };
}

function termijnBlok(b) {
  if (!b.termijn) return `<p class="bh-termijn">${esc(b.termijnTekst)}</p>`;
  const label = b.termijn === 'bezwaar' ? 'Datum op de brief' : 'Datum in de brief';
  const t = termijnVan(b, datum);
  let uit = '';
  if (t) {
    const d = dagenTot(t);
    const wanneer = d < 0 ? `<strong class="bh-te-laat">Deze datum is voorbij.</strong> Bel de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>.` : d === 0 ? '<strong>Dat is vandaag.</strong>' : d === 1 ? 'Dat is morgen.' : `Nog ${d} dagen.`;
    const m = moment(b, t);
    uit = `<div class="bh-datum${d <= 3 ? ' dringend' : ''}"><p>${esc(b.termijnLabel)} <strong>${datumTekst(t)}</strong>. ${wanneer}</p>
${b.termijn === 'bezwaar' ? '<p class="subtiel">Valt die dag in het weekend of op een feestdag, dan mag het de eerstvolgende werkdag. Stuur je bezwaar liever een paar dagen eerder.</p>' : ''}
${d >= 0 ? `<p class="mb-knoppen"><a class="knop-licht" href="${esc(googleAgendaUrl(m, location.origin))}" target="_blank" rel="noopener">In Google Agenda<span class="skip"> (opent nieuw venster)</span></a> <button type="button" class="knop-licht" data-bh-ics>Agendabestand (.ics)</button></p>` : ''}</div>`;
  }
  return `<div class="mb-veld bh-datumveld"><label for="bh-datum">${label}</label><input type="date" id="bh-datum" value="${esc(datum)}"></div>${uit}`;
}

function uitleg(b) {
  return `<div class="bh-uitleg s${b.stap}" tabindex="-1" data-bh-uitleg>
<h2><span class="mb-nr" aria-hidden="true">2</span> ${esc(b.naam)}</h2>
${b.spoed ? '<p class="bh-spoed"><strong>Snel handelen.</strong> Bel vandaag nog de BelastingTelefoon als je niet kunt betalen: <a href="tel:08000543">0800 0543</a> (gratis).</p>' : ''}
<p>${esc(b.betekenis)}</p>
<h3>Wat moet je doen?</h3>
<ol>${b.doen.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
<h3>Vóór welke datum?</h3>
<div data-bh-termijn>${termijnBlok(b)}</div>
${b.links.length ? `<p class="mb-knoppen">${b.links.map(([u, t]) => `<a class="knop-licht" href="${u}">${esc(t)} →</a>`).join(' ')}</p>` : ''}
</div>`;
}

function render(focus) {
  app.innerHTML = keuzes() + (gekozen ? uitleg(gekozen) : '<p class="subtiel bh-hint">Twijfel je welke brief het is? Kijk naar de titel bovenaan de brief, of lees de uitleg per brief hieronder.</p>');
  if (focus) app.querySelector('[data-bh-uitleg]')?.focus();
}

if (app) {
  // Via een link (bijvoorbeeld uit Mijn Buddy) direct naar een brief
  const uitHash = BRIEVEN.find((b) => `#${b.id}` === location.hash);
  gekozen = uitHash || null;
  render(false);
  if (uitHash) document.getElementById(uitHash.id)?.setAttribute('open', '');
  app.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'brief') {
      gekozen = BRIEVEN.find((b) => b.id === t.value);
      history.replaceState(null, '', `#${gekozen.id}`);
      render(true);
    } else if (t.id === 'bh-datum') {
      datum = t.value;
      app.querySelector('[data-bh-termijn]').innerHTML = termijnBlok(gekozen);
      app.querySelector('#bh-datum')?.focus();
    }
  });
  app.addEventListener('click', (e) => {
    if (!e.target.closest('[data-bh-ics]') || !gekozen) return;
    const t = termijnVan(gekozen, datum);
    if (t) download(`toeslagen-${gekozen.id}.ics`, ics([moment(gekozen, t)], { basis: location.origin }), 'text/calendar;charset=utf-8');
  });
}

// Rekenhulp betalingsregeling
const form = document.querySelector('[data-bh-regeling]');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const uit = form.querySelector('[data-bh-uitkomst]');
    const r = betalingsregeling(form.bedrag.value, form.maanden.value || MAX_MAANDEN);
    if (r.fout) {
      uit.innerHTML = `<p class="melding" role="alert">${esc(r.fout)}</p>`;
      return;
    }
    form.maanden.value = r.maanden;
    uit.innerHTML = `<div class="bh-regeling-uit">
<p class="bh-groot"><span>Per maand</span><strong>${bedrag(r.maandbedrag)}</strong><span>${r.maanden === 1 ? 'in één keer' : `${r.maanden} maanden`}</span></p>
<ul>
<li>Minimaal per maand (bij ${MAX_MAANDEN} maanden): <strong>${bedrag(r.minimaal)}</strong></li>
<li>Geschatte rente: <strong>${bedrag(r.rente)}</strong>${r.maanden === 1 ? ' (in één keer: geen rente als je op tijd betaalt)' : ''}</li>
<li>Totaal ongeveer: <strong>${bedrag(r.totaal)}</strong></li>
</ul>
<p class="subtiel">Betaal het eerste bedrag vóór de datum in de brief. Sneller aflossen mag altijd en scheelt rente.</p></div>`;
  });
}
