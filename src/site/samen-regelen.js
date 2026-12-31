// Samen regelen: één verhaal voor de bezoeker én zijn hulpverlener. Beiden doorlopen dezelfde vier stappen
// (invullen, controleren, regelen, bijhouden); de link met antwoorden (src/calc/delen.js) verbindt ze.
//   tweeKanten()  het beeld: links wat jij invult, rechts wat je hulpverlener ziet. Startpagina en /samen-regelen/
//   samenHome()   het blok op de startpagina, met de twee wegen voor wie iemand anders helpt
// De vier stappen staan in hulpverleners.js (STAPPEN4), want die pagina gebruikt dezelfde namen.
import { icoon } from './layout.js';
import { FOTOS, img } from './fotos.js';
import { STAPPEN4, VOORBEELD, voorbeeldUitkomst } from './hulpverleners.js';
import { REKENJAREN, euro } from '../calc/toeslagen.js';

const foto = (id) => FOTOS.find((f) => f.id === id);
const vast = (s) => s.replace(/€ /g, '€\u00a0');

export function tweeKanten(fotoId, breed = false) {
  const r = VOORBEELD.rij, mist = voorbeeldUitkomst(), f = foto(fotoId);
  const rij = (t, w) => `<div><dt>${t}</dt><dd>${w}</dd></div>`;
  return `<figure class="tweekant${f ? ' met-foto' : ''}${breed ? ' is-breed' : ''}">
${f ? `<div class="foto-beeld">${img(f, breed ? '(max-width: 1200px) 92vw, 1120px' : '(max-width: 899px) 92vw, 620px', !breed)}</div>` : ''}
<div class="tk-rij">
<div class="tk-kaart"><p class="tk-wie">${icoon('gebruiker', 'klein')} Jij vult in</p><dl>${rij('Inkomen', vast(euro(Number(r.inkomen))))}${rij('Huur', vast(euro(Number(r.kale_huur))))}${rij('Krijg je', 'Zorgtoeslag')}</dl></div>
<p class="tk-link">${icoon('deel', 'klein')}<span>één link</span></p>
<div class="tk-kaart"><p class="tk-wie">${icoon('hand', 'klein')} Je hulpverlener ziet</p><p class="tk-uit"><span>Mist geld</span><strong>${vast(mist)}</strong><span>per maand</span></p><p class="tk-doen">${icoon('vink', 'klein')} ${VOORBEELD.doen}</p></div>
</div>
<figcaption>Een voorbeeld, berekend met de regels van ${REKENJAREN[0]}</figcaption>
</figure>`;
}

/** Startpagina: je hoeft het niet alleen te doen. Daaronder de wegen voor wie een ander helpt. */
export function samenHome() {
  const weg = (id, url, titel, tekst) => { const f = foto(id); return `<li><a href="${url}">${f ? `<span class="foto-beeld">${img(f, '120px', true)}</span>` : ''}<span><strong>${titel}</strong><span>${tekst}</span></span></a></li>`; };
  return `<section class="samen" id="samen" aria-labelledby="samen-kop">
<div class="samen-woord"><h2 id="samen-kop">Je hoeft het niet alleen te doen</h2>
<p>Helpt iemand je met je geldzaken? Vul één keer in wat je weet en deel het. Je hulpverlener ziet je antwoorden ingevuld en kijkt na wat je mist.</p>
<p><a class="knop" href="/samen-regelen/">Zo regel je het samen</a></p>
<h3>Help je zelf iemand?</h3>
<ul class="samen-wegen">
${weg('balie-bibliotheek', '/hulpverleners/', 'Je cliënten', 'Controleer één cliënt of je hele lijst.')}
${weg('familie-dochter-vader', '/familie/', 'Je ouders of je partner', 'Eigen bijdrage, zorgkosten en wat je regelt na een overlijden.')}
</ul></div>
${tweeKanten('hulpverlener-gesprek')}
</section>`;
}

const sporen = () => `<ol class="sporen">
${STAPPEN4.map((s) => `<li><h3>${s.naam}</h3><div><p class="sp-wie">Jij</p><p>${s.jij}</p></div><div><p class="sp-wie">Je hulpverlener</p><p>${s.hulp}</p></div></li>`).join('\n')}
</ol>`;

