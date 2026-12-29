// BriefBuddy: leest de tekst van een brief (geplakt of met de camera van de
// telefoon gekopieerd) en zegt van wie hij is, wat voor brief het is, welke
// bedragen en datums erin staan, vóór welke datum je iets moet doen en wat.
// Alles gebeurt op het apparaat: er gaat geen tekst naar een server of naar
// een AI-model. Vaste, gecontroleerde teksten; bij twijfel zeggen we dat.
import { BRIEVEN as TOESLAGBRIEVEN } from './terugbetalen.js';
import { plusDagen, BEZWAAR_DAGEN } from './terugbetalen.js';
import { dagenTot } from './buddy.js';
import { antwoordenBij } from './briefbuddy.js';

const RO = 'https://www.rijksoverheid.nl';
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl';

const BEZWAAR_OVERHEID = 'Ben je het niet eens met dit besluit? Maak dan binnen 6 weken na de datum op de brief bezwaar. Hoe dat moet, staat meestal onderaan of op de achterkant van de brief.';
const NIET_BETALEN = 'Kun je niet (in één keer) betalen? Neem dan vóór de uiterste datum contact op met de afzender en vraag om een betalingsregeling. Wachten maakt het duurder.';

// Afzenders: herkend aan woorden die in hun brieven staan
export const AFZENDERS = [
  { id: 'toeslagen', naam: 'Dienst Toeslagen', overheid: true, woorden: [/dienst toeslagen|belastingdienst\s*\/\s*toeslagen|toeslagen\.nl/, /\b(zorg|huur)toeslag/, /kindgebonden budget/, /kinderopvangtoeslag/, /toeslagjaar/] },
  { id: 'belastingdienst', naam: 'de Belastingdienst', overheid: true, woorden: [/belastingdienst/, /inkomstenbelasting/, /aanslagnummer/, /aangifte/] },
  { id: 'cak', naam: 'het CAK', overheid: true, woorden: [/\bhet cak\b|\bcak\b/, /centraal administratie kantoor/, /bestuursrechtelijke premie/] },
  { id: 'cjib', naam: 'het CJIB', overheid: true, woorden: [/\bcjib\b/, /centraal justitieel incassobureau/, /\bwahv\b/, /verkeersboete/, /zekerheidstelling/] },
  { id: 'svb', naam: 'de SVB', overheid: true, woorden: [/\bsvb\b/, /sociale verzekeringsbank/, /kinderbijslag/, /\baow\b/] },
  { id: 'duo', naam: 'DUO', overheid: true, woorden: [/\bduo\b/, /dienst uitvoering onderwijs/, /studiefinanciering/, /studieschuld/, /draagkracht/] },
  { id: 'uwv', naam: 'UWV', overheid: true, woorden: [/\buwv\b/, /\bww-uitkering|\bww\b/, /\bwia\b/, /wajong/, /ziektewet/] },
  { id: 'gemeente', naam: 'je gemeente of waterschap', overheid: true, woorden: [/gemeente/, /aanslagbiljet/, /\bozb\b|onroerende(-| )zaakbelasting/, /afvalstoffenheffing/, /rioolheffing/, /waterschap/, /\bwoz\b/, /belastingsamenwerking|\bbsgw\b|\bsvhw\b|\bbghu\b/] },
  { id: 'zorgverzekeraar', naam: 'je zorgverzekeraar', overheid: false, woorden: [/zorgverzeker/, /basisverzekering/, /aanvullende verzekering/, /eigen risico/, /polis/, /zilveren kruis|\bvgz\b|menzis|\bdsw\b|\bcz\b|ohra|zekur|\bonvz\b|a\.s\.r\. zorg|\bfbto\b|\bunive\b|interpolis|anderzorg|zorg en zekerheid|ditzo/] },
  { id: 'warmte', naam: 'je warmtebedrijf', overheid: false, woorden: [/stadsverwarming|stadswarmte|warmtenet|blokverwarming/, /warmtebedrijf|warmteleverancier|levering van warmte/, /\bgj\b|gigajoule/, /afleverset/, /vattenfall warmte|eneco warmte|ennatuurlijk|\bhvc\b|warmterekening|warmtetarie/] },
  { id: 'energie', naam: 'je energieleverancier', overheid: false, woorden: [/\b(eneco|vattenfall|essent|greenchoice|budget energie|energiedirect|vandebron|engie|oxxio|innova energie|pure energie|frank energie|tibber|anwb energie|delta energie|coolblue energie|unitedconsumers)\b(?!.{0,3}warmte)/, /energie(rekening|nota|contract|levering)|(uw|je) energie\b/, /energieleverancier/, /jaarafrekening|eindafrekening/, /\bkwh\b/, /termijnbedrag|voorschotbedrag/, /stroom|elektriciteit/, /\bgas\b|\bm3\b/, /netbeheerder/] },
  { id: 'incasso', naam: 'een incassobureau of deurwaarder', overheid: false, alleenAls: (t) => echteIncasso(t), woorden: [/incassobureau|incassokosten/, /gerechtsdeurwaarder|deurwaarder/, /ambtsedict|exploot/, /dagvaarding|gedagvaard/, /beslag/, /buitengerechtelijke kosten/] },
  { id: 'pensioen', naam: 'je pensioenfonds', overheid: false, woorden: [/pensioenfonds|pensioenuitvoerder/, /uniform pensioenoverzicht|\bupo\b/, /opgebouwd pensioen/] },
  // Zwakkere woorden dan bij een deurwaarder of gemeente: die winnen bij gelijke stand
  { id: 'verhuurder', naam: 'je verhuurder', overheid: false, woorden: [/verhuurder|woningcorporatie|woningstichting|woonstichting|woningbouwvereniging/, /huurverhoging/, /huurachterstand|achterstand in (de|uw) huur|huur .{0,30}(niet|nog niet) (betaald|ontvangen)/, /huurovereenkomst|huurcontract|huurprijs|kale huur|servicekosten/, /huurcommissie/] },
];

// Soorten brieven. 'woorden': minstens één moet voorkomen. 'termijn':
// 'bezwaar' (6 weken na de datum van de brief), 'betalen' (de datum in de brief)
// of null. Toeslagbrieven komen uit terugbetalen.js (dezelfde teksten als op
// /brief-van-toeslagen/).
// Een incassobureau dreigt vaak met een deurwaarder. Dan is de brief zelf nog niet van een deurwaarder.
// Ook een verhuurder of winkel doet dat ('dan schakelen wij een deurwaarder in'). Zulke zinsdelen halen we eerst weg.
const DW = '(?:een |de |onze |uw )?(?:gerechts)?deurwaarders?';
const DREIGING = new RegExp(`\\b(?:aan|door|naar|via|bij|schakelen|schakelt|komt)(?: wij| we)? ${DW}\\b(?! te )|${DW} (?:in te schakelen|inschakelen|inzetten)|(?:volgt|ontvangt u|krijgt u|ontvang je|krijg je|sturen wij u) (?:er )?een dagvaarding|beslag te voorkomen`, 'g');
const zonderDreiging = (t) => t.replace(DREIGING, ' ');
const echteDeurwaarder = (t) => /deurwaarder|exploot|ambtsedict|dagvaarding|gedagvaard|vonnis|kantonrechter op|zitting op/.test(zonderDreiging(t));
// Een bedrijf dat zelf waarschuwt voor incassokosten, is nog geen incassobureau
const echteIncasso = (t) => /incassobureau|deurwaarder|exploot|ambtsedict|dagvaarding|gedagvaard|beslag|buitengerechtelijke kosten|(^|[^a-z])incasso([^a-z]|$)/.test(zonderDreiging(t).replace(/automatische incasso/g, ' '));

