// Twee hulpmiddelen die direct geld schelen, elk bij een stap van het verhaal:
//   stap 2: /brief-van-toeslagen/   brief van Dienst Toeslagen uitgelegd, met
//           de termijn in je agenda en een rekenhulp voor de betalingsregeling
//   stap 3: /eigen-risico-berekenen/ loont een vrijwillig eigen risico?
// De inhoud staat ook zonder JavaScript op de pagina (voor zoekmachines en
// voor wie JavaScript uit heeft); het script voegt de keuzehulp toe.
import { partnerBlok, icoon } from './layout.js';
import { tabel } from './tabellen.js';
import { BRIEVEN, RENTE, MAX_MAANDEN } from '../calc/terugbetalen.js';
import { VERPLICHT, JAAR_ER, VRIJWILLIG } from '../calc/eigenrisico.js';

const procent = (r) => `${String(Math.round(r * 1000) / 10).replace('.', ',')}%`;
const BRON_BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslag-terugbetalen/content/kan-ik-een-betalingsregeling-krijgen';
const BRON_NIET_OP_TIJD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslag-terugbetalen/content/ik-heb-niet-op-tijd-betaald-wat-nu';
const BRON_KLOPT_NIET = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/mijn-toeslag-klopt-niet';
const BRON_ER = 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/zorgverzekering/vraag-en-antwoord/zorgverzekering/eigen-risico-zorgverzekering';

