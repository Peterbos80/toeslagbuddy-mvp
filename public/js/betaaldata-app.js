// Uitbetaaldata: de eerstvolgende betaling klopt ook als de pagina een paar dagen oud is
import { tel } from './hulp-gedeeld.js';

const blok = document.querySelector('[data-betaaldata]');
if (blok) {
  const nu = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const en = document.documentElement.lang === 'en';
  const rijen = [...document.querySelectorAll('tr[data-datum]')];
  for (const r of rijen) if (r.dataset.datum < nu) r.hidden = true;
  const eerste = rijen.find((r) => r.dataset.datum >= nu);
  if (eerste) {
    const dagen = Math.round((Date.parse(eerste.dataset.datum) - Date.parse(nu)) / 86400000);
    const over = dagen === 0 ? (en ? 'today' : 'vandaag') : dagen === 1 ? (en ? 'tomorrow' : 'morgen') : en ? `in ${dagen} days` : `over ${dagen} dagen`;
    blok.querySelector('[data-bd-datum]').textContent = eerste.cells[0].textContent;
    blok.querySelector('[data-bd-voor]').textContent = `${over}, ${en ? 'for' : 'voor'} ${eerste.cells[1].textContent}`;
    eerste.classList.add('nu');
  }
}
for (const a of document.querySelectorAll('[data-agenda]')) a.addEventListener('click', () => tel(`agenda-${a.dataset.agenda}`, 'Betaaldata in agenda'));
