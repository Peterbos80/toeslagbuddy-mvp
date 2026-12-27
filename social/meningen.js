// Berichten met een standpunt: hier zegt ToeslagBuddy wat beter kan aan toeslagen.
// Regels voor deze berichten (docs/instagram.md, 'Toon'):
//  - duidelijk en zakelijk: één standpunt, met de reden erbij en iets wat je zelf kunt doen;
//  - niet polariserend: geen schuldige aanwijzen, geen groepen tegenover elkaar zetten, geen spot of straattaal,
//    geen partij, politicus of ambtenaar;
//  - er staat altijd bij dat het een mening is, en elk getal en citaat heeft een officiële bron;
//  - een plan heet een plan zolang de Tweede en Eerste Kamer niet hebben ingestemd;
//  - de vraag aan het eind gaat over ervaringen of ideeën, niet over voor of tegen.
// Cijfers: Monitor niet-gebruik toeslagen 2021-2023 (Panteia, 18-11-2026), tabel 1 en 2:
//   € 1.409 miljoen niet benut in 2023; 680.655 mensen misten zorgtoeslag en 4.664.704 kregen die wel; zelfstandigen 21,9%.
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
    { soort: 'cta', titel: vraag, sub: 'Laat het weten in de reacties', knop: 'toeslagbuddy.nl' },
  ],
  caption: `${titel}\n\n${tekst}\n\n${vraag} 👇\n\n👉 ${doe}${bron ? `\n\n${bron}` : ''}\n\n${tags} #toeslagbuddy`,
});

