// Scherpe berichten: hier zegt ToeslagBuddy wat het van het toeslagenstelsel vindt.
// Regels voor deze berichten (docs/instagram.md, 'Toon'):
//  - we prikken naar het systeem en naar Den Haag als geheel, nooit naar een partij, een politicus,
//    een ambtenaar of naar mensen met weinig geld;
//  - er staat altijd bij dat het een mening is, en elk getal heeft een officiële bron;
//  - een plan heet een plan zolang de Tweede en Eerste Kamer niet hebben ingestemd;
//  - we eindigen met een vraag en met iets waar je vandaag zelf wat aan hebt.
// Cijfers: Monitor niet-gebruik toeslagen 2021-2023 (Panteia, 18-11-2026), tabel 1 en 2:
//   € 1.409 miljoen niet benut in 2023; 680.655 mensen misten zorgtoeslag; zelfstandigen 21,9%.
//   https://www.tweedekamer.nl/downloads/document?id=2026D63250
// Kamerbrief 'Stand van zaken Dienst Toeslagen' (juli 2026), pagina 1, letterlijk geciteerd:
//   https://www.overtoeslagen.nl/site/binaries/site-content/collections/documents/2026/07/07/stand-van-zakenbrief-2026/stand-van-zaken-dienst-toeslagen.pdf
// Kinderopvang: https://www.rijksoverheid.nl/actueel/nieuws/2026/12/16/kabinet-schaft-kinderopvangtoeslag-definitief-af-en-maakt-kinderopvang-bijna-gratis-voor-werkende-ouders
const MONITOR = 'Bron: Monitor niet-gebruik toeslagen (schatting over 2023).';

const mening = (id, titel, lijst, tekst, { vraag, doe, bron = '', tags }) => ({
  id: `mening-${id}`,
  type: 'mening',
  slides: [
    { soort: 'haak', label: 'Onze mening', titel, sub: '' },
    { soort: 'tekst', titel: 'Waarom we dit vinden', lijst },
    { soort: 'cta', titel: vraag, sub: 'Zeg het in de reacties', knop: 'toeslagbuddy.nl' },
  ],
  caption: `${titel}\n\n${tekst}\n\n${vraag} 👇\n\n👉 ${doe}${bron ? `\n\n${bron}` : ''}\n\n${tags} #toeslagbuddy`,
});

