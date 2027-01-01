// Twee hulpmiddelen die direct geld schelen, elk bij een stap van het verhaal:
//   stap 2: /brief-van-toeslagen/   brief van Dienst Toeslagen uitgelegd, met
//           de termijn in je agenda en een rekenhulp voor de betalingsregeling
//   stap 3: /eigen-risico-berekenen/ loont een vrijwillig eigen risico?
// De inhoud staat ook zonder JavaScript op de pagina (voor zoekmachines en
// voor wie JavaScript uit heeft); het script voegt de keuzehulp toe.
import { BRON as BB_BRON, DOELEN } from '../calc/briefbuddy.js';
import { inklap } from './inkomensschuif.js';
import { aiUitleg, metFotoLezer } from './briefbuddy-blok.js';
import { partnerBlok, icoon, interesseBlok } from './layout.js';
import { tabel } from './tabellen.js';
import { BRIEVEN, RENTE, MAX_MAANDEN } from '../calc/terugbetalen.js';
import { VERPLICHT, JAAR_ER, VRIJWILLIG } from '../calc/eigenrisico.js';
import { BRONNEN as BRIEF_BRON, ADRES } from '../calc/brieven.js';
import { AFZENDERS, SOORTEN as BRIEFSOORTEN } from '../calc/brieflezer.js';

const procent = (r) => `${String(Math.round(r * 1000) / 10).replace('.', ',')}%`;
const BRON_BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslag-terugbetalen/content/kan-ik-een-betalingsregeling-krijgen';
const BRON_NIET_OP_TIJD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslag-terugbetalen/content/ik-heb-niet-op-tijd-betaald-wat-nu';
const BRON_KLOPT_NIET = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/mijn-toeslag-klopt-niet';
const BRON_ER = 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/zorgverzekering/vraag-en-antwoord/zorgverzekering/eigen-risico-zorgverzekering';

