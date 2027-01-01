// Juridische pagina's: privacyverklaring, colofon en
// toegankelijkheidsverklaring. De gegevens van de beheerder
// komen uit site.config.js → bedrijf. Geen juridisch advies: laat deze teksten
// toetsen door een jurist (docs/compliance-checklist.md).
import { metAi, metFotoLezer } from './briefbuddy-blok.js';
import { JAAR } from '../calc/params.js';
import { NIEUWSTE_JAAR } from '../calc/params-officieel.js';
import { videoMakers, stemModellen } from './layout.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const VERSIE_JURIDISCH = '24 december 2026';
const mail = (adres) => `<a href="mailto:${adres}">${adres}</a>`;
const PRIVACY_MAIL = 'privacy@toeslagbuddy.nl';
const SECURITY_MAIL = 'security@toeslagbuddy.nl';

function wij(config) {
  const b = config.bedrijf || {};
  return {
    naam: b.naam || b.handelsnaam || config.naam,
    handelsnaam: b.handelsnaam || config.naam,
    plaats: b.adres || b.vestigingsplaats || '',
    kvk: b.kvk || '',
    btwId: b.btwId || '',
    email: b.email || 'info@toeslagbuddy.nl',
  };
}

// Lijst met bedrijfsgegevens; lege velden worden 'volgt' zodat de eigenaar ziet wat mist
function gegevensLijst(config) {
  const w = wij(config);
  const rij = (k, v) => `<li><strong>${k}:</strong> ${v ? esc(v) : '<em>volgt</em>'}</li>`;
  if (config.bedrijf?.particulier) {
    return `<ul>
${rij('Beheerder', config.bedrijf.naam)}
<li><strong>Vorm:</strong> particulier initiatief, geen bedrijf (daarom geen KvK-nummer en geen btw-id)</li>
<li><strong>E-mail:</strong> ${mail(w.email)}</li>
<li><strong>Privacyvragen:</strong> ${mail(PRIVACY_MAIL)}</li>
<li><strong>Beveiligingsproblemen melden:</strong> ${mail(SECURITY_MAIL)}</li>
</ul>`;
  }
  return `<ul>
${rij('Naam', w.naam)}
${w.handelsnaam !== w.naam ? rij('Handelsnaam', w.handelsnaam) : ''}
${rij(config.bedrijf?.adres ? 'Vestigingsadres' : 'Vestigingsplaats', w.plaats)}
${rij('KvK-nummer', w.kvk)}
${rij('Btw-identificatienummer', w.btwId)}
<li><strong>E-mail:</strong> ${mail(w.email)}</li>
<li><strong>Privacyvragen:</strong> ${mail(PRIVACY_MAIL)}</li>
<li><strong>Beveiligingsproblemen melden:</strong> ${mail(SECURITY_MAIL)}</li>
</ul>`;
}

