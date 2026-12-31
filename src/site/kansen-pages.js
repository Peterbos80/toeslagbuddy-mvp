// "Toeslag" breed opgevat: alles waar je recht op hebt of kans op maakt.
//   /kansen/                       vink je situatie aan → persoonlijke lijst
//   /regelingen-gemeente/          postcode of gemeente → geldende lokale regels
//   /hoger-inkomen-toeslag/        wat doet meer inkomen of pensioen met je toeslag?
//   /warmterekening-niet-betalen/  stadsverwarming: kosten, rechten en brief
//   /noodfonds-energie/            check en aanvraaghulp
//   /laadpaal-vergoeding/          geld terug voor thuisladen
//   /energiesubsidie/              ISDE 2027, lenen zonder rente, gemeente
// Alle bedragen komen uit src/calc/*.js, met de officiële bron erbij.
import { icoon, partnerBlok } from './layout.js';
import { tabel } from './tabellen.js';
import { welkeCheck } from './radar-pages.js';
import { euro } from '../calc/toeslagen.js';
import { impact } from '../calc/impact.js';
import { SITUATIES, KANSEN } from '../calc/kansen.js';
import { LOKALE_THEMAS, LOKAAL_BRON } from '../calc/lokaal.js';
import { WARMTE, WARMTE_BRON, maxWarmtekosten, NOODFONDS } from '../calc/warmte.js';
import { LAADPAAL_BRON } from '../calc/laadpaal.js';

const e2 = (n) => euro(n, 2);
const bron = (lijst) => `<p class="bron">Bronnen: ${lijst.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(' · ')} (gecontroleerd op 24 december 2026).</p>`;
const veld = (id, naam, label, attrs = '', hint = '') => `<div class="mb-veld"><label for="${id}">${label}</label><input id="${id}" name="${naam}" ${attrs}${hint ? ` aria-describedby="${id}-h"` : ''}>${hint ? `<small id="${id}-h">${hint}</small>` : ''}</div>`;
const keus = (id, naam, label, opties, hint = '') => `<div class="mb-veld"><label for="${id}">${label}</label><select id="${id}" name="${naam}"${hint ? ` aria-describedby="${id}-h"` : ''}>${opties.map(([w, t]) => `<option value="${w}">${t}</option>`).join('')}</select>${hint ? `<small id="${id}-h">${hint}</small>` : ''}</div>`;
const GELD = 'inputmode="decimal" autocomplete="off"';
const PRIVE = 'Alles wat je invult, blijft op je apparaat.';

const kansLijst = (lijst) => lijst.map((k) => `<li><strong><a href="${k.url}">${k.naam}</a></strong>: ${k.wat}</li>`).join('\n');