export const samenPagina = {
  slug: '/samen-regelen/',
  sectie: 'buddy',
  css: 'samen',
  zonderZij: true,
  zonderAds: true,
  kort: 'Samen met je hulpverlener',
  title: 'Toeslagen regelen samen met je hulpverlener',
  description: 'Deel je antwoorden met je bewindvoerder, budgetcoach of het wijkteam. Die ziet meteen welke toeslag je mist. Gratis, zonder account en zonder BSN.',
  h1: 'Regel je toeslagen samen met je hulpverlener',
  intro: 'Jij vult in wat je weet. Je bewindvoerder, budgetcoach of het wijkteam kijkt mee en regelt wat nodig is. Zo vertel je je verhaal maar één keer.',
  body: () => `
${tweeKanten('balie-bibliotheek', true)}
<p class="samen-start"><a class="knop" href="/toeslagenradar/">Start de ToeslagenRadar</a> <span>Aan het eind klik je op ‘Deel met mijn hulpverlener’.</span></p>
<h2>Zo gaat het</h2>
<p>Jullie doen dezelfde vier stappen, elk vanaf je eigen kant.</p>
${sporen()}
<h2>Wat ziet je hulpverlener?</h2>
<div class="samen-wel-niet">
<div><h3>Dit staat in de link</h3><ul><li>Je leeftijd, je partner en je kinderen</li><li>Hoe je woont en wat je huur is</li><li>Je inkomen en ongeveer je spaargeld</li><li>Welke toeslagen je nu krijgt</li><li>Je gemeente, als je die invulde</li></ul></div>
<div><h3>Dit staat er niet in</h3><ul><li>Je naam en je adres</li><li>Je burgerservicenummer (BSN) en je DigiD</li><li>Wat je aankruiste over schulden of gezondheid</li><li>Je brieven uit BriefBuddy</li></ul></div>
</div>
<p>Je leest eerst zelf wat erin staat. Daarna verstuur je de link zelf. Wij krijgen je antwoorden niet te zien. Iedereen die de link heeft, kan ze wel lezen. Stuur hem dus alleen naar je hulpverlener.</p>
<h2>Ben je hulpverlener?</h2>
<p>Je hoeft niet te wachten tot je cliënt iets stuurt. Er staat een bericht klaar waarin je vraagt om het in te vullen. De link die je terugkrijgt, open je in de gratis controle.</p>
<p><a class="knop-licht" href="/hulpverleners/#samen">Vraag het je cliënt</a></p>
<h2>Heb je nog geen hulpverlener?</h2>
<ul>
<li><strong>Hulp bij het aanvragen:</strong> ga naar het Informatiepunt Digitale Overheid in de bibliotheek. Dat is gratis.</li>
<li><strong>Zorgen over geld:</strong> bel Geldfit, <a href="tel:08008115">0800 8115</a>. Dat is ook gratis.</li>
<li><strong>Hulp van je gemeente:</strong> vraag naar het wijkteam of schuldhulp. <a href="/regelingen-gemeente/">Zoek je gemeente op</a>.</li>
</ul>`,
  faq: [
    ['Hoe laat ik mijn bewindvoerder of budgetcoach meekijken met mijn toeslagen?', 'Vul de ToeslagenRadar in en klik aan het eind op ‘Deel met mijn hulpverlener’. Je krijgt een link met je antwoorden. Die stuur je zelf in een mail of een bericht.'],
    ['Is het veilig om mijn antwoorden te delen?', 'De link gaat niet via ons: je verstuurt hem zelf. Je naam en BSN staan er niet in. Wie de link heeft, kan je antwoorden wel lezen. Stuur hem daarom alleen naar iemand die je vertrouwt.'],
    ['Moet mijn hulpverlener een account hebben?', 'Nee. De link opent de gratis controle, zonder account.'],
    ['Kan mijn hulpverlener toeslagen voor mij aanvragen?', 'Ja. Je kunt iemand machtigen, bijvoorbeeld een familielid of een hulpverlener. Een bewindvoerder mag het al door de uitspraak van de rechter.'],
    ['Ik heb iets verkeerd ingevuld. Wat nu?', 'Pas je antwoorden aan in de ToeslagenRadar en maak een nieuwe link. De oude link verandert niet mee. Laat je hulpverlener dus weten dat er een nieuwe is.'],
  ],
};