const tabel = (koppen, rijen, label) =>
  `<div class="tabel-scroll" tabindex="0" role="region" aria-label="${label}"><table class="juridisch-tabel"><thead><tr>${koppen.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${rijen
    .map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;

// ───────────────────────────── PRIVACY ─────────────────────────────
function privacyBody({ config }) {
  const a = config.analytics;
  const stats = a.plausibleDomain ? 'Plausible Insights (Estland; servers in Duitsland)' : a.goatcounterCode ? 'GoatCounter (EU)' : '';
  const hosting =
    config.hosting === 'transip'
      ? ['TransIP (Nederland)', 'Gegevens blijven in Nederland.']
      : ['GitHub Pages (GitHub Inc., Verenigde Staten)', 'GitHub valt onder het EU-VS Data Privacy Framework.'];

  const rijen = [
    ['Rekenhulpen en toeslagcheck', 'Wat je invult: inkomen, huur, vermogen, kinderen en leeftijd', 'De berekening maken', 'Niemand. De berekening gebeurt op je eigen apparaat. Wij krijgen deze gegevens niet', 'Niet bij ons'],
    ['Toeslagbewaker voor zzp’ers', 'Je bewaarde checks (winst, inkomen, datum)', 'Je eigen overzicht, alleen als je op ‘Bewaar’ klikt', 'Niemand. Het staat alleen in de opslag van je eigen browser', 'Tot je het zelf wist'],
    ['Mijn Buddy', 'Wat je aanklikt: of je huurt, toeslag krijgt of een wisselend inkomen hebt, geboortemaand en bijnaam van je kinderen, einddatum van je contracten en wat je hebt afgevinkt', 'Je eigen tijdlijn en agendabestand maken', 'Niemand. Het staat alleen in de opslag van je eigen browser', 'Tot je het zelf wist'],
    ['Documentenkluis', 'De documenten die je toevoegt, met naam, soort en jaar', 'Je eigen papieren bewaren', 'Niemand. Ze worden met je wachtwoord versleuteld en staan alleen in de opslag van je eigen browser. Wij kunnen er niet bij', 'Tot je ze zelf verwijdert of je browsergegevens wist'],
    ['BriefBuddy: brief begrijpen en brief maken', 'De tekst, een foto of een pdf van je brief en wat je invult voor je antwoord', 'Je brief uitleggen en je antwoord klaarzetten', 'Niemand. Het lezen en maken gebeurt op je eigen apparaat, ook bij een foto of pdf. Het bestand bewaren we niet. De datum, het kenmerk en het bedrag uit je brief gaan mee naar ‘Brief maken’ in hetzelfde tabblad', 'Tot je het tabblad sluit'],
    ...(metAi()
      ? [['BriefBuddy: AI schrijft je verhaal netjes op (alleen als je daarvoor kiest)', 'Alleen wat je in je eigen woorden vertelt. Je naam, adres, telefoonnummer, e-mailadres, rekeningnummer, BSN en kenmerken halen we er eerst op je eigen apparaat uit. Een naam of adres kan gemist worden: daarom zie je vooraf precies wat we versturen', 'Een nette tekst voor je brief maken. Grondslag: jouw toestemming (a), elke keer opnieuw. Vertel je iets over je gezondheid, dan geldt je uitdrukkelijke toestemming ook daarvoor', 'Supabase geeft de tekst door aan een AI-model bij Cloudflare (Verenigde Staten). Dat kan buiten de EU gebeuren, onder de standaardcontractbepalingen van de Europese Commissie. Je tekst wordt niet gebruikt om AI te trainen', 'We bewaren je verhaal en de tekst niet. Tegen misbruik tellen we per uur een onherkenbare code (hash) van je IP-adres']]
      : []),
    ['Je antwoorden delen met je hulpverlener (alleen als je daarvoor kiest)', 'Je antwoorden uit de ToeslagenRadar: leeftijd, partner, kinderen, woning, huur, inkomen, spaargeld, gemeente en de toeslagen die je krijgt. Niet je naam, je adres of je BSN, en niet wat je aankruiste over schulden of gezondheid', 'Je hulpverlener laten meekijken', 'Alleen wie jij de link stuurt. De antwoorden staan in de link zelf, in het deel dat een browser niet naar een website stuurt. Je verstuurt hem met je eigen mail of telefoon. Wij krijgen ze niet', 'Niet bij ons. De link blijft staan in je eigen bericht'],
    ['Cliëntenlijst (voor hulpverleners)', 'De cliëntgegevens die een hulpverlener inleest', 'De controle voor de hulpverlener', 'Niemand. De controle draait in de browser van de hulpverlener en er wordt niets verstuurd. De hulpverlener is zelf verantwoordelijk voor deze gegevens', 'Niet bij ons'],
    [
      'Berichten via het contactformulier',
      'Naam, e-mailadres en je bericht',
      'Je vraag beantwoorden. Grondslag: gerechtvaardigd belang (f)',
      'Supabase (Frankfurt) en Brevo (Frankrijk), die het bericht doorstuurt naar onze mailbox',
      'In de database 90 dagen. In onze mailbox zolang nodig om je vraag af te handelen, maximaal 12 maanden',
    ],
    ...(config.pro.supabaseUrl
      ? [[
        'Herinneringen per e-mail (alleen als je je aanmeldt)',
        'Je e-mailadres en de onderwerpen die je kiest (toeslagen, zorgverzekering, vaste lasten, of de controlemomenten voor hulpverleners). Of je een mail opent of op een link klikt, telt Brevo als je dat in je mailprogramma toestaat',
        'Je op vaste momenten in het jaar een herinnering sturen. Grondslag: toestemming (a), die je bevestigt via de link in de eerste mail',
        'Brevo (Sendinblue SAS, Frankrijk) bewaart je adres en verstuurt de mails. Wij bewaren je adres zelf niet; tegen misbruik tellen we per uur een onherkenbare code (hash) van je adres in Supabase (Frankfurt)',
        'Tot je je afmeldt, met de link onderaan elke mail. Bevestig je de eerste mail niet, dan krijg je niets. De telling tegen misbruik geldt één uur',
      ], [
        'Beoordelingen (alleen als je er een verstuurt)',
        'Je sterren, bij welk onderdeel je ze gaf en, als je dat invult, je tekst en je voornaam. Nooit wat je in de rekenhulp of brief invulde. Je browser onthoudt welke onderdelen je al hebt beoordeeld',
        'Laten zien wat bezoekers van de site vinden en de site verbeteren. Grondslag: gerechtvaardigd belang (f)',
        'Supabase (Frankfurt). Je sterren, tekst en voornaam zijn openbaar op de pagina met beoordelingen. Tegen misbruik tellen we per uur een onherkenbare code (hash) van je IP-adres',
        'Zolang de beoordeling op de site staat. Vraag je om verwijdering, dan halen we hem weg. Teksten die we niet plaatsen, wissen we na 90 dagen. De telling tegen misbruik geldt één uur',
      ]]
      : []),
    ['E-mail aan info@, privacy@ of security@', 'Je e-mailadres en je bericht', 'Je vraag beantwoorden. Grondslag: gerechtvaardigd belang (f)', 'Onze e-mailprovider (doorsturen naar onze mailbox)', 'Maximaal 12 maanden'],
    ['Bezoek aan de website (hosting)', 'IP-adres, opgevraagde pagina, browser en tijdstip in het serverlogboek', 'De website veilig laten werken. Grondslag: gerechtvaardigd belang (f)', `${hosting[0]}. ${hosting[1]}`, 'Bepaald door de hostingpartij; wij gebruiken deze logboeken niet'],
    ...(config.pro.supabaseUrl
      ? [[
        'Eigen bezoekersteller',
        'Alleen aantallen per dag: bekeken pagina, van welke website je komt (alleen het domein), telefoon of computer, of een rekenhulp is gestart en afgerond, of de pagina is gelezen, hoe snel hij laadde, foutmeldingen, of een partnerlink in beeld kwam, kliks op partnerlinks en kliks naar een officiële instantie (alleen de naam, zoals Dienst Toeslagen). Bij Mijn Buddy en de ToeslagenRadar: dat je begon, iets afvinkte of in je agenda zette, en dat er al een lijst op je apparaat stond. Bij een formulier: alleen welk soort je verstuurde. Op de pagina waar je binnenkomt tellen we ook per website van herkomst hoe vaak een rekenhulp wordt gestart of afgerond, of de ToeslagenRadar een nieuwe kans laat zien en of een partnerlink wordt aangeklikt. Nooit wat je invult en nooit welke kans. Geen cookies en geen herkenning van personen. Wil je niet meetellen, dan zet je dat onder ‘Niet meetellen’ uit',
        'Zien wat bezoekers helpt en de site verbeteren. Grondslag: gerechtvaardigd belang (f)',
        'Supabase (Frankfurt). Je IP-adres is technisch nodig voor de verbinding; wij slaan het niet op bij de aantallen. Op de pagina voor hulpverleners tellen we alleen het bezoek, dat iemand de controle of het voorbeeld gebruikt, de actielijst downloadt, een gedeelde link opent of het bericht voor een cliënt kopieert, en of er een formulier is verstuurd. Nooit hoeveel cliënten en nooit iets uit een lijst. Niet op de beheerpagina',
        'Aantallen: 400 dagen',
      ], [
        'Onze rekenhulp op een andere website',
        'De domeinnaam van die website en hoe vaak de rekenhulp daar is geopend en gebruikt. Niets over de bezoeker en nooit wat je invult. Geen cookies',
        'Zien of organisaties er iets aan hebben. Grondslag: gerechtvaardigd belang (f). De organisatie kan het uitzetten',
        'Supabase (Frankfurt). Je IP-adres is technisch nodig voor de verbinding; wij slaan het niet op bij de aantallen',
        'Aantallen: 400 dagen',
      ], [
        'Aanvragen van organisaties',
        'Naam, e-mailadres, organisatie en wat je verder invult',
        'Je de rekenhulp of controle sturen waar je om vraagt: hoogstens drie e-mails, met een afmeldlink. Grondslag: toestemming (a)',
        'Supabase (Frankfurt) en Brevo (Frankrijk), die de mails verstuurt',
        'Je naam en e-mailadres 90 dagen in de database. Meld je je af, dan onthouden we alleen dat we je niet meer mogen mailen',
      ], [
        'Account voor het CRM (kantoren)',
        'Je e-mailadres, de naam van je kantoor, wie tekende met welke functie, wanneer je inlogt of iets wijzigt, en hoeveel cliënten, taken en notities er zijn. Een collega die je uitnodigt: het e-mailadres',
        'Je CRM laten werken, de overeenkomst vastleggen en je hoogstens vijf mails sturen over je account. Grondslag: uitvoering van de overeenkomst (b); voor een uitgenodigde collega gerechtvaardigd belang (f)',
        'Supabase (Frankfurt) en Brevo (Frankrijk), die de mails verstuurt',
        'Tot je je account verwijdert, of 90 dagen nadat de gratis maand is gestopt. De getekende overeenkomst bewaren we tot 5 jaar na het einde. Het logboek een jaar',
      ], [
        'Vragen invullen voor je hulpverlener (via een link)',
        'Wat je invult over jezelf, je huis, je geld en je toeslagen',
        'Je hulpverlener kan nakijken of je alle toeslagen krijgt. Je hulpverlener is verantwoordelijk; wij verwerken het in opdracht van dat kantoor',
        'Supabase (Frankfurt). Je antwoorden worden op je eigen apparaat versleuteld. Alleen je hulpverlener kan ze openen, wij niet',
        'Tot je hulpverlener ze overneemt, en hoogstens 30 dagen. Een link die je niet gebruikt, vervalt na 14 dagen',
      ], [
        'Organisaties uit openbare registers',
        'Naam, website en contactpagina van organisaties zoals kinderopvang, gemeenten en woningcorporaties. Geen namen van medewerkers. Een e-mailadres alleen als de organisatie zelf toestemming gaf',
        'Bepalen voor welke organisaties onze gratis hulpmiddelen nuttig zijn. Grondslag: gerechtvaardigd belang (f)',
        'Supabase (Frankfurt). Bronnen: onder meer het Landelijk Register Kinderopvang en het Register van Overheidsorganisaties',
        'Een jaar na het laatste onderzoek. Wil je niet in deze lijst staan? Mail privacy@toeslagbuddy.nl',
      ], [
        'Redacties die op hun website om nieuws of tips vragen',
        'Naam, website en het redactieadres dat ze daarvoor zelf publiceren, en de berichten die we sturen. Van een antwoord noteren we alleen wat voor soort het is, zoals een vraag of een afmelding. De tekst blijft in ons postvak. We vinden redacties zelf en via Wikidata',
        'Nieuws over regelingen sturen aan wie daarom vraagt, en antwoorden. Vaste teksten versturen we automatisch. Grondslag: gerechtvaardigd belang (f)',
        'Google (Gmail, ons postvak voor de pers) en Supabase (Frankfurt)',
        'In het postvak maximaal 12 maanden. Antwoordt een redactie met ‘stop’, dan onthouden we alleen dat we daar niet meer mogen mailen',
      ]]
      : []),
    [
      'Bezoekersstatistieken',
      stats ? 'Anonieme totalen: bezochte pagina, verwijzende site, land, soort apparaat, klikken op partnerlinks. Bij Helder en de chat: dat de chat is geopend, welk soort antwoord je kreeg en, als er geen antwoord was, het onderwerp uit een vaste woordenlijst (nooit je vraag zelf). Bij BriefBuddy en bij een brief in de chat: welke soort brief het was, uit een vaste lijst (nooit de tekst). Bij een rekenhulp: dat er is gerekend (nooit wat je invulde). Bij een korte vraag als ‘Zou je hiervoor betalen?’: welke knop je koos. Geen cookies, geen IP-adres opgeslagen' : '–',
      stats ? 'Zien welke pagina’s helpen. Grondslag: gerechtvaardigd belang (f)' : 'We gebruiken nu geen statistieken',
      stats ? `${stats}. Niet op de pagina voor hulpverleners en de beheerpagina` : '–',
      stats ? 'Alleen totalen' : '–',
    ],
    [
      'Advertenties',
      config.adsense.client ? 'Cookies en advertentie-ID’s, alleen als je daar toestemming voor geeft' : '–',
      config.adsense.client ? 'Advertenties tonen. Grondslag: toestemming (a)' : 'We tonen nu geen advertenties van derden',
      config.adsense.client ? 'Google Ireland / Google LLC (VS, Data Privacy Framework). Niet op de pagina voor hulpverleners en de beheerpagina' : '–',
      config.adsense.client ? 'Zie het privacybeleid van Google; je kunt je toestemming altijd intrekken' : '–',
    ],
    ...(config.vergelijkers?.aan.length
      ? [['Partnervergelijkers', 'Wat je zelf in de vergelijker invult (zoals je postcode, huisnummer en verbruik) en technische gegevens zoals je IP-adres', 'Aanbiedingen op je adres tonen. Hij laadt alleen als je op ‘Open de vergelijker’ klikt. Grondslag: toestemming (a)', 'Daisycon en de aanbieder die je kiest; voor hun verwerking zijn zij zelf verantwoordelijk. De vergelijker draait in een afgeschermd venster en kan niet zien wat je op ToeslagBuddy hebt ingevuld', 'Zie het privacybeleid van Daisycon; in je browser verdwijnt alles als je de pagina sluit']]
      : []),
    ...(config.nieuwsbrief.formAction
      ? [['Nieuwsbrief', 'E-mailadres', 'Je de nieuwsbrief sturen. Grondslag: toestemming (a)', 'Onze nieuwsbriefdienst', 'Tot je je afmeldt']]
      : []),
  ];

  return `
