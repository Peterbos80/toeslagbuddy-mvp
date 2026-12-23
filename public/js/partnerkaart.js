// Eén partnerblok voor de hele site: op de gebouwde pagina's (src/site/layout.js)
// én onder de uitkomst van een rekenhulp (app.js). Altijd herkenbaar als
// partnerlink (Reclamecode), met in één zin wat het jou oplevert.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * @param {{url: string, titel: string, tekst: string, knop: string, punten?: string[], voet?: string}} p
 * @param {{sleutel: string, plek?: string, kop?: string, tekst?: string}} opties
 */
export function partnerKaart(p, { sleutel, plek = '', kop = '', tekst = '' } = {}) {
  if (!p || !p.url) return '';
  const punten = (p.punten || []).map((x) => `<li>${esc(x)}</li>`).join('');
  return `<aside class="partner partner-${esc(sleutel)}" aria-label="Partnerlink" data-partner="${esc(sleutel)}"${plek ? ` data-plek="${esc(plek)}"` : ''}>
<p class="partner-label">Partnerlink <span>· gratis voor jou, wij krijgen een kleine vergoeding</span></p>
<h2 class="partner-kop">${esc(kop || p.titel)}</h2>
<p>${esc(tekst || p.tekst)}</p>
${punten ? `<ul class="partner-punten">${punten}</ul>\n` : ''}<a class="knop partner-knop" href="${esc(p.url)}" rel="sponsored nofollow noopener" target="_blank">${esc(p.knop)} <span aria-hidden="true">→</span></a>${p.voet ? `\n<p class="partner-voet">${esc(p.voet)}</p>` : ''}
</aside>`;
}
