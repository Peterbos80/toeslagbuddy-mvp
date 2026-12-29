// Pagina's voor brieven waar mensen vaak op zoeken. Elke pagina: eerst wat je nu doet, dan de
// officiële regels met bron, dan je antwoord met BriefBuddy. Geen advertenties en geen
// partnerlinks: het gaat om schulden of om een geschil met de overheid.
import { inklap } from './inkomensschuif.js';
import { tabel } from './tabellen.js';
import { euro } from '../calc/toeslagen.js';
import { maxIncassokosten, STAFFEL, MINIMUM, BRON_INCASSO } from '../calc/incassokosten.js';

const RO = 'https://www.rijksoverheid.nl/themas';
const SCHULD = `${RO}/recht-veiligheid-en-defensie/schulden/vraag-en-antwoord/schulden`;
const WOZ = `${RO}/belastingen-uitkeringen-en-toeslagen/waardering-onroerende-zaken-woz/vraag-en-antwoord/waardering-onroerende-zaken-woz`;
const PREMIE = `${RO}/familie-zorg-en-gezondheid/zorgverzekering/vraag-en-antwoord/zorgverzekering/wat-gebeurt-er-als-ik-de-premie-van-mijn-zorgverzekering-niet-betaal`;
const bron = (l) => `<p class="bron">Bronnen: Rijksoverheid, ${l.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(', ')}. Gecontroleerd op 27 december 2026.</p>`;
const HULP = `<h2>Gratis hulp</h2>
<p>Je hoeft dit niet alleen op te lossen. Schuldhulp bij je gemeente is gratis. Bij Geldfit kun je anoniem je vragen stellen: <a href="tel:08008115">0800 8115</a>. In veel bibliotheken helpt het Informatiepunt Digitale Overheid je om een moeilijke brief te lezen.</p>`;
const briefBuddy = (van, label, wat = '') => `<section class="rekenkaart bh-app bm-app" data-brief-maken data-van="${van}"${wat ? ` data-wat="${wat}"` : ''} aria-label="BriefBuddy: ${label}"></section>`;
const veld = (id, naam, label, plaats, uitleg = '') => `<div class="mb-veld"><label for="${id}">${label}</label><input id="${id}" name="${naam}" type="text" inputmode="decimal" autocomplete="off" placeholder="${plaats}">${uitleg ? `<small class="subtiel">${uitleg}</small>` : ''}</div>`;
const e0 = (n) => euro(n, 0);