export const SOORTEN = [
  // ── Belastingdienst ──
  { id: 'ib-voorlopig', afzender: 'belastingdienst', naam: 'Voorlopige aanslag inkomstenbelasting', woorden: [/voorlopige aanslag/],
    betekenis: 'De Belastingdienst schat vooraf hoeveel belasting je over dit jaar betaalt of terugkrijgt. Je betaalt of krijgt dat meestal in maandelijkse termijnen.',
    doen: ['Controleer of het inkomen in de brief klopt met wat je nu verdient.', 'Klopt het niet? Pas de voorlopige aanslag aan in Mijn Belastingdienst. Dan hoef je later minder bij te betalen of terug te betalen.', 'Moet je betalen? Betaal de termijnen op tijd, of laat ze automatisch afschrijven.'],
    termijn: 'betalen', links: [[`${BD}/voorlopige-aanslag/voorlopige-aanslag`, 'Belastingdienst: voorlopige aanslag']] },
  { id: 'ib-aanslag', afzender: 'belastingdienst', naam: 'Aanslag inkomstenbelasting', woorden: [/aanslag inkomstenbelasting/, /\baanslag\b/, /aanslagnummer/], uitsluiten: /voorlopige aanslag/,
    betekenis: 'Dit is de (definitieve) berekening van je inkomstenbelasting over een jaar. Staat er een bedrag te betalen, dan moet dat vóór de datum op de aanslag binnen zijn. Krijg je geld terug, dan maakt de Belastingdienst het over.',
    doen: ['Vergelijk de aanslag met je aangifte. Zijn er bedragen aangepast?', 'Moet je betalen? Betaal vóór de uiterste datum op de aanslag. Lukt dat niet, vraag dan een betalingsregeling aan bij de Belastingdienst.', BEZWAAR_OVERHEID],
    termijn: 'bezwaar', betaaltermijn: true, links: [[`${BD}/bezwaar-en-beroep/bezwaar-en-beroep`, 'Belastingdienst: bezwaar maken'], [`${RO}/themas/belastingen-uitkeringen-en-toeslagen/belasting-betalen`, 'Rijksoverheid: belasting betalen']] },
  { id: 'ib-aangifte', afzender: 'belastingdienst', naam: 'Uitnodiging om aangifte te doen', woorden: [/uitnodiging.{0,40}aangifte|aangifte.{0,40}doen/],
    betekenis: 'De Belastingdienst vraagt je om aangifte inkomstenbelasting te doen over het afgelopen jaar.',
    doen: ['Doe aangifte vóór de datum in de brief (meestal 1 mei). Dat kan met je DigiD; veel gegevens zijn al ingevuld.', 'Lukt het niet op tijd? Vraag vóór die datum uitstel aan.', 'Laag inkomen? Gratis hulp bij je aangifte krijg je vaak bij de bibliotheek (Informatiepunt Digitale Overheid) of een vrijwilliger van je gemeente.'],
    termijn: 'betalen', termijnLabel: 'Aangifte doen vóór', links: [[`${RO}/themas/werk/inkomstenbelasting`, 'Rijksoverheid: inkomstenbelasting']] },
  // ── CAK ──
  { id: 'cak-wanbetaler', afzender: 'cak', naam: 'Bestuursrechtelijke premie (wanbetalersregeling)', woorden: [/bestuursrechtelijke premie|wanbetal/],
    betekenis: 'Je zorgverzekeraar heeft je bij het CAK aangemeld omdat er 6 maanden of meer premie niet is betaald. Je betaalt nu een hogere premie aan het CAK, vaak ingehouden op je loon of uitkering.',
    doen: ['Los de schuld bij je zorgverzekeraar af of maak er een betalingsregeling voor. Daarna kun je uit de regeling.', 'Vraag gratis hulp bij schulden bij je gemeente (schuldhulpverlening).', 'Klopt de achterstand niet? Neem contact op met je zorgverzekeraar. Tegen je aanmelding kun je bij het CAK geen bezwaar maken.'],
    termijn: null, termijnTekst: 'Er is geen vaste datum. Hoe eerder je een betalingsregeling hebt met je zorgverzekeraar, hoe eerder je weer de gewone premie betaalt.', spoed: true, links: [['/achterstand-zorgverzekering/', 'Zo kom je weer bij het CAK weg'], ['https://www.hetcak.nl/betalingsachterstand-zorgpremie/afmelden/', 'CAK: afgemeld worden'], [`${RO}/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken`, 'Rijksoverheid: schulden aanpakken']] },
  { id: 'cak-eigen-bijdrage', afzender: 'cak', naam: 'Eigen bijdrage Wmo of Wlz', woorden: [/eigen bijdrage/, /\bwmo\b|\bwlz\b|zorg in natura|huishoudelijke hulp|verpleeghuis/],
    betekenis: 'Het CAK laat weten hoeveel je zelf betaalt voor zorg of ondersteuning. Voor hulp via de Wmo is dat meestal een vast bedrag per maand, wat je ook verdient. Voor zorg via de Wlz telt je inkomen en vermogen van twee jaar terug.',
    doen: ['Controleer of de zorg en het inkomen in de brief kloppen.', 'Krijg je zorg via de Wlz en is je inkomen nu veel lager dan twee jaar geleden? Vraag het CAK om je eigen bijdrage aan te passen.', BEZWAAR_OVERHEID],
    termijn: 'bezwaar', links: [['/familie/rekenhulp/wmo/', 'Reken je eigen bijdrage na'], ['https://www.hetcak.nl/', 'Het CAK']] },
  // ── CJIB ──
  { id: 'cjib-aanmaning', afzender: 'cjib', naam: 'Aanmaning van het CJIB', woorden: [/aanmaning/, /verhoging/],
    betekenis: 'Je hebt een boete niet op tijd betaald. Bij een verkeersboete komt er bij de eerste aanmaning 50% bij. Bij de tweede aanmaning wordt dat bedrag nog eens verdubbeld. Een boete van 100 euro wordt zo 300 euro.',
    doen: ['Betaal vóór de datum in de brief, dan komt er niets meer bij.', 'Kun je niet in één keer betalen? Kijk bij het CJIB of je in termijnen mag betalen.'],
    termijn: 'betalen', spoed: true, links: [['https://www.cjib.nl/', 'CJIB'], [`${RO}/service/contact/contactgids/c/centraal-justitieel-incasso-bureau-cjib`, 'Contact met het CJIB']] },
  { id: 'cjib-boete', afzender: 'cjib', naam: 'Boete van het CJIB', woorden: [/boete|beschikking|sanctie/], uitsluiten: /aanmaning|strafbeschikking/,
    betekenis: 'Je hebt een boete gekregen, bijvoorbeeld voor een verkeersovertreding. Het CJIB int die boete.',
    doen: ['Controleer kenteken, datum en plaats. Klopt het niet, of ben je het er niet mee eens? Stel binnen 6 weken na de datum van de beschikking beroep in bij de officier van justitie. Dat staat op de brief.', 'Betaal anders vóór de datum in de brief. Te laat betalen maakt de boete hoger.'],
    termijn: 'bezwaar', termijnLabel: 'Beroep instellen uiterlijk', betaaltermijn: true, links: [['https://www.cjib.nl/', 'CJIB']] },
  // Een strafbeschikking is geen verkeersboete: verzet bij het OM, 14 dagen (artikel 257e Wetboek van Strafvordering)
  { id: 'cjib-strafbeschikking', afzender: 'cjib', naam: 'Strafbeschikking', woorden: [/strafbeschikking/], uitsluiten: /aanmaning/,
    betekenis: 'Het Openbaar Ministerie geeft je een straf zonder dat je eerst naar de rechter gaat. Vaak is dat een boete. Betaal je, dan ga je akkoord met de straf.',
    doen: ['Ben je het er niet mee eens? Betaal dan nog niet, maar ga in verzet bij het Openbaar Ministerie. Dat kan meestal maar 14 dagen. Hoe het moet, staat op de brief.', 'Bel eerst Het Juridisch Loket voor gratis advies. Een strafbeschikking kan gevolgen hebben voor je strafblad.', 'Ben je het er wel mee eens? Betaal vóór de datum in de brief. Lukt dat niet in één keer, vraag het CJIB dan of je in termijnen mag betalen.'],
    termijn: null, vasteTermijn: { label: 'Verzet instellen uiterlijk', dagen: 14 }, termijnTekst: 'Verzet instellen kan meestal maar tot 14 dagen nadat je de strafbeschikking kreeg. Wacht dus niet.', spoed: true, links: [['https://www.om.nl/onderwerpen/s/strafbeschikking/verzet', 'Openbaar Ministerie: niet eens met de strafbeschikking'], ['https://www.juridischloket.nl/', 'Het Juridisch Loket']] },
  // ── SVB, DUO, UWV ──
  { id: 'svb-kinderbijslag', afzender: 'svb', naam: 'Brief over kinderbijslag', woorden: [/kinderbijslag/],
    betekenis: 'De SVB schrijft over je kinderbijslag: bijvoorbeeld het bedrag per kwartaal, een wijziging of een vraag om gegevens.',
    doen: ['Controleer of de kinderen en bedragen kloppen.', 'Vraagt de SVB om gegevens? Stuur die vóór de datum in de brief op, anders kan de kinderbijslag stoppen.', 'Krijg je ook kindgebonden budget? Dat vraag je aan bij Dienst Toeslagen, niet bij de SVB.'],
    termijn: 'bezwaar', links: [['/kinderbijslag-berekenen/', 'Kinderbijslag nakijken'], ['/kindgebonden-budget-berekenen/', 'Kindgebonden budget berekenen']] },
  { id: 'svb-aow', afzender: 'svb', naam: 'Brief over je AOW', woorden: [/\baow\b/],
    betekenis: 'De SVB schrijft over je AOW: bijvoorbeeld de ingangsdatum, het bedrag of een wijziging.',
    doen: ['Controleer of de bedragen en je leefsituatie (alleen of samen) kloppen.', 'Met AOW heb je vaak recht op zorgtoeslag en soms huurtoeslag. Check het even.', BEZWAAR_OVERHEID],
    termijn: 'bezwaar', links: [['/toeslagen-aow/', 'Toeslagen met AOW']] },
  { id: 'duo-aflossen', afzender: 'duo', naam: 'Brief over je studieschuld', woorden: [/aflos|terugbetal|maandbedrag|studieschuld/],
    betekenis: 'DUO schrijft over het terugbetalen van je studieschuld: hoeveel je per maand betaalt en vanaf wanneer.',
    doen: ['Controleer het maandbedrag.', 'Is je inkomen laag? Vraag bij DUO een draagkrachtmeting aan. Dan betaal je minder of soms niets per maand.', 'Kun je even niet betalen? Je mag in totaal een aantal jaren aflosvrije periode kiezen.'],
    termijn: 'bezwaar', links: [['https://duo.nl/', 'DUO']] },
  { id: 'uwv-besluit', afzender: 'uwv', naam: 'Besluit van UWV', woorden: [/besluit|beschikking|uitkering/],
    betekenis: 'UWV laat weten wat er besloten is over je uitkering: bijvoorbeeld of je die krijgt, hoe hoog die is of dat die stopt.',
    doen: ['Controleer de datum, het bedrag en de reden.', BEZWAAR_OVERHEID, 'Stopt je Ziektewet-uitkering omdat je weer kunt werken? Dan heb je vaak maar 2 weken voor bezwaar. Kijk op de brief.', 'Je uitkering verandert? Geef dat ook door aan Dienst Toeslagen, want je toeslagen kunnen veranderen.'],
    termijn: 'bezwaar', korter: { als: /ziektewet.*(hersteld|arbeidsgeschikt|weer (kunt|kan|aan het) werk|geschikt voor)|(hersteld|arbeidsgeschikt|weer (kunt|kan) werken).*ziektewet/, dagen: 14 }, links: [['https://www.uwv.nl/', 'UWV'], ['/#check', 'Check je toeslagen opnieuw']] },
  // ── Gemeente en waterschap ──
  { id: 'gemeente-aanslag', afzender: 'gemeente', naam: 'Aanslag gemeentelijke belastingen of waterschapsbelasting', woorden: [/aanslag|aanslagbiljet|ozb|afvalstoffenheffing|rioolheffing|waterschapsbelasting|zuiveringsheffing|\bwoz\b/], uitsluiten: /parkeerbelasting|naheffingsaanslag parkeren/,
    betekenis: 'Je gemeente of waterschap vraagt belasting voor bijvoorbeeld afval, riool of je woning (OZB). Op de brief staat ook de WOZ-waarde van je huis.',
    doen: ['Betaal vóór de datum op de brief, of kies betalen in termijnen met automatische incasso.', 'Laag inkomen en weinig spaargeld? Vraag kwijtschelding aan: dan hoef je alles of een deel niet te betalen. Kijk op de brief of op de site van je gemeente tot wanneer dat kan.', 'Klopt de WOZ-waarde niet? ' + BEZWAAR_OVERHEID],
    termijn: 'bezwaar', betaaltermijn: true, links: [['/bezwaar-woz-waarde/', 'WOZ-waarde te hoog?'], ['/regelingen-laag-inkomen/', 'Regelingen bij een laag inkomen'], [`${RO}/themas/overheid-en-democratie/financien-gemeenten-en-provincies/belastinginkomsten-en-specifieke-uitkeringen-gemeenten-en-provincies/gemeentelijke-belastingen`, 'Rijksoverheid: gemeentelijke belastingen']] },
  { id: 'gemeente-parkeren', afzender: 'gemeente', naam: 'Naheffingsaanslag parkeerbelasting', woorden: [/parkeerbelasting|naheffingsaanslag parkeren/],
    betekenis: 'Volgens je gemeente heb je geen of te weinig parkeergeld betaald. Je betaalt het parkeergeld alsnog, met extra kosten.',
    doen: ['Controleer kenteken, plaats en tijd. Had je wel betaald? Zoek dan je bewijs, bijvoorbeeld in je parkeerapp.', BEZWAAR_OVERHEID, 'Betaal vóór de datum op de brief, of vraag bij je bezwaar ook om uitstel van betaling.'],
    termijn: 'bezwaar', betaaltermijn: true, links: [[`${RO}/themas/overheid-en-democratie/bezwaar-en-beroep/vraag-en-antwoord/gemeenten/kan-ik-bezwaar-maken-tegen-de-gemeentelijke-belastingaanslag`, 'Rijksoverheid: bezwaar tegen gemeentelijke belastingen']] },
  { id: 'gemeente-besluit', afzender: 'gemeente', naam: 'Besluit van je gemeente over bijstand of een andere regeling', woorden: [/bijstand|participatiewet|inkomenstoeslag|studietoeslag|inkomstenverklaring/],
    betekenis: 'Je gemeente laat weten wat er besloten is over je bijstand of een andere regeling. Bijvoorbeeld of je die krijgt, hoe hoog die is of dat die stopt.',
    doen: ['Controleer de datum, het bedrag en de reden.', BEZWAAR_OVERHEID, 'Heb je nu te weinig geld om van te leven? Bel je gemeente vandaag en vraag om hulp.', 'Hulp nodig bij je bezwaar? Dat is gratis bij sociaal raadslieden in je gemeente of bij Het Juridisch Loket.'],
    termijn: 'bezwaar', links: [[`${RO}/themas/overheid-en-democratie/bezwaar-en-beroep/vraag-en-antwoord/bezwaar-en-beroep/bezwaar-tegen-beslissing-overheid`, 'Rijksoverheid: bezwaar maken'], ['/regelingen-gemeente/', 'Regelingen van jouw gemeente']] },
  // ── Zorgverzekeraar ──
  { id: 'zorg-achterstand', afzender: 'zorgverzekeraar', naam: 'Betalingsachterstand zorgverzekering', woorden: [/achterstand|aanmaning|herinnering|niet (op tijd )?betaald|openstaand/],
    betekenis: 'Je hebt premie of een rekening van je zorgverzekeraar niet betaald. Bij 2 maanden achterstand moet je verzekeraar je een betalingsregeling aanbieden. Bij 6 maanden achterstand meldt hij je aan bij het CAK, en dan betaal je een hogere premie.',
    doen: ['Betaal de achterstand, of neem nu contact op voor een betalingsregeling. Hoe eerder, hoe beter.', 'Vraag gratis hulp bij je gemeente als je meer schulden hebt.', 'Heb je laag inkomen? Check of je zorgtoeslag krijgt.'],
    termijn: 'betalen', spoed: true, links: [['/achterstand-zorgverzekering/', 'Zo voorkom je de hogere premie'], ['/zorgtoeslag-berekenen/', 'Zorgtoeslag berekenen'], [`${RO}/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken`, 'Rijksoverheid: schulden aanpakken']] },
  { id: 'zorg-eigen-risico', afzender: 'zorgverzekeraar', naam: 'Rekening eigen risico', woorden: [/eigen risico.{0,80}(rekening|nota|factuur|afgerekend|verrekend|betalen)|(rekening|nota|factuur|declaratie).{0,80}eigen risico/],
    betekenis: 'Je zorgverzekeraar rekent het eigen risico met je af: het deel van de zorgkosten dat je zelf betaalt. Huisarts en zorg voor kinderen tot 18 vallen er niet onder.',
    doen: ['Controleer welke zorg er op de rekening staat.', 'Kun je het niet in één keer betalen? Vraag of je het mag spreiden; de meeste verzekeraars bieden dat aan.', 'Kijk of een ander eigen risico of een andere polis voor jou goedkoper is.'],
    termijn: 'betalen', links: [['/eigen-risico-berekenen/', 'Bereken je eigen risico'], ['/zorgverzekering-overstappen/', 'Zorgverzekering vergelijken']] },
  { id: 'zorg-polis', afzender: 'zorgverzekeraar', naam: 'Nieuwe polis of premie zorgverzekering', woorden: [/nieuwe polis|polisblad|polis (voor )?20\d\d|premie (wordt|voor|in) 20\d\d|uw (nieuwe )?premie|jaarlijkse wijziging|volgend jaar|overstappen/],
    betekenis: 'Je zorgverzekeraar laat weten wat je verzekering en premie volgend jaar worden. Je mag elk jaar overstappen.',
    doen: ['Vergelijk de nieuwe premie en de vergoedingen met andere verzekeraars.', 'Overstappen? Sluit uiterlijk 31 december een nieuwe verzekering af; je nieuwe verzekeraar zegt je oude meestal voor je op.', 'Check meteen je zorgtoeslag voor volgend jaar.'],
    termijn: null, termijnTekst: 'Overstappen kan tot en met 31 december.', links: [['/zorgverzekering-overstappen/', 'Zorgverzekering vergelijken'], ['/zorgtoeslag-berekenen/', 'Zorgtoeslag berekenen']] },
  // ── Energie en warmte ── (rechten volgens de ACM, gecontroleerd 24 december 2026)
  ...['energie', 'warmte'].map((id) => ({ id: `${id}-achterstand`, afzender: id, naam: id === 'warmte' ? 'Herinnering of afsluiting stadsverwarming' : 'Herinnering of afsluiting energie', woorden: [/herinnering|aanmaning|afsluit|achterstand|niet (op tijd )?(betaald|ontvangen)|openstaand|laatste kans/],
    betekenis: `Je hebt een rekening van je ${id === 'warmte' ? 'warmtebedrijf' : 'energieleverancier'} niet of niet helemaal betaald. Voordat het bedrijf je mag afsluiten, moet je drie keer schriftelijk een herinnering krijgen, met steeds twee weken ertussen.`,
    doen: ['Vraag meteen schriftelijk om een betalingsregeling. Zolang je daarover in overleg bent, mag je niet worden afgesloten.', 'Heb je meer schulden? Meld je aan voor schuldhulp bij je gemeente en stuur het bewijs mee, vóór de uiterste betaaldatum van de laatste herinnering.', 'Check of je steun kunt krijgen van het Noodfonds Energie (aanvragen van 4 januari tot en met 7 mei 2027).'],
    termijn: 'betalen', spoed: true, links: [['/warmterekening-niet-betalen/#brief', 'Maak de brief'], ['/noodfonds-energie/', 'Check het Noodfonds Energie']] })),
  { id: 'warmte-rekening', afzender: 'warmte', naam: 'Jaarrekening of nieuw tarief stadsverwarming', woorden: [/jaarrekening|jaarafrekening|eindafrekening|tarie|voorschot|maandbedrag|termijnbedrag|\bgj\b|gigajoule/],
    betekenis: 'Je warmtebedrijf laat weten wat je hebt verbruikt of wat warmte gaat kosten. De ACM bepaalt elk jaar de hoogste prijs; je bedrijf mag niet meer vragen.',
    doen: ['Kijk hoeveel gigajoule (GJ) je hebt verbruikt en vergelijk de prijs met de hoogste prijs van de ACM.', 'Klopt het niet of snap je het niet? Vraag schriftelijk om een duidelijke berekening.', 'Kun je het niet in één keer betalen? Vraag om een betalingsregeling.'],
    termijn: 'betalen', links: [['/warmterekening-niet-betalen/', 'Reken je warmte na'], ['/noodfonds-energie/', 'Check het Noodfonds Energie']] },
  { id: 'energie-jaarafrekening', afzender: 'energie', naam: 'Jaarafrekening energie', woorden: [/jaarafrekening|eindafrekening|termijnbedrag|voorschotbedrag|meterstand/],
    betekenis: 'Je energieleverancier vergelijkt wat je hebt verbruikt met wat je per maand hebt betaald. Je krijgt geld terug of moet bijbetalen, en je maandbedrag wordt opnieuw vastgesteld.',
    doen: ['Controleer de meterstanden op de afrekening.', 'Moet je bijbetalen en lukt dat niet in één keer? Vraag je leverancier om een betalingsregeling.', 'Vergelijk je tarief: overstappen kan vaak veel schelen.'],
    termijn: 'betalen', links: [['/energie-besparen/', 'Energie vergelijken en besparen']] },
  // ── Incasso en deurwaarder ──
  { id: 'deurwaarder', afzender: 'incasso', naam: 'Brief van een deurwaarder', alleenAls: (t) => echteDeurwaarder(t), woorden: [/deurwaarder|dagvaarding|gedagvaard|beslag|exploot|ambtsedict/],
    betekenis: 'Een gerechtsdeurwaarder probeert een schuld te innen, of je wordt gedagvaard voor de rechter. Dit is ernstig: als je niets doet, kan er beslag worden gelegd op je loon, uitkering of spullen.',
    doen: ['Reageer vóór de datum in de brief. Bij een dagvaarding: ga naar de zitting of reageer schriftelijk, ook als je het eens bent.', 'Bel vandaag nog je gemeente voor gratis schuldhulp, of Het Juridisch Loket voor gratis juridisch advies.', 'Klopt de schuld niet? Laat dat schriftelijk weten en vraag om een specificatie.'],
    termijn: 'betalen', spoed: true, links: [['/brief-deurwaarder/', 'Wat mag een deurwaarder?'], [`${RO}/themas/recht-veiligheid-en-defensie/hulp-bij-juridisch-probleem/gerechtsdeurwaarder`, 'Rijksoverheid: gerechtsdeurwaarder'], ['https://www.juridischloket.nl/', 'Het Juridisch Loket']] },
  { id: 'incasso', afzender: 'incasso', naam: 'Brief van een incassobureau', woorden: [/incasso|aanmaning|vordering|buitengerechtelijke kosten|herinnering/],
    betekenis: 'Een incassobureau vraagt namens een bedrijf om een rekening te betalen. Voor consumenten geldt: incassokosten mogen pas als je eerst een brief kreeg waarin je 14 dagen de tijd kreeg om zonder extra kosten te betalen.',
    doen: ['Controleer of de rekening klopt en van wie hij is. Ken je hem niet? Betaal niet zomaar, en vraag om een specificatie.', 'Reken na of de kosten niet te hoog zijn en kijk of het bureau in het Register incassodienstverlening staat. Staat het er niet in, dan hoef je geen incassokosten te betalen.', 'Klopt alles? Betaal vóór de datum, of vraag een betalingsregeling.', 'Meer schulden? Vraag gratis hulp bij je gemeente.'],
    termijn: 'betalen', spoed: true, links: [['/brief-incassobureau/', 'Kloppen de incassokosten?'], [`${RO}/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken`, 'Rijksoverheid: schulden aanpakken']] },
  // ── Verhuurder ── (alleen herkennen en doorverwijzen; de regels staan bij de Huurcommissie)
  { id: 'huur-achterstand', afzender: 'verhuurder', naam: 'Brief over een huurachterstand', woorden: [/huurachterstand|achterstand in (de|uw) huur|huur .{0,30}(niet|nog niet) (betaald|ontvangen)/],
    betekenis: 'Volgens je verhuurder is er huur niet betaald. Wacht niet: hoe eerder je contact opneemt, hoe meer er nog te regelen is.',
    doen: ['Controleer of het bedrag klopt met wat je hebt betaald.', 'Kun je het niet in één keer betalen? Bel je verhuurder vandaag en vraag om een betalingsregeling. Laat de afspraak op papier zetten.', 'Heb je meer schulden? Vraag gratis hulp bij je gemeente (schuldhulp).', 'Krijg je een brief van een deurwaarder of de rechter? Bel dan meteen Het Juridisch Loket voor gratis advies.'],
    termijn: 'betalen', spoed: true, links: [['/huurtoeslag-berekenen/', 'Heb je recht op huurtoeslag?'], ['https://www.juridischloket.nl/', 'Het Juridisch Loket']] },
  { id: 'huur-verhoging', afzender: 'verhuurder', naam: 'Brief over een huurverhoging', woorden: [/huurverhoging|nieuwe huur(prijs)?|huur (gaat|wordt|stijgt)/],
    betekenis: 'Je verhuurder wil dat je meer huur gaat betalen. In de brief staat het nieuwe bedrag en vanaf wanneer dat geldt.',
    doen: ['Vergelijk de nieuwe huur met wat je nu betaalt.', 'Ben je het er niet mee eens? Kijk in de brief hoe en vóór welke datum je dat laat weten. Welke regels gelden, lees je bij de Huurcommissie.', 'Krijg je huurtoeslag? Kijk in Mijn toeslagen of je nieuwe huur daar goed staat.'],
    termijn: 'betalen', termijnLabel: 'Datum in de brief', termijnTekst: 'Kijk in de brief vóór welke datum je moet reageren als je het er niet mee eens bent.', links: [['https://www.huurcommissie.nl/', 'De Huurcommissie'], ['/huurtoeslag-berekenen/', 'Huurtoeslag met je nieuwe huur']] },
  // ── Pensioen ──
  { id: 'pensioen-verhoging', afzender: 'pensioen', naam: 'Je pensioen verandert', woorden: [/verhog|verhoogd|omhoog|indexatie|geindexeerd|nieuw (pensioen)?bedrag|per 1 januari/],
    betekenis: 'Je pensioenfonds laat weten dat je maandbedrag verandert. Een hoger pensioen telt mee als inkomen voor je toeslagen.',
    doen: ['Krijg je zorgtoeslag of huurtoeslag? Reken uit wat het hogere pensioen met je toeslag doet.', 'Pas je inkomen aan in Mijn toeslagen of de app Toeslagen. Zo voorkom je dat je later moet terugbetalen.'],
    termijn: null, termijnTekst: 'Geef de wijziging zo snel mogelijk door.', links: [['/hoger-inkomen-toeslag/#aow', 'Geldt dit voor mij?']] },
  { id: 'pensioen-overzicht', afzender: 'pensioen', naam: 'Pensioenoverzicht', woorden: [/uniform pensioenoverzicht|\bupo\b|pensioenoverzicht|opgebouwd/],
    betekenis: 'Je pensioenfonds laat zien hoeveel pensioen je hebt opgebouwd en wat je later ongeveer krijgt. Je hoeft meestal niets te doen.',
    doen: ['Bewaar het overzicht.', 'Klopt je burgerlijke staat of partner niet? Geef dat door aan je pensioenfonds.'],
    termijn: null, termijnTekst: 'Je hoeft meestal niets te doen.', links: [] },
];

