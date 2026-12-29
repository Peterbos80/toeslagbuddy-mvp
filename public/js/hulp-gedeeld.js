// Kleine hulpjes voor de kansen- en energiepagina's
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const eur = (x, c = 0) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: c, maximumFractionDigits: c }).format(x);
/** '1.250,50', '€ 1250', '25,000' en '680,-': zelfde uitkomst als leesGetal in validatie.js; leeg of onleesbaar → null */
export function getal(s) {
  let t = String(s ?? '').replace(/[€\s]/g, '').replace(/[.,][-–—]+$/, '');
  if (!t) return null;
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(/[.,](?=\d{3}(\D|$))/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
export const tel = (pad, titel) => { try { window.goatcounter?.count?.({ path: pad, title: titel, event: true }); } catch { /* meten mag niets breken */ } };
/** Toon fouten bij de velden; geeft true als er iets mis is. */
export function meldFouten(form, uit, fouten) {
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  const namen = Object.keys(fouten);
  if (!namen.length) return false;
  namen.forEach((n) => form.elements[n]?.setAttribute('aria-invalid', 'true'));
  uit.innerHTML = `<p class="melding" role="alert">${namen.map((n) => esc(fouten[n])).join(' ')}</p>`;
  form.elements[namen[0]]?.focus();
  return true;
}
export const naarKop = (uit) => uit.querySelector('[data-kop]')?.focus();
export function kopieer(knop, tekst) {
  knop.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(tekst()); knop.textContent = 'Gekopieerd ✓'; } catch { knop.textContent = 'Kopiëren lukt niet: selecteer de tekst zelf'; }
  });
}
export function download(knop, naam, tekst) {
  knop.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tekst()], { type: 'text/plain;charset=utf-8' }));
    a.download = naam;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

// Unieke code; crypto.randomUUID bestaat pas vanaf iOS 15.4
export const nieuwId = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
