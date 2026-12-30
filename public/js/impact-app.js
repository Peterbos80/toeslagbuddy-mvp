// "Geldt dit voor mij?": hoger (of lager) inkomen of pensioen en je toeslagen
import { impact, leeftijden } from './impact.js';
import { eur, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';
import { overzicht, vulUit, jaNee } from './overzicht.js';

const app = document.querySelector('[data-impact]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-impact-uit]');
  const al = overzicht()?.antwoorden;
  if (al) vulUit(form, { partner: jaNee(al.partner), aow: al.leeftijd >= 67 ? 'ja' : null, inkomen: al.inkomen, huur: al.wonen === 'huur' ? al.kaleHuur : null, kinderen: (al.kinderen || []).filter((x) => x !== null).join(', ') });
  if (location.hash === '#aow') form.elements.aow.value = 'ja';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const inkomen = getal(d.inkomen);
    const erbij = getal(d.erbij);
    const huur = getal(d.huur);
    const fouten = {};
    if (inkomen === null || inkomen < 0 || inkomen > 1e6) fouten.inkomen = 'Vul je jaarinkomen in, bijvoorbeeld 28000.';
    else if (inkomen > 0 && inkomen < 4000) fouten.inkomen = 'Dit lijkt een bedrag per maand. Vul je inkomen per jaar in.';
    if (!erbij) fouten.erbij = 'Vul in hoeveel er per maand bij komt, bijvoorbeeld 80.';
    if (d.huur && huur === null) fouten.huur = 'Vul je kale huur in als getal, of laat het leeg.';
    if (meldFouten(form, uit, fouten)) return;
    const r = impact({ inkomen, erbij, vanaf: Number(d.vanaf), partner: d.partner === 'ja', aow: d.aow === 'ja', huurt: !!huur, kaleHuur: huur || 0, kinderen: leeftijden(d.kinderen) });
    const rijen = r.toeslagen.map((t) => `<tr><th scope="row">${t.naam}</th><td>${eur(t.oud / 12)}</td><td>${eur(t.nieuw / 12)}${t.stopt ? ' <strong>(stopt)</strong>' : t.begint ? ' <strong>(nieuw)</strong>' : ''}</td></tr>`).join('');
    const kop = !r.recht ? 'Je krijgt met deze bedragen geen toeslag'
      : r.terug ? `Ja, dit geldt voor jou: je toeslag daalt met ongeveer ${eur(-r.verschil)} in ${r.jaar}`
        : r.mis ? `Goed nieuws: je krijgt ongeveer ${eur(r.mis)} meer toeslag in ${r.jaar}`
          : 'Nee, voor jou verandert er niets aan je toeslag';
    const uitleg = !r.recht ? 'Je hoeft niets door te geven. Verandert je inkomen of huur later, reken het dan opnieuw uit.'
      : r.terug ? `Geef je het niet door, dan moet je dit bedrag na afloop van ${r.jaar} <strong>terugbetalen</strong>. Geef je het nu door, dan krijg je elke maand iets minder en betaal je niets terug.`
        : r.mis ? 'Geef je lagere inkomen door, dan krijg je het extra geld meteen elke maand in plaats van pas achteraf.'
          : 'Je nieuwe inkomen blijft binnen de grenzen. Toch is het slim om het door te geven, zodat je gegevens kloppen.';
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>${kop}</h3>
<p>${uitleg}</p>
<dl class="bu-feiten">
<div><dt>Je jaarinkomen was</dt><dd>${eur(r.oudInkomen)}</dd></div>
<div><dt>Je jaarinkomen wordt</dt><dd>${eur(r.nieuwInkomen)}</dd></div>
${r.per100 > 0 ? `<div><dt>Minder toeslag per € 100 bruto erbij</dt><dd>${eur(r.per100)}</dd></div>` : ''}
</dl>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Je toeslag per maand"><table><caption>Je toeslag per maand in ${r.jaar}</caption><thead><tr><th scope="col">Toeslag</th><th scope="col">Nu</th><th scope="col">Straks</th></tr></thead><tbody>${rijen}</tbody></table></div>
${r.recht ? `<h3>Wat moet je nu doen?</h3>
<ol><li>Open <a href="https://www.toeslagen.nl/" rel="noopener">Mijn toeslagen</a> (met DigiD) of de app Toeslagen.</li>
<li>Kijk welk jaarinkomen er voor ${r.jaar} staat.</li>
<li>Verander het in <strong>${eur(r.nieuwInkomen)}</strong>. Twijfel je? Schat het iets hoger.</li></ol>
<p><a class="knop-licht" href="/herinneringen/">Herinner mij op tijd</a></p>` : '<p><a class="knop-licht" href="/kansen/">Bekijk waar je wel recht op kunt hebben</a></p>'}
<p class="subtiel">Schatting met de bedragen van ${r.jaar}. We gaan ervan uit dat je vermogen onder de grens blijft. Kinderopvangtoeslag en de belasting over je extra inkomen zitten er niet in.</p>
</div>`;
    naarKop(uit);
    tel(`impact-inkomen-${!r.recht ? 'geen' : r.terug ? 'terug' : r.mis ? 'meer' : 'gelijk'}`, 'Impactcheck inkomen');
  });
}