// Toeslagbrieven: herkennen en de teksten van /brief-van-toeslagen/ gebruiken
const TOESLAG_HERKEN = [
  ['dwangbevel', /dwangbevel/],
  ['aanmaning', /aanmaning/],
  ['herinnering', /herinnering/],
  ['verrekenen', /verreken/],
  ['definitief', /definitieve berekening|definitieve beschikking/],
  ['terugbetalen', /terugbetalen|terugvordering|terug te betalen|moet u .{0,40}terug/],
  ['voorschot', /voorschot/],
  ['informatie', /gegevens (op)?sturen|informatie (op)?sturen|vragen over uw|verzoek om (informatie|gegevens)/],
];

const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const pad = (n) => String(n).padStart(2, '0');
const geldig = (j, m, d) => {
  const x = new Date(Date.UTC(j, m - 1, d));
  return x.getUTCFullYear() === j && x.getUTCMonth() === m - 1 && x.getUTCDate() === d && j >= 2000 && j <= 2100;
};

// Alle datums met hun positie in de tekst
export function datumsIn(tekst) {
  const uit = [];
  const t = String(tekst || '');
  const re1 = /\b(\d{1,2})[-./](\d{1,2})[-./](\d{4})\b/g;
  const re2 = new RegExp(`\\b(\\d{1,2})\\s+(${MAANDEN.join('|')}|jan|feb|mrt|apr|jun|jul|aug|sep|sept|okt|nov|dec)\\.?\\s+(\\d{4})\\b`, 'gi');
  let m;
  while ((m = re1.exec(t))) {
    const [d, mm, j] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (geldig(j, mm, d)) uit.push({ iso: `${j}-${pad(mm)}-${pad(d)}`, pos: m.index });
  }
  const kort = { jan: 1, feb: 2, mrt: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, okt: 10, nov: 11, dec: 12 };
  while ((m = re2.exec(t))) {
    const w = m[2].toLowerCase();
    const mm = MAANDEN.indexOf(w) + 1 || kort[w];
    const [d, j] = [Number(m[1]), Number(m[3])];
    if (mm && geldig(j, mm, d)) uit.push({ iso: `${j}-${pad(mm)}-${pad(d)}`, pos: m.index });
  }
  return uit.sort((a, b) => a.pos - b.pos);
}