<p class="subtiel">Versie ${VERSIE_JURIDISCH}.</p>
<h2>In het kort</h2>
<ul>
<li><strong>Wat je invult in de rekenhulpen, blijft op je eigen apparaat.</strong> Wij krijgen het niet.</li>
<li><strong>Je hebt geen account nodig.</strong> Ook Mijn Buddy en de controle voor hulpverleners bewaren alles alleen op je eigen apparaat.</li>
<li><strong>Wel verwerken wij berichten</strong> die je ons via het contactformulier of per e-mail stuurt. Die staan in de EU.</li>
${config.pro.supabaseUrl ? '<li><strong>Herinneringen per e-mail krijg je alleen als je je aanmeldt</strong> en dat bevestigt. Je adres staat dan bij onze mailprovider Brevo (EU); afmelden kan in elke mail.</li>' : ''}
<li><strong>Geen trackingcookies van ons.</strong> Op de pagina voor hulpverleners en de beheerpagina draaien geen scripts van andere partijen.</li>
</ul>

<h2>Wie zijn wij?</h2>
<p>${esc(wij(config).naam)} is verantwoordelijk voor de verwerking van persoonsgegevens op deze website, zoals beschreven in deze privacyverklaring.</p>
${gegevensLijst(config)}

<h2>Welke gegevens, waarom en hoe lang?</h2>
${tabel(['Onderdeel', 'Welke gegevens', 'Waarom (doel en grondslag)', 'Wie helpt ons (waar)', 'Hoe lang'], rijen, 'Welke gegevens we verwerken')}

