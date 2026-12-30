// Doet een foto of plaatje zijn werk? Telt per beeld hoe vaak het in beeld kwam, of iemand de
// knop gebruikte, het deelde of overnam. Alleen vaste namen, nooit wie het was.
import { tel } from './hulp-gedeeld.js';

const gedaan = new Set();
// Op de pagina voor hulpverleners tellen we niets over beelden (staat zo in de privacyverklaring)
const een = (soort, id) => { if (location.pathname.startsWith('/hulpverleners/')) return; const n = `beeld-${soort}-${id}`; if (!gedaan.has(n)) { gedaan.add(n); tel(n, `Beeld ${soort}`); } };
const kijk = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { een('gezien', x.target.dataset.beeld); kijk.unobserve(x.target); } }, { threshold: 0.5 }) : null;
document.querySelectorAll('[data-beeld]').forEach((el) => kijk?.observe(el));
document.addEventListener('click', async (e) => {
  const el = e.target.closest?.('[data-beeld]');
  if (!el) return;
  const id = el.dataset.beeld;
  if (e.target.closest('[data-beeld-knop]')) een('klik', id);
  const deel = e.target.closest('[data-beeld-deel]'), kopie = e.target.closest('[data-beeld-kopieer]');
  if (deel) {
    const d = { title: deel.dataset.naam, text: deel.dataset.naam, url: `${location.origin}${deel.dataset.beeldDeel}?ref=plaatje` };
    try {
      if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${d.text}: ${d.url}`); deel.textContent = 'Link gekopieerd'; }
      een('deel', id);
    } catch { /* delen afgebroken */ }
  }
  if (kopie) {
    const t = el.querySelector('textarea');
    try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand?.('copy'); }
    kopie.textContent = 'Gekopieerd'; een('code', id);
  }
});
document.querySelectorAll('[data-beeld-deel]').forEach((k) => { k.hidden = false; });
