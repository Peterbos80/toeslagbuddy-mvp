// AbonnementenBuddy: je abonnementen op één plek, met het totaal per maand en
// de uiterste opzegdatum. Alles blijft op dit apparaat (localStorage).
import { overzicht, schoon } from './abonnementen.js';
import { googleAgendaUrl } from './buddy.js';

const SLEUTEL = 'tb-abonnementen-v1';
const app = document.querySelector('[data-abonnementen]');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const euro = (x) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(x);
const lang = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const plusDagen = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const TIPS = [
  [/energie|stroom|gas\b|eneco|vattenfall|essent/i, '/energie-besparen/', 'energie vergelijken'],
  [/internet|wifi|glasvezel|kabel|tv\b|ziggo|kpn|odido/i, '/internet-en-mobiel-besparen/', 'internet vergelijken'],
  [/mobiel|sim|telefoon|bellen|abonnement gsm/i, '/internet-en-mobiel-besparen/', 'mobiel vergelijken'],
  [/zorg|verzeker/i, '/zorgverzekering-overstappen/', 'zorgverzekering vergelijken'],
];

let lijst = [];
try {
  lijst = (JSON.parse(localStorage.getItem(SLEUTEL) || '[]') || []).map(schoon);
} catch {
  lijst = [];
}
const bewaar = () => {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(lijst));
  } catch {
    /* privémodus: dan onthouden we het niet */
  }
};

if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-ab-lijst]');
  const melding = app.querySelector('[data-ab-melding]');
  const vandaag = () => new Date().toISOString().slice(0, 10);

  const render = () => {
    const r = overzicht(lijst, vandaag());
    if (!r.items.length) {
      uit.innerHTML = '<p class="subtiel">Nog geen abonnementen. Voeg je eerste toe met het formulier hierboven.</p>';
      return;
    }
    const tips = new Map();
    for (const a of r.items) for (const [re, url, tekst] of TIPS) if (re.test(a.naam)) tips.set(url, tekst);
    uit.innerHTML = `<div class="bu-uitkomst">
<h3>Samen ${euro(r.perMaand)} per maand</h3>
<p>Dat is <strong>${euro(r.perJaar)} per jaar</strong>, voor ${r.items.length} ${r.items.length === 1 ? 'abonnement' : 'abonnementen'}.</p>
<ul class="ab-lijst">
${r.items.map((a) => {
    let status;
    if (a.opzegTeLaat) status = `Vast tot ${lang(a.tot)}. De opzegdatum (${lang(a.opzeggenVoor)}) is voorbij; daarna kun je het per maand opzeggen.`;
    else if (a.vast) status = `Vast tot ${lang(a.tot)}. Opzeggen uiterlijk <strong>${lang(a.opzeggenVoor)}</strong>.`;
    else status = a.termijnTeLang ? 'Na de eerste periode mag de opzegtermijn hooguit 1 maand zijn. Vraagt de aanbieder meer? Wijs dan op de wet (artikel 6:236 onder j, Burgerlijk Wetboek).' : 'Per maand opzegbaar.';
    const herinner = a.vast && !a.opzegTeLaat
      ? `<a href="${esc(googleAgendaUrl({ datum: plusDagen(a.opzeggenVoor, -14) < vandaag() ? vandaag() : plusDagen(a.opzeggenVoor, -14), titel: `Opzeggen of verlengen: ${a.naam}`, tekst: `Uiterste opzegdatum: ${lang(a.opzeggenVoor)}. Nog nodig? Vergelijk of zeg op.`, url: '/abonnementen-overzicht/' }, location.origin))}" target="_blank" rel="noopener">Herinnering in Google Agenda<span class="skip"> (opent in nieuw venster)</span></a>`
      : '';
    return `<li><div class="ab-kop"><strong>${esc(a.naam)}</strong><span>${euro(a.perMaand)} p/m</span></div><p>${status}</p><p class="mb-knoppen">${herinner}<button type="button" class="knop-stil" data-ab-weg="${esc(a.id)}" aria-label="Verwijder ${esc(a.naam)}">Verwijderen</button></p></li>`;
  }).join('\n')}
</ul>
${tips.size ? `<p>Hier kun je misschien besparen: ${[...tips].map(([url, tekst]) => `<a href="${url}">${tekst}</a>`).join(', ')}.</p>` : ''}
<p class="subtiel">Je lijst blijft op dit apparaat. <button type="button" class="knop-stil" data-ab-wis>Alles wissen</button></p>
</div>`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const a = schoon(d);
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    const fout = !a.naam ? 'naam' : !Number.isFinite(a.bedrag) ? 'bedrag' : null;
    if (fout) {
      form.elements[fout].setAttribute('aria-invalid', 'true');
      melding.innerHTML = `<p class="melding" role="alert">${fout === 'naam' ? 'Vul de naam van het abonnement in.' : 'Vul het bedrag in, bijvoorbeeld 12,99.'}</p>`;
      form.elements[fout].focus();
      return;
    }
    lijst.push(a);
    bewaar();
    render();
    melding.innerHTML = `<p class="subtiel" role="status">${esc(a.naam)} is toegevoegd.</p>`;
    form.reset();
    form.elements.naam.focus();
    try { window.goatcounter?.count?.({ path: 'rekenhulp-abonnementen', title: 'AbonnementenBuddy', event: true }); } catch { /* meten mag niets breken */ }
  });

  uit.addEventListener('click', (e) => {
    const weg = e.target.closest('[data-ab-weg]');
    if (weg) {
      const naam = lijst.find((a) => a.id === weg.dataset.abWeg)?.naam || '';
      lijst = lijst.filter((a) => a.id !== weg.dataset.abWeg);
      bewaar();
      render();
      melding.innerHTML = `<p class="subtiel" role="status">${esc(naam)} is verwijderd.</p>`;
      form.elements.naam.focus();
    }
    if (e.target.closest('[data-ab-wis]') && window.confirm('Alle abonnementen van dit apparaat wissen?')) {
      lijst = [];
      bewaar();
      render();
      melding.innerHTML = '<p class="subtiel" role="status">Je lijst is gewist.</p>';
      form.elements.naam.focus();
    }
  });

  render();
}