// Bedragen in euro's, met het woord ervoor als label
export function bedragenIn(tekst) {
  const t = String(tekst || '');
  const re = /(?:€|eur(?:o)?)\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)(?:\s*euro)?|(\d{1,3}(?:\.\d{3})*,\d{2})\s*euro/gi;
  const uit = [];
  let m;
  while ((m = re.exec(t))) {
    const ruw = m[1] || m[2];
    const n = Number(ruw.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) continue;
    // Alleen de eigen zin telt voor het label
    const ervoor = t.slice(Math.max(0, m.index - 60), m.index).toLowerCase().split(/[.\n]\s/).pop();
    const label = /totaal|te betalen|openstaand|nog betalen|terug te betalen|terugbetalen|bijbetalen/.test(ervoor) ? 'te betalen'
      : /terug ?ontvangt|krijgt u terug|uitbetal|wij betalen|ontvangt u/.test(ervoor) ? 'je krijgt'
      : /woz/.test(ervoor) ? 'WOZ-waarde' : /eigen risico/.test(ervoor) ? 'eigen risico' : /\bboete|\bverhoging/.test(ervoor) ? 'boete' : /per maand|maandbedrag|termijn/.test(ervoor) || /^( bruto| netto)? per maand/i.test(t.slice(m.index + m[0].length)) ? 'per maand' : '';
    uit.push({ bedrag: n, label, pos: m.index });
  }
  return uit;
}

