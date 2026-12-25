// Samen of apart: rekenhulp op /samenwonen-toeslagen/ en /uit-elkaar-toeslagen/
import { samenOfApart, wordenPartners, ingangsdatum } from './samen.js';
import { leeftijden } from './impact.js';
import { eur, getal, tel, meldFouten, naarKop } from './hulp-gedeeld.js';

const app = document.querySelector('[data-samen]');
if (app) {
  const form = app.querySelector('form');
  const uit = app.querySelector('[data-samen-uit]');
  const uitElkaar = app.dataset.samen === 'apart';
  const lang = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const fouten = {};
    const bedrag = (naam, tekst, verplicht) => {
      const x = getal(d[naam]);
      if ((verplicht && x === null) || (d[naam] && (x === null || x < 0 || x > 1e6))) fouten[naam] = tekst;
      else if (verplicht && x > 0 && x < 4000) fouten[naam] = 'Dit lijkt een bedrag per maand. Vul het inkomen per jaar in.';
      return x || 0;
    };
    const a = { inkomen: bedrag('inkomenA', 'Vul je eigen jaarinkomen in, bijvoorbeeld 24000. Geen inkomen? Vul 0 in.', true), huur: bedrag('huurA', 'Vul je huur in als getal, of laat het leeg.'), kinderen: leeftijden(d.kinderenA) };
    const b = { inkomen: bedrag('inkomenB', `Vul het jaarinkomen van je ${uitElkaar ? 'ex' : 'partner'} in. Weet je het niet precies? Schat het.`, true), huur: bedrag('huurB', 'Vul de huur in als getal, of laat het leeg.'), kinderen: leeftijden(d.kinderenB) };
    const huurSamen = bedrag('huurSamen', 'Vul de huur in als getal, of laat het leeg.');
    if (meldFouten(form, uit, fouten)) return;
    const partners = wordenPartners(d.situatie);
    const r = samenOfApart({ a, b, huurSamen, partners });
    const start = ingangsdatum(d.datum);
    const v = uitElkaar ? -r.verschil : r.verschil;
    const kop = !r.apart && !r.samen ? 'Met deze bedragen krijgen jullie geen toeslag, samen niet en apart niet'
      : v < 0 ? `Jullie krijgen samen ongeveer ${eur(-v)} per maand minder toeslag`
        : v > 0 ? `Jullie krijgen samen ongeveer ${eur(v)} per maand meer toeslag`
          : 'Voor jullie toeslag maakt het niets uit';
    const kolom = uitElkaar ? ['Nu samen', 'Straks jij', 'Je ex'] : ['Nu apart, bij elkaar', 'Straks samen'];
    const cel = (x) => (uitElkaar ? [x.samen, x.ik, x.jij] : [x.ik + x.jij, x.samen]).map((n) => `<td>${eur(n)}</td>`).join('');
    const uitleg = partners
      ? uitElkaar ? 'Zolang jullie toeslagpartners zijn, telt jullie inkomen bij elkaar op. Apart telt alleen je eigen inkomen.' : 'Jullie worden toeslagpartners. Dan telt jullie inkomen bij elkaar op voor alle toeslagen.'
      : uitElkaar ? 'Jullie zijn volgens je antwoord geen toeslagpartners. Alleen voor de huurtoeslag telde het inkomen van de ander mee.' : 'Jullie worden geen toeslagpartners. Alleen voor de huurtoeslag telt het inkomen van de ander mee, als medebewoner.';
    uit.innerHTML = `<div class="bu-uitkomst">
<h3 tabindex="-1" data-kop>${kop}</h3>
<p>${uitleg}</p>
${r.rijen.length ? `<div class="tabel-scroll" tabindex="0" role="region" aria-label="Toeslag per maand"><table><caption>Toeslag per maand in ${r.jaar}</caption><thead><tr><th scope="col">Toeslag</th>${kolom.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${r.rijen.map((x) => `<tr><th scope="row">${x.naam}</th>${cel(x)}</tr>`).join('')}<tr><th scope="row">Totaal</th>${cel({ ik: r.ik, jij: r.jij, samen: r.samen }).replace(/<td>/g, '<td><strong>').replace(/<\/td>/g, '</strong></td>')}</tr></tbody></table></div>` : ''}
${start ? `<p>Dit gaat in op <strong>${lang(start)}</strong>: de 1e van de maand nadat alles is geregeld.</p>` : ''}
${!uitElkaar && r.huurVerschil < 0 ? `<p>Let ook op je huur: samen betalen jullie ${eur(-r.huurVerschil)} per maand minder kale huur dan nu apart.</p>` : ''}
<h3>Wat moet je nu doen?</h3>
<ol>${(uitElkaar
    ? ['Wie verhuist, geeft het nieuwe adres door aan de gemeente.', partners && /getrouwd|geregistreerd/.test(d.situatie) ? 'Vraag de scheiding aan bij de rechtbank, en bel daarna de BelastingTelefoon met de datum van je verzoek: <a href="tel:08000543">0800 0543</a>.' : 'Je hoeft de verhuizing niet zelf aan Dienst Toeslagen door te geven. Dat doet de gemeente.', 'Vraag daarna toeslag aan voor jezelf, en geef je nieuwe inkomen en huur door.']
    : ['Geef je nieuwe adres door aan de gemeente. Dienst Toeslagen krijgt het dan vanzelf.', 'Geef in Mijn toeslagen jullie nieuwe inkomen en de nieuwe huur door.', r.verschil < 0 ? 'Zet het bedrag dat je te veel krijgt opzij tot je de nieuwe berekening hebt. Zo hoef je later niets bij te passen.' : 'Vraag toeslagen aan die je nu nog niet krijgt.']).map((x) => `<li>${x}</li>`).join('')}</ol>
<p><a class="knop" href="/toeslagen-aanvragen/">Zo vraag je toeslag aan</a> <a class="knop-licht" href="${uitElkaar ? '/toeslagen-alleenstaande-ouder/' : '/verhuizen-checklist/'}">${uitElkaar ? 'Alleen met kinderen: alles op een rij' : 'Checklist voor je verhuizing'}</a></p>
<p class="subtiel">Schatting voor een heel jaar met de bedragen van ${r.jaar}. We gaan uit van volwassenen onder de AOW-leeftijd met een vermogen onder de grens. Kinderopvangtoeslag, belasting, AOW en bijstand zitten er niet in.</p>
</div>`;
    naarKop(uit);
    tel(`samen-${uitElkaar ? 'apart' : 'samen'}-${v < 0 ? 'minder' : v > 0 ? 'meer' : 'gelijk'}`, 'Samen of apart');
  });
}
