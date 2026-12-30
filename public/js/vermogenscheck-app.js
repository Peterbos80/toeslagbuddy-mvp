// Vermogenscheck op /vermogensgrens-toeslagen/: zit je vermogen op 1 januari
// onder de grens? Alles blijft in de browser; we tellen alleen dat er is gerekend.
import { vermogenscheck } from './vermogenscheck.js';
import { googleAgendaUrl } from './buddy.js';
import { overzicht } from './overzicht.js';

const app = document.querySelector('[data-vermogenscheck]');
const euro = (x) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(x);
const NAAM = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };

if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-vc-uitkomst]');
  if (overzicht()?.antwoorden.partner === true) form.elements.partner.value = 'ja'; // dat weten we al
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const jaar = Number(d.jaar) || undefined;
    const r = vermogenscheck({ vermogen: d.vermogen, partner: d.partner === 'ja', jaar });
    const veld = form.elements.vermogen;
    veld.removeAttribute('aria-invalid');
    if (r.fout) {
      veld.setAttribute('aria-invalid', 'true');
      uit.innerHTML = '<p class="melding" role="alert">Vul je vermogen in als bedrag in euro, bijvoorbeeld 25.000. Heb je meer schulden dan bezittingen? Vul dan 0 in.</p>';
      veld.focus();
      return;
    }
    const boven = r.uitslag.filter((u) => !u.onder);
    const verlaging = r.uitslag.filter((u) => u.doorVerlaging);
    const dichtbij = r.uitslag.filter((u) => u.onder && u.ruimte < u.grens * 0.1);
    const kop = boven.length === 0
      ? `Je vermogen zit onder alle grenzen van ${r.jaar}`
      : boven.length === r.uitslag.length
        ? `Je vermogen is te hoog voor alle toeslagen met een vermogensgrens in ${r.jaar}`
        : `Te hoog voor ${boven.map((u) => NAAM[u.id].toLowerCase()).join(' en ')} in ${r.jaar}`;
    const herinnering = googleAgendaUrl({
      datum: `${r.jaar}-11-25`,
      titel: 'Vermogen checken voor toeslagen',
      tekst: `Zit je vermogen op 1 januari ${r.jaar + 1} onder de grens? Te hoog: geef het door in Mijn toeslagen, dan hoef je niets terug te betalen.`,
      url: '/vermogensgrens-toeslagen/',
    }, location.origin);
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-vc-kop>${kop}</h3>
<ul class="vc-lijst">
${r.uitslag.map((u) => `<li class="${u.onder ? 'vc-ja' : 'vc-nee'}"><strong>${NAAM[u.id]}:</strong> ${u.onder ? `onder de grens van ${euro(u.grens)}. Je hebt nog ${euro(u.ruimte)} ruimte.` : `boven de grens van ${euro(u.grens)}, met ${euro(-u.ruimte)}. Je hebt in ${r.jaar} geen recht op ${NAAM[u.id].toLowerCase()}.`}</li>`).join('\n')}
<li class="vc-ja"><strong>Kinderopvangtoeslag en kinderbijslag:</strong> geen vermogensgrens.</li>
</ul>
${verlaging.length ? `<p class="bh-spoed"><strong>Let op: dit komt door de lagere grens in ${r.jaar}.</strong> In ${r.jaar - 1} was de grens voor ${verlaging.map((u) => `${NAAM[u.id].toLowerCase()} ${euro(u.grensVorig)}`).join(' en ')}. Krijg je deze toeslag nog? Geef je vermogen dan zo snel mogelijk door in <a href="https://mijn.toeslagen.nl" rel="noopener">Mijn toeslagen</a>. Hoe later je het doorgeeft, hoe meer je moet terugbetalen.</p>` : ''}
${boven.length && !verlaging.length ? `<p>Krijg je deze toeslag nog? Stop hem dan in <a href="https://mijn.toeslagen.nl" rel="noopener">Mijn toeslagen</a>, anders moet je hem later terugbetalen.</p>` : ''}
${dichtbij.length ? `<p>Je zit dicht bij de grens voor ${dichtbij.map((u) => NAAM[u.id].toLowerCase()).join(' en ')}. Alleen je vermogen op 1 januari telt. Check eind november of het voor het volgende jaar nog goed zit. <a href="${herinnering}" rel="noopener" target="_blank">Zet een herinnering in Google Agenda<span class="skip"> (opent in nieuw venster)</span></a>.</p>` : ''}
<p class="subtiel">Met de officiële grenzen van Dienst Toeslagen voor ${r.jaar}${r.partner ? ', met toeslagpartner' : ', zonder toeslagpartner'}. Een indicatie: wat precies meetelt, staat hieronder.</p>
</div>`;
    uit.querySelector('[data-vc-kop]').focus();
    try { window.goatcounter?.count?.({ path: 'rekenhulp-vermogen', title: 'Vermogenscheck', event: true }); } catch { /* meten mag niets breken */ }
  });
}