export const briefSoorten = [
  {
    slug: '/brief-incassobureau/',
    kort: 'Brief van een incassobureau',
    sectie: 'brieven',
    script: ['incasso-check.js', 'brief-maken.js'],
    title: 'Brief van een incassobureau? Controleer dit eerst',
    description: 'Kloppen de incassokosten en is het bureau geregistreerd? Reken het na, zie wat een incassobureau niet mag en maak gratis je antwoord.',
    h1: 'Brief van een incassobureau gekregen?',
    intro: 'Reken na of de extra kosten kloppen. Daarna zie je wat je kunt doen en maak je je antwoord.',
    body: () => `
<form class="rekenkaart" data-incasso novalidate aria-label="Incassokosten narekenen">
<h2>Kloppen de incassokosten?</h2>
<div class="mb-velden">
${veld('ic-rekening', 'rekening', 'Bedrag van de rekening (€)', 'bijvoorbeeld 250', 'Zonder de extra kosten')}
${veld('ic-kosten', 'kosten', 'Incassokosten in de brief (€)', 'bijvoorbeeld 40', 'Mag je leeg laten')}
</div>
<p><button class="knop" type="submit">Reken na</button></p>
<div data-incasso-uitkomst aria-live="polite"></div>
<p class="privacy-noot">Wat je invult, blijft op je eigen apparaat.</p>
</form>

<h2>Controleer dit voordat je betaalt</h2>
<ol>
<li><strong>Ken je de rekening?</strong> Zo niet, betaal dan niet zomaar. Vraag van welk bedrijf de rekening is en waarvoor.</li>
<li><strong>Is de rekening oud?</strong> Bij een product en bij gas, stroom of warmte hoef je na 2 jaar meestal niet meer te betalen. Bij een dienst is dat 5 jaar. Kreeg je in die tijd een aanmaning of betaalde je een deel? Dan kan de termijn opnieuw zijn begonnen. Vraag het gratis na bij <a href="https://www.juridischloket.nl/" rel="noopener">Het Juridisch Loket</a> vóór je iets betaalt.</li>
<li><strong>Kreeg je eerst 14 dagen de tijd?</strong> Het bedrijf moet je minstens één herinnering sturen. Daarin staat dat je 14 dagen hebt om zonder extra kosten te betalen, en hoe hoog de kosten daarna zijn.</li>
<li><strong>Staat het bureau in het register?</strong> Sinds 1 oktober 2026 moet een incassobureau ingeschreven staan in het Register incassodienstverlening. Staat het er niet in? Dan hoef je niet te reageren op de aanmaning en geen incassokosten te betalen. De rekening zelf blijft wel bestaan. Deurwaarders en advocaten staan in een eigen register.</li>
</ol>

<h2>Dit mag een incassobureau niet</h2>
<ul>
<li>Beslag leggen op je loon, uitkering of spullen. Dat mag alleen een gerechtsdeurwaarder.</li>
<li>Je dagvaarden. Ook dat doet alleen een gerechtsdeurwaarder.</li>
<li>Naast de incassokosten nog herinneringskosten, aanmaningskosten of administratiekosten vragen. Rente mag wel.</li>
</ul>

<h2 id="brief">Maak je antwoord met BriefBuddy</h2>
<p>Kies wat je wilt. Je brief staat meteen klaar.</p>
${briefBuddy('incasso', 'brief aan een incassobureau')}

<h2>Zo hoog mogen de kosten zijn</h2>
<p>De kosten hangen af van de rekening. Het minimum is ${e0(MINIMUM)}, ook bij een kleine rekening. Voorbeeld: bij een rekening van ${e0(3500)} is het maximum ${e0(maxIncassokosten(3500))}.</p>
${inklap(tabel(['Deel van de rekening', 'Hoogstens'], STAFFEL.map(([b, p], i) => [i ? `De volgende ${e0(b)}` : `De eerste ${e0(b)}`, `${p}%`])), 'nl', 'Bekijk de percentages')}
<p>Heb je meer rekeningen bij hetzelfde bedrijf? Dan worden de kosten berekend over het totaal van de rekeningen waarvoor je een aanmaning kreeg.</p>
${HULP}
${bron([['incassokosten', BRON_INCASSO], ['wanneer een incassobureau', `${SCHULD}/wanneer-incassobureau`], ['klacht over een incassobureau', `${SCHULD}/klacht-incassobureau`]])}
<p class="bron">Oude rekeningen: <a href="https://consument.acm.nl/rekeningen-en-incassoprocedures/niet-eens-met-de-rekening-wat-nu" rel="noopener">ACM ConsuWijzer, rekening vervalt na verjaring</a>. Gecontroleerd op 29 december 2026.</p>`,
    faq: [
      ['Hoeveel incassokosten mag een incassobureau vragen?', `Over de eerste ${e0(2500)} van de rekening hoogstens 15%, met een minimum van ${e0(MINIMUM)}. Bij een rekening van ${e0(250)} mag het dus ${e0(maxIncassokosten(250))} zijn. Bij hogere rekeningen wordt het percentage lager.`],
      ['Mag een incassobureau beslag leggen op mijn loon?', 'Nee. Alleen een gerechtsdeurwaarder mag beslag leggen, en daarvoor is een vonnis van de rechter of een dwangbevel nodig.'],
      ['Wat als het incassobureau niet geregistreerd is?', 'Dan hoef je niet te reageren op de aanmaning en hoef je geen incassokosten te betalen. Dit geldt sinds 1 oktober 2026. De rekening zelf moet je nog wel betalen als die klopt.'],
      ['Zijn de incassokosten te hoog?', 'Laat het incassobureau schriftelijk weten waarom. Kom je er niet uit, dan kun je de rekening en alleen het toegestane maximum betalen. Laat dat het bureau en het bedrijf schriftelijk weten.'],
    ],
  },
  {
    slug: '/brief-deurwaarder/',
    kort: 'Brief van een deurwaarder',
    sectie: 'brieven',
    zonderAds: true, // de andere drie laden al geen advertenties, omdat je er een brief schrijft
    title: 'Brief van een deurwaarder? Dit doe je nu',
    description: 'Dagvaarding, dwangbevel of beslag? Zie wat de brief van de deurwaarder betekent, wat je vandaag doet en hoeveel geld je altijd overhoudt.',
    h1: 'Brief van een deurwaarder gekregen?',
    intro: 'Wacht niet. Zoek hieronder welke brief je hebt en doe de eerste stap vandaag. Bellen voor hulp is gratis.',
    body: () => `
<h2>Welke brief heb je?</h2>
${tabel(['Brief', 'Wat het betekent', 'Wat je nu doet'], [
  ['Brief of aanmaning', 'De deurwaarder vraagt je om een rekening te betalen. Er is nog geen beslag.', 'Betaal vóór de datum, of vraag een betalingsregeling. Klopt de rekening niet? Laat het schriftelijk weten.'],
  ['Dagvaarding', 'Je moet voor de rechter komen, op de dag en tijd in de brief.', 'Ga naar de zitting of reageer schriftelijk. Vraag gratis advies bij het Juridisch Loket.'],
  ['Vonnis of dwangbevel', 'Je moet betalen. Nu mag de deurwaarder beslag leggen.', 'Neem vandaag contact op en stel een regeling voor.'],
  ['Beslag', 'Een deel van je loon, uitkering of banktegoed gaat naar je schuld.', 'Controleer of je genoeg overhoudt: de beslagvrije voet.'],
])}
<p><a class="knop" href="/brief-uitleggen/">Laat BriefBuddy je brief uitleggen</a> <a class="knop-licht" href="/brief-maken/?van=incasso&amp;wat=betalen">Vraag een betalingsregeling</a></p>

<h2>Wanneer mag een deurwaarder beslag leggen?</h2>
<p>Alleen met een vonnis van de rechter of een dwangbevel. Zonder een van die twee mag het niet. Op sommige spullen mag nooit beslag komen, zoals je bed, je kleren en je eten en drinken.</p>

<h2>Hoeveel geld houd je over bij beslag?</h2>
<p>Je houdt altijd recht op een minimumbedrag om van te leven: de beslagvrije voet. Hoe hoog die is, staat in de brief van de deurwaarder. Controleer of je inkomen, je woonkosten en je gezin kloppen in die brief.</p>
<ul>
<li>Klopt er iets niet, of is er iets veranderd? Neem zo snel mogelijk contact op met de deurwaarder, het liefst binnen 4 weken.</li>
<li>De beslagvrije voet gaat meestal niet vanzelf omhoog. Je moet het zelf doorgeven. Heb je bijstand, dan gaat het wel vanzelf.</li>
<li>Narekenen kan met de officiële rekentool op uwbeslagvrijevoet.nl.</li>
</ul>
<p>Mis je nog toeslag? Die kan helpen om rond te komen. <a href="/toeslagenradar/">Kijk waar je recht op hebt</a>.</p>
${HULP}
<h2>Klacht over een deurwaarder</h2>
<p>Dien je klacht eerst in bij het kantoor van de deurwaarder. Ben je het niet eens met het antwoord, dan kun je naar de Kamer voor Gerechtsdeurwaarders. Dat kost € 50.</p>
${bron([['wanneer een gerechtsdeurwaarder', `${SCHULD}/wanneer-gerechtsdeurwaarder`], ['beslagvrije voet controleren', `${SCHULD}/beslagvrijevoet-controleren`]])}`,
    faq: [
      ['Mag een deurwaarder zomaar mijn spullen meenemen?', 'Nee. Een deurwaarder mag alleen beslag leggen met een vonnis van de rechter of een dwangbevel. Je bed, kleren, eten en drinken mogen nooit worden meegenomen.'],
      ['Wat moet ik doen met een dagvaarding?', 'Ga naar de zitting op de dag en tijd in de brief, of reageer schriftelijk. Doe je niets, dan beslist de rechter zonder jouw verhaal. Het Juridisch Loket geeft gratis advies.'],
      ['Hoeveel mag een deurwaarder van mijn loon inhouden?', 'Je houdt altijd de beslagvrije voet over. Dat bedrag hangt af van je inkomen, je gezin en je woonkosten, en staat in de brief. Reken het na op uwbeslagvrijevoet.nl.'],
      ['Wat is het verschil tussen een incassobureau en een deurwaarder?', 'Een incassobureau mag alleen vragen om te betalen. Een gerechtsdeurwaarder mag je dagvaarden en met een vonnis of dwangbevel beslag leggen.'],
    ],
  },
  {
    slug: '/bezwaar-woz-waarde/',
    kort: 'Bezwaar WOZ-waarde',
    sectie: 'brieven',
    script: ['brief-maken.js'],
    title: 'WOZ-waarde te hoog? Maak zelf gratis bezwaar',
    description: 'Is je WOZ-waarde te hoog? Controleer hem gratis, zie tot wanneer je bezwaar kunt maken en zet je bezwaarbrief aan de gemeente meteen klaar.',
    h1: 'Is je WOZ-waarde te hoog?',
    intro: 'Bezwaar maken is gratis en je kunt het zelf. Je hebt 6 weken de tijd vanaf de datum op de brief.',
    body: () => `
<h2>In drie stappen</h2>
<ol>
<li><strong>Vergelijk.</strong> Zoek op wozwaardeloket.nl de WOZ-waarde van huizen die op dat van jou lijken. Dat is gratis. Vraag je gemeente ook om het taxatieverslag. Daarin staat hoe ze aan de waarde komen.</li>
<li><strong>Bel eerst je gemeente.</strong> Vaak kom je er samen uit en is bezwaar niet nodig. Let wel op de 6 weken: bellen stopt die termijn niet.</li>
<li><strong>Maak bezwaar.</strong> Kom je er niet uit, stuur dan je bezwaar. Op de brief en op de website van je gemeente staat of het ook online kan.</li>
</ol>

<h2 id="brief">Maak je bezwaar met BriefBuddy</h2>
<p>Schrijf op welke huizen je hebt vergeleken en wat er anders is aan jouw huis, zoals achterstallig onderhoud. Vul de datum van de brief in, dan rekenen we de laatste dag uit.</p>
${briefBuddy('gemeente', 'bezwaar tegen de WOZ-waarde', 'klopt')}

<h2>Waar kijkt de gemeente naar?</h2>
<p>De gemeente kijkt naar verkoopprijzen rond 1 januari van het jaar ervoor. Een aanslag over 2027 gaat dus over de waarde op 1 januari 2026. Vergelijk daarom met huizen die rond die datum zijn verkocht of met de WOZ-waarde van je buren.</p>

<h2>Wat gebeurt er na je bezwaar?</h2>
<p>De gemeente moet beslissen in hetzelfde kalenderjaar als waarin je bezwaar maakt. Stuur je je bezwaar in de laatste 6 weken van het jaar, dan mag het iets langer duren. Ben je het daar niet mee eens, dan kun je in beroep gaan bij de rechtbank. In de brief staat welke rechtbank dat is.</p>

<h2>Kun je de aanslag niet betalen?</h2>
<p>Dat is iets anders dan bezwaar. Met een laag inkomen en weinig spaargeld hoef je de gemeentelijke belastingen soms niet of maar deels te betalen. Dat heet kwijtschelding. <a href="/regelingen-gemeente/">Bekijk de regels van jouw gemeente</a>.</p>
${bron([['bezwaar tegen de WOZ-waarde', `${WOZ}/bezwaar-woz-beschikking`], ['WOZ-waarde controleren', `${WOZ}/woz-waarde-controleren`]])}`,
    faq: [
      ['Hoe lang kan ik bezwaar maken tegen de WOZ-waarde?', '6 weken vanaf de datum op de WOZ-beschikking. Vaak staat die op dezelfde brief als de aanslag gemeentelijke belastingen.'],
      ['Kost bezwaar maken tegen de WOZ-waarde geld?', 'Nee, bezwaar maken is gratis. Je kunt het zelf doen.'],
      ['Hoe weet ik of mijn WOZ-waarde klopt?', 'Vergelijk met huizen die op jouw huis lijken, gratis op wozwaardeloket.nl. Vraag je gemeente ook om het taxatieverslag.'],
      ['Moet ik de aanslag betalen als ik bezwaar maak?', 'Kijk daarvoor op de brief of bel je gemeente. Vraag om uitstel van betaling voor het deel waar je het niet mee eens bent.'],
    ],
  },
  {
    slug: '/achterstand-zorgverzekering/',
    kort: 'Achterstand zorgverzekering',
    sectie: 'brieven',
    script: ['brief-maken.js'],
    title: 'Zorgpremie niet betaald? Voorkom de hogere premie',
    description: 'Loop je achter met je zorgpremie? Na 6 maanden betaal je een veel hogere premie aan het CAK. Zie wat je nu kunt doen en vraag een regeling aan.',
    h1: 'Achterstand bij je zorgverzekering?',
    intro: 'Vraag nu een betalingsregeling. Zo voorkom je dat je na 6 maanden bij het CAK terechtkomt en veel meer betaalt.',
    body: () => `
<h2 id="brief">Schrijf je zorgverzekeraar</h2>
<p>Snap je de brief van je verzekeraar niet? <a href="/brief-uitleggen/">Laat BriefBuddy hem uitleggen</a>.</p>
${briefBuddy('zorgverzekeraar', 'betalingsregeling zorgverzekering', 'betalen')}

<h2>Wat gebeurt er als je niet betaalt?</h2>
${tabel(['Wanneer', 'Wat er gebeurt'], [
  ['De eerste maanden', 'Je krijgt betalingsherinneringen. Je verzekeraar kan je een betalingsregeling aanbieden.'],
  ['Na 6 maanden zonder premie', 'Je verzekeraar meldt je aan bij het CAK. Je betaalt dan een veel hogere premie. Die wordt meestal ingehouden op je loon, uitkering of pensioen.'],
  ['Zolang je bij het CAK zit', 'Je krijgt je zorgtoeslag niet zelf. Het geld gaat naar de premie voor het CAK.'],
])}
<p>Je blijft wel verzekerd voor de basisverzekering. Een aanvullende verzekering kan je verzekeraar stoppen.</p>

<h2>Zo kom je weer bij het CAK weg</h2>
<p>Met de hogere premie los je je schuld bij de verzekeraar niet af. Je verzekeraar meldt je af bij het CAK als een van deze dingen is geregeld:</p>
<ul>
<li>Je hebt de schuld betaald.</li>
<li>Je hebt een betalingsregeling afgesproken met je verzekeraar.</li>
<li>Je hebt een regeling via schuldhulp.</li>
</ul>
<p>Heb je bijstand? Vraag je gemeente of je eerder weer de gewone premie kunt betalen.</p>
<p><strong>Klopt de achterstand niet?</strong> Neem contact op met je zorgverzekeraar. Bij het CAK kun je geen bezwaar maken tegen je aanmelding. Alleen je verzekeraar kan je afmelden.</p>

<h2>Kun je overstappen met een schuld?</h2>
<p>Bij een achterstand op je premie niet. Gaat het alleen om je eigen risico, dan mag je wel overstappen. Het eigen risico moet je dan nog wel betalen.</p>

<h2>Krijg je wel zorgtoeslag?</h2>
<p>Met een laag inkomen krijg je een deel van je premie terug. <a href="/zorgtoeslag-berekenen/">Bereken je zorgtoeslag</a>. Je kunt het over vorig jaar vaak nog aanvragen.</p>
${HULP}
${bron([['premie niet betaald', PREMIE]])}
<p class="bron">Bezwaar en afmelden: <a href="https://www.hetcak.nl/zelf-regelen/bezwaar-maken/" rel="noopener">CAK</a>. Gecontroleerd op 29 december 2026.</p>`,
    faq: [
      ['Wat gebeurt er als ik mijn zorgverzekering 6 maanden niet betaal?', 'Je verzekeraar meldt je aan bij het CAK. Je betaalt dan een veel hogere premie, die meestal van je loon, uitkering of pensioen wordt ingehouden.'],
      ['Ben ik nog verzekerd als ik de premie niet betaal?', 'Ja, voor de basisverzekering blijf je verzekerd. Een aanvullende verzekering kan wel stoppen.'],
      ['Kan ik overstappen naar een andere zorgverzekeraar met een schuld?', 'Niet als je achterloopt met je premie. Heb je alleen nog eigen risico te betalen, dan kan het wel.'],
      ['Wat gebeurt er met mijn toeslag als ik bij het CAK zit?', 'Je recht blijft, maar zolang je bij het CAK zit, krijg je het geld niet zelf. Het wordt gebruikt voor de premie aan het CAK.'],
    ],
  },
];