// Kenmerken die je nodig hebt als je belt of schrijft (geen BSN)
export function kenmerkenIn(tekst) {
  const t = String(tekst || '');
  const re = /(beschikkingsnummer|aanslagnummer|betalingskenmerk|kenmerk|klantnummer|polisnummer|relatienummer|dossiernummer|cjib-nummer|factuurnummer|referentie)\s*:?\s*([A-Z0-9][A-Z0-9 .\-/]{3,30}[A-Z0-9])/gi;
  const uit = [];
  let m;
  while ((m = re.exec(t))) {
    const waarde = m[2].trim().replace(/\s{2,}.*/, '');
    if (/^\d{9}$/.test(waarde.replace(/\D/g, '')) && /bsn|burgerservice/i.test(t.slice(Math.max(0, m.index - 30), m.index))) continue;
    if (!uit.some((k) => k.waarde === waarde)) uit.push({ soort: m[1].toLowerCase(), waarde });
  }
  return uit.slice(0, 3);
}

const normaal = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ');
const telTreffers = (t, lijst) => lijst.reduce((n, re) => n + (re.test(t) ? 1 : 0), 0);

// Van wie is de brief? Het beste resultaat plus de score
export function herkenAfzender(tekst) {
  const t = normaal(tekst);
  let best = null;
  for (const a of AFZENDERS) {
    const score = a.alleenAls && !a.alleenAls(t) ? 0 : telTreffers(t, a.woorden);
    if (score && (!best || score > best.score)) best = { ...a, score };
  }
  // Een echte dagvaarding komt van de deurwaarder, ook als het om huur of een rekening gaat
  if (best && !best.overheid && best.id !== 'incasso' && /exploot|ambtsedict|dagvaarding|gedagvaard/.test(zonderDreiging(t))) best = { ...AFZENDERS.find((a) => a.id === 'incasso'), score: best.score };
  // 'Belastingdienst' staat ook op toeslagbrieven: toeslagwoorden winnen
  if (best?.id === 'belastingdienst' && telTreffers(t, AFZENDERS[0].woorden)) best = { ...AFZENDERS[0], score: best.score };
  return best;
}

