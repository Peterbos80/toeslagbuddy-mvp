// Knop 'Open de vergelijker': zet pas na de klik het afgeschermde venster op de pagina.
import { tel } from './hulp-gedeeld.js';

const open = (blok, { focus = true } = {}) => {
  const venster = blok.querySelector('[data-vg-venster]');
  const knop = blok.querySelector('[data-vg-open]');
  if (!venster || !venster.hidden) return;
  const f = document.createElement('iframe');
  f.title = venster.dataset.titel;
  f.src = venster.dataset.src;
  // Zonder allow-same-origin: het venster kan niet bij gegevens van ToeslagBuddy
  f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms');
  f.referrerPolicy = 'origin';
  f.style.height = `${Number(venster.dataset.hoogte) || 900}px`;
  venster.append(f);
  venster.hidden = false;
  knop.hidden = true;
  addEventListener('message', (e) => {
    if (e.source !== f.contentWindow || e.data?.soort !== 'vergelijker-hoogte') return;
    f.style.height = `${Math.min(9000, Math.max(420, Number(e.data.hoogte) || 0))}px`;
  });
  if (focus) f.focus();
  tel(`vergelijker-${blok.dataset.vergelijker}`, 'Vergelijker geopend');
};

for (const blok of document.querySelectorAll('[data-vergelijker]')) {
  blok.querySelector('[data-vg-open]')?.addEventListener('click', () => open(blok));
}
