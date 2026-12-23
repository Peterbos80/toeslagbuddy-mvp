// VerhuisBuddy: verhuisdatum invullen → de belangrijke data met agendalinks.
// Alles blijft in de browser; we tellen alleen dat de data zijn uitgerekend.
import { verhuisdata } from './verhuizen.js';
import { googleAgendaUrl, ics } from './buddy.js';

const app = document.querySelector('[data-verhuizen]');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const lang = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-vh-uitkomst]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const veld = form.elements.datum;
    const r = verhuisdata(veld.value);
    veld.removeAttribute('aria-invalid');
    if (r.fout) {
      veld.setAttribute('aria-invalid', 'true');
      uit.innerHTML = '<p class="melding" role="alert">Kies de dag waarop je verhuist.</p>';
      veld.focus();
      return;
    }
    const momenten = r.momenten.map((m) => ({ ...m, url: '/verhuizen-checklist/' }));
    const toekomst = momenten.filter((m) => !m.verleden);
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-vh-kop>Je verhuist op ${esc(lang(r.datum))}</h3>
<ol class="vh-tijdlijn">
${momenten.map((m) => `<li${m.verleden ? ' class="vh-voorbij"' : ''}><strong>${esc(lang(m.datum))}</strong><span>${esc(m.titel)}</span>${m.verleden ? '<small>Deze dag is al voorbij.</small>' : `<a href="${esc(googleAgendaUrl(m, location.origin))}" target="_blank" rel="noopener">In Google Agenda<span class="skip"> (opent in nieuw venster)</span></a>`}</li>`).join('\n')}
</ol>
${toekomst.length ? '<p class="mb-knoppen"><button type="button" class="knop-licht" data-vh-ics>Alles in mijn agenda (.ics)</button></p>' : ''}
<p class="subtiel">Je verhuisdatum blijft op je apparaat. Wat je moet regelen, vind je in de lijst hieronder.</p>
</div>`;
    uit.querySelector('[data-vh-ics]')?.addEventListener('click', () => {
      const blob = new Blob([ics(toekomst, { basis: location.origin })], { type: 'text/calendar' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'verhuizing.ics' });
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
    uit.querySelector('[data-vh-kop]').focus();
    try { window.goatcounter?.count?.({ path: 'rekenhulp-verhuizen', title: 'VerhuisBuddy', event: true }); } catch { /* meten mag niets breken */ }
  });
}