export const MENINGEN = [
  mening('vanzelf', 'Zorgtoeslag komt niet vanzelf. Dat zou wel mooi zijn.',
    ['Je moet zorgtoeslag zelf aanvragen', 'Naar schatting 680.000 mensen misten die in 2023', 'Je weet niet altijd dat je er recht op hebt'],
    'Zorgtoeslag krijg je pas als je die zelf aanvraagt. Naar schatting 680.000 mensen hadden er in 2023 recht op, maar vroegen die niet aan.\n\nOnze mening: heb je recht op toeslag, dan zou je daar vanzelf bericht over moeten krijgen. Dat scheelt zoeken, en zo mist niemand iets.',
    { vraag: 'Hoe kwam jij erachter dat je recht had op toeslag?', doe: 'Wil je het voor jezelf nakijken? Dat kan gratis en zonder DigiD op www.toeslagbuddy.nl.', bron: MONITOR, tags: '#toeslagen #zorgtoeslag' }),
  mening('eenvoudiger', 'Toeslagen mogen eenvoudiger. Dat vindt de overheid zelf ook.',
    ['Een hervorming blijft ‘noodzakelijk’', 'Die komt ‘niet op korte termijn’', 'Tot die tijd helpt het om je gegevens goed bij te houden'],
    'In een brief aan de Tweede Kamer staat dat een hervorming van de toeslagen ‘noodzakelijk’ blijft, maar dat die ‘niet op korte termijn’ komt. Dienst Toeslagen werkt intussen aan minder terugbetalingen.\n\nOnze mening: hoe minder je zelf hoeft bij te houden, hoe minder er misgaat. Daar heeft iedereen iets aan.',
    { vraag: 'Wat zou jij als eerste makkelijker maken?', doe: 'Voorkom nu al dat je moet terugbetalen: check je voorschot op www.toeslagbuddy.nl.', bron: 'Bron: Stand van zaken Dienst Toeslagen, juli 2026.', tags: '#toeslagen #terugbetalen' }),
  mening('miljard', '€ 1,4 miljard aan toeslag bleef liggen. Dat kan beter.',
    ['Naar schatting € 1,4 miljard in één jaar', 'Meer dan de helft daarvan is zorgtoeslag', 'Nakijken kost je ongeveer 2 minuten'],
    'Mensen die recht hadden op toeslag, lieten in 2023 naar schatting samen € 1,4 miljard liggen. Dat kan komen doordat je niet weet dat het kan, of doordat aanvragen lastig lijkt.\n\nOnze mening: duidelijke uitleg hoort net zo gewoon te zijn als de regeling zelf. Daar werken wij elke dag aan.',
    { vraag: 'Ken jij iemand die dit moet weten?', doe: 'Stuur het door, of kijk zelf op www.toeslagbuddy.nl. Gratis en zonder DigiD.', bron: MONITOR, tags: '#toeslagen #geldzaken' }),
  mening('premie', 'Zorgpremie en zorgtoeslag: dat kan met minder stappen.',
    ['Je betaalt elke maand de hele zorgpremie', 'De toeslag vraag je apart aan', 'Verandert je inkomen, dan geef je dat zelf door'],
    'Je betaalt elke maand je zorgpremie. Daarna krijg je een deel terug als zorgtoeslag, op basis van het inkomen dat je zelf vooraf schat.\n\nOnze mening: hoe minder stappen daartussen zitten, hoe minder er misgaat. Eén duidelijk overzicht per huishouden zou al veel schelen.',
    { vraag: 'Weet jij wat jouw zorgverzekering kost na aftrek van de toeslag?', doe: 'Reken het uit op www.toeslagbuddy.nl.', tags: '#zorgtoeslag #zorgpremie' }),
  mening('recht', 'Toeslag aanvragen is heel gewoon. Je hebt er recht op.',
    ['Ruim 4,6 miljoen mensen kregen in 2023 zorgtoeslag', 'Ook met een baan of een klein bedrijf kan het', 'Aanvragen doe je bij Dienst Toeslagen'],
    'Sommige mensen vinden het ongemakkelijk om toeslag aan te vragen. Dat hoeft niet. Ruim 4,6 miljoen mensen kregen in 2023 zorgtoeslag. Ook met een baan kun je er recht op hebben.\n\nOnze mening: toeslag is een regeling zoals alle andere. Voldoe je aan de voorwaarden, dan is het geld voor jou bedoeld.',
    { vraag: 'Wat hielp jou om het toch te regelen?', doe: 'Kijk in 2 minuten waar je recht op hebt op www.toeslagbuddy.nl.', bron: 'Bron: Monitor niet-gebruik toeslagen (cijfers over 2023).', tags: '#toeslagen #zorgtoeslag' }),
  mening('opvang', 'Kinderopvang zonder terugbetalen. Dat vinden wij een goed plan.',
    ['Plan: vanaf 2029 betaalt de overheid de opvang rechtstreeks', 'Ouders hoeven dan geen toeslag meer aan te vragen', 'De Tweede en Eerste Kamer moeten nog instemmen'],
    'Er ligt een plan om de kinderopvangtoeslag in 2029 te vervangen. De overheid betaalt dan rechtstreeks aan de opvang. De Tweede en Eerste Kamer moeten nog instemmen.\n\nOnze mening: ouders die vooraf weten waar ze aan toe zijn, dat is winst. Minder regelen en geen zorgen over terugbetalen.',
    { vraag: 'Wat zou dit voor jouw gezin schelen?', doe: 'Tot die tijd geldt de kinderopvangtoeslag. Reken hem uit op www.toeslagbuddy.nl.', bron: 'Bron: Rijksoverheid, 16 december 2026.', tags: '#kinderopvang #kinderopvangtoeslag' }),
  mening('brieven', 'Een brief over geld moet je in één keer begrijpen.',
    ['Krijg je geld, of moet je betalen?', 'Hoeveel, en wanneer?', 'Wat moet je nu doen?'],
    'Een brief over geld moet drie vragen meteen beantwoorden: krijg ik iets of moet ik betalen, hoeveel is het, en wat moet ik nu doen?\n\nOnze mening: die antwoorden horen bovenaan, in gewone taal. Moet je een brief drie keer lezen, dan ligt dat niet aan jou.',
    { vraag: 'Welk woord in een brief zou jij graag vervangen?', doe: 'Snap je een brief niet? BriefBuddy legt hem uit in gewone taal op www.toeslagbuddy.nl.', tags: '#gewonetaal #brieven' }),
  mening('zzp', 'Ruim 1 op de 5 zelfstandigen mist zorgtoeslag. Dat is zonde.',
    ['Je moet vooraf je inkomen schatten', 'Dat is lastig als elke maand anders is', 'Bijstellen mag het hele jaar door'],
    'Van de zelfstandigen die recht hadden op zorgtoeslag, vroeg ruim 1 op de 5 die in 2023 niet aan. Je inkomen vooraf schatten is ook lastig als elke maand anders is.\n\nOnze mening: de regels mogen beter passen bij mensen met een wisselend inkomen. Tot die tijd helpt het om je schatting een paar keer per jaar bij te stellen.',
    { vraag: 'Ondernemer: hoe schat jij je inkomen?', doe: 'Reken het uit voor een goed en een minder goed jaar op www.toeslagbuddy.nl.', bron: MONITOR, tags: '#zzp #ondernemers' }),
  mening('doorgeven', 'Loonsverhoging? Geef het door, dan voorkom je een rekening.',
    ['Geef een ander inkomen binnen 4 weken door', 'Dan klopt je voorschot weer', 'Zo hoef je later minder terug te betalen'],
    'Meer gaan verdienen is goed nieuws. Geef het wel binnen vier weken door bij Dienst Toeslagen. Dan past je voorschot weer bij je inkomen en voorkom je dat je later moet terugbetalen.\n\nOnze mening: het zou mooi zijn als dit vanzelf ging. Je werkgever geeft je loon tenslotte al door aan de Belastingdienst.',
    { vraag: 'Heb jij een vast moment om je toeslag na te kijken?', doe: 'Check je voorschot op www.toeslagbuddy.nl.', tags: '#loonsverhoging #toeslagen' }),
];

/** Eén mening per week; week 12 (rond 1 januari 2027) begint vooraan. */
export const meningVoorWeek = (w) => MENINGEN[((w - 12) % MENINGEN.length + MENINGEN.length) % MENINGEN.length];