// Woorden vlak vóór een datum. Alleen een kale 'datum' of 'dagtekening' is de datum van de brief;
// 'vervaldatum', 'geboortedatum' of 'ingangsdatum' is iets anders. Dit telt zwaar: de bezwaartermijn
// loopt vanaf de datum van de brief. Bij twijfel dus geen datum, dan vragen we de lezer om te kijken.
const vlakVoor = (t, d, n = 45) => t.slice(Math.max(0, d.pos - n), d.pos);
const BRIEFDATUM = /(^|[^a-z])((brief|factuur|nota)?datum|dagtekening|verzonden op|(datum|dagtekening) (van )?(deze |de |het |dit )?(brief|besluit|beschikking|aanslag|verzending))\s*:?\s*$/;
const ANDERE_DATUM = /([a-z]+datum|(geboorte|uiterste|verval|ingangs|betaal)[ -]?datum|geboren( op)?|vóór|voor|uiterlijk|vervalt|vanaf|sinds|per|periode|van|tot|met|t\/m|binnen|ingang|op)\s*(de datum van|de|het|op|van)?\s*:?\s*$/;
const isBriefdatum = (t, d) => BRIEFDATUM.test(vlakVoor(t, d)) && !/(geboorte|uiterste|verval|ingangs|betaal)[ -]?datum\s*:?\s*$/.test(vlakVoor(t, d));

// De uiterste datums: een datum vlak na 'vóór', 'uiterlijk', 'vervaldatum' enz.
function betaaldatums(t, datums) {
  return datums.filter((d) => {
    const ervoor = vlakVoor(t, d);
    if (isBriefdatum(t, d)) return false;
    return /(vóór|voor|uiterlijk|uiterste|vervaldatum|vervalt op|betalen op|betaaldatum|binnen op)\s*(de datum van|de|het)?\s*:?\s*$/.test(ervoor)
      || (/(vóór|voor|uiterlijk|vervaldatum)\b.{0,25}$/.test(ervoor) && !/(vanaf|sinds|per|periode|geboren|geboortedatum|ingangsdatum)\s*:?\s*$/.test(ervoor));
  });
}
const vroegste = (l) => l.reduce((a, b) => (b.iso < a.iso ? b : a));
const uniek = (l) => [...new Set(l.map((d) => d.iso))].sort();

// 'Betaal binnen 14 dagen': geen datum, wel een termijn. Werkdagen rekenen we niet uit.
const TELWOORD = { zeven: 7, acht: 8, tien: 10, veertien: 14, twee: 2, drie: 3, vier: 4, zes: 6 };
export function binnenTermijn(tekst) {
  const m = normaal(tekst).match(/\bbinnen (\d{1,2}|zeven|acht|tien|veertien|twee|drie|vier|zes) (dagen|weken)\b(?=[^.]{0,80}\b(betaa?l|vold|over ?te ?mak|reage|reactie))|\b(?:betaa?l|vold|over ?te ?mak|reage)[^.]{0,80}\bbinnen (\d{1,2}|zeven|acht|tien|veertien|twee|drie|vier|zes) (dagen|weken)\b/);
  if (!m) return null;
  const [aantal, soort] = m[1] ? [m[1], m[2]] : [m[4], m[5]];
  const n = Number(TELWOORD[aantal] || aantal);
  return n > 0 ? { tekst: `${n} ${soort}`, dagen: soort === 'weken' ? n * 7 : n } : null;
}