const briefUitleg = (b) => `<details class="bh-brief" id="${b.id}"><summary><strong>${b.naam}</strong><span>${b.herken}</span></summary><div>
<p>${b.betekenis}</p>
<p><strong>Wat moet je doen?</strong></p>
<ol>${b.doen.map((d) => `<li>${d}</li>`).join('')}</ol>
<p class="bh-termijn">${icoon('kalender', 'klein')} ${b.termijn === 'bezwaar' ? 'Bezwaar maken: binnen 6 weken na de datum op de brief.' : b.termijn === 'brief' ? `${b.termijnLabel} de datum in de brief.` : b.termijnTekst}</p>
${b.links.length ? `<p>${b.links.map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</p>` : ''}
</div></details>`;

export const hulpPaginas = [
  {
    slug: '/vraag/',
    kort: 'Vraag het Helder',
    title: 'Vraag het Helder: antwoord op je vraag over toeslagen',
    description: 'Stel je vraag over toeslagen, terugbetalen, brieven of vaste lasten. Helder antwoordt direct in gewone taal, met de officiële bron, en rekent je toeslag uit.',
    h1: 'Vraag het Helder',
    intro: 'Helder is onze chatassistent. Kies waar je hulp bij wilt. Je ziet meteen wat Helder van je nodig heeft, beantwoordt één vraag tegelijk en krijgt direct je antwoord.',
    script: ['helder.js'],
    body: () => `
<div class="helder helder-groot" id="helder-vraag" data-vraagbaak></div>
<noscript><p>Helder werkt met JavaScript. Gebruik anders de <a href="/#check">complete check</a> of bekijk <a href="/toeslagen-aanvragen/">toeslagen aanvragen</a>.</p></noscript>
<h2 id="zo-werkt-helder">Zo werkt Helder</h2>
<ul>
<li><strong>Stap voor stap.</strong> Kies een onderwerp. Bovenaan zie je wat Helder nodig heeft, bijvoorbeeld je inkomen en je huur. Wat je hebt verteld, krijgt een vinkje. Tik erop om het te wijzigen. Weet je iets niet? Dan helpt Helder je verder.</li>
<li><strong>Geen verzonnen antwoorden.</strong> Helder is geen chatbot die zelf tekst bedenkt. Helder zoekt het best passende antwoord in de teksten van deze site. Die teksten zijn gecontroleerd en verwijzen naar de officiële bron.</li>
<li><strong>Direct uitgerekend.</strong> Noem je je inkomen, huur, partner of kinderen, dan rekent Helder met dezelfde rekenmotor als onze rekenhulpen. Je ziet welke gegevens Helder heeft gebruikt, zodat je kunt controleren of het klopt.</li>
<li><strong>Altijd de officiële bedragen.</strong> De bedragen worden elke 6 uur automatisch gecontroleerd bij Dienst Toeslagen, de Rijksoverheid en het Ministerie van VRO.</li>
<li><strong>Privé.</strong> Je vraag blijft op je eigen apparaat. We slaan niets op en je hebt geen account nodig. Kan Helder je vraag niet beantwoorden, dan tellen we alleen het onderwerp uit een vaste lijst (zoals ‘thuisbatterij’), zodat we weten welk antwoord ontbreekt. Je vraag zelf gaat nergens heen. Typ nooit je BSN in; Helder waarschuwt als je dat per ongeluk doet.</li>
<li><strong>Inspreken.</strong> Tik op de microfoon en zeg je vraag. Je browser zet je stem om in tekst; in Chrome gebeurt dat via Google. Helder leest het antwoord dan ook voor. Liever niet? Typ je vraag gewoon.</li>
<li><strong>Een automatische chatassistent, geen mens.</strong> Helder geeft informatie, geen persoonlijk advies. Alleen Dienst Toeslagen beslist hoeveel toeslag je krijgt.</li>
</ul>
<p>Heb je een brief gekregen? Plak de tekst in je gesprek met Helder. Of maak een foto met <a href="/brief-uitleggen/">BriefBuddy</a>: die leest hem en helpt je met een antwoord.</p>
<h2>Waarom geen gewone AI-chatbot?</h2>
<p>Bij geld en toeslagen moet een antwoord kloppen. In een onderzoek uit 2026 naar 39 chatbots van gemeenten was 64% van de antwoorden fout en maar 10% goed (<a href="https://www.binnenlandsbestuur.nl/digitaal/chatbots-beantwoorden-tien-procent-vragen-goed" rel="noopener">Binnenlands Bestuur</a>). Chatbots die zelf tekst maken, kunnen bedragen of regels verzinnen. Helder doet dat niet: als Helder het niet zeker weet, zegt Helder dat en verwijst je door.</p>
<h2>Liever iemand spreken?</h2>
<p>Bel gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Heb je geldzorgen? Bel Geldfit: <a href="tel:08008115">0800 8115</a>. Hulpverleners vinden onze gratis rekenhulpen op <a href="/hulpverleners/">Voor hulpverleners</a>.</p>`,
    faq: [
      ['Wie is Helder?', 'Helder is de automatische chatassistent van ToeslagBuddy. Helder beantwoordt vragen over toeslagen, terugbetalen, brieven van Dienst Toeslagen en vaste lasten, met de officiële bron erbij. Helder is geen mens en geeft geen persoonlijk advies.'],
      ['Kan Helder mijn toeslag uitrekenen?', 'Ja. Vertel je inkomen per maand of per jaar, of je samenwoont, je kale huur en de leeftijden van je kinderen. Helder rekent dan zorgtoeslag, huurtoeslag, kindgebonden budget en kinderbijslag uit met de officiële bedragen. Het is een indicatie.'],
      ['Wordt mijn vraag opgeslagen?', 'Nee. Helder werkt in je browser en verstuurt je vraag nergens heen. Alleen bij inspreken zet je browser je stem om in tekst; in Chrome gebeurt dat via Google.'],
      ['Kan Helder een bericht naar de Belastingdienst sturen?', 'Nee. Dienst Toeslagen neemt geen e-mail aan. Wijzigingen geef je door in Mijn toeslagen of de app Toeslagen, met je eigen DigiD. Een bezwaar kan ook per post.'],
    ],
  },
  {
    slug: '/brief-van-toeslagen/',
    kort: 'Brief van Toeslagen',
    title: 'Brief van Toeslagen gekregen? Dit betekent het',
    description: 'Voorschot, definitieve berekening, terugbetalen of aanmaning? Zie wat je brief van Dienst Toeslagen betekent, wat je moet doen en vóór welke datum.',
    h1: 'Brief van Dienst Toeslagen gekregen?',
    intro: 'Kies welke brief je hebt. Je ziet wat hij betekent, wat je moet doen en vóór welke datum. Die datum zet je met één klik in je agenda.',
    script: ['brief-hulp.js'],
    body: () => `
<section class="rekenkaart bh-app" data-brief-hulp aria-label="Keuzehulp brieven">
<p class="subtiel" data-bh-laden data-laden>De keuzehulp wordt geladen…</p>
</section>

<h2 id="regeling">Betalingsregeling uitrekenen</h2>
<p>Moet je toeslag terugbetalen? Dat mag in delen, in maximaal ${MAX_MAANDEN} maanden. Je hoeft er niet voor te bellen: betaal het eerste maandbedrag vóór de datum in de brief en de regeling begint vanzelf. Over wat nog openstaat, betaal je rente: ${procent(RENTE)} per jaar (sinds 1 januari 2026).</p>
<form class="rekenkaart bh-regeling" data-bh-regeling novalidate aria-label="Betalingsregeling uitrekenen">
<div class="mb-velden">
<div class="mb-veld"><label for="bh-bedrag">Bedrag dat je moet terugbetalen (€)</label><input id="bh-bedrag" name="bedrag" type="number" inputmode="decimal" min="1" step="0.01" placeholder="bijvoorbeeld 1200"></div>
<div class="mb-veld"><label for="bh-maanden">In hoeveel maanden? (1 tot ${MAX_MAANDEN})</label><input id="bh-maanden" name="maanden" type="number" inputmode="numeric" min="1" max="${MAX_MAANDEN}" step="1" value="${MAX_MAANDEN}"></div>
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
<div data-bh-uitkomst aria-live="polite"></div>
<p class="privacy-noot">Wat je invult, blijft op je eigen apparaat.</p>
</form>
<p class="subtiel">De rente is een schatting. Je krijgt na afloop van de regeling een brief met het precieze bedrag. Lukt ${MAX_MAANDEN} maanden niet, omdat je dan te weinig overhoudt om van te leven? Vraag een <strong>persoonlijke betalingsregeling</strong> aan; dan kijkt Dienst Toeslagen naar je inkomsten en uitgaven.</p>

<h2>Alle brieven op een rij</h2>
<div class="bh-lijst">${BRIEVEN.map(briefUitleg).join('')}</div>

<h2>Bezwaar maken of een wijziging doorgeven?</h2>
<p>Gaat het over je toeslag van dit jaar of vorig jaar, en heb je nog geen definitieve berekening? Dan hoef je meestal geen bezwaar te maken. Geef een wijziging door in Mijn toeslagen of de app Toeslagen. Heb je wél een definitieve berekening en klopt die niet? Maak dan bezwaar binnen 6 weken na de datum op de brief.</p>
<p><a class="knop" href="/brief-maken/?wat=klopt">Maak je bezwaarbrief met BriefBuddy →</a> <a class="knop-licht" href="/brief-uitleggen/">Plak je brief in BriefBuddy →</a></p>
<h2>Te laat met betalen: zo snel gaat het</h2>
${tabel(['Brief', 'Hoeveel tijd je nog hebt', 'Wat er gebeurt als je niet betaalt'], [
  ['Betalingsherinnering', '10 werkdagen', 'Je krijgt een aanmaning, met kosten'],
  ['Aanmaning', '14 dagen', 'Je krijgt een dwangbevel, met nog meer kosten'],
  ['Dwangbevel', '2 dagen', 'Het geld kan van je rekening worden gehaald, of er komt beslag op je inkomen of spullen'],
])}
<p>Over de tijd dat je te laat bent, betaal je invorderingsrente. Kun je niet betalen? Bel zo snel mogelijk de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Je gemeente helpt gratis met schuldhulp, en bij Geldfit (<a href="tel:08008115">0800 8115</a>) kun je anoniem je vragen stellen.</p>
<h2>Volgende keer niet terugbetalen</h2>
<p>De meeste terugbetalingen komen door een inkomen dat hoger uitvalt dan geschat. Controleer je voorschot elk jaar in januari en na elke verandering. Mijn Buddy zet die momenten in je agenda.</p>
<p><a class="knop-licht" href="/toeslag-terugbetalen/">Zo voorkom je terugbetalen →</a> <a class="knop-licht" href="/mijn-buddy/">Naar Mijn Buddy →</a></p>
<p class="bron">Bronnen: Belastingdienst, <a href="${BRON_BD}" rel="noopener">betalingsregeling</a>, <a href="${BRON_NIET_OP_TIJD}" rel="noopener">niet op tijd betaald</a> en <a href="${BRON_KLOPT_NIET}" rel="noopener">mijn toeslag klopt niet</a>. Gecontroleerd op 23 december 2026.</p>`,
    faq: [
      ['Hoe lang heb ik om bezwaar te maken tegen een definitieve berekening?', '6 weken na de datum op de brief. Twijfel je, bel dan eerst de BelastingTelefoon: 0800 0543.'],
      ['Kan ik een toeslag in delen terugbetalen?', `Ja, in maximaal ${MAX_MAANDEN} maanden. Je hoeft niet te bellen: maak het eerste maandbedrag over vóór de datum in de brief. Lukt ${MAX_MAANDEN} maanden niet, vraag dan een persoonlijke betalingsregeling aan.`],
      ['Betaal ik rente als ik in delen terugbetaal?', `Ja. Sinds 1 januari 2026 is de invorderingsrente ${procent(RENTE)} per jaar, over het bedrag dat nog openstaat. Aan het einde van de regeling krijg je een brief over de rente.`],
      ['Wat gebeurt er als ik een aanmaning niet betaal?', 'Dan volgt een dwangbevel. Daarna heb je nog 2 dagen; betaal je dan niet, dan kan het geld van je rekening worden gehaald of komt er beslag. Bel daarom zo snel mogelijk 0800 0543.'],
    ],
  },
  {
    slug: '/brief-uitleggen/',
    kort: 'Brief begrijpen',
    title: 'Brief laten uitleggen, gratis en direct | BriefBuddy',
    description: 'Plak je brief van de Belastingdienst, Dienst Toeslagen, CJIB, CAK, gemeente of incassobureau. Je ziet wat hij betekent en vóór wanneer je wat moet doen.',
    h1: 'Brief gekregen? Wij leggen hem uit',
    intro: 'Begrijp wat erin staat en wat je moet doen. Gratis, en je brief blijft op je eigen apparaat.',
    script: ['brief-uitleggen.js', 'interesse.js'],
    body: () => `
<section class="rekenkaart bu-app" data-brief-uitleggen aria-label="BriefBuddy: brief begrijpen">
<ol class="bu-weg" aria-label="Zo werkt het">
<li>${icoon(metFotoLezer() ? 'camera' : 'brief')}<span>${metFotoLezer() ? 'Foto of tekst' : 'Tekst van je brief'}</span></li>
<li>${icoon('kalender')}<span>Je ziet wat je moet doen, en wanneer</span></li>
<li>${icoon('potlood')}<span>Je maakt je antwoord</span></li>
</ol>
<form novalidate>
<div class="bu-invoer">
${metFotoLezer() ? `<div class="bu-foto" data-bu-foto hidden>
<p class="mb-knoppen"><label class="knop bu-camera">${icoon('camera')} Maak een foto van je brief<input type="file" accept="image/*" capture="environment"></label>
<label class="knop-licht bu-kies">${icoon('upload')} Kies een foto of pdf<input type="file" accept="image/*,application/pdf,.pdf" multiple></label></p>
<p class="bu-proef"><button type="button" class="link-knop" data-bu-voorbeeld>Eerst kijken? Bekijk een voorbeeld</button></p>
<p class="subtiel">De foto of pdf wordt niet verstuurd en niet bewaard.</p>
<p class="bu-foto-melding" data-bu-foto-melding role="status" aria-live="polite"></p>
</div>
` : ''}<div class="mb-veld"><label for="bu-tekst">${metFotoLezer() ? 'Of plak de tekst van je brief' : 'Tekst van je brief'}</label>
<textarea id="bu-tekst" rows="5" autocomplete="off" spellcheck="false" placeholder="Bijvoorbeeld: Belastingdienst. Datum 4 november 2026. Te betalen € 340,00 vóór 4 januari 2027."></textarea></div>
</div>
<p class="mb-knoppen"><button type="submit" class="knop">Leg mijn brief uit</button> <button type="button" class="knop-licht" data-bu-wis>Wissen</button></p>
<details class="bu-tip"><summary>${metFotoLezer() ? 'Lukt de foto niet? Kopieer de tekst met je telefoon' : 'Brief op papier? Zo kopieer je de tekst met je telefoon'}</summary>
<ul>
<li><strong>iPhone:</strong> open de Camera en richt op de brief. Tik op het tekst-icoon rechtsonder en daarna op <em>Kopieer alles</em>. Plak het hierboven.</li>
<li><strong>Android:</strong> open de Camera of Google Lens, kies <em>Tekst</em>, selecteer alles en tik op <em>Kopiëren</em>. Plak het hierboven.</li>
<li>Je burgerservicenummer (BSN) is niet nodig. Laat het gerust weg.</li>
</ul></details>
<details class="bu-tip bu-zonder"><summary>Heb je de brief niet bij de hand? Begin met wat je wilt</summary>
<div>
<fieldset class="bu-doel"><legend>Wat wil je?</legend><div class="bu-keuzes">
${DOELEN.map(([id, t], i) => `<label class="bh-keuze"><input type="radio" name="doel" value="${id}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('\n')}
</div></fieldset>
<p data-bu-direct hidden><a class="knop-licht" href="/brief-maken/">Maak direct je antwoord →</a></p>
</div></details>
</form>
<div data-bu-uitkomst aria-live="polite"></div>
</section>
<!--na-hulp-->


<h2>Welke brieven herkent BriefBuddy?</h2>
${inklap(tabel(['Van', 'Brieven'], [
  ['Dienst Toeslagen', 'Voorschot, definitieve berekening, terugbetalen, verrekenen, herinnering, aanmaning, dwangbevel, vraag om gegevens'],
  ...AFZENDERS.filter((a) => a.id !== 'toeslagen').map((a) => [a.naam[0].toUpperCase() + a.naam.slice(1), BRIEFSOORTEN.filter((s) => s.afzender === a.id).map((s) => s.naam).join(', ')]).filter(([, b]) => b),
]), 'nl', 'Bekijk alle brieven')}
<p>Staat je brief er niet bij, of herkent BriefBuddy hem niet zeker? Dan zie je wat bijna altijd geldt: de datum op de brief, de bezwaartermijn van 6 weken bij de overheid, en wie je kunt bellen.</p>

<h2>Zo werkt het</h2>
<ol>
<li><strong>Herkennen.</strong> BriefBuddy zoekt naar vaste woorden van elke afzender, zoals ‘voorlopige aanslag’, ‘aanmaning’ of ‘bestuursrechtelijke premie’.</li>
<li><strong>Datums en bedragen.</strong> De datum van de brief, de datum waarvóór je moet betalen, en de bedragen. Bij overheidsbesluiten rekent BriefBuddy de bezwaartermijn uit: 6 weken na de datum op de brief.</li>
<li><strong>Wat je doet.</strong> Vaste, gecontroleerde teksten per soort brief, met links naar de officiële uitleg. Zet de datum met één tik in je agenda.</li>
<li><strong>Je antwoord.</strong> Klopt het niet, of kun je niet betalen? BriefBuddy neemt de datum, het kenmerk en het bedrag over en <a href="/brief-maken/">maakt je brief</a>.</li>
</ol>
<p class="let-op"><strong>Geen persoonlijk advies.</strong> BriefBuddy is een automatische hulp, geen mens en geen jurist. Twijfel je, bel dan de afzender of vraag gratis hulp bij het Informatiepunt Digitale Overheid in de bibliotheek, je gemeente (schuldhulp) of Het Juridisch Loket.</p>
${interesseBlok('briefbuddy-overzicht', 'Zou je betalen voor BriefBuddy met al je brieven op een rij?', 'Je bewaart je brieven en antwoorden, ziet elke uiterste datum in één overzicht en krijgt een herinnering per e-mail, een paar dagen van tevoren.')}`,
    faq: [
      ['Is het veilig om mijn brief hier te plakken?', 'Ja. De tekst, de foto en de pdf van je brief worden op je eigen apparaat gelezen en gaan nergens naartoe, ook niet naar een AI-model. We tellen alleen welke soort brief het was, uit een vaste lijst. Je BSN is niet nodig.'],
      ...(metFotoLezer() ? [['Waar moet een foto van mijn brief aan voldoen?', 'Leg de brief plat op tafel, zorg voor veel licht en houd je telefoon er recht boven. De hele bladzijde moet in beeld zijn. Is de foto niet scherp genoeg, dan zegt BriefBuddy dat en nemen we niets over. Vergelijk de datum en de bedragen altijd met je brief.']] : []),
      ['Welke brieven kan BriefBuddy uitleggen?', 'Brieven van Dienst Toeslagen, de Belastingdienst (voorlopige aanslag, aanslag, aangifte), het CJIB, het CAK, de SVB, DUO, UWV, je gemeente of waterschap, je zorgverzekeraar, je energieleverancier, je verhuurder, incassobureaus, deurwaarders en pensioenfondsen. Herkent BriefBuddy je brief niet zeker, dan zegt hij dat en zie je wat je veilig kunt doen.'],
      ['Hoe lang heb ik om bezwaar te maken?', 'Tegen een besluit van de overheid maak je bezwaar binnen 6 weken na de datum op de brief. Tegen een verkeersboete stel je binnen 6 weken beroep in bij de officier van justitie. Bij een zorgverzekeraar of bedrijf is er geen bezwaar; je dient dan een klacht in.'],
      ['Wat als ik een brief van een deurwaarder krijg?', 'Reageer altijd vóór de datum in de brief, ook als je het eens bent met de schuld. Bel je gemeente voor gratis schuldhulp of Het Juridisch Loket voor gratis juridisch advies.'],
      ['Kan BriefBuddy ook een brief terugschrijven?', 'Ja. Na de uitleg kun je meteen je antwoord maken: bezwaar, een verzoek om een betalingsregeling, of een brief dat de rekening niet klopt. Voor de overheid, energie- en warmtebedrijven, zorgverzekeraars en incassobureaus.'],
      ['Is dit advies?', 'Nee. BriefBuddy geeft algemene uitleg met vaste teksten. Voor je eigen situatie bel je de afzender of een hulporganisatie.'],
    ],
  },
  {
    slug: '/brief-maken/',
    kort: 'Brief maken',
    title: 'Bezwaarbrief of betalingsregeling maken, gratis | BriefBuddy',
    description: 'Bezwaar maken of een betalingsregeling vragen? BriefBuddy maakt je brief aan Toeslagen, gemeente, energiebedrijf of incassobureau, met de juiste termijn.',
    h1: 'Maak je antwoord op een brief',
    intro: 'Kies van wie de brief is en wat je wilt. BriefBuddy zet een concept klaar, met de uiterste datum erbij. Jij leest het na en verstuurt het zelf.',
    script: ['brief-maken.js'],
    body: () => `
<h2 class="skip">Maak je brief</h2>
<section class="rekenkaart bh-app bm-app" data-brief-maken aria-label="BriefBuddy: brief maken">
<p class="subtiel" data-laden>BriefBuddy wordt geladen… Werkt hij niet? Hieronder staat alles wat in je brief moet.</p>
</section>
<!--na-hulp-->

${aiUitleg()}

<h2 id="versturen">Verstuur je brief op tijd</h2>
<ol>
<li><strong>Lees alles na.</strong> Klopt elk bedrag, elke datum en elk nummer? Vul de [invulplekken] in.</li>
<li><strong>Zet je handtekening</strong> onder een bezwaar of beroep. Zonder handtekening is het niet compleet.</li>
<li><strong>Stuur kopieën mee</strong> van de brief en van je bewijs. Bewaar de originelen zelf.</li>
<li><strong>Verstuur hem een paar dagen eerder.</strong> Aangetekend is het veiligst: dan kun je bewijzen dat je op tijd was. Zet de uiterste datum met de knop bij je brief in je agenda.</li>
<li><strong>Geen antwoord?</strong> Na bezwaar moet de overheid meestal binnen 6 of 12 weken beslissen. Duurt het langer, dan kun je haar in gebreke stellen.</li>
</ol>

<h2>Aan wie kun je schrijven?</h2>
${inklap(tabel(['Aan', 'Wat BriefBuddy voor je maakt'], [
  ['Dienst Toeslagen', 'Bezwaar, verzoek om herziening of ingebrekestelling, en uitleg over terugbetalen in delen'],
  ['Belastingdienst, gemeente, waterschap, SVB, UWV, DUO, CAK', 'Bezwaar binnen 6 weken, een voorlopig bezwaar als je meer tijd nodig hebt, uitleg over je situatie, een betalingsregeling of uitstel bij schuldhulp'],
  ['CJIB', 'Beroep tegen een verkeersboete, binnen 6 weken, of uitleg over je situatie'],
  ['Energieleverancier of warmtebedrijf', 'Betalingsregeling, uitstel, uitleg over je situatie, melding van schuldhulp, of een klacht over de rekening'],
  ['Zorgverzekeraar, incassobureau of ander bedrijf', 'De rekening klopt niet, een betalingsregeling, uitstel, uitleg over je situatie, of uitstel bij schuldhulp'],
]), 'nl', 'Bekijk per afzender wat kan')}

<h2>Heb je wel een brief nodig bij Dienst Toeslagen?</h2>
${inklap(tabel(['Je situatie', 'Wat je doet'], [
  ['Je inkomen, huur of opvanguren zijn veranderd', 'Geef een wijziging door in Mijn toeslagen of de app Toeslagen. Geen bezwaar nodig.'],
  ['Je kunt het bedrag niet in één keer terugbetalen', 'Betalingsregeling: betaal het eerste maandbedrag vóór de datum in de brief. Geen brief nodig.'],
  ['Je houdt te weinig over om in 24 maanden terug te betalen', 'Vraag een persoonlijke betalingsregeling aan, online of met een formulier.'],
  ['De definitieve berekening klopt niet', 'Bel eerst de BelastingTelefoon. Lukt het niet? Bezwaar binnen 6 weken, met het officiële formulier.'],
  ['Een brief over terugbetalen klopt niet', 'Bezwaar met een brief, binnen 6 weken na de datum op de brief.'],
  ['De 6 weken zijn voorbij', 'Vraag om de beslissing te herzien. Dat kan tot 5 jaar na het einde van het toeslagjaar.'],
  ['Dienst Toeslagen beslist te laat', 'Stel ze in gebreke. Ze krijgen dan nog 2 weken.'],
]), 'nl', 'Bekijk je situatie')}

<h2>Wat moet er in een bezwaar tegen je toeslag?</h2>
<ul class="vinkjes">
<li>Je naam, adres en een telefoonnummer waarop je overdag bereikbaar bent.</li>
<li>Het beschikkingsnummer. Dat staat bovenaan de eerste bladzijde van de brief.</li>
<li>Waar je bezwaar tegen maakt, bijvoorbeeld je inkomen of je toeslagpartner.</li>
<li>Waarom je het er niet mee eens bent, met kopieën die dat laten zien (zoals je jaaropgaaf). Zet op elke bladzijde het beschikkingsnummer.</li>
<li>De datum en je handtekening.</li>
</ul>
<p>Stuur je bezwaar per post naar <strong>${ADRES.join(', ').replace(/\s+/g, ' ')}</strong>. Mailen kan niet. Verstuur je brief binnen 6 weken na de datum op de beschikking, het liefst een paar dagen eerder en aangetekend. Dan kun je bewijzen dat je op tijd was.</p>

<h2>Na je bezwaar</h2>
<details class="alle-bedragen"><summary>Wanneer krijg je antwoord, en moet je intussen betalen?</summary>
<p>Binnen ongeveer 5 werkdagen krijg je een ontvangstbevestiging. Soms word je uitgenodigd voor een gesprek (een hoorzitting). Dienst Toeslagen moet binnen 12 weken na de datum van de brief waartegen je bezwaar maakte beslissen. Dat mag één keer met 6 weken worden verlengd; dan krijg je een brief. Gebeurt er daarna niets? Dan kun je ze in gebreke stellen.</p>
<p><strong>Uitstel van betaling:</strong> heb je bezwaar gemaakt tegen een brief over terugbetalen, dan krijg je meestal uitstel van betaling tot je bezwaar is beoordeeld. Niet als je zelf verkeerde gegevens doorgaf of een boete kreeg. Krijg je geen gelijk, dan betaal je alsnog, met ${procent(RENTE)} rente.</p>
</details>

<h2>Te laat voor bezwaar?</h2>
<p>Vraag Dienst Toeslagen dan om de beslissing te <strong>herzien</strong>. Zet bovenaan je brief "Verzoek om een beslissing te herzien", met het beschikkingsnummer, je burgerservicenummer, naam, adres en telefoonnummer, en waarom het niet klopt. Zet je BSN rechtsboven op elke bijlage. Dat kan tot 5 jaar na het einde van het jaar waarover de beslissing gaat. Je krijgt binnen 8 weken antwoord.</p>

<h2>Waarom verstuurt ToeslagBuddy de brief niet voor je?</h2>
<p>Dienst Toeslagen neemt bezwaar alleen aan per post of via hun eigen formulieren, met jouw handtekening. Ook andere organisaties willen je handtekening of je eigen e-mailadres. Wij bewaren je gegevens niet: de brief wordt op je eigen apparaat gemaakt. Je burgerservicenummer vul je met de hand in.</p>
<p class="bron">Bronnen: Belastingdienst, <a href="${BRIEF_BRON.terugvordering}" rel="noopener">bezwaar tegen terugbetalen</a>, <a href="${BRIEF_BRON.definitief}" rel="noopener">bezwaar tegen de definitieve berekening</a>, <a href="${BRIEF_BRON.voorschot}" rel="noopener">bezwaar tegen een voorschot</a>, <a href="${BRIEF_BRON.herziening}" rel="noopener">verzoek om herziening</a>, <a href="${BRIEF_BRON.ingebrekestelling}" rel="noopener">in gebreke stellen</a> en <a href="${BRIEF_BRON.persoonlijk}" rel="noopener">persoonlijke betalingsregeling</a>. Andere brieven: Rijksoverheid, <a href="${BB_BRON.bezwaar[0]}" rel="noopener">bezwaar maken</a>, en ACM, <a href="${BB_BRON.rekening[0]}" rel="noopener">niet eens met de rekening</a>. Gecontroleerd op 24 december 2026.</p>`,
    faq: [
      ['Hoe maak ik bezwaar tegen mijn toeslag?', 'Stuur binnen 6 weken na de datum op de brief een brief naar Dienst Toeslagen, Postbus 4510, 6401 JA Heerlen. Zet erin: je naam, adres, telefoonnummer, het beschikkingsnummer, waarom je het niet eens bent, kopieën als bewijs, de datum en je handtekening. Tegen een definitieve berekening gebruik je het officiële bezwaarformulier. Met BriefBuddy op deze pagina staat je brief in 2 minuten klaar.'],
      ['Hoe maak ik een brief aan mijn energiebedrijf, gemeente of incassobureau?', 'Kies hierboven van wie de brief is en daarna wat je wilt, bijvoorbeeld ‘Ik kan het niet in één keer betalen’. Vul in wat je per maand kunt missen. Stuur de brief vóór de uiterste betaaldatum. Je energie- of warmtebedrijf mag je niet afsluiten zolang je in overleg bent over een betalingsregeling.'],
      ['Wat doe ik als een rekening niet klopt?', 'Laat het bedrijf schriftelijk weten waarom je niet betaalt, en betaal het deel waar je het wel mee eens bent. Het bedrijf moet kunnen laten zien waarom je moet betalen. BriefBuddy maakt de brief.'],
      ['Is er een voorbeeld van een bezwaarbrief voor toeslagen?', 'Ja. Kies hierboven ‘Dienst Toeslagen’ en ‘Het bedrag of de berekening klopt niet’. Je ziet dan meteen de bezwaarbrief, met invulplekken voor je eigen gegevens. Je kunt hem printen of kopiëren.'],
      ['Kan ik bezwaar per e-mail sturen?', 'Bij Dienst Toeslagen niet. Zij nemen bezwaar alleen aan per post. Print je brief, onderteken hem en stuur hem op, het liefst aangetekend. Bij andere organisaties staat op de brief of het ook online kan.'],
      ['Ik ben te laat voor bezwaar. Kan ik nog iets doen?', 'Ja. Vraag om de beslissing te herzien. Dat kan tot 5 jaar na het einde van het jaar waarover de beslissing gaat. Je krijgt binnen 8 weken antwoord.'],
      ['Krijg ik uitstel van betaling als ik bezwaar maak?', 'Meestal wel: je hoeft dan niet te betalen tot je bezwaar is beoordeeld. Niet als je zelf verkeerde gegevens doorgaf of een boete kreeg. Krijg je geen gelijk, dan betaal je alsnog, met rente.'],
      ['Hoe lang duurt het voordat ik antwoord krijg op mijn bezwaar?', 'Dienst Toeslagen moet binnen 12 weken na de datum van de brief beslissen. Dat mag met 6 weken worden verlengd. Hoor je daarna niets, dan kun je ze in gebreke stellen: ze krijgen dan nog 2 weken.'],
      ['Wat is een ingebrekestelling?', 'Een brief waarin je Dienst Toeslagen laat weten dat ze te laat zijn met beslissen en vraagt om binnen 2 weken alsnog te beslissen. Dat kan pas als hun beslistermijn voorbij is.'],
      ['Moet ik bezwaar maken als mijn inkomen is veranderd?', 'Meestal niet. Geef het nieuwe inkomen door in Mijn toeslagen of de app Toeslagen. Bezwaar is pas nodig als je een definitieve berekening hebt gekregen die niet klopt.'],
      ['Kan ik uitstel van betaling krijgen als ik niet kan betalen?', 'Met een betalingsregeling betaal je in maximaal 24 maanden terug. Lukt dat niet, omdat je dan te weinig overhoudt om van te leven? Vraag een persoonlijke betalingsregeling aan. Zolang je aanvraag loopt, hoef je niet terug te betalen. Krijg je de regeling, dan wordt je schuld niet verrekend met toeslagen die je elke maand krijgt. Heb je een huis dat je niet zomaar kunt verkopen, dan kan het uitstel tot 72 maanden duren.'],
    ],
  },
  {
    slug: '/eigen-risico-berekenen/',
    kort: 'Eigen risico',
    title: `Vrijwillig eigen risico ${JAAR_ER}: loont het? Reken het uit`,
    description: `Verplicht eigen risico ${JAAR_ER}: € ${VERPLICHT}. Kies je vrijwillig meer, dan krijg je korting op je premie, maar betaal je meer als je zorg nodig hebt. Loont dat?`,
    h1: `Vrijwillig eigen risico ${JAAR_ER}: loont het?`,
    intro: `Het verplichte eigen risico is in ${JAAR_ER} € ${VERPLICHT}. Kies je vrijwillig een hoger eigen risico, dan krijg je korting op je premie. Maar heb je zorg nodig, dan betaal je meer. Reken uit wat voor jou slim is.`,
    script: ['eigen-risico.js'],
    body: () => `
<form class="rekenkaart er-app" data-eigen-risico novalidate aria-label="Vrijwillig eigen risico uitrekenen">
<fieldset class="mb-vraag"><legend>Hoeveel vrijwillig eigen risico overweeg je?</legend>
<div class="mb-chips">${VRIJWILLIG.map((v) => `<label class="mb-chip"><input type="radio" name="extra" value="${v}"${v === 500 ? ' checked' : ''}><span>€ ${v}</span></label>`).join('')}</div></fieldset>
<div class="mb-velden">
<div class="mb-veld"><label for="er-korting">Korting per maand die je verzekeraar daarvoor geeft (€)</label><input id="er-korting" name="korting" type="number" inputmode="decimal" min="0" step="0.01" placeholder="staat op de site van je verzekeraar"></div>
<div class="mb-veld"><label for="er-kosten">Zorgkosten die je in ${JAAR_ER} verwacht (€)</label><input id="er-kosten" name="kosten" type="number" inputmode="decimal" min="0" step="1" value="0"></div>
</div>
<p class="subtiel" id="er-kosten-hint">Tel alleen zorg uit het basispakket mee waarvoor eigen risico geldt, zoals medicijnen van de apotheek, het ziekenhuis of de specialist. De huisarts telt niet mee.</p>
<div class="mb-chips er-snel" role="group" aria-label="Snel kiezen: verwachte zorgkosten">
<button type="button" class="knop-licht" data-kosten="0">Geen zorg verwacht</button>
<button type="button" class="knop-licht" data-kosten="250">Af en toe medicijnen</button>
<button type="button" class="knop-licht" data-kosten="${VERPLICHT + 500}">Behandeling of ziekenhuis</button>
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
<div data-er-uitkomst aria-live="polite"></div>
<p class="privacy-noot">Wat je invult, blijft op je eigen apparaat.</p>
</form>

<h2>Zo werkt het eigen risico in ${JAAR_ER}</h2>
<ul>
<li>Je betaalt de eerste € ${VERPLICHT} aan zorg uit het basispakket zelf. Daarna betaalt je verzekeraar.</li>
<li>Je kunt dat vrijwillig verhogen met € 100, € 200, € 300, € 400 of € 500. Dan krijg je korting op je premie. Met € 500 extra betaal je in het slechtste geval € ${VERPLICHT + 500} zelf.</li>
<li>Voor kinderen tot 18 jaar geldt geen eigen risico.</li>
<li>Geen eigen risico voor onder meer de huisarts en huisartsenpost, verloskunde en kraamzorg, wijkverpleging en ketenzorg bij diabetes type 2, COPD of hart- en vaatrisico.</li>
<li>Je kunt het eigen risico bij je verzekeraar meestal in termijnen betalen.</li>
</ul>
<h2>Wanneer is een vrijwillig eigen risico niet slim?</h2>
<ul>
<li>Je gebruikt vaste medicijnen, je hebt een chronische ziekte of er staat een behandeling gepland.</li>
<li>Je kunt het extra bedrag niet in één keer missen. Een onverwachte rekening van honderden euro’s kan je dan in de problemen brengen.</li>
<li>Je hebt een laag inkomen. Kijk dan eerst naar de <a href="/regelingen-laag-inkomen/#gemeentepolis">gemeentepolis</a>: vaak voordelig, soms met hulp bij het eigen risico.</li>
</ul>
<p>Je zorgtoeslag verandert niet door je keuze voor het eigen risico. Een ander eigen risico kies je per 1 januari: regel het vóór die datum bij je verzekeraar, of als je overstapt (overstappen kan tot en met 31 december).</p>
${partnerBlok('zorgverzekering')}
<p><a class="knop-licht" href="/zorgverzekering-overstappen/">Alles over overstappen →</a> <a class="knop-licht" href="/zorgtoeslag-berekenen/">Bereken je zorgtoeslag →</a></p>
<p class="bron">Bron: Rijksoverheid, <a href="${BRON_ER}" rel="noopener">eigen risico zorgverzekering</a>. Gecontroleerd op 23 december 2026.</p>`,
    faq: [
      [`Hoe hoog is het eigen risico in ${JAAR_ER}?`, `Het verplichte eigen risico is in ${JAAR_ER} € ${VERPLICHT}. Je kunt het vrijwillig verhogen tot € ${VERPLICHT + 500}.`],
      ['Wanneer loont een vrijwillig eigen risico?', 'Als je zorgkosten laag blijven. Je wint de premiekorting zolang je zorgkosten onder het verplichte eigen risico plus de korting per jaar blijven. Heb je meer zorg nodig, dan betaal je meer dan je aan korting krijgt.'],
      ['Verandert mijn zorgtoeslag door een hoger eigen risico?', 'Nee. De zorgtoeslag hangt af van je inkomen en vermogen, niet van je eigen risico.'],
      ['Geldt het eigen risico voor de huisarts?', 'Nee. Voor de huisarts en de huisartsenpost betaal je geen eigen risico.'],
    ],
  },
];
