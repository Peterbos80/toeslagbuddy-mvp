// Helder in nood: als iemand geen eten heeft, zijn huis dreigt te verliezen,
// niet veilig is of aan zelfdoding denkt, gaat hulp van mensen voor op elk
// antwoord over toeslagen. Vaste teksten, geen taalmodel; werkt in Node en in
// de browser. Er wordt niets verstuurd en niets geteld over de inhoud.
//
// Nummers, gecontroleerd op 29 december 2026:
// 113, gratis, anoniem, 24/7 rijksoverheid.nl, contactgids 'Stichting 113 Zelfmoordpreventie'
// 0800-0113                 folder 'Algemene Folder 113 Zelfmoordpreventie' van 113.nl
// 0800-2000 (Veilig Thuis)  rijksoverheid.nl, 'Wat moet ik doen bij huiselijk geweld?'
// 0800-8115 (Geldfit)       rijksoverheid.nl, 'Schulden aanpakken'
// 112                       rijksoverheid.nl, 'Alarmnummer 112'
// Afsluiten van energie: de regels en bronnen staan op /warmterekening-niet-betalen/

const HUISHOUD = '(stroom|gas|licht|energie|water|elektriciteit|elektra|verwarming|warmte|stadsverwarming)';

export const NOOD = [
  {
    id: 'zelfdoding',
    re: [
      /\b(zelfmoord\w*|zelfdoding\w*|suicid\w*|levensmoe|kill myself|want to die|end my life)\b/,
      /\bmezelf (van kant|iets aan ?(te )?doen|ophangen|doodmaken|wat aan ?doen)\b|\bvan kant (maken|maak)\b/,
      /\b(wil|wilde|wou|willen|wilt|liever|was) (ik |maar |echt |gewoon |liever |nu )*(dood|doodgaan|er niet meer zijn|niet meer wakker worden)\b/,
      /\buit het leven (stappen|gaan)\b|\beinde? (maken )?aan (mijn|me|mn|zijn|haar) leven\b|\ber (gewoon |maar )?(een )?einde? aan (maken|maak|te maken)\b/,
      /\b(niet meer|niet langer|geen zin meer( om te| in het)?) (willen |wil )?(te )?leven\b|\bleven\b.{0,25}\b(hoeft|geen zin|zinloos)\b|\bhoeft\b.{0,15}\bleven\b/,
      /\bzie het (echt |gewoon |allemaal )*niet meer zitten\b|\b(trek|kan) (het|dit) (echt |gewoon |allemaal )*niet meer( aan)?$|^ik kan (echt )?niet meer$/,
    ],
    kop: 'Praat nu met iemand',
    tekst: 'Wat naar dat het zo zwaar is. Denk jij, of iemand om je heen, aan zelfdoding? Bel dan 113. Je praat anoniem met iemand die luistert, dag en nacht.',
    bellen: [['Bel gratis 113', '113'], ['Of bel 0800-0113', '08000113']],
    stappen: ['Is er nu direct gevaar? Bel 112.', 'Ben je liever niet alleen? Bel iemand die je vertrouwt, of je huisarts.'],
    slot: 'Spelen er ook geldzorgen? Die zijn op te lossen, samen met iemand. Geldfit helpt gratis: <a href="tel:08008115">0800 8115</a>. Dat kan ook later.',
  },
  {
    id: 'geweld',
    re: [
      /^(112|help 112|bel 112)$/,
      /\b(huiselijk geweld|mishandel\w*|verkracht\w*|aangerand|gestalkt)\b/,
      /\b(word|wordt|ben|werd) (thuis |vaak |weer )*(geslagen|bedreigd|geschopt)\b|\b(slaat|schopt|bedreigt|stalkt) (me|mij|ons|mijn kind\w*)\b/,
      /\bbang (voor|van) (mijn|me|mn) (man|vrouw|ex|vriend|vriendin|partner|vader|moeder|zoon|broer)\b|\b(niet veilig|onveilig) thuis\b|\bthuis (niet veilig|onveilig)\b/,
    ],
    kop: 'Jouw veiligheid gaat voor',
    tekst: 'Is er nu gevaar? Bel 112. Is het minder dringend, maar ben je niet veilig of bang voor iemand? Bel dan Veilig Thuis. Dat is gratis. Zij geven advies en helpen je verder, ook als je iets ziet bij een ander.',
    bellen: [['Bel 112', '112'], ['Veilig Thuis: 0800-2000', '08002000']],
    stappen: [],
    slot: '',
    bron: ['Rijksoverheid: wat doen bij huiselijk geweld?', 'https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/huiselijk-geweld/vraag-en-antwoord/huiselijk-geweld/wat-moet-ik-doen-bij-huiselijk-geweld'],
  },
  {
    id: 'eten',
    re: [
      /\b(geen|niks|niets|onvoldoende|te weinig|weinig|amper|nauwelijks)\b.{0,25}\b(eten|boodschappen|brood|luiers|babyvoeding)\b/,
      /\b(eten|boodschappen|luiers)\b.{0,20}\bniet\b.{0,20}\b(kopen|betalen|halen)\b|\bniet\b.{0,12}\b(eten|boodschappen)\b.{0,10}\b(kopen|betalen)\b/,
      /\b(honger|voedselbank|voedselhulp|voedselpakket|no food|hungry|food bank)\b/,
    ],
    kop: 'Geen geld voor eten? Vraag vandaag hulp',
    tekst: 'Wacht niet tot je toeslag binnenkomt. Dit kun je nu doen:',
    bellen: [['Geldfit, gratis: 0800-8115', '08008115']],
    stappen: ['Bel je gemeente en zeg: “Ik heb geen geld voor eten.” Vraag naar noodhulp, de voedselbank en bijzondere bijstand.', 'Lukt bellen niet? Loop binnen bij het wijkteam, of vraag je huisarts of de school van je kind om hulp.', 'Kijk daarna samen met mij welke toeslagen je nog kunt krijgen.'],
    links: [['/regelingen-gemeente/', 'Zoek hulp van je gemeente']],
    doel: ['recht', 'Reken mijn toeslagen uit'],
    slot: '',
    bron: ['Rijksoverheid: schulden aanpakken', 'https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken'],
  },
  {
    id: 'huis',
    re: [
      /\b(huisuitzetting|uithuiszetting|ontruim\w*|huurachterstand|dakloos|dakloze|evict\w*|homeless)\b/,
      /\b(uit|kwijt)\b.{0,12}\b(mijn|me|mn|ons|onze) (huis|woning)\b.{0,12}\b(gezet|zetten|moet|moeten)\b|\b(ik|we|wij)\b.{0,25}\bhuis uit (gezet|moet|moeten)\b|\b(raak|raken|verlies|verliezen)\b.{0,12}\b(mijn|ons|onze) (huis|woning)\b/,
      /\buit (het )?(huis|de woning) (gezet|gegooid|gestuurd)\b|\b(ik moet|we moeten|wij moeten)\b.{0,20}\b(huis|woning) uit\b/,
      /\b(sta|staan|slaap|slapen|kom|komen|beland|leef)\b.{0,20}\bop straat\b|\bop straat (sta|staan|gezet|slaap|slapen|kom|komen|beland|leven)\b|\bslaap in (mijn|de|me) auto\b|\bgeen (slaapplek|dak boven)\b/,
    ],
    kop: 'Je huis kwijt of bijna kwijt? Bel vandaag',
    tekst: 'Wacht niet af. Hoe eerder je belt, hoe meer er nog te regelen is.',
    bellen: [['Geldfit, gratis: 0800-8115', '08008115']],
    stappen: ['Bel je gemeente en zeg dat je je huis dreigt te verliezen, of nu geen slaapplek hebt. Vraag naar schuldhulp en opvang.', 'Bel je verhuurder of de deurwaarder. Vraag om een betalingsregeling en laat de afspraak op papier zetten.', 'Laat een brief van de rechtbank of deurwaarder niet liggen. Reageer vóór de datum die erin staat.'],
    links: [['/brief-deurwaarder/', 'Brief van een deurwaarder'], ['/regelingen-gemeente/', 'Zoek hulp van je gemeente']],
    doel: ['betalen', 'Zoek uit wat ik kan doen'],
    slot: '',
    bron: ['Rijksoverheid: schulden aanpakken', 'https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken'],
  },
  {
    id: 'afsluiting',
    // 'Een contract afsluiten' en vragen als 'mag mijn warmtebedrijf afsluiten?' horen hier niet bij
    niet: /\b(contract|verzekering|abonnement|lening|hypotheek)\b|^(mag|kan|wanneer|welke|hoe)\b/,
    re: [
      new RegExp(`\\b${HUISHOUD}\\b.{0,40}\\b(afgesloten|afsluiten|afsluit|afgesloten|af)\\b|\\b(afgesloten|afsluiten|afsluiting)\\b.{0,30}\\b${HUISHOUD}\\b`),
      new RegExp(`\\bsluit(en)?\\b.{0,30}\\b${HUISHOUD}\\b.{0,12}\\baf\\b|\\b(zit|zitten|leef|leven)\\b.{0,12}\\b(zonder|geen) ${HUISHOUD}\\b`),
    ],
    kop: 'Word je afgesloten? Bel vandaag je leverancier',
    tekst: 'Vraag om een betalingsregeling. Zolang je bij energie of warmte in overleg bent en je aan de afspraken houdt, mag je leverancier je niet afsluiten.',
    bellen: [['Geldfit, gratis: 0800-8115', '08008115']],
    stappen: ['Bel je leverancier. Zeg dat je wilt betalen en een regeling vraagt. Zet het ook in een mail.', 'Vraag schuldhulp aan bij je gemeente en stuur het bewijs naar je leverancier.', 'Gaat het om water? Bel dan meteen je waterbedrijf en je gemeente.'],
    links: [['/warmterekening-niet-betalen/', 'Zo voorkom je afsluiting'], ['/noodfonds-energie/', 'Steun voor je energierekening']],
    doel: ['betalen', 'Zoek uit wat ik kan doen'],
    slot: '',
  },
  {
    id: 'geldnood',
    re: [
      /\b(bankrekening|rekening)\b.{0,20}\b(leeggehaald|geblokkeerd|geplunderd|leeg)\b|\bbeslag\b.{0,20}\b(bankrekening|rekening|toeslag\w*|uitkering)\b/,
      /\b(overal|alleen maar|zoveel|zo veel|hoge|grote|enorme) schulden\b|\b(diep |tot over mijn oren )?in de schulden\b|\bschulden\b.{0,30}\b(weet het niet|geen uitweg|hopeloos|gek van|wakker)\b/,
      /\bgeen (geld|cent|rooie cent)\b.{0,15}\b(meer|over|voor (mijn |de )?(medicijnen|medicatie|dokter|huisarts|tandarts))\b|\bgin geld\b|\b(blut|platzak|zwart zaad|kan niet rondkomen|kom niet rond)\b|\bgeld is op\b/,
      /\bga er ?aan onderdoor\b|\b(red|redden) (het|dit) (echt |financieel |gewoon )*niet meer\b/,
    ],
    kop: 'Je hoeft dit niet alleen op te lossen',
    tekst: 'Bij geldzorgen is er gratis hulp. Hoe eerder je belt, hoe meer er kan.',
    bellen: [['Geldfit, gratis: 0800-8115', '08008115']],
    stappen: ['Bel Geldfit. Zij luisteren en zeggen wat jouw eerste stap is.', 'Vraag schuldhulp aan bij je gemeente. Dat is gratis.', 'Stel de dokter niet uit: voor de huisarts geldt geen eigen risico.'],
    links: [['/regelingen-gemeente/', 'Zoek hulp van je gemeente'], ['/brief-uitleggen/', 'Laat mijn brief uitleggen']],
    doel: ['betalen', 'Zoek uit wat ik kan doen'],
    slot: '',
    bron: ['Rijksoverheid: schulden aanpakken', 'https://www.rijksoverheid.nl/themas/recht-veiligheid-en-defensie/schulden/schulden-aanpakken'],
  },
];

/** Herkent een noodsituatie in een (genormaliseerde) vraag; null als die er niet is. */
export function noodIn(tekst) {
  return NOOD.find((n) => !(n.niet && n.niet.test(tekst)) && n.re.some((re) => re.test(tekst))) || null;
}
