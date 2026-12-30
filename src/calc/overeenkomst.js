// De verwerkersovereenkomst voor het CRM, in gewone taal. Dezelfde tekst staat op de site, in het CRM en in het
// beheer. Artikel 28 AVG schrijft voor wat erin moet; test/overeenkomst.test.js loopt die punten na.
// Verandert er één letter? Dan hoort er een nieuwe VERSIE bij, en tekent de eigenaar in /beheer/ opnieuw.
export const VERSIE = '2027-02';
export const TITEL = 'Verwerkersovereenkomst CRM ToeslagBuddy';

export const DELEN = [
  ['Wie spreken dit af?', [
    'Het kantoor dat hieronder tekent. Het kantoor bepaalt waarom en hoe er gegevens van cliënten worden gebruikt. De wet noemt dat de verwerkingsverantwoordelijke.',
    'Peter Bos, die als particulier ToeslagBuddy aanbiedt op www.toeslagbuddy.nl. Hij bewaart de gegevens in opdracht van het kantoor. De wet noemt dat de verwerker. Hieronder heet hij ToeslagBuddy. ToeslagBuddy is bereikbaar via info@toeslagbuddy.nl.',
  ]],
  ['1. Waar gaat het over?', [
    'Het kantoor gebruikt het CRM van ToeslagBuddy om bij te houden of de toeslagen van cliënten kloppen. Daarbij bewaart ToeslagBuddy gegevens van cliënten. Welke gegevens dat zijn, staat in bijlage 1.',
    'De overeenkomst begint zodra het kantoor tekent. Hij geldt tot alle gegevens van het kantoor zijn gewist.',
  ]],
  ['2. Alleen in opdracht van het kantoor', [
    'ToeslagBuddy gebruikt de gegevens alleen om het CRM te laten werken, en alleen zoals het kantoor dat schriftelijk opdraagt. Deze overeenkomst en wat het kantoor in het CRM doet, zijn die opdracht. Dat geldt ook voor het doorgeven van gegevens aan landen buiten de Europese Economische Ruimte.',
    'Verplicht de wet ToeslagBuddy tot iets anders? Dan vertelt ToeslagBuddy dat eerst aan het kantoor, tenzij die wet dat verbiedt.',
    'Denkt ToeslagBuddy dat een opdracht in strijd is met de AVG of een andere privacywet? Dan zegt ToeslagBuddy dat meteen.',
    'ToeslagBuddy gebruikt de gegevens nooit voor zichzelf. Dus niet voor reclame, niet om te verkopen en niet om een AI-model te trainen.',
  ]],
  ['3. Geheimhouding', [
    'Iedereen die namens ToeslagBuddy bij de gegevens kan, moet ze geheimhouden. Dat blijft zo als de overeenkomst is afgelopen.',
  ]],
  ['4. Beveiliging', [
    'ToeslagBuddy beveiligt de gegevens op een manier die past bij het risico, zoals artikel 32 van de AVG vraagt. De maatregelen staan in bijlage 2. ToeslagBuddy mag ze verbeteren, maar niet verzwakken.',
    'Het kantoor zorgt zelf voor een sterk kantoorwachtwoord, bewaart de herstelcode veilig, en haalt collega’s weg die vertrekken. Raakt het kantoor het wachtwoord én de herstelcode kwijt, dan kan niemand de gegevens nog lezen, ook ToeslagBuddy niet.',
  ]],
  ['5. Andere bedrijven die helpen', [
    'Het kantoor geeft algemene toestemming voor de bedrijven in bijlage 3. Zij heten subverwerkers.',
    'Wil ToeslagBuddy een bedrijf toevoegen of vervangen? Dan krijgt het kantoor minstens 30 dagen van tevoren een mail. Het kantoor mag bezwaar maken. Komen we er niet uit, dan mag het kantoor meteen en gratis stoppen.',
    'ToeslagBuddy spreekt met deze bedrijven dezelfde bescherming af als in deze overeenkomst. Houdt zo’n bedrijf zich er niet aan, dan is ToeslagBuddy daarvoor aansprakelijk tegenover het kantoor.',
  ]],
  ['6. Rechten van cliënten', [
    'Een cliënt mag zijn gegevens inzien, laten verbeteren, laten wissen, meenemen, of vragen om ze minder te gebruiken. Het kantoor regelt dat zelf in het CRM: alles is daar te bekijken, te wijzigen, te downloaden en te wissen.',
    'Lukt iets niet, dan helpt ToeslagBuddy binnen 10 werkdagen. Vraagt een cliënt het aan ToeslagBuddy, dan stuurt ToeslagBuddy de vraag door naar het kantoor.',
  ]],
  ['7. Hulp bij andere plichten', [
    'ToeslagBuddy helpt het kantoor met informatie als het kantoor een risico-onderzoek (DPIA) doet, overlegt met de Autoriteit Persoonsgegevens, of moet laten zien dat de beveiliging klopt.',
  ]],
  ['8. Als er iets misgaat', [
    'Ontdekt ToeslagBuddy een datalek? Dan krijgt het kantoor daarover zonder onredelijke vertraging een mail, uiterlijk 48 uur na de ontdekking. Daarin staat wat er is gebeurd, om welke gegevens en hoeveel mensen het ongeveer gaat, wat de gevolgen kunnen zijn, en wat ToeslagBuddy doet. Is nog niet alles bekend, dan volgt de rest zo snel mogelijk.',
    'Het kantoor beslist of het lek gemeld moet worden aan de Autoriteit Persoonsgegevens en aan cliënten.',
  ]],
  ['9. Als het stopt', [
    'Het kantoor kan altijd stoppen. Eerst kan het alle gegevens downloaden. Daarna wist het kantoor alles met één knop, of ToeslagBuddy doet het.',
    'Loopt de gratis maand af en gaat het kantoor niet door? Dan kan het kantoor nog 30 dagen lezen, downloaden en wissen. Daarna wist ToeslagBuddy de gegevens binnen 7 dagen. In reservekopieën zijn ze uiterlijk 30 dagen later weg.',
    'Alleen als de wet dat eist, bewaart ToeslagBuddy iets langer. De getekende overeenkomst zelf blijft 5 jaar na het einde bewaard.',
  ]],
  ['10. Controleren of het klopt', [
    'ToeslagBuddy geeft het kantoor alle informatie die nodig is om te laten zien dat artikel 28 van de AVG wordt nageleefd.',
    'Het kantoor mag dit ook zelf controleren of een onafhankelijke deskundige laten controleren. Dat kan één keer per jaar, of vaker als er een goede reden voor is. Het kantoor vraagt het minstens 14 dagen van tevoren aan en betaalt de eigen kosten.',
  ]],
  ['11. Aansprakelijkheid', [
    'Voor schade van cliënten geldt artikel 82 van de AVG. Daar verandert deze overeenkomst niets aan.',
    'Tussen het kantoor en ToeslagBuddy geldt een maximum. Zolang het gebruik gratis is, vergoedt ToeslagBuddy hoogstens € 500 in totaal. Betaalt het kantoor, dan is het maximum het bedrag dat het kantoor in de 12 maanden vóór de schade betaalde. Is dat minder dan € 500, dan geldt € 500. Het maximum geldt niet bij opzet of bewuste roekeloosheid.',
  ]],
  ['12. Wijzigen, recht en tekenen', [
    'Verandert de overeenkomst, dan krijgt het kantoor de nieuwe tekst te zien. Die geldt pas als het kantoor er opnieuw voor tekent.',
    'Het Nederlandse recht geldt. Komen we er samen niet uit, dan beslist de Nederlandse rechter.',
    'Tekenen gaat online. We leggen vast wie tekent, met welke functie en welk e-mailadres, wanneer, en welke tekst. Wie tekent, verklaart dat hij of zij dat namens het kantoor mag doen. Het kantoor kan de getekende overeenkomst altijd bekijken en downloaden in het CRM, bij Kantoor beheren.',
  ]],
  ['Bijlage 1. Om welke gegevens gaat het?', [
    'Van wie: cliënten van het kantoor, hun partner, kinderen en huisgenoten, contactpersonen bij instanties, en medewerkers van het kantoor.',
    'Welke gegevens: naam of dossiernummer, gemeente, contactgegevens, leeftijd, huishouden, inkomen, vermogen, huur, toeslagen, inkomsten en uitgaven, schulden, afspraken, taken en notities.',
    'Niet de bedoeling: een BSN, een kopie van een identiteitsbewijs, wachtwoorden, of gegevens over gezondheid, geloof of strafzaken. Het kantoor zet die niet in het CRM.',
    'Waarvoor: nakijken of toeslagen en regelingen kloppen, en bijhouden wat er nog moet gebeuren.',
    'Hoe lang: zolang het kantoor het CRM gebruikt, en daarna zoals in punt 9 staat.',
  ]],
  ['Bijlage 2. Beveiliging', [
    'De gegevens van cliënten worden in de browser van het kantoor versleuteld (AES-256) voordat ze naar de server gaan. De sleutel hangt aan het kantoorwachtwoord. Dat wachtwoord komt nooit bij ToeslagBuddy. ToeslagBuddy ziet dus alleen onleesbare tekst.',
    'Laat het kantoor een cliënt zelf vragen invullen met een link? Dan worden de antwoorden op het apparaat van de cliënt versleuteld. Alleen het kantoor kan ze openen. Een link werkt één keer en hoogstens 14 dagen. Neemt het kantoor de antwoorden over, dan zijn ze van de server gewist. Anders gebeurt dat na 30 dagen.',
    'Wel leesbaar voor ToeslagBuddy: de naam van het kantoor, e-mailadressen van medewerkers, tijdstippen, en hoeveel cliënten, taken, notities en links er zijn.',
    'Inloggen kan alleen met een code per e-mail én een code uit een app op de telefoon.',
    'Elk kantoor heeft een eigen afgeschermde plek in de database. Een logboek houdt bij wie het CRM opent en wijzigt. De eigenaar van het kantoor kan dat zien.',
    'Van alles wat verandert, bewaart de server 14 dagen hoe het aan het begin van de dag was. Ook dat is versleuteld. De eigenaar van het kantoor kan daarmee zelf een eerdere dag terugzetten. ToeslagBuddy bewaart geen kopie op een andere plek. Het kantoor downloadt daarom elke maand zelf een kopie.',
    'Na een half uur zonder gebruik gaat het CRM op slot. De verbinding is altijd versleuteld.',
    'Op de pagina’s van het CRM staan geen advertenties en geen scripts van anderen. Elke nieuwe versie wordt eerst automatisch getest.',
  ]],
  ['Bijlage 3. Bedrijven die helpen', [
    'Supabase (Amerikaans bedrijf): database en inloggen. De gegevens staan in Frankfurt, Duitsland. De gegevens van cliënten zijn al versleuteld als ze daar aankomen. Voor toegang vanuit de Verenigde Staten gelden de standaardcontractbepalingen van de Europese Commissie.',
    'Brevo (Frankrijk): verstuurt de inlogcodes en mails over het account. Krijgt alleen de naam van het kantoor en het e-mailadres van medewerkers, geen gegevens van cliënten.',
    'GitHub (Amerikaans bedrijf): levert de bestanden van de website. Krijgt het IP-adres van de bezoeker, geen gegevens van cliënten. GitHub valt onder het EU-VS-privacykader.',
  ]],
];

/** De tekst waar beide partijen voor tekenen, precies zoals hij wordt vastgelegd. */
export const tekst = () => [`${TITEL}`, `Versie ${VERSIE}`, ...DELEN.flatMap(([kop, alineas]) => ['', kop, ...alineas])].join('\n');
export async function afdruk(t = tekst()) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const dag = (d) => new Date(d).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
/** De getekende versie als los document, met wie er wanneer tekende. */
export const getekend = (o) => `${o.tekst}

Getekend
Namens het kantoor: ${o.kantoor}
Door: ${o.naam}, ${o.functie}
Op: ${dag(o.getekend)}

Namens ToeslagBuddy: ${o.eigenaar}
Op: ${dag(o.eigenaar_op)}

Controlecode van de tekst (SHA-256): ${o.afdruk}
`;

const veilig = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Hetzelfde document als bestand dat je kunt openen, printen en bewaren. */
export const alsBestand = (o) => `<!DOCTYPE html><html lang="nl"><meta charset="utf-8"><title>${TITEL}</title><style>body{font:16px/1.6 sans-serif;max-width:44em;margin:3em auto;padding:0 1em}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}</style><pre>${veilig(getekend(o))}</pre></html>`;