// De datum van de brief: na 'datum' of 'dagtekening' (staan er meer, dan de vroegste: zo zijn we nooit te laat),
// anders de eerste datum die nergens anders bij hoort. Zo'n losse datum in de toekomst is iets anders, zoals een zitting.
function dagtekening(t, datums, echt, nu) {
  if (echt.length) return vroegste(echt).iso;
  return datums.find((d) => dagenTot(d.iso, nu) <= 7 && !ANDERE_DATUM.test(vlakVoor(t, d)) && !isZitting(t, d))?.iso || null;
}
// 'om op 19 januari 2027 om 9.30 uur te verschijnen', 'zitting op 19 januari 2027'
const isZitting = (t, d) => /(zitting|verschijnen|kantonrechter)( vindt plaats)?( op)?( (maan|dins|woens|donder|vrij)dag)?( op)? $/.test(vlakVoor(t, d, 60)) || /^.{8,40}(te verschijnen|ter zitting|terechtzitting)/.test(t.slice(d.pos, d.pos + 60));

// ── Twijfel: waar moet iemand zelf even naar kijken? ──
const telWoorden = (t, re) => (t.match(re) || []).length;
const NL = /(^|[^a-z])(de|het|een|en|van|u|uw|je|voor|niet|wij|dit|dat|met|op|is|te)(?![a-z])/g;
const EN = /(^|[^a-z])(the|you|your|and|of|to|we|this|for|have|with|from|not|by|if|are)(?![a-z])/g;
const RECLAME = [/korting|welkomst(bonus|cadeau)|cashback|gratis proberen|voordeel!|aanbieding/, /actievoorwaarden|actie (is )?geldig|zolang de voorraad|alleen geldig/, /bestel nu|stap nu over|koop nu|win (een|kans)|kom naar de winkel/, /folder|nieuwsbrief|afmelden/];
const EIGEN_SITE = /(^|\.)(belastingdienst|toeslagen|cjib|hetcak|svb|duo|uwv|rijksoverheid|overheid|digid|om|rechtspraak|ind)\.nl$/;
/** Codes voor wat er mogelijk mis is met de tekst. De zinnen staan in brief-uitleggen.js. */
export function twijfels(tekst, afzender = null) {
  const t = normaal(tekst);
  const uit = [];
  const nl = telWoorden(t, NL), en = telWoorden(t, EN);
  if (!afzender && nl + en < 2) return ['geen-brief'];
  if (en >= 5 && en > nl) uit.push('engels');
  const officieel = /beschikking|aanslag|besluit|te betalen|openstaand|kenmerk|klantnummer|factuur|herinnering|achterstand/.test(t);
  if (!officieel && telTreffers(t, RECLAME) >= 2) uit.push('reclame');
  // Een link om te betalen of in te loggen: echte brieven doen dat zelden, nepberichten bijna altijd
  const links = [...t.matchAll(/https?:\/\/([^\s/]+)/g)].map((m) => m[1]);
  const lok = /klik (op|hier)|(onderstaande|deze|de|bijgevoegde) link|binnen (24|48) uur|per (sms|whatsapp)/.test(t);
  if ((lok || (afzender?.overheid && links.some((h) => !EIGEN_SITE.test(h) && !/^www\.[a-z]+\.nl$/.test(h)))) && /betaal|betal|log in|inloggen|rekeningnummer|gegevens/.test(t)) uit.push('nep');
  return uit;
}

const toeslagSoort = (b) => ({
  id: `toeslagen-${b.id}`, afzender: 'toeslagen', naam: b.naam, betekenis: b.betekenis, doen: b.doen,
  termijn: b.termijn === 'bezwaar' ? 'bezwaar' : b.termijn ? 'betalen' : null,
  termijnTekst: b.termijnTekst, termijnLabel: b.termijnLabel, spoed: b.spoed,
  links: [[`/brief-van-toeslagen/#${b.id}`, 'Meer over deze brief'], ...b.links.map(([u, l]) => [u.startsWith('#') ? `/brief-van-toeslagen/${u}` : u, l])],
});

/**
 * Noemt de brief zelf een kortere termijn voor bezwaar, beroep of verzet dan 6 weken ('binnen 4 weken
 * bezwaar maken', 'binnen 14 dagen in verzet')? Dan geldt die. Alleen korter: zo is de datum die we
 * tonen nooit te laat. Zinnen over betalen of over wanneer zíj beslissen, tellen niet.
 */
export function kortereBezwaartermijn(tekst) {
  const N = '(\\d{1,2}|een|zeven|acht|tien|veertien|twee|drie|vier|vijf) (dagen|weken|week)';
  const NIET = /betal|voldoe|beslis|besluit (nemen|van ons)|reactie|antwoord|ontvangstbevestiging/;
  const WAT = '(bezwaar|beroep|verzet)';
  let kortst = null;
  for (const zin of normaal(tekst).split(/[.!?](?:\s|$)/)) {
    if (NIET.test(zin)) continue;
    const m = zin.match(new RegExp(`\\bbinnen ${N}\\b.{0,80}\\b${WAT}`)) || zin.match(new RegExp(`\\b${WAT}.{0,80}\\bbinnen ${N}\\b`));
    if (!m) continue;
    const [aantal, soort] = /^(bezwaar|beroep|verzet)$/.test(m[1]) ? [m[2], m[3]] : [m[1], m[2]];
    const dagen = Number({ ...TELWOORD, een: 1, vijf: 5 }[aantal] || aantal) * (soort === 'dagen' ? 1 : 7);
    if (dagen > 0 && dagen < BEZWAAR_DAGEN && (!kortst || dagen < kortst)) kortst = dagen;
  }
  return kortst;
}

/** Alle soorten brieven van één afzender, voor als iemand zelf kiest. */
export const soortenVan = (afzender) => (afzender === 'toeslagen' ? TOESLAGBRIEVEN.map(toeslagSoort) : SOORTEN.filter((s) => s.afzender === afzender));

/**
 * Dezelfde uitleg als leesBrief, maar dan voor een brief die iemand zelf koos.
 * `datum` is de datum op de brief (bezwaar) of de datum waarvóór je moet reageren.
 */
export function uitlegVoor(afzenderId, soortId, datum = null, nu = new Date()) {
  const a = AFZENDERS.find((x) => x.id === afzenderId) || null;
  const soort = a ? soortenVan(a.id).find((x) => x.id === soortId) || null : null;
  return bouwUitleg({ afzender: a && { ...a, score: 2 }, soort, dag: soort?.termijn === 'bezwaar' ? datum : null, uiterst: soort?.termijn === 'bezwaar' ? null : datum }, nu);
}