// Eén kaart in "Dit speelt nu" (home en nieuws)
export function themaKaart(t, { groot = false } = {}) {
  const datum = t.volgende ? new Date(`${t.volgende}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '';
  const wanneer = t.dagen === null || t.dagen === undefined ? '' : t.dagen === 0 ? 'Vandaag' : t.dagen <= 60 ? `Let op ${datum}` : '';
  return `<li class="thema${groot ? ' groot' : ''}" id="thema-${t.id}"${t.tot ? ` data-tot="${t.tot}"` : ''}>
<p class="thema-wie">${icoon('gebruiker', 'klein')} ${t.wie}${wanneer ? ` <span class="thema-datum">${icoon('klok', 'klein')} ${wanneer}</span>` : ''}</p>
<h3>${t.kop}</h3>
<p>${t.wat}</p>
${groot ? `<p class="thema-doen">Wat moet ik nu doen?</p><ol>${t.doen.map((d) => `<li>${d}</li>`).join('')}</ol>` : ''}
<p class="thema-actie"><a class="${groot ? 'knop' : 'knop-licht'}" href="${t.check[0]}">${t.check[1]} ${icoon('pijl', 'klein')}</a>${groot ? ` <a class="thema-bron" href="${t.bron[1]}" rel="noopener">${t.bron[0]}</a>` : ''}</p>
</li>`;
}

export function speeltNuHome(themas, nieuws = '') {
  if (!themas.length) return '';
  return `<section class="speelt-nu" aria-labelledby="speelt-kop">
<h2 id="speelt-kop">Dit speelt nu. Geldt het ook voor jou?</h2>
<p class="visie-intro">Elke dag kijken we wat er in het nieuws is en verandert. Daarna zoeken we uit wat jij ermee moet.</p>
<ul class="thema-raster">${themas.slice(0, 3).map((t) => themaKaart(t)).join('\n')}</ul>
${nieuws}<p><a href="/nieuws/">Bekijk al het nieuws over toeslagen</a></p>
</section>`;
}

export const kansenPaginas = [
  {
    slug: '/kansen/',
    kort: 'Kansencheck',
    title: 'Kansencheck: hulp bij energie, zorg en van je gemeente',
    description: 'Vink je situatie aan en zie welke hulp erbij past: Noodfonds Energie, subsidie, regelingen van je gemeente en toeslagen. Gratis, zonder bedragen in te vullen.',
    h1: 'Waar maak jij kans op?',
    intro: 'Vink aan wat bij jou past. Je ziet meteen een lijst met regelingen om na te kijken, zonder dat je een bedrag invult.',
    script: ['kansen-app.js'],
    css: 'radar',
    body: ({ nu = new Date() } = {}) => `
<section class="helder-blok" data-kansen aria-labelledby="kan-kop">
<h2 id="kan-kop">Wat past bij jou?</h2>
<p>Kies er zoveel als je wilt. ${PRIVE} Wil je ook de bedragen zien? Ga daarna verder in de <a href="/toeslagenradar/">ToeslagenRadar</a>.</p>
<div class="filter-chips" role="group" aria-label="Kies je situatie">${Object.entries(SITUATIES).map(([k, t]) => `<button type="button" class="chip" data-situatie="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
<p class="kan-teller" data-kansen-teller role="status">Kies hierboven wat bij jou past.</p>
<div data-kansen-uit></div>
</section>
<!--na-hulp-->
${welkeCheck('kansen')}
<h2>Alle kansen op een rij</h2>
<h3>Geld erbij</h3>
<ul>${kansLijst(KANSEN.filter((k) => k.soort === 'erbij' && (!k.tot || k.tot >= nu.toISOString().slice(0, 10))))}</ul>
<h3>Lagere rekeningen</h3>
<ul>${kansLijst(KANSEN.filter((k) => k.soort === 'lager' && (!k.tot || k.tot >= nu.toISOString().slice(0, 10))))}</ul>
<h3>Voorkom dat je moet terugbetalen</h3>
<ul>${kansLijst(KANSEN.filter((k) => k.soort === 'let-op'))}</ul>
<p class="let-op"><strong>Goed om te weten:</strong> een kans is nog geen toezegging. De instantie die het geld uitkeert, beslist. Zoek je een regeling op naam? Kijk bij <a href="/alle-regelingen/">alle regelingen</a>.</p>`,
    faq: [
      ['Kost de kansencheck geld?', 'Nee. De check is gratis en je hebt geen account of DigiD nodig.'],
      ['Wat gebeurt er met wat ik aanvink?', 'Niets. Het rekenen gebeurt in je eigen browser. Wij zien niet wat je kiest.'],
      ['Kan ik meer regelingen tegelijk krijgen?', 'Ja, vaak wel. Zorgtoeslag, huurtoeslag, steun van het Noodfonds Energie en regelingen van je gemeente bestaan naast elkaar. Je gemeente kijkt bij bijzondere bijstand wel eerst of een andere regeling de kosten al vergoedt.'],
    ],
  },
  {
    slug: '/regelingen-gemeente/',
    css: 'vaste-lasten',
    kort: 'Hulp van je gemeente',
    title: 'Regelingen van je gemeente: zoek hulp op postcode',
    description: 'Vul je postcode in en zie de regelingen van jouw gemeente: isolatiesubsidie, inkomenstoeslag, bijzondere bijstand, stadspas en kwijtschelding.',
    h1: 'Welke hulp geeft jouw gemeente?',
    intro: 'Vul je postcode of gemeente in. Je ziet welke regels jouw gemeente heeft voor geld, energie en je woning, met een link naar de officiële tekst en een kant-en-klare vraag.',
    script: ['gemeente-app.js'],
    body: ({ lokaal }) => `
<section class="helder-blok" data-gemeente aria-labelledby="gem-kop">
<h2 id="gem-kop">Zoek op postcode of gemeente</h2>
<form class="gem-zoek" novalidate>
<div class="mb-veld"><label for="gem-invoer">Je postcode of gemeente</label><input id="gem-invoer" name="plaats" autocomplete="off" required placeholder="bijv. 3511 AB of Utrecht" aria-describedby="gem-hint"><small id="gem-hint">De vier cijfers zijn genoeg. Je postcode blijft op je apparaat.</small></div>
<button class="knop" type="submit">Zoek</button>
</form>
<div data-gemeente-uit aria-live="polite"></div>
</section>
<h2>Welke hulp geven gemeenten?</h2>
<div class="vl-raster">${Object.values(LOKALE_THEMAS).map((t) => `<div class="vl-kaart plat"><strong>${t.naam}</strong><span>${t.uitleg}</span><span class="vl-wanneer">${icoon('gebruiker', 'klein')} ${t.voor}</span></div>`).join('\n')}</div>
<h2>Waar komen deze gegevens vandaan?</h2>
<p>Gemeenten moeten hun regels publiceren in de officiële regelingenbank van de overheid. Die lezen we uit voor ${lokaal ? `alle ${lokaal.aantal} gemeenten (bijgewerkt op ${lokaal.datum})` : 'alle gemeenten'}. Je klikt altijd door naar de regel zelf.</p>
<ul>
<li><strong>Staat er iets niet bij?</strong> Dan kan het nog steeds bestaan. Sommige hulp staat alleen op de website van je gemeente, of loopt via een regionale organisatie. Vraag er altijd naar.</li>
<li><strong>Is de pot leeg of de periode voorbij?</strong> Dat staat niet altijd in de regel. Bel of mail je gemeente voordat je kosten maakt.</li>
<li><strong>Bijzondere bijstand, inkomenstoeslag, studietoeslag en schuldhulp</strong> bestaan in elke gemeente. De hoogte en de voorwaarden verschillen.</li>
</ul>
<p class="let-op"><strong>Tip:</strong> vraag hulp aan vóórdat je iets koopt of een klus laat doen. Veel gemeenten vergoeden kosten die je al hebt gemaakt niet meer.</p>
<p class="bron">Bronnen: <a href="${LOKAAL_BRON}" rel="noopener">Lokale wet- en regelgeving, overheid.nl</a> · postcodes: CBS (stand 1 augustus 2025).</p>`,
    faq: [
      ['Welke hulp geeft mijn gemeente?', 'Vul je postcode in, dan zie je de regels van je eigen gemeente. In elke gemeente kun je bijzondere bijstand, een individuele inkomenstoeslag, studietoeslag en gratis schuldhulp aanvragen. Veel gemeenten hebben ook een stadspas, kwijtschelding van belastingen of subsidie voor isolatie.'],
      ['Hoe weet ik onder welke gemeente ik val?', 'Vul hierboven je postcode in. Dan zie je je gemeente meteen.'],
      ['Moet ik een uitkering hebben voor hulp van de gemeente?', 'Nee. Bijzondere bijstand en veel andere regelingen zijn er ook voor mensen met een baan, AOW of een eigen bedrijf. De gemeente kijkt naar je inkomen en je vermogen.'],
      ['Telt bijzondere bijstand mee als inkomen voor mijn toeslag?', 'Bijzondere bijstand en de individuele inkomenstoeslag tellen niet mee als inkomen voor je toeslagen. Een gewone bijstandsuitkering telt wel mee.'],
      ['Hoe lang duurt een aanvraag?', 'Een gemeente moet meestal binnen 8 weken beslissen op een aanvraag voor bijstand. Duurt het langer, dan moet de gemeente je dat laten weten.'],
    ],
  },
  {
    slug: '/hoger-inkomen-toeslag/',
    kort: 'Meer inkomen of pensioen',
    title: 'Hoger pensioen of inkomen: wat betekent dat voor je toeslag?',
    description: 'Gaat je pensioen, AOW of loon omhoog? Reken in 1 minuut uit wat dat met je zorgtoeslag en huurtoeslag doet, en voorkom dat je in 2027 moet terugbetalen.',
    h1: 'Je inkomen of pensioen gaat omhoog. Wat doet dat met je toeslag?',
    intro: 'Krijg je er elke maand iets bij, dan daalt je toeslag vaak. Geef je dat niet door, dan betaal je het later terug. Reken hier uit of het voor jou geldt, en hoeveel het is.',
    script: ['impact-app.js'],
    body: () => {
      const v = impact({ inkomen: 28000, erbij: 80, aow: true, huurt: true, kaleHuur: 650 });
      return `
<section class="helder-blok" data-impact aria-labelledby="imp-kop">
<h2 id="imp-kop">Geldt dit voor mij?</h2>
<p>${PRIVE}</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
${keus('imp-partner', 'partner', 'Woon je samen met een toeslagpartner?', [['nee', 'Nee, ik woon alleen'], ['ja', 'Ja']])}
${keus('imp-aow', 'aow', 'Heb je de AOW-leeftijd?', [['nee', 'Nee'], ['ja', 'Ja']])}
${veld('imp-inkomen', 'inkomen', 'Welk jaarinkomen staat nu bij je toeslag? (bruto, samen met je partner)', `${GELD} required placeholder="bijv. 28000"`, 'Je vindt het in Mijn toeslagen. Reken AOW en pensioen bij elkaar op.')}
${veld('imp-erbij', 'erbij', 'Hoeveel komt er per maand bij? (bruto)', `${GELD} required placeholder="bijv. 80"`, 'Gaat je inkomen omlaag? Zet er een min voor, bijvoorbeeld -200.')}
${keus('imp-vanaf', 'vanaf', 'Vanaf welke maand?', ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'].map((m, i) => [i + 1, `${m} 2027`]))}
${veld('imp-huur', 'huur', 'Je kale huur per maand', `${GELD} placeholder="bijv. 650"`, 'Laat leeg als je een koopwoning hebt.')}
${veld('imp-kinderen', 'kinderen', 'Leeftijd van je kinderen onder de 18', 'autocomplete="off" placeholder="bijv. 4 en 9"', 'Laat leeg als je geen kinderen onder de 18 hebt.')}
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-impact-uit aria-live="polite"></div>
</section>
<h2>Een voorbeeld</h2>
<p>Iemand van 70 woont alleen in een huurwoning (kale huur € 650). AOW en pensioen zijn samen ${euro(v.oudInkomen)} per jaar. In 2027 komt er € 80 per maand bij.</p>
${tabel(['Toeslag per jaar', 'Met het oude inkomen', 'Met het nieuwe inkomen', 'Verschil'], [...v.toeslagen.map((t) => [t.naam, euro(t.oud), euro(t.nieuw), t.verschil ? euro(t.verschil) : 'Geen']), ['Samen', euro(v.toeslagen.reduce((s, t) => s + t.oud, 0)), euro(v.toeslagen.reduce((s, t) => s + t.nieuw, 0)), euro(v.verschil)]], 'Voorbeeld: € 80 per maand meer pensioen in 2027')}
<p>Geeft deze persoon niets door, dan moet er na afloop van 2027 ongeveer <strong>${euro(v.terug)}</strong> terug. Wie het nu doorgeeft, krijgt elke maand iets minder en hoeft niets terug te betalen.</p>
<h2>Wat moet je nu doen?</h2>
<ol>
<li><strong>Zoek je nieuwe bedrag op.</strong> Kijk op de website van je pensioenfonds en in Mijn SVB. Voor loon kijk je op je eerste loonstrook van het jaar.</li>
<li><strong>Open Mijn toeslagen</strong> (met DigiD) of de app Toeslagen, en kijk welk jaarinkomen daar voor 2027 staat.</li>
<li><strong>Klopt het niet? Pas het aan.</strong> Weet je het nog niet precies, schat dan iets hoger. Krijg je te weinig toeslag, dan krijg je het verschil later alsnog.</li>
<li><strong>Heb je een toeslagpartner?</strong> Tel dan ook zijn of haar nieuwe inkomen mee.</li>
</ol>
<p>Lukt het niet alleen? Bel gratis met de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Bij veel bibliotheken helpt iemand je gratis met DigiD.</p>
<h2 id="stopzetten">Moet je je toeslag stopzetten?</h2>
<p><strong>Meestal niet.</strong> Gaat je inkomen omhoog, geef dan het nieuwe bedrag door. Wordt het te hoog, dan stopt Dienst Toeslagen de uitbetaling zelf. Blijkt later dat je minder verdiende, dan krijg je het verschil alsnog. Heb je de toeslag zelf stopgezet, dan loop je dat geld misschien mis.</p>
<p>Wil je toch stoppen?</p>
${tabel(['Toeslag', 'Zo stop je hem'], [
  ['Zorgtoeslag, huurtoeslag en kinderopvangtoeslag', 'Log in op Mijn toeslagen. Kies bij ‘Wijziging doorgeven’ voor ‘Toeslag stoppen’.'],
  ['Kindgebonden budget', 'Dat kan niet online. Bel de BelastingTelefoon: 0800 0543.'],
])}
<h2 id="nieuws">Waarom is dit nu in het nieuws?</h2>
<p>Volgens berichten van 23 december 2026 waarschuwt Dienst Toeslagen ongeveer 720.000 gepensioneerden met een toeslag. Veel pensioenen gaan in 2027 omhoog, en dan kan de toeslag te hoog zijn. Dienst Toeslagen past je inkomen elk jaar zelf een beetje aan, maar weet niet hoeveel jouw pensioen stijgt. Daarom moet je het zelf controleren.</p>
<h2>Krijg je nog geen toeslag?</h2>
<p>Controleer dan of je er recht op hebt. Met alleen AOW en een klein pensioen is dat vaak zo. Zie <a href="/toeslagen-aow/">toeslagen met AOW</a> of doe de <a href="/#check">complete check</a>.</p>
${bron([['Belastingdienst: mijn toeslag klopt niet', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/mijn-toeslag-klopt-niet'], ['Belastingdienst: de app Toeslagen', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/app-toeslagen/content/wat-kan-de-app-toeslagen'], ['Belastingdienst: toeslag stopzetten', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/toeslag_stopzetten']])}`;
    },
    faq: [
      ['Mijn pensioen gaat omhoog. Wat betekent dat voor mijn toeslag?', 'Je toeslag wordt vaak iets lager, want pensioen telt mee als inkomen. Reken het uit met de check op deze pagina en pas je inkomen aan in Mijn toeslagen. Doe je dat niet, dan moet je het te veel betaalde bedrag later terugbetalen.'],
      ['Moet ik een hoger pensioen doorgeven aan Dienst Toeslagen?', 'Ja, als je daardoor boven het jaarinkomen komt dat in Mijn toeslagen staat. Je toeslag gaat uit van je geschatte inkomen over het hele jaar.'],
      ['Is mijn AOW-verhoging ook inkomen?', 'Ja. AOW, pensioen, loon en uitkeringen tellen allemaal bruto mee voor je toetsingsinkomen.'],
      ['Wat als ik het vergeet?', 'Dan krijg je te veel toeslag. Na afloop van het jaar vergelijkt Dienst Toeslagen je toeslag met je echte inkomen. Het te veel betaalde bedrag moet je dan terugbetalen. Dat kan in delen.'],
      ['Hoe zet ik mijn toeslag stop?', 'Vaak hoeft dat niet: geef eerst een wijziging door, dan loop je geen geld mis. Wil je toch stoppen, log dan in op Mijn toeslagen en kies bij ‘Wijziging doorgeven’ voor ‘Toeslag stoppen’. Kindgebonden budget stop je door te bellen met de BelastingTelefoon: 0800 0543.'],
      ['Hou ik nog wel iets over van een hoger pensioen?', 'Ja, bijna altijd. Je toeslag daalt minder dan je inkomen stijgt. Je betaalt over het extra inkomen wel belasting; die staat niet in onze berekening.'],
    ],
  },
  {
    slug: '/warmterekening-niet-betalen/',
    kort: 'Warmterekening te hoog',
    title: 'Warmterekening niet betalen: je rechten in 2027',
    description: 'Stadsverwarming wordt in 2027 fors duurder. Bereken wat je hoogstens betaalt, wanneer je niet mag worden afgesloten en vraag een betalingsregeling.',
    h1: 'Kun je je warmterekening niet meer betalen?',
    intro: 'De prijs van stadsverwarming mag in 2027 flink omhoog, en overstappen kan niet. Er is wel hulp. Reken uit wat het hoogstens kost, lees je rechten en maak meteen een brief.',
    script: ['warmte-app.js', 'brief-maken.js'],
    body: () => {
      const a = maxWarmtekosten(25, 2026);
      const b = maxWarmtekosten(25, 2027);
      return `
<ol class="stappen-lijst">
<li><strong>Bel of mail nu je warmtebedrijf</strong> en vraag om een betalingsregeling. Zolang je daarover in overleg bent, mag het je niet afsluiten. <a href="#brief">Maak de brief</a></li>
<li><strong>Vraag steun aan bij het Noodfonds Energie.</strong> Dat kan van 4 januari tot en met 7 mei 2027, ook met stadsverwarming. <a href="/noodfonds-energie/">Doe de check</a></li>
<li><strong>Heb je meer rekeningen openstaan?</strong> Vraag gratis hulp bij je gemeente of bel Geldfit: <a href="tel:08008115">0800 8115</a>. <a href="/regelingen-gemeente/">Zoek je gemeente</a></li>
<li><strong>Check je toeslagen.</strong> Een gemiste zorg- of huurtoeslag kan meer zijn dan je hele verhoging. <a href="/#check">Doe de check</a></li>
</ol>
<section class="helder-blok" data-warmte aria-labelledby="wrm-kop">
<h2 id="wrm-kop">Wat mag jouw warmte in 2027 hoogstens kosten?</h2>
<form class="bm-app" novalidate>
<div class="mb-velden">
${veld('wrm-gj', 'gj', 'Je verbruik per jaar, in gigajoule (GJ)', `${GELD} required placeholder="bijv. 25"`, 'Staat op je jaarrekening. Gemiddeld is ongeveer 25 GJ.')}
${keus('wrm-set', 'afleverset', 'Huur je de afleverset van het warmtebedrijf?', [['ja', 'Ja, of ik weet het niet'], ['nee', 'Nee, die is van mij']], 'Dat is het kastje waarmee de warmte je huis binnenkomt.')}
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-warmte-uit aria-live="polite"></div>
</section>
<h2>Hoeveel duurder wordt stadsverwarming in 2027?</h2>
<p>De Autoriteit Consument en Markt (ACM) bepaalt elk jaar de hoogste prijs. Je warmtebedrijf mag minder vragen, maar niet meer.</p>
${tabel(['Hoogste prijs, inclusief btw', '2026', '2027'], [
  ['Per gigajoule (GJ)', e2(WARMTE[2026].perGJ), e2(WARMTE[2027].perGJ)],
  ['Vaste kosten per jaar (verwarming en warm water)', e2(WARMTE[2026].vastrecht), e2(WARMTE[2027].vastrecht)],
  ['Meten per jaar', e2(WARMTE[2026].meten), e2(WARMTE[2027].meten)],
  ['Huur afleverset per jaar', e2(WARMTE[2026].afleverset), e2(WARMTE[2027].afleverset)],
  ['Samen bij 25 GJ', euro(a.totaal), euro(b.totaal)],
], 'Maximumtarieven voor warmte volgens de ACM')}
<p>Bij een gemiddeld verbruik van 25 GJ is dat hoogstens <strong>${euro(b.totaal - a.totaal)} per jaar</strong> meer dan in 2026.</p>
<h2>Wanneer mag je warmte niet worden afgesloten?</h2>
<ul>
<li>Je bent met het warmtebedrijf in overleg over een <strong>betalingsregeling</strong>.</li>
<li>Je hebt je aangemeld voor <strong>schuldhulp</strong> en je aanvraag is niet afgewezen. Stuur het bewijs mee.</li>
<li>Afsluiten is <strong>gevaarlijk voor je gezondheid</strong>. Je hebt dan een verklaring nodig van een arts die niet je eigen arts is.</li>
</ul>
<p>Voordat het bedrijf je mag afsluiten, moet je drie keer schriftelijk een herinnering krijgen, met steeds twee weken ertussen. Reageer altijd. Wie niet reageert of afspraken niet nakomt, kan wel worden afgesloten.</p>
<h2 id="brief">Maak je brief met BriefBuddy</h2>
<p>Heb je al een brief van je warmtebedrijf gekregen? <a href="/brief-uitleggen/">Laat BriefBuddy hem uitleggen</a>. Of maak hier meteen je antwoord.</p>
<section class="rekenkaart bh-app bm-app" data-brief-maken data-van="warmte" data-wat="betalen" aria-label="BriefBuddy: brief aan je warmtebedrijf"></section>
<h2>Loopt je warmte via je verhuurder of vve?</h2>
<p>Dan gelden de hoogste prijzen van de ACM meestal niet. Je betaalt de warmte via je servicekosten. Klopt het bedrag niet, vraag je verhuurder dan om een overzicht. Kom je er als huurder niet uit, dan kun je naar de Huurcommissie.</p>
<h2>Klacht over je warmtebedrijf</h2>
<p>Dien je klacht eerst schriftelijk in bij het bedrijf. Kom je er samen niet uit, dan kun je naar de Geschillencommissie Energie en Water. Krijg je later nog een extra rekening (naheffing)? Die moet je warmtebedrijf binnen 2 jaar sturen. Daarna hoef je hem niet meer te betalen.</p>
<h2>Gas of stroom niet kunnen betalen?</h2>
<p>De regels lijken op die voor warmte. Je leverancier moet je een passende betalingsregeling aanbieden en je drie herinneringen sturen. Je mag niet worden afgesloten zolang je in overleg bent en daarna de afspraken nakomt, schuldhulp hebt aangevraagd of schriftelijk een klacht over de rekening hebt ingediend. Stuur het bewijs van je aanvraag voor schuldhulp binnen 4 weken op. Bij stroom en gas kun je wel <a href="/energie-besparen/">overstappen</a>.</p>
<p class="let-op"><strong>Pas op voor oplichters.</strong> Het Noodfonds Energie en je warmtebedrijf vragen nooit om je pincode. Klik niet op een betaallink in een sms, maar log zelf in bij je warmtebedrijf.</p>
${bron([['ACM: warmtetarieven', WARMTE_BRON.tarieven], ['ACM: problemen met betalen', WARMTE_BRON.betalen], ['ACM: je warmterekening', WARMTE_BRON.rekening], ['ACM: energierekening niet betalen', 'https://consument.acm.nl/elektriciteit-en-gas/ik-heb-een-probleem/kan-energierekening-niet-betalen']])}`;
    },
    faq: [
      ['Ik kan mijn warmterekening niet betalen, wat moet ik doen?', 'Neem meteen contact op met je warmtebedrijf en vraag schriftelijk om een betalingsregeling. Zolang je in overleg bent, mag je niet worden afgesloten. Check daarna of je steun kunt krijgen van het Noodfonds Energie, en vraag je gemeente om hulp als je meer schulden hebt.'],
      ['Waarom is stadsverwarming in 2027 zo duur?', `De ACM bepaalt elk jaar de hoogste prijs die een warmtebedrijf mag vragen. Voor 2027 is dat ${e2(WARMTE[2027].perGJ)} per gigajoule, in 2026 was het ${e2(WARMTE[2026].perGJ)}. Je warmtebedrijf mag ook minder vragen.`],
      ['Kan ik overstappen van warmtebedrijf?', 'Nee. Op een warmtenet zit één leverancier. Daarom bepaalt de ACM de hoogste prijs.'],
      ['Mag mijn warmtebedrijf mij in de winter afsluiten?', 'Alleen als het zich aan alle regels houdt: drie herinneringen en een aanbod om over een betalingsregeling te praten. Ben je in overleg of heb je schuldhulp aangevraagd, dan mag het niet.'],
      ['Krijg ik huurtoeslag voor stadsverwarming?', 'Nee. Voor de huurtoeslag telt je kale huur. Verwarming telt niet mee. Wel kun je steun vragen bij het Noodfonds Energie.'],
      ['Wordt mijn rekening in 2027 zeker hoger?', 'Dat hangt af van je warmtebedrijf en je verbruik. De bedragen op deze pagina zijn de hoogste prijzen die zijn toegestaan. Je bedrijf moet je de nieuwe prijs laten weten.'],
    ],
  },
  {
    slug: '/noodfonds-energie/',
    kort: 'Noodfonds Energie',
    title: 'Noodfonds Energie 2027: doe de check en vraag aan',
    description: 'Van 4 januari tot en met 7 mei 2027 kun je € 120 tot € 1.800 steun aanvragen bij het Noodfonds Energie. Check of je kans maakt en wat je nodig hebt.',
    h1: 'Noodfonds Energie 2027',
    intro: 'Ben je een groot deel van je inkomen kwijt aan energie? Dan kun je van 4 januari tot en met 7 mei 2027 steun aanvragen. Check hier of je kans maakt.',
    script: ['noodfonds-app.js'],
    body: () => `
<section class="helder-blok" data-noodfonds aria-labelledby="nf-kop">
<h2 id="nf-kop">Maak ik kans?</h2>
<p>${PRIVE}</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
${keus('nf-volw', 'volwassenen', 'Hoeveel mensen van 23 jaar of ouder wonen er in je huis?', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5 of meer']], 'Is niemand 23 of ouder? Tel dan de mensen van 18 tot en met 22.')}
${veld('nf-inkomen', 'inkomen', 'Jullie inkomen samen per maand (bruto, met vakantiegeld)', `${GELD} required placeholder="bijv. 2100"`, 'Tel het inkomen op van iedereen die je hierboven hebt geteld.')}
${veld('nf-kosten', 'kosten', 'Je maandbedrag voor gas, stroom en warmte samen', `${GELD} required placeholder="bijv. 240"`, 'Ook stadsverwarming telt mee, als je zelf een contract hebt.')}
</div>
<p><button class="knop" type="submit">Doe de check</button></p>
</form>
<div data-noodfonds-uit aria-live="polite"></div>
</section>
<h2>Voor wie is het?</h2>
${tabel(['Mensen van 23+ in huis', 'Inkomen tot deze grens (bruto per maand)', 'Je betaalt minstens dit deel aan energie'], [1, 2, 3, 4, 5].flatMap((n) => {
      const [, g130, g200] = NOODFONDS.grenzen[2026][n];
      return [[n === 5 ? '5 of meer' : String(n), euro(g130), '8% van je inkomen'], [n === 5 ? '5 of meer' : String(n), euro(g200), '10% van je inkomen']];
    }), 'Grenzen op basis van het sociaal minimum van 2026')}
<p>Het fonds betaalt de helft van wat je boven die 8% of 10% betaalt. Je krijgt minstens € ${NOODFONDS.min} en hoogstens ${euro(NOODFONDS.max)}. Het geld gaat meestal naar je energiebedrijf, dat het in 12 maanden van je rekening afhaalt.</p>
<h2>Zo vraag je het aan</h2>
<ol>
<li><strong>Leg klaar:</strong> de DigiD van iedereen die meetelt, je laatste energierekening, een e-mailadres en een telefoonnummer.</li>
<li><strong>Ga vanaf 4 januari 2027</strong> naar <a href="https://www.noodfondsenergie.nl/" rel="noopener">noodfondsenergie.nl</a>. Aanvragen duurt ongeveer een half uur.</li>
<li><strong>Wacht op bericht.</strong> Meestal hoor je binnen 6 weken of je steun krijgt.</li>
</ol>
<p>Je hoeft niet op 4 januari klaar te zitten: het gaat niet om wie het eerst komt. Aanvragen kan tot en met 7 mei 2027. Lukt het niet online? Bel <a href="tel:0850132333">${NOODFONDS.telefoon}</a> voor een papieren formulier.</p>
<p class="let-op"><strong>Pas op voor oplichters.</strong> Aanvragen is gratis en het fonds vraagt nooit om je pincode of creditcard. Typ het adres zelf in en klik niet op een link in een sms of app-bericht.</p>
<h2>Kun je niet wachten?</h2>
<p>Bel dan nu je energiebedrijf voor een betalingsregeling. Lees <a href="/warmterekening-niet-betalen/">wat je rechten zijn en maak de brief</a>. Je <a href="/regelingen-gemeente/">gemeente</a> kan ook helpen, bijvoorbeeld met bijzondere bijstand of een energiecoach.</p>
${partnerBlok('energie', 'noodfonds')}
${bron([['Noodfonds Energie: zo werkt het', WARMTE_BRON.noodfonds], ['Noodfonds Energie: situatiecheck', WARMTE_BRON.noodfondsCheck], ['Rijksoverheid: Noodfonds Energie gaat open', WARMTE_BRON.noodfondsNieuws]])}`,
    faq: [
      ['Wat is het Noodfonds Energie?', 'Een fonds dat huishoudens met een laag of middeninkomen en hoge energiekosten helpt. In 2027 krijg je € 120 tot € 1.800. Het geld gaat meestal naar je energiebedrijf, dat het van je rekening afhaalt. Je hoeft het niet terug te betalen.'],
      ['Wanneer kan ik het Noodfonds Energie aanvragen?', 'Van 4 januari tot en met 7 mei 2027.'],
      ['Kan ik steun krijgen met stadsverwarming?', 'Ja, als je zelf een contract hebt met het warmtebedrijf. Betaal je de warmte via je verhuurder of vve, dan kan het ook als je een apart overzicht van de kosten hebt.'],
      ['Kan ik als student steun krijgen?', 'Ja, ook studenten kunnen aanvragen. Je moet wel zelf energie betalen en aan de grenzen voor inkomen en kosten voldoen.'],
    ],
  },
  {
    slug: '/laadpaal-vergoeding/',
    kort: 'Vergoeding thuisladen',
    title: 'Vergoeding thuisladen 2027: wat levert je laadpaal op?',
    description: 'Laad je je auto thuis? Dan kun je geld krijgen voor die stroom (ERE). Bereken je vergoeding, check de voorwaarden en lees waar je op let.',
    h1: 'Geld terug voor thuisladen',
    intro: 'Sinds 2026 kun je een vergoeding krijgen voor de stroom die je thuis in je elektrische auto laadt. Reken uit wat het oplevert en waar je op moet letten.',
    script: ['laadpaal-app.js'],
    body: () => `
<section class="helder-blok" data-laadpaal aria-labelledby="lp-kop">
<h2 id="lp-kop">Wat levert het jou op?</h2>
<p>${PRIVE}</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
${veld('lp-kwh', 'kwh', 'Hoeveel kWh laad je thuis per jaar?', `${GELD} required placeholder="bijv. 3000"`, 'Kijk in de app van je laadpaal. Weet je het niet? Reken 2 kWh per 10 kilometer.')}
${veld('lp-afname', 'afname', 'Hoeveel stroom neem je in totaal van het net per jaar? (kWh)', `${GELD} placeholder="bijv. 5000"`, 'Mag leeg blijven. Je kunt nooit meer laten meetellen dan dit.')}
${veld('lp-deel', 'deel', 'Welk deel houdt de tussenpersoon? (%)', `${GELD} placeholder="bijv. 20"`, 'Staat in het aanbod. Mag leeg blijven.')}
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-laadpaal-uit aria-live="polite"></div>
</section>
<h2>Hoe werkt het?</h2>
<p>Bedrijven die benzine en diesel verkopen, moeten elk jaar schoner worden. Dat kunnen ze doen door zogenoemde emissiereductie-eenheden (ERE’s) te kopen. Stroom die in een auto gaat, levert zulke eenheden op. Een tussenpersoon, de <strong>inboekdienstverlener</strong>, meldt jouw stroom aan, verkoopt de eenheden en betaalt jou een deel.</p>
<p>Volgens de Rijksoverheid levert het nu gemiddeld ongeveer <strong>€ 0,10 per kWh</strong> op. Bij 3.000 kWh is dat € 300 per jaar, vóór de kosten van de tussenpersoon. De prijs gaat op en neer.</p>
<h2>Kom ik in aanmerking?</h2>
<ul class="vinkjes">
<li>Je hebt thuis een eigen laadpaal met een ingebouwde kWh-meter.</li>
<li>Die meter is <strong>MID-gecertificeerd</strong>. Dat staat vaak op de meter of in de handleiding.</li>
<li>De stroomaansluiting op je adres staat op jouw naam.</li>
</ul>
<p>Heb je geen MID-meter? Soms kan het dan toch, als je laadpaal een eigen aansluitpunt heeft bij de netbeheerder. Vraag het aan de tussenpersoon.</p>
<h2>Waar let je op bij een tussenpersoon?</h2>
<ul>
<li><strong>Eén tegelijk, een heel jaar.</strong> Je sluit een contract voor minstens een kalenderjaar. Overstappen kan pas per 1 januari.</li>
<li><strong>Vergelijk het deel dat je zelf krijgt</strong>, en vraag wanneer er wordt uitbetaald.</li>
<li><strong>De overheid keurt deze bedrijven niet.</strong> De NEa heeft wel een lijst van bedrijven met een rekening. Staat een bedrijf er niet op, vraag dan hoe het werkt.</li>
<li><strong>Betaal niets vooraf</strong> als je niet zeker weet wat je ervoor krijgt. Klachten kun je melden bij de ACM.</li>
</ul>
<h2>Heb je ook zonnepanelen?</h2>
<p>Sinds 1 december 2026 is duidelijk dat teruggeleverde stroom niet meer van je vergoeding afgaat. Je kunt alleen niet méér laten meetellen dan je huishouden in totaal van het net afneemt.</p>
<h2 id="piekuren">Extra vergoeding buiten de piekuren</h2>
<p>Woon je in <strong>Flevoland, Gelderland of Utrecht</strong>? Dan is er sinds de zomer van 2026 nog iets. Het stroomnet is daar tussen 16.00 en 21.00 uur erg vol. Je kunt een vergoeding krijgen als je laadpaal, warmtepomp of thuisbatterij die uren vermijdt. Dat gaat via je energieleverancier of de aanbieder van je apparaat. Die stuurt het apparaat dan aan, binnen de grenzen die jij instelt. Vraag je leverancier of hij dit aanbiedt.</p>
<h2 id="auto">Subsidie voor een gebruikte elektrische auto</h2>
<p>Het kabinet werkt aan een tijdelijke subsidie voor mensen met een laag of lager middeninkomen die hun oude benzine- of dieselauto laten slopen en een gebruikte elektrische auto kopen of leasen. Het gaat om € 4.000 of € 6.000. <strong>Dit is nog een plan:</strong> je kunt het nog niet aanvragen. Zodra dat verandert, passen we deze pagina aan.</p>
${partnerBlok('laadpaal', 'laadpaal')}
${partnerBlok('energie', 'laadpaal')}
${bron([['Rijksoverheid: geld verdienen met je laadpaal', LAADPAAL_BRON.rijk], ['NEa: informatie voor particulieren', LAADPAAL_BRON.nea], ['NEa: zonnepanelen en thuisladen', LAADPAAL_BRON.plafond], ['NEa: lijst met bedrijven', LAADPAAL_BRON.lijst], ['Rijksoverheid: stroom buiten de piekuren', LAADPAAL_BRON.piek], ['Internetconsultatie: overstapsubsidie', 'https://www.internetconsultatie.nl/ogea/b1']])}`,
    faq: [
      ['Kan ik geld verdienen met mijn laadpaal?', 'Ja, als je een eigen laadpaal hebt met een gecertificeerde meter. Voor de stroom die je thuis in je auto laadt, krijg je gemiddeld ongeveer € 0,10 per kWh, min de kosten van de tussenpersoon. Bij 3.000 kWh per jaar is dat ongeveer € 300 vóór die kosten.'],
      ['Kan ik de vergoeding zelf aanvragen bij de overheid?', 'Nee. Particulieren kunnen dit alleen regelen via een inboekdienstverlener.'],
      ['Werkt het ook met een gewoon stopcontact?', 'Meestal niet. Er moet een meter tussen zitten die precies en gecertificeerd meet wat er in je auto gaat, zoals in een laadpaal met MID-meter.'],
      ['Kan ik ook geld krijgen voor stroom die ik in 2026 heb geladen?', 'Misschien. Vraag het zo snel mogelijk aan een tussenpersoon. Die moet de stroom van een jaar op tijd aanmelden.'],
    ],
  },
  {
    slug: '/energiesubsidie/',
    kort: 'Subsidie voor je woning',
    title: 'Subsidie isolatie en warmtepomp 2027: wat krijg je?',
    description: 'Vanaf 5 januari 2027 kun je weer ISDE-subsidie aanvragen. Bekijk wat er verandert voor isolatie en warmtepompen, en of je gemeente ook subsidie geeft.',
    h1: 'Subsidie voor isolatie en je warmtepomp',
    intro: `${new Date() < new Date('2027-01-06T00:00:00+01:00') ? 'Het geld voor 2026 is op. Vanaf 5 januari 2027 kun je weer landelijke subsidie aanvragen, met andere bedragen.' : 'Sinds 5 januari 2027 kun je weer landelijke subsidie aanvragen bij de RVO, met andere bedragen dan in 2026.'} Daarnaast hebben veel gemeenten een eigen subsidie.`,
    body: () => `
<section class="kansen-band" aria-labelledby="es-gem"><div><h2 id="es-gem">Geeft jouw gemeente ook subsidie?</h2><p>Zoek op je postcode. Je ziet de regels voor isolatie en verduurzamen die in jouw gemeente gelden.</p></div><div class="kansen-band-knoppen"><a class="knop" href="/regelingen-gemeente/#woning">Zoek op je postcode</a></div></section>
<h2>Wat verandert er in 2027?</h2>
${tabel(['Maatregel', '2026', 'Vanaf 1 januari 2027'], [
  ['Warmtepomp lucht-water, per kW', '€ 225', '€ 120'],
  ['Extra voor lucht-water met label A+++', '€ 200', '€ 250'],
  ['Extra voor een slimme warmtepomp', 'Geen', '€ 200 (één keer)'],
  ['HR++ glas, per m²', '€ 25', '€ 30'],
  ['Triple of vacuümglas in nieuwe kozijnen, per m²', '€ 111', '€ 55'],
], 'ISDE-subsidie: de belangrijkste wijzigingen')}
<p><strong>Voorbeeld van de RVO:</strong> voor een slimme lucht-water warmtepomp van 4 kW met label A+++ krijg je in 2027 € 1.955.</p>
<p class="let-op"><strong>Had je al een offerte?</strong> Teken je de opdracht voor een warmtepomp of voor triple of vacuümglas met nieuwe kozijnen uiterlijk op 31 december 2026, dan gelden de bedragen van 2026, ook als het in 2027 wordt geplaatst. Bewaar het bewijs. Laat je niet opjagen: teken alleen als je het toch al wilde en de offerte klopt.</p>
${new Date() < new Date('2027-01-01T00:00:00+01:00') ? '<p class="let-op"><strong>Is je maatregel tussen 17 en 31 december 2024 geplaatst?</strong> Vraag dan nog in 2026 aan, ook al is het geld op. Je krijgt een afwijzing, maar die heb je nodig: daarna kun je binnen 12 maanden opnieuw aanvragen, uit het geld voor 2027. <a href="https://www.rvo.nl/subsidies-financiering/isde/woningeigenaren" rel="noopener">Aanvragen bij de RVO</a>.</p>\n' : ''}<h2>Zo werkt de aanvraag</h2>
<ol>
<li><strong>Laat het eerst doen.</strong> Je vraagt de subsidie aan nadat de klus klaar is, binnen 24 maanden.</li>
<li><strong>Een bedrijf voert het uit.</strong> Isoleer je zelf, dan krijg je geen subsidie.</li>
<li><strong>Bewaar je bewijs:</strong> de factuur, het betaalbewijs en een foto van het werk op jouw adres.</li>
<li><strong>Vraag aan bij de RVO</strong> vanaf dinsdag 5 januari 2027, 12.00 uur. Er is € 544 miljoen. Wie eerder aanvraagt, is eerder aan de beurt.</li>
</ol>
<p>De ISDE is voor mensen die in hun eigen koopwoning wonen. Je huis moet voor 2019 zijn gebouwd als je isolatie aanvraagt.</p>
<h2>Geen spaargeld? Lenen kan zonder rente</h2>
<p>Bij het Nationaal Warmtefonds kun je geld lenen om je huis te verduurzamen. Heb je een laag inkomen of kun je nergens lenen, dan betaal je geen rente. Reken wel uit of je de aflossing elke maand kunt missen.</p>
${partnerBlok('verduurzamen', 'energiesubsidie')}
<h2>Huur je een woning?</h2>
<p>Dan is de verhuurder verantwoordelijk voor isolatie. Vraag er schriftelijk om. Veel gemeenten hebben energiecoaches of fixers die gratis kleine dingen doen, zoals tochtstrips plakken. <a href="/regelingen-gemeente/#energie">Kijk bij je gemeente</a>.</p>
<h2>Laag inkomen? Kijk ook hier</h2>
<ul>
<li><a href="/noodfonds-energie/">Noodfonds Energie</a>: steun voor je energierekening, van 4 januari tot en met 7 mei 2027.</li>
<li><a href="/kansen/">Kansencheck</a>: alles waar je recht op kunt hebben in één lijst.</li>
</ul>
${bron([['RVO: ISDE voor woningeigenaren', 'https://www.rvo.nl/subsidies-financiering/isde/woningeigenaren'], ['RVO: wat wijzigt er vanaf 2027', 'https://www.rvo.nl/subsidies-financiering/isde/isde-wat-wijzigt-er-2027'], ['RVO: isolatie', 'https://www.rvo.nl/subsidies-financiering/isde/woningeigenaren/isolatiemaatregelen'], ['Rijksoverheid: subsidie voor isolatie', 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/energie-thuis/subsidie-isolatie-huis']])}`,
    faq: [
      ['Krijg ik subsidie voor een warmtepomp?', 'Ja, als je in je eigen koopwoning woont. De ISDE-subsidie van het Rijk gaat voor 2027 open op 5 januari om 12.00 uur. Het bedrag hangt af van het vermogen en het energielabel van de warmtepomp. Vraag de subsidie aan nadat de warmtepomp is geplaatst, binnen 24 maanden.'],
      ['Wanneer kan ik in 2027 ISDE-subsidie aanvragen?', 'Vanaf dinsdag 5 januari 2027 om 12.00 uur, bij de RVO. Het budget voor 2026 is op.'],
      ['Kan ik subsidie van het Rijk en van mijn gemeente krijgen?', 'Vaak wel, maar niet altijd. Je gemeente bepaalt of het samen mag. Kijk in de regels van je gemeente en vraag het na voordat je een opdracht geeft.'],
      ['Woon ik in Groningen of Noord-Drenthe?', 'Dan is er een aparte regeling voor isolatie, met betere voorwaarden (Maatregel 29). Dit geldt voor de provincie Groningen en de gemeenten Aa en Hunze, Noordenveld en Tynaarlo.'],
      ['Is er subsidie voor zonnepanelen?', 'Nee. Je betaalt wel 0% btw op zonnepanelen voor je woning.'],
    ],
  },
];
