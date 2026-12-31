// Samen regelen met antwoorden (ToeslagenRadar, Mijn Buddy): een link waarin ze staan, pas na een klik.
// De bezoeker leest eerst wat erin staat en verstuurt hem zelf; wij zien of bewaren niets (src/calc/delen.js).
import { esc, tel } from './hulp-gedeeld.js';

export const deelBlok = (gevraagd = false) => `<section class="delen${gevraagd ? ' delen-nu' : ''}" aria-labelledby="delen-kop" data-delen>
<h3 id="delen-kop">${gevraagd ? 'Stuur je antwoorden naar je hulpverlener' : 'Regel je dit samen met een hulpverlener?'}</h3>
<p>${gevraagd ? 'Je hulpverlener ziet ze dan ingevuld en kijkt na of je alles krijgt. Je leest eerst zelf wat erin staat.' : 'Deel je antwoorden met je bewindvoerder, je budgetcoach of het wijkteam. Die ziet ze ingevuld en kijkt na wat je mist. Je hoeft niets opnieuw te vertellen.'}</p>
<p><button type="button" class="${gevraagd ? 'knop' : 'knop-licht'}" data-deel-maak>Deel met mijn hulpverlener</button></p>
<div data-deel-uit></div></section>`;

/** Laat zien wat er in de link staat, en geef hem dan pas mee. */
export async function toonDelen(vak, antwoorden) {
  const { linkVoorHulpverlener, mailMetLink, mailto, staatErin } = await import('./delen.js');
  const d = new Date(), datum = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const link = linkVoorHulpverlener(antwoorden, datum), mail = mailMetLink(link), uit = vak.querySelector('[data-deel-uit]');
  uit.innerHTML = `<h4 tabindex="-1" data-kop>Dit staat in de link</h4>
<ul class="delen-erin">${staatErin(antwoorden).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<p>Je naam, je adres en je BSN staan er niet in. Ook niet wat je aankruiste over schulden of gezondheid.</p>
<p><strong>Wie de link heeft, kan dit lezen.</strong> Stuur hem dus alleen naar je hulpverlener.</p>
<p class="delen-knoppen"><a class="knop" href="${esc(mailto(mail))}" data-deel-mail>Zet de link in een mail</a> <button type="button" class="knop-licht" data-deel-kopie>Kopieer de link</button></p>
<p role="status" data-deel-status></p>`;
  vak.querySelector('[data-deel-maak]').closest('p').hidden = true;
  uit.querySelector('[data-kop]').focus({ preventScroll: true });
  tel('delen-link', 'Samen regelen');
  uit.querySelector('[data-deel-mail]').addEventListener('click', () => tel('delen-verstuurd', 'Samen regelen'));
  uit.querySelector('[data-deel-kopie]').addEventListener('click', async () => {
    const s = uit.querySelector('[data-deel-status]');
    try { await navigator.clipboard.writeText(link); s.textContent = 'Gekopieerd. Plak de link in een bericht aan je hulpverlener.'; tel('delen-verstuurd', 'Samen regelen'); } catch { s.innerHTML = `Kopiëren lukt niet. Selecteer de link zelf: <input class="delen-zelf" readonly aria-label="Link voor je hulpverlener" value="${esc(link)}">`; s.querySelector('input').select(); }
  });
}