export function leesBrief(tekst, nu = new Date()) {
  const t = normaal(tekst);
  if (t.replace(/[^a-z]/g, '').length < 20) return { leeg: true };
  const afzender = herkenAfzender(t);
  const datums = datumsIn(t); // in dezelfde tekst zoeken als waarin we de woorden ervoor lezen
  const briefdatums = datums.filter((d) => isBriefdatum(t, d));
  const dag = dagtekening(t, datums, briefdatums, nu);
  // Een aanmaning noemt vaak ook de oude datum: kijk eerst naar datums vanaf de briefdatum, en neem daarvan de vroegste
  const allemaal = betaaldatums(t, datums);
  const nieuw = dag ? allemaal.filter((d) => d.iso >= dag) : [];
  const telt = nieuw.length ? nieuw : allemaal;
  const laatst = telt.length ? vroegste(telt) : null;
  const uiterst = laatst?.iso || null;
  // Staat er bij de uiterste datum iets over betalen, dan hoort die er ook bij een besluit bij
  const betalen = !!laatst && /betal|overmak|overgemaakt|onze rekening/.test(t.slice(Math.max(0, laatst.pos - 120), laatst.pos + 80));
  const bedragen = bedragenIn(tekst);
  const kenmerken = kenmerkenIn(tekst);

  let soort = null;
  let toeslagbrief = null;
  if (afzender?.id === 'toeslagen') {
    const hit = TOESLAG_HERKEN.find(([, re]) => re.test(t));
    toeslagbrief = hit ? TOESLAGBRIEVEN.find((b) => b.id === hit[0]) : null;
    if (toeslagbrief) soort = toeslagSoort(toeslagbrief);
  } else if (afzender) {
    let beste = null;
    for (const s of SOORTEN.filter((x) => x.afzender === afzender.id && !(x.uitsluiten && x.uitsluiten.test(t)) && (!x.alleenAls || x.alleenAls(t)))) {
      const n = telTreffers(t, s.woorden);
      if (n && (!beste || n > beste.n)) beste = { s, n };
    }
    soort = beste ? beste.s : null;
  }

  const zitting = /dagvaard|zitting|kantonrechter|rechtbank/.test(t) ? datums.find((d) => isZitting(t, d) && (!dag || d.iso > dag))?.iso : null;
  const twijfel = twijfels(tekst, afzender);
  if (uniek(briefdatums).length > 1) twijfel.push('briefdatums');
  if (uniek(telt).length > 1) twijfel.push('uiterste-datums');

  return bouwUitleg({ twijfel, datums: { brief: uniek(briefdatums), uiterst: uniek(telt) }, zitting, afzender, soort, dag, uiterst, betalen, bedragen, kenmerken, binnen: uiterst ? null : binnenTermijn(tekst), bezwaarDagen: kortereBezwaartermijn(tekst) || (soort?.korter?.als.test(t) ? soort.korter.dagen : BEZWAAR_DAGEN) }, nu);
}

function bouwUitleg({ afzender, soort, dag, uiterst, betalen = false, bedragen = [], kenmerken = [], binnen = null, bezwaarDagen = BEZWAAR_DAGEN, zitting = null, twijfel = [], datums = { brief: [], uiterst: [] } }, nu) {
  // Termijnen
  const termijnen = [];
  const voeg = (label, iso) => { if (iso) termijnen.push({ label, datum: iso, dagenOver: dagenTot(iso, nu) }); };
  if (soort?.termijn === 'bezwaar' && dag) voeg(soort.termijnLabel || 'Bezwaar maken uiterlijk', plusDagen(dag, bezwaarDagen));
  if (soort?.vasteTermijn && dag) voeg(soort.vasteTermijn.label, plusDagen(dag, soort.vasteTermijn.dagen));
  if ((soort?.termijn === 'betalen' || soort?.betaaltermijn || (soort && betalen)) && uiterst) voeg(soort.termijn === 'betalen' && soort.termijnLabel ? soort.termijnLabel : 'Betalen of reageren vóór', uiterst);
  if (!soort && uiterst) voeg('Datum in de brief', uiterst);
  if (!soort && bezwaarDagen < BEZWAAR_DAGEN && dag) voeg('Bezwaar maken uiterlijk (volgens je brief)', plusDagen(dag, bezwaarDagen));
  if (zitting) voeg('Zitting bij de rechter op', zitting);
  // Alleen een aantal dagen in de brief: tellen vanaf de briefdatum, dan ben je zeker op tijd
  if (soort?.termijn === 'betalen' && binnen && dag) voeg(`Reageren binnen ${binnen.tekst}, geteld vanaf de datum op de brief:`, plusDagen(dag, binnen.dagen));
  termijnen.sort((a, b) => a.datum.localeCompare(b.datum));

  // Vervolgstappen op deze site
  const acties = [];
  if (afzender?.id === 'toeslagen' && soort && ['toeslagen-definitief', 'toeslagen-terugbetalen', 'toeslagen-voorschot'].includes(soort.id)) {
    const brief = soort.id.replace('toeslagen-', '');
    acties.push([`/brief-maken/?wat=klopt&brief=${brief}`, 'Klopt het niet? Maak je bezwaarbrief']);
  }
  if (afzender?.id === 'toeslagen' && /terugbetalen|aanmaning|herinnering|dwangbevel/.test(soort?.id || '')) acties.push(['/toeslag-terugbetalen/', 'Terugbetalen: zo voorkom je het en zo regel je het']);

  acties.push(...antwoordenBij(afzender?.id, soort));

  const zekerheid = !afzender ? 'laag' : soort && afzender.score >= 2 ? 'hoog' : soort ? 'middel' : 'laag';
  return {
    afzender: afzender ? { id: afzender.id, naam: afzender.naam, overheid: afzender.overheid } : null,
    soort: soort ? { id: soort.id, naam: soort.naam, betekenis: soort.betekenis, doen: soort.doen, termijn: soort.termijn || null, termijnTekst: soort.termijnTekst || null, spoed: !!soort.spoed, links: soort.links || [] } : null,
    zekerheid,
    dagtekening: dag,
    uiterst,
    // Bezwaar kan, maar de datum van de brief staat niet in de tekst: dan rekenen we niets uit
    zoekBriefdatum: soort?.termijn === 'bezwaar' && !dag,
    bezwaarDagen,
    bedragen: bedragen.slice(0, 4),
    kenmerken,
    twijfel,
    datums,
    termijnen,
    acties,
    algemeen: !soort ? algemeneTips(afzender, bezwaarDagen) : null,
  };
}

// Als we de brief niet herkennen: wat geldt bijna altijd
export function algemeneTips(afzender, bezwaarDagen = BEZWAAR_DAGEN) {
  const tips = ['Zoek de datum bovenaan de brief en een datum waarvóór je iets moet doen. Zet die in je agenda.'];
  if (bezwaarDagen < BEZWAAR_DAGEN) tips.push(`In je brief staat dat je maar ${bezwaarDagen % 7 ? `${bezwaarDagen} dagen` : `${bezwaarDagen / 7} weken`} hebt om te reageren als je het er niet mee eens bent. Wacht dus niet.`);
  else if (!afzender || afzender.overheid) tips.push('Komt de brief van de overheid (Belastingdienst, gemeente, SVB, UWV, DUO, CAK)? Dan kun je meestal binnen 6 weken na de datum op de brief bezwaar maken.');
  tips.push(NIET_BETALEN, 'Snap je de brief niet? Bel de afzender; het telefoonnummer staat op de brief. Of vraag gratis hulp bij het Informatiepunt Digitale Overheid in de bibliotheek.');
  return tips;
}

/** De vaste uitleg van een soort brief, zin voor zin om voor te lezen. Nooit iets uit de brief zelf. */
export const voorleesZinnen = (soort) => [`${soort.naam}.`, soort.betekenis, 'Dit moet je doen.', ...soort.doen];
