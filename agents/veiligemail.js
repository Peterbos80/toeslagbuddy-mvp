// Phishingtoets: lijkt een bericht op een nepmail, dan gaat het niet weg. Oplichters doen zich vaak
// voor als Dienst Toeslagen, dus juist wij moeten herkenbaar anders zijn: zeggen wie we zijn en dat we
// niet van de overheid zijn, geen haast, niets vragen, alleen links naar onze eigen site, geen bijlage.
// Geldt voor elke mail: nieuwsberichten, antwoorden, de mailreeks en herinneringen (test/veiligemail.test.js).
export const CONTROLEPAGINA = 'https://www.toeslagbuddy.nl/over/#mail';
export const EERLIJK = 'We horen niet bij de overheid of Dienst Toeslagen. We vragen nooit om DigiD, een BSN, bankgegevens of geld, en sturen geen bijlagen.';
export const NATREKKEN = `Is deze mail echt van ons? Dat ziet u op ${CONTROLEPAGINA}`;

const EIGEN = /^https:\/\/www\.toeslagbuddy\.nl(\/|$)/;
const REGELS = [
  ['vraagt om gegevens of geld', /\b(log(t|gen)? (hier |nu )?in|inloggen|digid|wachtwoord|pincode|bsn|burgerservicenummer|iban|rekeningnummer|bankgegevens|creditcard|overmaken|betaallink|betaalverzoek|tikkie|verifieer|verificatie)\b/i],
  ['vraagt om iets te bevestigen', /\bbevestig (nu |direct )?(uw|je|jouw) (gegevens|account|identiteit|rekening)\b/i],
  ['zet onder druk', /\b(dringend|met spoed|onmiddellijk|per direct|laatste (kans|waarschuwing|aanmaning)|binnen (24|48) uur|geblokkeerd|opgeschort|actie vereist|verloopt (vandaag|morgen))\b/i],
  ['belooft geld', /\b(u heeft|je hebt) (nog )?(recht op )?(een )?(teruggave|terugbetaling|prijs gewonnen|geld tegoed)\b|\bgegarandeerd\b/i],
  ['zegt “klik hier”', /\bklik (hier|nu|op (deze|de|onderstaande) (link|knop))\b/i],
  ['bevat opmaak of code', /<[a-z!/][^>]*>|data:[a-z]+\/|javascript:/i],
];

/** Lijst met redenen waarom dit bericht verdacht oogt; leeg = mag weg. antwoord: reactie op een mail van een ander. */
export function mailfouten({ onderwerp, tekst, antwoord = false }) {
  const kop = String(onderwerp || ''), uit = [], rest = String(tekst || '').replaceAll(EERLIJK, ' ');
  for (const [naam, re] of REGELS) if (re.test(rest) || (!antwoord && re.test(kop))) uit.push(naam);
  const links = [...new Set(rest.match(/\b[a-z][a-z0-9+.-]*:\/\/[^\s<>"')]+/gi) || [])];
  if (links.some((l) => !EIGEN.test(l))) uit.push('linkt naar een andere website');
  if (links.length > 3) uit.push('heeft te veel links');
  if (String(tekst || '').length > 6000) uit.push('is te lang');
  if (!/ToeslagBuddy/.test(rest) || !/Peter Bos/.test(rest)) uit.push('zegt niet wie de afzender is');
  if (!String(tekst || '').includes(EERLIJK)) uit.push('zegt niet dat we niet van de overheid zijn');
  if (!rest.includes(CONTROLEPAGINA)) uit.push('is niet na te trekken');
  if (!antwoord) {
    if (kop.length < 10 || kop.length > 80) uit.push('heeft een te kort of te lang onderwerp');
    if (/^\s*(re|fw|fwd|antw):/i.test(kop)) uit.push('doet of het een antwoord is');
    if (/[!€$]|[A-Z]{5,}/.test(kop)) uit.push('heeft een schreeuwerig onderwerp');
    if (/dienst toeslagen|belastingdienst|overheid|\bsvb\b|\buwv\b/i.test(kop)) uit.push('noemt een overheidsdienst in het onderwerp');
  }
  return uit;
}

/** Tussen twee berichten zit een halve tot anderhalve minuut, nooit een vast ritme. */
export const pauze = (toeval = Math.random) => 30000 + Math.round(toeval() * 60000);
/** Noemt iemand ons bericht nep? Dan stopt alle mail tot de eigenaar kijkt. */
export const NEPMAIL = /\b(phishing|nepmail|nep-?mail|valse mail|oplicht\w*|fraude\w*)\b/i;