<h2>Opslag op je eigen apparaat</h2>
<p>We gebruiken geen trackingcookies. Sommige onderdelen bewaren wel iets in de opslag van je browser (<code>localStorage</code>). Dat is nodig om die onderdelen te laten werken, dus we vragen er geen toestemming voor. Het blijft op je apparaat.</p>
<ul>
<li><strong>Toeslagbewaker:</strong> je bewaarde checks, alleen als je op ‘Bewaar’ klikt. Wissen kan met ‘Alles wissen’.</li>
<li><strong>ToeslagenRadar:</strong> je antwoorden en wat je hebt afgevinkt, alleen als je op ‘Bewaar op dit apparaat’ klikt. Wissen kan met ‘Wis mijn lijst’. Ga je vanaf de rekenhulp of Helder door naar de Radar, dan nemen we je antwoorden mee tot de Radar opent. Zolang je tabblad open is, vullen andere checks op deze site ze alvast voor je in. Zoek je ergens anders op de site je gemeente op, dan komt die in je overzicht. Dat gebeurt op je eigen apparaat; er gaat niets naar ons.</li>
<li><strong>Mijn Buddy:</strong> wat je aanklikt en wat je hebt afgevinkt. Wissen kan met ‘Wis alles’. Met ‘Bewaar als bestand’ neem je het mee naar een ander apparaat.</li>
<li><strong>BriefBuddy:</strong> de datum, het kenmerk en het bedrag uit je brief, zodat je ze niet opnieuw hoeft in te vullen. Dit verdwijnt als je het tabblad sluit.</li>
<li><strong>Checklist na een overlijden:</strong> welke stappen je hebt afgevinkt.</li>
<li><strong>Groter lezen:</strong> of je de grotere letters hebt aangezet.</li>
<li><strong>Niet meetellen:</strong> dat je niet meegeteld wilt worden, alleen als je dat hieronder kiest.</li>
</ul>

