// Rekenhulp kinderopvang voor op andere websites (iframe). Rekent alleen in de browser;
// het uurtarief van de opvang komt mee in het webadres (?dagopvang=10,75&bso=9,50).
import { kinderopvangtoeslag } from './toeslagen.js';
import { kinderopvangParams, NIEUWSTE_JAAR } from './params-officieel.js';
import { KINDEROPVANGTOESLAG } from './params.js';
import { esc, eur, getal, meldFouten, naarKop } from './hulp-gedeeld.js';

const JAAR = NIEUWSTE_JAAR;
const P = kinderopvangParams(JAAR) || KINDEROPVANGTOESLAG;
const SOORTEN = { dagopvang: 'Dagopvang', bso: 'Buitenschoolse opvang', gastouder: 'Gastouder' };
const vak = document.querySelector('[data-ko]');
const form = vak.querySelector('form'), kinderen = vak.querySelector('[data-ko-kinderen]'), uit = vak.querySelector('[data-ko-uitkomst]'), extra = vak.querySelector('[data-ko-extra]');
const q = new URLSearchParams(location.search);
const tarief = Object.fromEntries(['dagopvang', 'bso', 'gastouder'].map((s) => { const n = getal(q.get(s)); return [s, n >= 1 && n <= 30 ? n : null]; }));
const eerste = Object.keys(tarief).find((s) => tarief[s]) || 'dagopvang';
const nl = (n) => n.toFixed(2).replace('.', ',');
let aantal = 0;

function kind() {
  const n = ++aantal;
  const f = document.createElement('fieldset');
  f.innerHTML = `<legend>Kind ${n}</legend><div class="mb-velden">
<div class="mb-veld"><label for="ko-soort-${n}">Soort opvang</label><select id="ko-soort-${n}" name="soort${n}">${Object.entries(SOORTEN).map(([k, t]) => `<option value="${k}"${k === eerste ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
<div class="mb-veld"><label for="ko-uren-${n}">Uren per maand</label><input id="ko-uren-${n}" name="uren${n}" inputmode="decimal" autocomplete="off"></div>
<div class="mb-veld"><label for="ko-tarief-${n}">Uurtarief (€)</label><input id="ko-tarief-${n}" name="tarief${n}" inputmode="decimal" autocomplete="off" value="${tarief[eerste] ? nl(tarief[eerste]) : ''}"></div>
</div>`;
  const veld = f.querySelector(`[name=tarief${n}]`);
  let zelf = false;
  veld.addEventListener('input', () => { zelf = true; });
  f.querySelector('select').addEventListener('change', (e) => { if (!zelf) veld.value = tarief[e.target.value] ? nl(tarief[e.target.value]) : ''; });
  kinderen.append(f);
  extra.hidden = aantal >= 4;
  return f;
}
kind();
extra.addEventListener('click', () => kind().querySelector('select').focus());

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const v = form.elements, fouten = {}, lijst = [];
  const inkomen = getal(v.inkomen.value);
  if (inkomen === null || inkomen < 0 || inkomen > 2000000) fouten.inkomen = 'Vul jullie inkomen per jaar in, bijvoorbeeld 48000.';
  for (let n = 1; n <= aantal; n++) {
    const uren = getal(v[`uren${n}`].value), prijs = getal(v[`tarief${n}`].value);
    if (!(uren > 0 && uren <= 400)) fouten[`uren${n}`] = `Vul bij kind ${n} de uren per maand in, bijvoorbeeld 80.`;
    if (!(prijs >= 1 && prijs <= 50)) fouten[`tarief${n}`] = `Vul bij kind ${n} het uurtarief in, bijvoorbeeld 10,50.`;
    lijst.push({ soort: v[`soort${n}`].value, uren, uurprijs: prijs });
  }
  if (meldFouten(form, uit, fouten)) return;
  const r = kinderopvangtoeslag({ inkomen, kinderen: lijst, jaar: JAAR });
  const d = r.details || r, boven = [...new Set(lijst.filter((k) => k.uurprijs > P.maxUurprijs[k.soort]).map((k) => k.soort))];
  const urenOver = lijst.some((k) => k.uren > P.maxUrenPerMaand);
  const totaal = lijst.reduce((s, k) => s + k.uren * k.uurprijs, 0), toeslag = r.perMaand || 0;
  uit.innerHTML = `<div class="ko-uitkomst"><h2 tabindex="-1" data-kop>Je betaalt zelf ongeveer <strong>${eur(totaal - toeslag)}</strong> per maand</h2>
<dl><div><dt>Kosten van de opvang</dt><dd>${eur(totaal)}</dd></div><div><dt>Kinderopvangtoeslag, ongeveer</dt><dd>− ${eur(toeslag)}</dd></div></dl>
${boven.map((s) => `<p>Voor ${SOORTEN[s].toLowerCase()} krijg je toeslag tot ${eur(P.maxUurprijs[s], 2)} per uur. Wat daarboven zit, betaal je zelf.</p>`).join('')}${urenOver ? `<p>Je krijgt toeslag voor hoogstens ${esc(P.maxUrenPerMaand)} uur per kind per maand.</p>` : ''}
<p>Je krijgt toeslag als jij en je eventuele partner werken, een opleiding volgen of naar werk begeleid worden, en de opvang geregistreerd is.</p>
<p class="subtiel">Indicatie met de bedragen van ${JAAR}. Dienst Toeslagen beslist.</p>
<p><a class="knop-licht" href="https://www.toeslagbuddy.nl/kinderopvangtoeslag-berekenen/?ref=widget" target="_blank" rel="noopener">Reken precies na of vraag aan<span class="skip"> (opent in nieuw tabblad)</span></a></p></div>`;
  window.tbMeet?.('kinderopvang-klaar');
  naarKop(uit);
});
vak.hidden = false;
