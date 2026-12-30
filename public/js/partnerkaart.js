// Eén partnerblok voor de hele site: op de gebouwde pagina's (src/site/layout.js)
// én onder de uitkomst van een rekenhulp (app.js). Altijd herkenbaar als
// partnerlink (Reclamecode), met in één zin wat het jou oplevert.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const uit = 'rel="sponsored nofollow noopener" target="_blank"';

/**
 * @param {{url: string, titel: string, tekst: string, knop: string, punten?: string[], voet?: string,
 *   intern?: boolean, aanbieder?: string, opties?: {url: string, naam: string}[]}} p
 *   intern = onze eigen vergelijkerpagina; aanbieder = de link gaat naar één aanbieder (geen vergelijker)
 * @param {{sleutel: string, plek?: string, kop?: string, tekst?: string}} opties
 */
export function partnerKaart(p, { sleutel, plek = '', kop = '', tekst = '' } = {}) {
  if (!p || !p.url) return '';
  const punten = (p.aanbieder ? [] : p.punten || []).map((x) => `<li>${esc(x)}</li>`).join('');
  const knop = p.aanbieder ? `Bekijk ${p.aanbieder}` : p.knop;
  const opties = (p.opties || []).map((o) => `<a href="${esc(o.url)}" ${uit}>${esc(o.naam)}</a>`).join(' · ');
  const voet = [p.aanbieder ? 'Dit is één aanbieder. Vergelijk altijd met een andere voordat je kiest.' : '', p.voet].filter(Boolean).join(' ');
  const titel = kop || (p.aanbieder && p.titelEen) || p.titel;
  return `<aside class="partner partner-${esc(sleutel)}" aria-label="Partnerlink: ${esc(titel)}" data-partner="${esc(sleutel)}"${plek ? ` data-plek="${esc(plek)}"` : ''}>
<p class="partner-label">Partnerlink <span>· gratis voor jou, wij krijgen een vergoeding als je iets afsluit</span></p>
<h2 class="partner-kop">${esc(titel)}</h2>
<p>${esc(tekst || (p.aanbieder ? 'Bekijk het aanbod en reken na of het voor jou goedkoper of beter is.' : p.tekst))}</p>
${punten ? `<ul class="partner-punten">${punten}</ul>\n` : ''}<a class="knop partner-knop" href="${esc(p.url)}" ${p.intern ? 'data-partner-intern' : uit}>${esc(knop)} <span aria-hidden="true">→</span></a>${opties ? `\n<p class="partner-opties">Of bekijk direct: ${opties}</p>` : ''}${voet ? `\n<p class="partner-voet">${esc(voet)}</p>` : ''}
</aside>`;
}