<h2>Niet meetellen</h2>
<p>We tellen alleen aantallen en herkennen niemand. Wil je daar niet in staan? Zet het tellen dan uit op dit apparaat. Je browser onthoudt alleen die keuze. Wis je de gegevens van je browser, dan kies je opnieuw.</p>
<div data-meetellen hidden><p role="status"></p><p><button type="button" class="knop-licht">Tel dit apparaat niet mee</button></p></div>

<h2>Voorlezen en video’s</h2>
<p>De voorleesknop gebruikt alleen een stem die op je eigen apparaat draait en die natuurlijk klinkt. Is die er niet, dan zie je de knop niet. De persoonlijke uitleg bij je uitkomst is tekst, zonder stem. Zo gaat er geen tekst met jouw bedragen naar een spraakdienst. De AI-video’s zijn vooraf gemaakt met HeyGen. Jouw gegevens gaan niet naar HeyGen: je persoonlijke bedragen staan alleen in de ondertiteling op je eigen apparaat.</p>

${metAi() ? `<h2 id="ai">AI in BriefBuddy</h2>
<p>In BriefBuddy kun je een AI-model je verhaal netjes laten opschrijven. Dat gebeurt alleen als je op de knop tikt en daarna ‘Ja, verstuur’ kiest. De brief die je hebt gekregen, gaat nooit naar het AI-model. Het model beslist niets over jou: het herschrijft alleen je eigen woorden, en jij leest het na. Wil je dit niet, dan werkt BriefBuddy ook zonder AI.</p>

` : ''}<h2>Partnerlinks</h2>
<p>Sommige links naar vergelijkingssites zijn partnerlinks. Klik je erop en sluit je iets af, dan krijgen wij misschien een vergoeding. Jij betaalt niets extra. Na het klikken gelden de privacyregels van die website.</p>