const briefUitleg = (b) => `<details class="bh-brief" id="${b.id}"><summary><strong>${b.naam}</strong><span>${b.herken}</span></summary><div>
<p>${b.betekenis}</p>
<h4>Wat moet je doen?</h4>
<ol>${b.doen.map((d) => `<li>${d}</li>`).join('')}</ol>
<p class="bh-termijn">${icoon('kalender', 'klein')} ${b.termijn === 'bezwaar' ? 'Bezwaar maken: binnen 6 weken na de datum op de brief.' : b.termijn === 'brief' ? `${b.termijnLabel} de datum in de brief.` : b.termijnTekst}</p>
${b.links.length ? `<p>${b.links.map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</p>` : ''}
</div></details>`;

export const hulpPaginas = [
  {
    slug: '/vraag/',
    kort: 'Vraag het Helder',
    title: 'Vraag het Helder: antwoord op je vraag over toeslagen, getypt of ingesproken',
    description: 'Stel je vraag over toeslagen, terugbetalen, brieven of vaste lasten. Helder antwoordt direct in gewone taal, met de officiële bron erbij, en rekent je toeslag uit. Gratis, zonder account.',
    h1: 'Vraag het Helder',
    intro: 'Typ of zeg wat je wilt weten, of vertel je situatie. Helder zoekt het antwoord op in de gecontroleerde teksten van ToeslagBuddy en rekent je toeslag direct uit. Met de officiële bron erbij.',
    script: ['helder.js'],
    body: () => `
<div class="helder helder-groot" id="helder-vraag" data-vraagbaak></div>
<noscript><p>Helder werkt met JavaScript. Gebruik anders de <a href="/#check">complete check</a> of bekijk <a href="/toeslagen-aanvragen/">toeslagen aanvragen</a>.</p></noscript>
<h2 id="zo-werkt-helder">Zo werkt Helder</h2>
<ul>
<li><strong>Geen verzonnen antwoorden.</strong> Helder is geen chatbot die zelf tekst bedenkt. Helder zoekt het best passende antwoord in de teksten van deze site. Die teksten zijn gecontroleerd en verwijzen naar de officiële bron.</li>
<li><strong>Direct uitgerekend.</strong> Noem je je inkomen, huur, partner of kinderen, dan rekent Helder met dezelfde rekenmotor als onze rekenhulpen. Je ziet welke gegevens Helder heeft gebruikt, zodat je kunt controleren of het klopt.</li>
<li><strong>Altijd de officiële bedragen.</strong> De bedragen worden elke 6 uur automatisch gecontroleerd bij Dienst Toeslagen, de Rijksoverheid en het Ministerie van VRO.</li>
<li><strong>Privé.</strong> Je vraag blijft op je eigen apparaat. We slaan niets op en je hebt geen account nodig. Typ nooit je BSN in; Helder waarschuwt als je dat per ongeluk doet.</li>
<li><strong>Inspreken.</strong> Tik op de microfoon en zeg je vraag. Je browser zet je stem om in tekst; in Chrome gebeurt dat via Google. Helder leest het antwoord dan ook voor. Liever niet? Typ je vraag gewoon.</li>
<li><strong>Een automatische vraagbaak, geen mens.</strong> Helder geeft informatie, geen persoonlijk advies. Alleen Dienst Toeslagen beslist hoeveel toeslag je krijgt.</li>
</ul>
<h2>Waarom geen gewone AI-chatbot?</h2>
<p>Bij geld en toeslagen moet een antwoord kloppen. In een onderzoek uit 2026 naar 39 chatbots van gemeenten was 64% van de antwoorden fout en maar 10% goed (<a href="https://www.binnenlandsbestuur.nl/digitaal/chatbots-beantwoorden-tien-procent-vragen-goed" rel="noopener">Binnenlands Bestuur</a>). Chatbots die zelf tekst maken, kunnen bedragen of regels verzinnen. Helder doet dat niet: als Helder het niet zeker weet, zegt Helder dat en verwijst je door.</p>
<h2>Liever iemand spreken?</h2>
<p>Bel gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Heb je geldzorgen? Bel Geldfit: <a href="tel:08008115">0800 8115</a>. Hulpverleners vinden onze gratis rekenhulpen op <a href="/hulpverleners/">Voor hulpverleners</a>.</p>`,
    faq: [
      ['Wie is Helder?', 'Helder is de automatische vraagbaak van ToeslagBuddy. Helder beantwoordt vragen over toeslagen, terugbetalen, brieven van Dienst Toeslagen en vaste lasten, met de officiële bron erbij. Helder is geen mens en geeft geen persoonlijk advies.'],
      ['Kan Helder mijn toeslag uitrekenen?', 'Ja. Vertel je inkomen per maand of per jaar, of je samenwoont, je kale huur en de leeftijden van je kinderen. Helder rekent dan zorgtoeslag, huurtoeslag, kindgebonden budget en kinderbijslag uit met de officiële bedragen. Het is een indicatie.'],
      ['Wordt mijn vraag opgeslagen?', 'Nee. Helder werkt in je browser en verstuurt je vraag nergens heen. Alleen bij inspreken zet je browser je stem om in tekst; in Chrome gebeurt dat via Google.'],
      ['Kan Helder een bericht naar de Belastingdienst sturen?', 'Nee. Dienst Toeslagen neemt geen e-mail aan. Wijzigingen geef je door in Mijn toeslagen of de app Toeslagen, met je eigen DigiD. Een bezwaar kan ook per post.'],
    ],
  },
  {
    slug: '/brief-van-toeslagen/',
    kort: 'Brief van Toeslagen',
    title: 'Brief van Toeslagen gekregen? Wat het betekent en wat je doet',
    description: 'Voorschot, definitieve berekening, terugbetalen of aanmaning? Zie wat je brief van Dienst Toeslagen betekent, wat je moet doen en vóór welke datum.',
    h1: 'Brief van Dienst Toeslagen gekregen?',
    intro: 'Kies welke brief je hebt. Je ziet wat hij betekent, wat je moet doen en vóór welke datum. Die datum zet je met één klik in je agenda.',
    script: ['brief-hulp.js'],
    body: () => `
<section class="rekenkaart bh-app" data-brief-hulp aria-label="Keuzehulp brieven">
<p class="subtiel" data-bh-laden>De keuzehulp wordt geladen…</p>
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
<p class="privacy-noot">${icoon('slot', 'klein')} Wat je invult, blijft op je eigen apparaat.</p>
</form>
<p class="subtiel">De rente is een schatting. Je krijgt na afloop van de regeling een brief met het precieze bedrag. Lukt ${MAX_MAANDEN} maanden niet, omdat je dan te weinig overhoudt om van te leven? Vraag een <strong>persoonlijke betalingsregeling</strong> aan; dan kijkt Dienst Toeslagen naar je inkomsten en uitgaven.</p>

<h2>Alle brieven op een rij</h2>
<div class="bh-lijst">${BRIEVEN.map(briefUitleg).join('')}</div>

<h2>Bezwaar maken of een wijziging doorgeven?</h2>
<p>Gaat het over je toeslag van dit jaar of vorig jaar, en heb je nog geen definitieve berekening? Dan hoef je meestal geen bezwaar te maken. Geef een wijziging door in Mijn toeslagen of de app Toeslagen. Heb je wél een definitieve berekening en klopt die niet? Maak dan bezwaar binnen 6 weken na de datum op de brief.</p>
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
    slug: '/eigen-risico-berekenen/',
    kort: 'Eigen risico',
    title: `Vrijwillig eigen risico ${JAAR_ER}: loont het? Reken het uit`,
    description: `Verplicht eigen risico ${JAAR_ER}: € ${VERPLICHT}. Met een vrijwillig eigen risico tot € 500 krijg je premiekorting, maar betaal je meer als je zorg nodig hebt. Reken uit of het voor jou loont.`,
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
<p class="privacy-noot">${icoon('slot', 'klein')} Wat je invult, blijft op je eigen apparaat.</p>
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
