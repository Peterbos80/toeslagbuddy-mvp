// Noodfonds Energie 2027: eerste indruk met de officiële grenzen
import { noodfonds, noodfondsStatus } from './warmte.js';
import { eur, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';
import { overzicht, vulUit } from './overzicht.js';

const app = document.querySelector('[data-noodfonds]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-noodfonds-uit]');
  const al = overzicht()?.antwoorden;
  if (al && typeof al.inkomen === 'number') {
    const mensen = 1 + (al.partner ? 1 : 0) + (al.medebewoners || 0);
    vulUit(form, { volwassenen: Math.min(5, mensen), inkomen: al.medebewoners && !al.inkomenMedebewoners ? null : Math.round((al.inkomen + (al.inkomenMedebewoners || 0)) / 12) });
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const inkomen = getal(d.inkomen);
    const kosten = getal(d.kosten);
    const fouten = {};
    if (inkomen === null || inkomen < 0) fouten.inkomen = 'Vul jullie inkomen per maand in, bijvoorbeeld 2100.';
    else if (inkomen > 12000) fouten.inkomen = 'Dit lijkt een bedrag per jaar. Vul het inkomen per maand in.';
    if (kosten === null || kosten <= 0) fouten.kosten = 'Vul je maandbedrag voor energie in, bijvoorbeeld 240.';
    else if (kosten > 3000) fouten.kosten = 'Dit lijkt een bedrag per jaar. Vul het bedrag per maand in.';
    if (meldFouten(form, uit, fouten)) return;
    const r = noodfonds({ volwassenen: Number(d.volwassenen), inkomen, kosten });
    const status = noodfondsStatus();
    const doen = status === 'open' ? '<a class="knop" href="https://www.noodfondsenergie.nl/" rel="noopener">Vraag het aan bij het Noodfonds</a>'
      : status === 'straks' ? '<strong>Aanvragen kan vanaf 4 januari 2027.</strong> Zet het in je agenda en leg je energierekening klaar. <a href="https://www.noodfondsenergie.nl/situatiecheck" rel="noopener">Doe ook de check van het fonds zelf</a>.'
        : 'De aanvraagperiode is voorbij (7 mei 2027). Vraag je gemeente om hulp bij je energiekosten.';
    uit.innerHTML = r.recht
      ? `<div class="bu-uitkomst"><h3 tabindex="-1" data-kop>Je maakt kans op ongeveer ${eur(r.steun)}</h3>
<p>Je betaalt meer dan ${r.grens * 100}% van je inkomen aan energie. Bij jou ligt die grens op ongeveer ${eur(r.drempel)} per maand. Het fonds betaalt de helft van wat daarboven zit, een jaar lang.</p>
<p>${doen}</p><p class="subtiel">Dit is een schatting. Het fonds kijkt naar je echte inkomen en kosten en beslist.</p></div>`
      : `<div class="bu-uitkomst"><h3 tabindex="-1" data-kop>Waarschijnlijk krijg je geen steun van het Noodfonds</h3>
<p>${r.reden === 'inkomen' ? 'Het inkomen in je huis is hoger dan de grens.' : `Je energiekosten zijn lager dan ${r.grens * 100}% van je inkomen. Bij jou ligt die grens op ongeveer ${eur(r.drempel)} per maand.`}</p>
<p>Wordt je rekening in 2027 hoger of daalt je inkomen? Doe de check dan opnieuw. Aanvragen kan tot en met 7 mei 2027.</p>
<p><a class="knop-licht" href="/kansen/">Bekijk wat je wel kunt krijgen</a></p></div>`;
    naarKop(uit);
    tel(`noodfonds-${r.recht ? 'kans' : r.reden}`, 'Check Noodfonds Energie');
  });
}