<h2>Gegevens buiten de EU</h2>
<p>Onze database staat in de EU (Frankfurt). Supabase is wel een Amerikaans bedrijf. Daarom gelden de standaardcontractbepalingen van de Europese Commissie. ${config.hosting === 'transip' ? '' : 'GitHub (hosting van de website) valt onder het EU-VS Data Privacy Framework. '}We verkopen je gegevens nooit en we gebruiken ze niet voor profilering of automatische besluiten.</p>

<h2>Cliëntgegevens van hulpverleners</h2>
<p>Controleer je als bewindvoerder, budgetcoach of schuldhulpverlener een cliëntenlijst op de <a href="/hulpverleners/">pagina voor hulpverleners</a>? Dan blijf jij verantwoordelijk voor de gegevens van je cliënten. De controle draait in je eigen browser en er wordt niets naar ons verstuurd. Kolommen met een naam, BSN, geboortedatum, adres, IBAN, e-mailadres of telefoonnummer laten we automatisch weg. Omdat cliëntgegevens niet bij ons komen, zijn wij hiervoor geen verwerker.</p>
<p>De <a href="/crm/">demo van het CRM</a> heeft verzonnen cliënten. Wat je daar invult, blijft in je browser en is weg als je de pagina vernieuwt. Vul er geen gegevens van echte cliënten in.</p>
<p>In het <a href="/crm/kantoor/">CRM van je eigen kantoor</a> bewaar je wel gegevens van cliënten. Daarvoor zijn wij verwerker en jouw kantoor blijft verantwoordelijk. De gegevens worden in je browser versleuteld met een wachtwoord dat wij niet kennen, dus wij kunnen ze niet lezen. Wat we afspreken, staat in de <a href="/hulpverleners/overeenkomst/">verwerkersovereenkomst</a>. Dertig dagen na het einde wissen we alles. Ben je cliënt van zo’n kantoor? Vraag je kantoor dan wat het over jou bewaart.</p>

<h2>Jouw rechten</h2>
<p>Je mag ons vragen:</p>
<ul>
<li>welke gegevens we van je hebben (inzage), en een kopie daarvan;</li>
<li>je gegevens te verbeteren of aan te vullen;</li>
<li>je gegevens te wissen;</li>
<li>minder te doen met je gegevens (beperking);</li>
<li>je gegevens in een bestand te krijgen, zodat je ze ergens anders kunt gebruiken (overdraagbaarheid).</li>
</ul>
<p>Gebruiken we je gegevens op basis van gerechtvaardigd belang? Dan mag je daartegen bezwaar maken. Heb je toestemming gegeven? Dan mag je die altijd intrekken.</p>
<p>Wil je een van deze rechten gebruiken? Mail ons: ${mail(PRIVACY_MAIL)}. We reageren binnen een maand. Soms vragen we je om te laten zien dat het om jouw gegevens gaat.</p>
<p><strong>Klacht?</strong> Laat het ons eerst weten, dan zoeken we samen een oplossing. Je mag ook altijd een klacht indienen bij de <a href="https://autoriteitpersoonsgegevens.nl" rel="noopener">Autoriteit Persoonsgegevens</a>.</p>

<h2>Beveiliging en datalekken</h2>
<p>We beveiligen gegevens met passende maatregelen, zoals versleutelde verbindingen, strenge toegangsregels in de database en tweestapsverificatie voor beheerders. Gaat er toch iets mis? Dan melden we een datalek binnen 72 uur bij de Autoriteit Persoonsgegevens als dat nodig is, en we informeren jou als het risico voor jou groot is.</p>

