// Kansencheck: situatie aanvinken → persoonlijke lijst. Niets wordt bewaard of verstuurd.
import { kansenVoor } from './kansen.js';
import { esc, tel, kopieer } from './hulp-gedeeld.js';
import { kansenNaarRadar, kansenUit } from './radar-route.js';
import { overzicht } from './overzicht.js';

const app = document.querySelector('[data-kansen]');
if (app) {
  const uit = app.querySelector('[data-kansen-uit]');
  const teller = app.querySelector('[data-kansen-teller]');
  const chips = [...app.querySelectorAll('[data-situatie]')];
  const datum = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const wanneer = (k) => k.wanneer || (k.status === 'straks' ? `Aanvragen kan van ${datum(k.van)} tot en met ${datum(k.tot)}` : k.tot ? `Kan tot en met ${datum(k.tot)}` : '');
  const KOP = { erbij: 'Geld erbij', lager: 'Lagere rekeningen', 'let-op': 'Voorkom terugbetalen' };
  let geteld = false;
  const kaart = (k) => `<li class="kans k-${k.soort}"><h4>${esc(k.naam)}</h4><p class="kans-waarde">${esc(k.waarde)}</p><p>${esc(k.wat)}</p>${wanneer(k) ? `<p class="kans-wanneer">${esc(wanneer(k))}</p>` : ''}<p><a class="knop-licht" href="${k.url}">${esc(k.knop)}</a></p></li>`;
  function toon() {
    const gekozen = chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.situatie);
    if (!gekozen.length) { uit.innerHTML = ''; teller.textContent = 'Kies hierboven wat bij jou past.'; return; }
    const lijst = kansenVoor(gekozen);
    teller.innerHTML = `<strong>${lijst.length} ${lijst.length === 1 ? 'kans' : 'kansen'}</strong> voor jouw situatie`;
    uit.innerHTML = `${Object.entries(KOP).map(([s, kop]) => { const l = lijst.filter((k) => k.soort === s); return l.length ? `<h3>${kop}</h3><ul class="kansen-raster">${l.map(kaart).join('')}</ul>` : ''; }).join('')}
<div class="naar-radar"><h3>Wil je weten hoeveel het is?</h3><p>De ToeslagenRadar gaat verder met je keuzes, rekent je toeslagen uit en laat zien waar je alles aanvraagt.</p><p><a class="knop" href="${kansenNaarRadar(gekozen)}">Zie de bedragen in de Radar</a></p></div>
<p class="bh-acties"><button type="button" class="knop-licht" data-lijst>Kopieer mijn lijst</button></p>`;
    kopieer(uit.querySelector('[data-lijst]'), () => `Mijn kansen volgens ToeslagBuddy\n\n${lijst.map((k) => `- ${k.naam}: ${k.wat}${wanneer(k) ? ` (${wanneer(k)})` : ''}\n  https://www.toeslagbuddy.nl${k.url}`).join('\n')}\n`);
    if (!geteld) { geteld = true; tel('kansencheck', 'Kansencheck'); }
  }
  chips.forEach((c) => c.addEventListener('click', () => { c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')); toon(); }));
  // Vanaf een andere pagina: /kansen/#huur,laag
  // Anders beginnen we met wat je eerder al invulde
  const al = overzicht();
  const vooraf = location.hash.length > 1 ? location.hash.slice(1).replace(/%2C/gi, ',').split(',') : al ? kansenUit(al.antwoorden) : [];
  chips.filter((c) => vooraf.includes(c.dataset.situatie)).forEach((c) => c.setAttribute('aria-pressed', 'true'));
  toon();
}