export const MENINGEN = [
  mening('boete', 'Een boete vindt jou vanzelf. Een toeslag niet.',
    ['Te hard gereden? De brief komt vanzelf', 'Recht op toeslag? Zoek het zelf maar uit', 'Naar schatting 680.000 mensen misten hun zorgtoeslag'],
    'Te hard gereden? Dan weten ze je feilloos te vinden. Recht op zorgtoeslag? Dan moet je er zelf achter komen, zelf aanvragen en zelf alles bijhouden.\n\nNaar schatting 680.000 mensen hadden in 2023 recht op zorgtoeslag en vroegen hem niet aan. Dat is geen pech. Zo heeft Den Haag het geregeld.\n\nOnze mening: wie jou kan vinden om te betalen, kan je ook vinden om uit te betalen.',
    { vraag: 'Eens of oneens?', doe: 'Wacht er niet op. Kijk zelf wat van jou is op www.toeslagbuddy.nl. Gratis en zonder DigiD.', bron: MONITOR, tags: '#toeslagen #zorgtoeslag' }),
  mening('kapot', 'Den Haag weet dat het stuk is. En laat het zo.',
    ['‘Vele en hoge terugvorderingen’, schrijft het kabinet', 'Hervorming blijft ‘noodzakelijk’', 'Maar ‘niet op korte termijn’'],
    'Dit staat gewoon in een officiële brief aan de Tweede Kamer: er zijn nog ‘vele en hoge terugvorderingen’ en een hervorming blijft ‘noodzakelijk’.\n\nEn dan de zin erna. Die hervorming zal ‘niet op korte termijn plaatsvinden’. 🤷\n\nIntussen krijg jij wel de rekening als je iets vergeet door te geven.\n\nOnze mening: links, rechts of midden, dit kan niet nog een kabinet wachten.',
    { vraag: 'Hoelang geef jij ze nog?', doe: 'Wij wachten niet. Voorkom terugbetalen: check je voorschot op www.toeslagbuddy.nl.', bron: 'Bron: Stand van zaken Dienst Toeslagen, juli 2026.', tags: '#toeslagen #tweedekamer' }),
  mening('miljard', '€ 1,4 miljard bleef liggen. Den Haag noemt dat ‘niet-gebruik’.',
    ['€ 1,4 miljard in één jaar, van mensen met recht erop', 'Je inkomen is meestal al bekend bij de Belastingdienst', 'Toch moet je het zelf aanvragen'],
    'Mensen die recht hadden op toeslag, lieten in 2023 naar schatting € 1,4 miljard liggen. In de rapporten heet dat ‘niet-gebruik’. Alsof je een sportschool vergeet op te zeggen. 🙄\n\nDe Belastingdienst weet meestal wat je verdient. En toch wacht de overheid tot jij het goede formulier vindt.\n\nOnze mening: heb je er recht op, dan hoor je het te krijgen. Automatisch.',
    { vraag: 'Moet toeslag vanzelf komen?', doe: 'Tot die tijd: check wat er van jou is op www.toeslagbuddy.nl. Gratis en zonder DigiD.', bron: MONITOR, tags: '#toeslagen #geld' }),
  mening('rondpompen', 'Eerst te veel premie betalen. Dan een deel terugvragen.',
    ['Je betaalt elke maand de volle zorgpremie', 'Daarna vraag je zelf een deel terug', 'En klopt je schatting niet, dan betaal je terug'],
    'Je betaalt de volle zorgpremie. Daarna vraag je een deel terug bij een andere dienst. Daarvoor moet je eerst gokken wat je dit jaar gaat verdienen. En gok je mis, dan mag je het weer terugbetalen.\n\nWie verzint zoiets? 🤯\n\nOnze mening: maak de premie lager voor wie weinig verdient en stop met geld rondpompen.',
    { vraag: 'Houden of afschaffen, die zorgtoeslag?', doe: 'Zolang hij bestaat: haal hem op. Reken het uit op www.toeslagbuddy.nl.', tags: '#zorgtoeslag #zorgpremie' }),
  mening('eigen-geld', 'Toeslag is geen gunst. Het is jouw geld.',
    ['Hypotheekrente aftrekken? Heel normaal', 'Toeslag aanvragen? Dan ‘houd je je hand op’', 'Allebei gewoon de regels van dit land'],
    'Hypotheekrente aftrekken heet slim. Toeslag aanvragen heet je hand ophouden. Rara, hoe kan dat?\n\nHet zijn allebei regels die Den Haag zelf heeft gemaakt. De een krijgt korting via de aangifte, de ander via een toeslag.\n\nOnze mening: niemand hoeft zich te schamen voor geld waar hij recht op heeft.',
    { vraag: 'Waarom kijken we hier zo anders naar?', doe: 'Kijk zonder schaamte wat er van jou is op www.toeslagbuddy.nl.', tags: '#toeslagen #hypotheekrenteaftrek' }),
  mening('opvang', 'De kinderopvangtoeslag gaat eruit. Nu de rest nog.',
    ['Plan: vanaf 2029 betaalt de overheid de opvang zelf', 'Geen voorschot en geen terugbetalen voor ouders', 'Dus het kan wel'],
    'Het kabinet wil in 2029 stoppen met de kinderopvangtoeslag. Het geld gaat dan rechtstreeks naar de opvang. De reden, volgens de staatssecretaris: het systeem is ‘te ingewikkeld’.\n\nWelkom bij de club. 👋 (De Tweede en Eerste Kamer moeten nog wel instemmen.)\n\nOnze mening: wat bij de opvang kan, kan bij zorg en huur ook. Doe het dan.',
    { vraag: 'Welke toeslag mag als eerste weg?', doe: 'Tot 2029 geldt het oude systeem. Reken je opvang uit op www.toeslagbuddy.nl.', bron: 'Bron: Rijksoverheid, 16 december 2026.', tags: '#kinderopvang #kinderopvangtoeslag' }),
  mening('ambtelijk', '‘Definitieve berekening toeslagen’. Geen mens praat zo.',
    ['Vertaling: krijg je geld of moet je betalen?', 'Zet dat dan bovenaan', 'In één zin'],
    'Je maakt de envelop open. ‘Definitieve berekening toeslagen’. Drie velletjes verder weet je nog steeds niet of je nu blij moet zijn. 😅\n\nVertaling: je krijgt nog geld, of je moet geld terugbetalen. Zet dat dan gewoon bovenaan. In één zin.\n\nOnze mening: een brief die je drie keer moet lezen, is een slechte brief. Dat ligt niet aan jou.',
    { vraag: 'Wat is de onbegrijpelijkste brief die jij ooit kreeg?', doe: 'BriefBuddy legt je brief uit in gewone taal op www.toeslagbuddy.nl.', tags: '#gewonetaal #brieven' }),
  mening('zzp', 'Ruim 1 op de 5 zelfstandigen mist zorgtoeslag. Lui? Nee.',
    ['Je moet vooraf raden wat je gaat verdienen', 'Raad je te laag, dan betaal je terug', 'Dat schrikt af, denken wij'],
    'Van de zelfstandigen met recht op zorgtoeslag vroeg ruim 1 op de 5 hem in 2023 niet aan. Ze zijn niet lui. Ze moeten vooraf raden wat ze gaan verdienen. En wie te laag raadt, betaalt terug.\n\nEen systeem voor mensen met een vast contract, in een land vol zzp’ers.\n\nOnze mening: kijk naar wat iemand vorig jaar echt verdiende, niet naar een gok.',
    { vraag: 'Zzp’er: vraag jij toeslag aan, of durf je niet?', doe: 'Reken het uit voor een goed én een slecht jaar op www.toeslagbuddy.nl.', bron: MONITOR, tags: '#zzp #ondernemers' }),
  mening('gestraft', 'Meer gaan werken? Vergeet niet om je straf door te geven.',
    ['Meer verdiend? Binnen 4 weken doorgeven', 'Vergeten? Dan kun je later terugbetalen', 'Terwijl je loon al bekend is'],
    'Je krijgt loonsverhoging. Gefeliciteerd! 🎉 Nu heb je vier weken om dat zelf door te geven. Vergeet je het, dan kun je later toeslag terugbetalen.\n\nTerwijl je werkgever je loon elke maand al aan de Belastingdienst doorgeeft.\n\nOnze mening: laat systemen met elkaar praten en val mensen niet lastig met iets wat de overheid al weet.',
    { vraag: 'Ben jij weleens verrast door een terugbetaling?', doe: 'Voorkom het: check je voorschot op www.toeslagbuddy.nl.', tags: '#loonsverhoging #toeslagen' }),
];

/** Eén mening per week; week 12 (rond 1 januari 2027) begint vooraan. */
export const meningVoorWeek = (w) => MENINGEN[((w - 12) % MENINGEN.length + MENINGEN.length) % MENINGEN.length];