<h2>Wijzigingen</h2>
<p>Verandert er iets in hoe we met gegevens omgaan, dan passen we deze verklaring aan. Bovenaan staat de datum van de laatste versie.</p>`;
}

// ───────────────────────────── NIEUWE PAGINA'S ─────────────────────────────
export const juridischePaginas = [
  {
    slug: '/colofon/',
    kort: 'Colofon',
    title: 'Colofon en verantwoording',
    description: 'Bedrijfsgegevens van ToeslagBuddy, hoe we rekenen, hoe we AI gebruiken en hoe je een beveiligingsprobleem meldt.',
    h1: 'Colofon en verantwoording',
    intro: 'Wie ToeslagBuddy maakt, hoe we rekenen en hoe we met AI, advertenties en beveiliging omgaan.',
    body: ({ config }) => `
<h2>Bedrijfsgegevens</h2>
${gegevensLijst(config)}
<h2>Onafhankelijk</h2>
<p>ToeslagBuddy hoort <strong>niet</strong> bij de overheid, de Belastingdienst, Dienst Toeslagen, de SVB of een gemeente. We gebruiken bewust geen huisstijl die op de overheid lijkt.</p>
<h2>Hoe we rekenen</h2>
<p>De berekeningen zijn gebaseerd op de officiële rekenregels en bedragen voor ${JAAR}${NIEUWSTE_JAAR > JAAR ? ` en ${NIEUWSTE_JAAR}` : ''}. Bij elk bedrag bewaren we de bron en de datum van controle; zie <a href="/bronnen/">bronnen en rekenregels</a>. Automatische tests vergelijken onze uitkomsten met officiële voorbeelden. Een monitor kijkt elke dag of bronnen veranderen. De kinderopvangtoeslag is een benadering van de officiële tabel. Zie je een fout? <a href="/contact/">Laat het ons weten</a>.</p>
<h2>Hoe we AI gebruiken</h2>
<ul>
<li>De persona’s die je uitkomst uitleggen, zijn <strong>fictief</strong>. De getekende persona wordt op je eigen apparaat gemaakt.</li>
<li>Realistische video’s zijn gemaakt met AI (HeyGen). Ze hebben altijd een zichtbaar label ‘AI-gegenereerde video · fictief persoon’.</li>
<li>De stem in de uitlegvideo’s is een <strong>computerstem</strong>, geen echt persoon. We maken hem met het open spraakmodel ${stemModellen()}. De teksten schrijven en controleren we zelf.</li>
${metFotoLezer() ? '<li>BriefBuddy leest een foto van je brief met het open programma <a href="https://github.com/naptha/tesseract.js" rel="noopener nofollow">Tesseract</a> (licentie Apache 2.0) en een pdf met <a href="https://github.com/mozilla/pdf.js" rel="noopener nofollow">Pdf.js</a> (licentie Apache 2.0). Die draaien op je eigen apparaat.</li>\n' : ''}<li>De foto’s van mensen zijn gemaakt met een open AI-model. Deze mensen bestaan niet.</li>
<li>Bij het schrijven van teksten en code gebruiken we AI-hulpmiddelen. Rekenregels en bedragen controleren we zelf, met tests.</li>
${metAi() ? '<li>BriefBuddy kan je eigen verhaal netjes laten opschrijven door een AI-model (een open model van Google of Mistral, bij Cloudflare). Alleen als je daarvoor kiest. We controleren of het model niets verzint, en jij leest het na. De regels en termijnen in de brief komen niet van AI.</li>\n' : ''}<li>Helder, onze vraagbaak, is geen AI-model. Hij zoekt het antwoord op in onze eigen gecontroleerde teksten en rekent met onze rekenhulpen.</li>
</ul>
<h2 id="beelden">Beelden in de video’s</h2>
<p>In de uitlegvideo’s gebruiken we gratis beelden van Pixabay en Pexels. Met dank aan de makers: ${videoMakers().map((m) => `<a href="${m.url}" rel="noopener nofollow">${m.naam}</a> (${m.platform})`).join(', ')}.</p>
<h2 id="plaatjes">Plaatjes met bedragen</h2>
<p>De plaatjes met bedragen en data maken we zelf, uit dezelfde rekenregels als onze rekenhulpen. Je mag ze gratis gebruiken op je eigen site, in een nieuwsbrief of in een les. Laat de link naar ToeslagBuddy dan staan. Een plaatje aanpassen of verkopen mag niet.</p>
<h2>Advertenties en partnerlinks</h2>
<p>De site wordt betaald met partnerlinks en advertenties. Die zijn altijd herkenbaar als ‘Partnerlink’ of advertentie en hebben geen invloed op de berekening. Op de pagina voor hulpverleners staan nooit advertenties.</p>
<h2>Techniek</h2>
<p>ToeslagBuddy is een statische website zonder eigen server. De lettertypes (Fraunces en Figtree, Open Font License) staan op onze eigen server, dus je browser haalt niets op bij andere partijen. Lees ook onze <a href="/privacy/">privacyverklaring</a> en de <a href="/toegankelijkheid/">toegankelijkheidsverklaring</a>.</p>
<h2>Beveiligingsprobleem gevonden?</h2>
<p>Meld het aan ${mail(SECURITY_MAIL)}. Beschrijf wat je vond en hoe we het kunnen nazien, en maak het niet openbaar voordat we het hebben opgelost. Onze gegevens staan ook in <a href="/.well-known/security.txt">security.txt</a>.</p>`,
  },
  {
    slug: '/toegankelijkheid/',
    kort: 'Toegankelijkheid',
    title: 'Toegankelijkheidsverklaring',
    description: 'Hoe toegankelijk is ToeslagBuddy? Ons doel is WCAG 2.1 niveau AA. Lees wat we doen, wat nog niet goed gaat en hoe je een probleem meldt.',
    h1: 'Verklaring over toegankelijkheid',
    intro: 'Iedereen moet ToeslagBuddy kunnen gebruiken, ook met een beperking, een oude telefoon of weinig leeservaring.',
    body: () => `
