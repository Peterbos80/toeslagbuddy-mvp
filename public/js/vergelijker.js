// Knop 'Open de vergelijker': zet pas na de klik het afgeschermde venster op de pagina.
import { tel } from './hulp-gedeeld.js';

// Zo lang wachten we op de vergelijker; daarna staat er wat je wel kunt doen. Komt hij toch nog, dan verdwijnt die melding
const WACHT = 15000;

const open = (blok, { focus = true } = {}) => {
  const venster = blok.querySelector('[data-vg-venster]');
  const knop = blok.querySelector('[data-vg-open]');
  if (!venster || (!venster.hidden && blok.querySelector('[data-vg-mis]').hidden)) return;
  venster.querySelector('iframe')?.remove();
  const f = document.createElement('iframe');
  f.title = venster.dataset.titel;
  f.src = venster.dataset.src;
  // Zonder allow-same-origin: het venster kan niet bij gegevens van ToeslagBuddy
  f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms');
  f.referrerPolicy = 'origin';
  f.style.height = `${Number(venster.dataset.hoogte) || 900}px`;
  const status = blok.querySelector('[data-vg-status]');
  const mis = blok.querySelector('[data-vg-mis]');
  let klaar = false;
  const mislukt = (weg) => {
    if (klaar || !f.isConnected) return;
    if (weg) { f.remove(); venster.hidden = true; }
    status.textContent = '';
    mis.hidden = false;
  };
  const timer = setTimeout(mislukt, WACHT);
  mis.hidden = true;
  status.textContent = 'De vergelijker wordt geladen…';
  venster.append(f);
  venster.hidden = false;
  knop.hidden = true;
  addEventListener('message', (e) => {
    if (e.source !== f.contentWindow) return;
    if (e.data?.soort === 'vergelijker-mis') mislukt(true);
    if (e.data?.soort === 'vergelijker-klaar' && !klaar) {
      klaar = true;
      clearTimeout(timer);
      status.textContent = '';
      mis.hidden = true;
    }
    if (e.data?.soort !== 'vergelijker-hoogte') return;
    f.style.height = `${Math.min(9000, Math.max(420, Number(e.data.hoogte) || 0))}px`;
  });
  if (focus) {
    f.focus();
    // Firefox laat de focus los zodra de inhoud van het venster er is; zet hem terug, tenzij je al verder bent
    f.addEventListener('load', () => { if (!document.activeElement || document.activeElement === document.body) f.focus(); });
  }
  tel(`vergelijker-${blok.dataset.vergelijker}`, 'Vergelijker geopend');
};

for (const blok of document.querySelectorAll('[data-vergelijker]')) {
  for (const k of blok.querySelectorAll('[data-vg-open], [data-vg-opnieuw]')) k.addEventListener('click', () => open(blok));
}
