// Rekenhulp combinatiekorting (IACK) op /combinatiekorting-berekenen/. Alles blijft op dit apparaat.
import { iack } from './iack.js';
import { eur, esc, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';
import { overzicht, vulUit, jaNee } from './overzicht.js';

const app = document.querySelector('[data-iack]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-iack-uit]');
  const partner = app.querySelector('[data-partner]');
  const bij = () => { partner.hidden = form.elements.partner.value !== 'ja'; };
  form.addEventListener('change', bij);
  const al = overzicht()?.antwoorden;
  if (al) {
    const jong = (al.kinderen || []).some((x) => x !== null && x < 12);
    // Alleen zonder partner en zonder uitkering is het inkomen uit je overzicht ook jouw loon
    vulUit(form, { kind: jong ? 'ja' : null, partner: jaNee(al.partner), inkomen: al.partner === false && !al.speelt?.includes('uitkering') && !(al.leeftijd >= 67) ? al.inkomen : null });
  }
  bij();
  let geteld = false;
  form.addEventListener('input', () => { if (!geteld) { geteld = true; tel('start-iack', 'Combinatiekorting'); } });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    const fouten = {};
    const loon = (naam, wie) => {
      const x = getal(f[naam].value);
      if (x === null || x < 0 || x > 1e6) fouten[naam] = `Vul het loon van ${wie} in, bijvoorbeeld 24000.`;
      else if (x > 0 && x < 4000) fouten[naam] = 'Dit lijkt een bedrag per maand. Vul het loon per jaar in.';
      return x || 0;
    };
    const v = { jaar: Number(f.jaar.value), kind: f.kind.value === 'ja', thuis: f.thuis.value === 'ja', partner: f.partner.value === 'ja', inkomen: loon('inkomen', 'jezelf'), inkomenPartner: 0 };
    if (v.partner) v.inkomenPartner = loon('inkomenPartner', 'je partner');
    if (meldFouten(form, uit, fouten)) return;
    const r = iack(v);
    const knoppen = `<p><a class="knop-licht" href="/belasting-terugvragen/">Eerdere jaren terugvragen</a> <a class="knop-licht" href="/toeslagenradar/">Zoek ook je toeslagen op</a></p>`;
    if (!r.recht) {
      const ruil = r.bijPartner ? ' Je partner kan hem wel krijgen. Vul dan de lonen andersom in.' : '';
      uit.innerHTML = `<div class="bu-uitkomst"><h3 tabindex="-1" data-kop>Je krijgt in ${v.jaar} geen combinatiekorting</h3><p>${esc(r.reden)}${ruil}</p>${knoppen}</div>`;
    } else {
      const kop = r.voordeel ? `Je houdt in ${r.jaar} ongeveer ${eur(r.voordeel)} over` : `Je houdt er in ${r.jaar} niets van over`;
      const waarom = r.beperkt
        ? `<p>De korting is volgens de tabel ${eur(r.korting)}. Maar met dit loon betaal je na de andere kortingen nog maar ${eur(r.belasting)} belasting. Meer dan dat krijg je niet terug.</p>`
        : `<p>Dat is de hele korting. Je betaalt genoeg belasting om hem volledig te krijgen.</p>`;
      uit.innerHTML = `<div class="bu-uitkomst"><h3 tabindex="-1" data-kop>${kop}</h3>${waarom}
${r.voordeel ? `<p>Je krijgt het na je aangifte in één keer, of met een voorlopige aanslag ongeveer ${eur(r.perMaand)} per maand.</p>` : ''}
${r.gelijk ? '<p>Jullie verdienen precies evenveel. Vul allebei je aangifte in: daar zie je wie de korting krijgt.</p>' : ''}
<p class="subtiel">Schatting voor iemand met alleen loon, zonder aftrekposten en zonder AOW. De Belastingdienst stelt het echte bedrag vast.</p>${knoppen}</div>`;
    }
    tel('iack-klaar', 'Combinatiekorting');
    naarKop(uit);
  });
}
