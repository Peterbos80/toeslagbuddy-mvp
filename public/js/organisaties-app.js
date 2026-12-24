// /voor-organisaties/kinderopvang/: voorbeeld en code aanpassen aan het eigen uurtarief
import { getal } from './hulp-gedeeld.js';

const form = document.querySelector('[data-tarief-kiezer]');
const frame = document.getElementById('ko-voorbeeld'), code = document.getElementById('ko-code'), status = document.querySelector('[data-tarief-status]');
const basis = code.textContent;
let klok;
form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', () => {
  clearTimeout(klok);
  klok = setTimeout(() => {
    const q = new URLSearchParams(), fout = [];
    for (const naam of ['dagopvang', 'bso']) {
      const veld = form.elements[naam], n = getal(veld.value);
      const goed = n >= 1 && n <= 30;
      veld.toggleAttribute('aria-invalid', false);
      if (n !== null && goed) q.set(naam, n.toFixed(2));
      else if (veld.value.trim()) { veld.setAttribute('aria-invalid', 'true'); fout.push(naam); }
    }
    const pad = `/widget/kinderopvang/${q.size || [...q].length ? `?${q}` : ''}`;
    frame.src = pad;
    code.textContent = basis.replace('/widget/kinderopvang/', pad.replace('&', '&amp;'));
    status.textContent = fout.length ? 'Vul een tarief in tussen € 1 en € 30, bijvoorbeeld 10,75.' : 'Het voorbeeld en de code zijn aangepast.';
  }, 400);
});
