// Het plaatselijke deel van een gemeentepagina: kwijtschelding en bijzondere bijstand, met de zin
// uit de officiële regel als bewijs. Staat iets niet eenduidig in de regel, dan blijft het weg.
import { readFileSync } from 'node:fs';
import { euro } from '../calc/toeslagen.js';
import { lokaalUrl } from '../calc/lokaal.js';
import { ANTWOORD, BELASTINGEN, EXTRA_SPAARGELD, kwijtZin } from '../calc/gemeentehulp.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../../data/${p}.json`, import.meta.url), 'utf8'));
export const HULP = lees('gemeente-hulp');
export const NORM = lees('gemeente-feiten').norm;
const alle = Object.entries(HULP.gemeenten);
const veilig = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const netto = (pct, samen) => euro(Math.round(((samen ? NORM.samen : NORM.alleen) * pct) / 100));

export const metBelasting = alle.filter(([, x]) => x.k?.b).map(([g, x]) => [g, x.k]);
export const metGrens = alle.filter(([, x]) => x.b).map(([g, x]) => [g, x.b.g]);
/** Aantallen per antwoord voor één belasting: { ja, deels, nee, totaal } */
export const telBelasting = (id) => {
  const r = { ja: 0, deels: 0, nee: 0, totaal: 0 };
  for (const [, k] of metBelasting) if (k.b[id]) { r[k.b[id]]++; r.totaal++; }
  return r;
};

/** { kwijt, bijzonder }: twee stukken html, of leeg als wij de regel niet eenduidig konden lezen. */
export function hulpBlok(g, naam) {
  const { k, b } = HULP.gemeenten[g] || {};
  const bewijs = (art, zin, nr) => `<details class="gem-bewijs"><summary>Zo staat het in de regel</summary><p>${art ? `<strong>Artikel ${art}:</strong> ` : ''}<q>${veilig(zin)}</q></p><p><a href="${lokaalUrl(nr)}" rel="noopener">Lees de hele regel</a></p></details>`;
  let kwijt = '';
  if (k?.b) {
    const ozb = telBelasting('ozb');
    kwijt = `<h2>Kun je de gemeentebelasting kwijt in ${naam}?</h2>
<p>${kwijtZin(k.b)}${k.max ? ` Je krijgt hoogstens ${String(k.max).replace('.', ',')}% van de aanslag kwijt. De rest betaal je zelf.` : ''}</p>
<ul class="gem-belasting">${Object.entries(k.b).map(([id, v]) => `<li class="gb-${v}"><span>${BELASTINGEN[id]}</span> <strong>${ANTWOORD[v]}</strong></li>`).join('')}</ul>
${k.b.ozb && k.b.ozb !== 'deels' ? `<p>Heb je een eigen huis? Dan is dit een groot verschil tussen gemeenten. ${k.b.ozb === 'ja' ? `${naam} hoort bij de ${ozb.ja} gemeenten waar de OZB wel meedoet. In ${ozb.nee} andere kan het niet.` : `In ${ozb.ja} andere gemeenten kun je ook de OZB laten kwijtschelden. In ${naam} dus niet.`}</p>` : ''}
${k.spaar ? `<p><strong>Heb je wat spaargeld?</strong> ${naam} is soepeler dan de landelijke regel.${k.extra ? ` Je mag ${euro(EXTRA_SPAARGELD.alleen)} extra hebben als je alleen woont, ${euro(EXTRA_SPAARGELD.ouder)} als je alleen bent met kinderen, en ${euro(EXTRA_SPAARGELD.samen)} als je samenwoont.` : ' Je mag iets meer op je rekening hebben.'}</p>` : ''}
${bewijs(k.art, k.zin, k.n)}
<p><a href="/kwijtschelding-gemeentebelasting/">Lees hoe je kwijtschelding aanvraagt</a></p>`;
  } else if (k?.spaar) {
    kwijt = `<h2>Kun je de gemeentebelasting kwijt in ${naam}?</h2>
<p>Ja, dat kan met een laag inkomen en weinig spaargeld. Voor welke belastingen het geldt, regelt ${naam} per belasting apart. Kijk daarom op je aanslag.${k.extra ? ` Je mag in ${naam} wat meer spaargeld hebben dan volgens de landelijke regel: ${euro(EXTRA_SPAARGELD.alleen)} extra als je alleen woont, en ${euro(EXTRA_SPAARGELD.samen)} als je samenwoont.` : ''} <a href="/kwijtschelding-gemeentebelasting/">Lees hoe je kwijtschelding aanvraagt</a>, of bekijk <a href="${lokaalUrl(k.n)}" rel="noopener">de regel van ${naam}</a>.</p>`;
  }
  let bijzonder = '';
  if (b) {
    const gelijk = metGrens.filter(([, x]) => x === b.g).length, hoger = metGrens.filter(([, x]) => x > b.g).length, lager = metGrens.length - gelijk - hoger;
    bijzonder = `<h2>Onverwachte kosten: wanneer betaalt ${naam} alles?</h2>
<p>Gaat je koelkast of wasmachine kapot en heb je geen geld voor een nieuwe? Dan kun je bijzondere bijstand vragen. Verdien je hoogstens ${b.g}% van de bijstandsnorm, dan hoef je in ${naam} meestal niets van je inkomen bij te leggen. Dat is nu ongeveer <strong>${netto(b.g)} netto per maand</strong> als je alleen bent, en ${netto(b.g, true)} als je samenwoont. Verdien je meer, dan betaal je een deel zelf.</p>
<p>${hoger > lager ? `Andere gemeenten zijn vaak ruimer: bij ${hoger} van de ${metGrens.length} die wij konden lezen ligt de grens hoger.` : lager > hoger ? `${naam} is hier ruimer dan veel andere gemeenten: bij ${lager} van de ${metGrens.length} die wij konden lezen ligt de grens lager.` : `Bij ${gelijk} van de ${metGrens.length} gemeenten die wij konden lezen is de grens precies zo.`} Voor sommige kosten geldt een andere grens. Ook je spaargeld telt mee.</p>
${bewijs('', b.zin, b.n)}`;
  }
  return { kwijt, bijzonder };
}
