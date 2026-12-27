// Uitleg op één A4 om mee te nemen of in het dossier te doen: wat voor brief, vóór welke datum,
// wat je moet doen (met vakjes om af te vinken) en waar je gratis hulp krijgt.
// Geen kenmerken of andere nummers: het blad kan op een printer van de bibliotheek liggen.
import { datumTekst } from './buddy.js';
import { euro } from './toeslagen.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** r = uitkomst van leesBrief, stap = gekozen volgende stap (of null), vandaag = jjjj-mm-dd. */
export function bladHtml(r, stap, vandaag) {
  const titel = r.soort ? `${r.soort.naam}${r.afzender && !/ van /i.test(r.soort.naam) ? ` van ${r.afzender.naam}` : ''}` : r.afzender ? `Brief van ${r.afzender.naam}` : 'Brief';
  const doen = (r.soort ? r.soort.doen : r.algemeen).slice(0, 6);
  const datums = r.termijnen.map((t) => `<li><strong>${datumTekst(t.datum)}</strong>: ${esc(t.label.replace(/\s*(vóór|uiterlijk|tot en met|op)$/i, ''))}</li>`).join('');
  const bedragen = r.bedragen.slice(0, 4).map((b) => `${b.label ? b.label[0].toUpperCase() + b.label.slice(1) : 'Bedrag'}: <strong>${euro(b.bedrag, Number.isInteger(b.bedrag) ? 0 : 2)}</strong>`).join('<br>');
  return `<p class="blad-merk">BriefBuddy · uitleg bij je brief</p>
<h1>${esc(titel)}</h1>
${r.dagtekening ? `<p>Datum van de brief: ${datumTekst(r.dagtekening)}</p>` : ''}
${r.soort ? `<p>${esc(r.soort.betekenis)}</p>` : ''}
${bedragen ? `<p>${bedragen}</p>` : ''}
<h2>Vóór welke datum?</h2>
${datums ? `<ul>${datums}</ul>` : `<p>${esc(r.soort?.termijnTekst || 'Kijk op de brief of er een datum staat waarvoor je iets moet doen.')} Datum: ____________________</p>`}
<h2>Wat moet je doen?</h2>
<ul class="blad-vinken">${doen.map((d) => `<li>${esc(d)}</li>`).join('')}${stap?.url ? `<li>${esc(stap.tekst)}: www.toeslagbuddy.nl${esc(stap.url.split('?')[0])}</li>` : ''}</ul>
<h2>Gratis hulp</h2>
<p>Lastige brief? In veel bibliotheken helpt het Informatiepunt Digitale Overheid je. Zorgen over geld? Bel Geldfit: 0800 8115 (gratis).</p>
<h2>Aantekeningen</h2>
<p class="blad-lijnen"></p>
<p class="blad-voet">Gemaakt op ${datumTekst(vandaag)} met www.toeslagbuddy.nl/brief-uitleggen. Dit is een automatische uitleg met vaste teksten, geen persoonlijk advies. Vergelijk datum en bedragen altijd met je brief.</p>`;
}

/** Zet het blad klaar en opent het printvenster; daarna ziet de pagina er weer gewoon uit. */
export function drukBladAf(html) {
  let p = document.getElementById('blad');
  if (!p) { p = Object.assign(document.createElement('div'), { id: 'blad' }); document.body.appendChild(p); }
  p.innerHTML = html;
  document.body.classList.add('blad-print');
  const klaar = () => { document.body.classList.remove('blad-print'); p.innerHTML = ''; };
  addEventListener('afterprint', klaar, { once: true });
  window.print();
}
