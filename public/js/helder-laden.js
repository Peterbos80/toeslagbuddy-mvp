// Startpagina: Helder pas laden als hij bijna in beeld is (scheelt ±60 kB voor wie alleen de check doet).
const plek = document.querySelector('[data-vraagbaak]');
const laad = () => import('./helder.js').catch(() => { plek.innerHTML = '<p><a class="knop-licht" href="/vraag/">Vraag het Helder</a></p>'; });
if (plek && 'IntersectionObserver' in window) {
  const kijk = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { kijk.disconnect(); laad(); } }, { rootMargin: '500px 0px' });
  kijk.observe(plek);
} else if (plek) laad();