<p class="subtiel">Versie ${VERSIE_JURIDISCH}.</p>
<h2>Ons doel</h2>
<p>We willen voldoen aan de richtlijnen <strong>WCAG 2.1 op niveau AA</strong> (EN 301 549). Op dit moment voldoet ToeslagBuddy <strong>gedeeltelijk</strong>: we hebben nog geen volledige handmatige toets laten doen. Hieronder staat eerlijk wat we wel en niet weten.</p>
<h2>Hoe we testen</h2>
<ul>
<li>Vóór elke publicatie testen we automatisch <strong>alle pagina’s</strong> met axe-core op de regels van WCAG 2.1 niveau A en AA. Bij een ernstig probleem gaat de site niet live.</li>
<li>We testen elke pagina op een smal scherm (360 pixels), zonder horizontaal scrollen.</li>
<li>We testen met ‘minder beweging’ aan, en zonder JavaScript.</li>
<li>Een handmatige toets met alleen het toetsenbord en met een schermlezer staat gepland. Die resultaten zetten we hier.</li>
</ul>
<h2>Wat we doen</h2>
<ul>
<li>Teksten in eenvoudige taal (taalniveau B1).</li>
<li>Rekenhulpen in kleine stappen, met een melding in gewone taal als iets niet klopt.</li>
<li>Een voorleesknop, als je apparaat een eigen stem heeft die natuurlijk klinkt.</li>
<li>Bij elke uitleg door een persona: ondertitels en de hele tekst om te lezen.</li>
<li>Goed contrast, ook in de donkere modus, en minder beweging als je dat in je apparaat hebt ingesteld.</li>
</ul>
<h2>Wat nog niet goed gaat</h2>
<ul>
<li>De voorleesknop werkt alleen als er op je apparaat zelf een stem staat die natuurlijk klinkt. Stemmen via internet gebruiken we niet, voor je privacy. Op een iPhone of iPad kun je gratis een betere stem ophalen: Instellingen, Toegankelijkheid, Gesproken materiaal, Stemmen, Nederlands.</li>
<li>Brede tabellen moet je op een klein scherm opzij schuiven.</li>
<li>De AI-video’s hebben ondertitels, maar geen gebarentaal.</li>
<li>Zonder JavaScript werken de rekenhulpen niet. De uitleg kun je wel lezen.</li>
</ul>
<h2>Probleem gevonden?</h2>
<p>Kun je iets niet gebruiken of lezen? Laat het ons weten via ${mail('info@toeslagbuddy.nl')} of het <a href="/contact/">contactformulier</a>. Vertel op welke pagina het was en wat er misging. We reageren binnen vijf werkdagen en laten weten wanneer het is opgelost.</p>
<h2>Wet</h2>
<p>Kleine bedrijven zijn (nog) niet verplicht om aan de Europese toegankelijkheidswet te voldoen. Wij doen het toch, omdat onze bezoekers het nodig hebben.</p>`,
  },
];

export { privacyBody };
