// Gidsen van /familie/gids/. Elke gids: één onderwerp, de kern bovenaan,
// alleen feiten uit de officiële bronnen (bron-id's uit data/familie/bronnen.json)
// en één rekenhulp of checklist. Geen advies op maat.
export const GIDSEN = [
  {
    slug: 'administratie-ouders-regelen',
    titel: 'De administratie van je ouders regelen: zo begin je',
    kort: 'Administratie van je ouders regelen',
    description: 'Stappenplan om de administratie van je ouder wordende vader of moeder over te nemen: toestemming, overzicht, vaste lasten, post en afspraken met broers en zussen.',
    icoon: 'document',
    kern: ['Begin met toestemming: je ouder beslist zolang dat kan.', 'Maak eerst overzicht: inkomsten, vaste lasten, contracten en contactpersonen.', 'Spreek met broers en zussen af wie wat doet, en leg uitgaven vast.'],
    html: `
<h2>1. Vraag toestemming en leg die vast</h2>
<p>Je ouder is en blijft de baas over de eigen zaken. Vraag of je mag helpen, en waarmee. Schrijf op wanneer je ouder toestemming gaf. Wil je ook bankzaken regelen of beslissen als je ouder dat zelf niet meer kan? Dan is een volmacht of levenstestament bij de notaris nodig. Dat kan alleen zolang je ouder zelf nog kan beslissen.</p>
<h2>2. Maak overzicht</h2>
<ul><li><strong>Inkomsten:</strong> AOW, pensioen, toeslagen.</li><li><strong>Vaste lasten:</strong> huur of hypotheek, energie, water, zorgverzekering, telefoon en internet, verzekeringen, abonnementen, loterijen en goede doelen.</li><li><strong>Contactpersonen:</strong> huisarts, thuiszorg, gemeente, bank, notaris.</li><li><strong>Papieren:</strong> waar liggen het paspoort, de polissen, het testament?</li></ul>
<p>Tip: een bankafschrift van een paar maanden laat bijna alle vaste lasten zien. Kijk daarna of er iets goedkoper kan, zoals de <a href="/zorgverzekering-overstappen/">zorgverzekering</a> of <a href="/energie-besparen/">energie</a>.</p>
<h2>3. Kijk wat er blijft liggen</h2>
<p>Veel ouderen missen geld waar ze recht op hebben. Check de <a href="/toeslagen-aow/">toeslagen voor AOW'ers</a> en de <a href="/familie/rekenhulp/zorgkosten/">aftrek van zorgkosten</a>. Loop ook de abonnementen na: wat wordt nog gebruikt?</p>
<h2>4. Verdeel de taken en leg uitgaven vast</h2>
<p>Spreek af wie de post doet, wie de bankzaken en wie de contacten met de zorg. Betaal je iets namens je ouder? Bewaar de bon en schrijf op waarvoor het was. Dat voorkomt later vragen, ook als iedereen elkaar vertrouwt.</p>
<h2>5. Houd termijnen in de gaten</h2>
<p>Brieven van de Belastingdienst, het CAK en de gemeente hebben vaak een termijn. Voor bezwaar is dat meestal 6 weken. Zet elke termijn direct in de agenda, met wie het oppakt.</p>`,
    bronnen: [],
    hulp: ['/toeslagen-aow/', 'Check de toeslagen voor je ouder'],
  },
  {
    slug: 'wat-kost-een-verpleeghuis',
    titel: 'Wat kost een verpleeghuis? De eigen bijdrage uitgelegd',
    kort: 'Wat kost een verpleeghuis?',
    description: 'De eigen bijdrage voor het verpleeghuis (Wlz) in gewone taal: lage en hoge bijdrage, waarom het CAK 2 jaar terugkijkt, wat spaargeld doet en wat er gebeurt als het huis wordt verkocht.',
    icoon: 'huis',
    kern: ['De eerste 4 maanden betaal je de lage eigen bijdrage, daarna meestal de hoge.', 'Het CAK rekent met het inkomen en vermogen van 2 jaar geleden.', 'Is het inkomen nu veel lager? Dan kun je een aanpassing aanvragen.'],
    html: `
<h2>Lage en hoge eigen bijdrage</h2>
<p>Woont je ouder in een instelling, dan betaalt die de eerste 4 maanden de lage eigen bijdrage. Daarna gaat meestal de hoge eigen bijdrage gelden. Bij langdurige zorg thuis betaal je altijd de lage eigen bijdrage. Welke bijdrage voor jullie geldt, staat op de beschikking van het CAK.</p>
<h2>Waarom 2 jaar terug?</h2>
<p>Het CAK rekent met het inkomen en vermogen van 2 jaar geleden, omdat die gegevens vaststaan. De Belastingdienst geeft ze door. In januari krijg je een beschikking met het bedrag per maand en de berekening.</p>
<h2>Wat doet spaargeld?</h2>
<p>Vermogen tot het toetsbedrag telt niet mee. Van het vermogen daarboven telt 4% mee als inkomen. Voorbeeld van het CAK: een echtpaar met € 90.000 spaargeld zit € 16.096 boven het toetsbedrag voor partners. Daarvan telt 4%, dus € 643,84, mee als inkomen.</p>
<h2>En als het huis wordt verkocht?</h2>
<p>De opbrengst wordt spaargeld. Dat telt mee vanaf het moment dat het op 1 januari op de bank staat, en het CAK kijkt 2 jaar terug. Je merkt een verkoop dus pas later in de eigen bijdrage. Reken het door met de rekenhulp.</p>
<h2>Kun je de bijdrage niet betalen?</h2>
<p>Neem contact op met het CAK. Is het inkomen nu veel lager dan 2 jaar geleden, dan kun je een aanpassing aanvragen. Soms is een vrijstelling of betalingsregeling mogelijk.</p>`,
    bronnen: ['cak-wlz-2026', 'cak-toetsbedrag', 'cak-wlz-aanpassen'],
    hulp: ['/familie/rekenhulp/verpleeghuis/', 'Bereken de eigen bijdrage'],
  },
  {
    slug: 'toeslagen-na-overlijden-partner',
    titel: 'Toeslagen na het overlijden van je partner',
    kort: 'Toeslagen na een overlijden',
    description: 'Wat gebeurt er met zorgtoeslag en huurtoeslag als je partner overlijdt? Welke brieven je krijgt, wat je moet controleren, en hoe de 10%-regeling terugbetalen kan voorkomen.',
    icoon: 'euro',
    kern: ['De gemeente geeft het overlijden door; je hoeft dat niet zelf te melden.', 'Controleer wel het inkomen: dat verandert bijna altijd.', 'Moet je terugbetalen omdat je inkomen steeg? Kijk of de 10%-regeling voor je geldt.'],
    html: `
<h2>Wat gebeurt er vanzelf?</h2>
<p>De gemeente geeft het overlijden door aan Dienst Toeslagen. Binnen ongeveer 5 weken krijg je een nieuwe voorlopige berekening, en binnen ongeveer 8 weken wordt het nieuwe bedrag uitbetaald. Stond de toeslag op naam van je partner, dan wordt die op jouw naam gezet.</p>
<h2>Wat moet je zelf doen?</h2>
<ul><li><strong>Controleer het inkomen</strong> en geef veranderingen door. Na een overlijden verandert het inkomen bijna altijd, bijvoorbeeld door nabestaandenpensioen.</li>
<li><strong>Kijk naar het vermogen:</strong> voor een alleenstaande geldt een andere grens.</li></ul>
<p>Je hoeft dit niet meteen te doen. Het kan ook later, tot aan de definitieve berekening na afloop van het jaar. Houd er wel rekening mee dat je te veel ontvangen toeslag moet terugbetalen.</p>
<h2>De 10%-regeling</h2>
<p>Toeslagen worden berekend met het inkomen over het hele jaar. Krijg je na het overlijden een hoger inkomen, dan telt dat ook mee voor de maanden waarin je partner nog leefde. Daardoor kun je moeten terugbetalen. Stond de toeslag op naam van je partner, en was je inkomen vóór het overlijden minstens 10% lager? Dan kun je vragen om het hogere inkomen voor die maanden niet mee te tellen.</p>
<h2>Hulp nodig?</h2>
<p>De Belastingdienst heeft een aparte telefoonlijn voor nabestaanden: 0800 - 235 83 54.</p>`,
    bronnen: ['bd-toeslagen-partner', 'bd-10-procent', 'bd-ib-overledene'],
    hulp: ['/toeslagen-aow/', 'Bereken de toeslagen opnieuw'],
  },
  {
    slug: 'geld-van-je-ouders-verantwoorden',
    titel: 'Het geld van je ouders beheren zonder ruzie',
    kort: 'Geld beheren zonder ruzie',
    description: 'Regel je de bankzaken van je vader of moeder? Zo voorkom je wantrouwen bij broers en zussen: afspraken vooraf, alles vastleggen en elke maand een overzicht delen.',
    icoon: 'logboek',
    kern: ['Wantrouwen ontstaat zelden door fraude, vaak door onduidelijkheid.', 'Leg elke uitgave namens je ouder vast, met bon.', 'Deel elke maand een overzicht met de familie, ook als niemand erom vraagt.'],
    html: `
<h2>Waarom dit misgaat</h2>
<p>Eén kind krijgt de bankpas en regelt alles. De anderen zien alleen dat het spaargeld slinkt. Niemand heeft iets fout gedaan, en toch groeit het wantrouwen. Achteraf uitleggen waar € 80 contant in maart voor was, lukt bijna niemand.</p>
<h2>Maak vooraf afspraken</h2>
<ul><li>Wie mag wat betalen, en tot welk bedrag zonder overleg?</li><li>Mag iemand een vergoeding krijgen voor reiskosten of mantelzorg? Hoeveel?</li><li>Wie kijkt mee? Spreek een vast moment af, bijvoorbeeld elk kwartaal.</li></ul>
<p>Laat je bij de notaris een volmacht of levenstestament opstellen? Vraag dan om erin op te nemen dat de gevolmachtigde verantwoording aflegt, en aan wie.</p>
<h2>Leg alles vast</h2>
<p>Schrijf bij elke uitgave op: datum, bedrag, waarvoor, van welke rekening, en bewaar de bon. Doe dat ook bij contante opnames. Een vergoeding voor jezelf zet je apart, zichtbaar voor iedereen.</p>
<h2>Deel een maandoverzicht</h2>
<p>Een overzicht dat vanzelf elke maand komt, haalt de lading eraf: niemand hoeft erom te vragen. Een gedeeld spreadsheet of een vaste mail op de eerste van de maand werkt prima. Verander een vastgelegde regel nooit achteraf: zet er een nieuwe regel onder met de verbetering.</p>
<h2>Als het toch botst</h2>
<p>Kom je er samen niet uit? Een mediator helpt vaak sneller en goedkoper dan een rechtszaak. Het Juridisch Loket geeft gratis eerste advies.</p>`,
    bronnen: [],
    hulp: ['/familie/rekenhulp/zorgkosten/', 'Bereken de aftrek van zorgkosten'],
  },
];
