// Seizoensbalk: wijst op het moment van het jaar dat er voor geld toe doet.
// De site wordt elke ochtend opnieuw gebouwd, dus de balk wisselt vanzelf.
// Alleen Nederlands, niet in Familie/Pro/Besparen en niet op de pagina zelf.
export function seizoen(datum = new Date()) {
  const j = datum.getFullYear();
  const md = (datum.getMonth() + 1) * 100 + datum.getDate();
  // Laatste twee weken van het jaar: twee uiterste datums die geld schelen
  if (md >= 1218 && md <= 1231)
    return { url: '/toeslagen-aanvragen/', anker: '#terug', tekst: `<strong>Nog tot en met 31 december:</strong> <a href="/toeslagen-aanvragen/#terug">toeslag over ${j - 1}</a>, <a href="/belasting-terugvragen/">belasting over ${j - 5}</a> en <a href="/zorgverzekering-overstappen/">zorgverzekering overstappen</a>.` };
  if (md >= 1112 && md <= 1217)
    return { url: '/zorgverzekering-overstappen/', tekst: `<strong>Zorgverzekering ${j + 1}:</strong> overstappen kan nog tot en met 31 december. De premies stijgen: vergelijken loont.`, knop: 'Zo bespaar je' };
  if (md >= 101 && md <= 131)
    return { url: '/zorgtoeslag-berekenen/', tekst: `<strong>Nieuw jaar, nieuwe bedragen.</strong> Klopt je voorschot voor ${j} nog? Check het in een minuut en voorkom terugbetalen.`, knop: 'Check je voorschot' };
  if (j === 2027 && ((md >= 201 && md <= 229) || (md >= 420 && md <= 507)))
    return { url: '/noodfonds-energie/', tekst: '<strong>Noodfonds Energie:</strong> steun van € 120 tot € 1.800 voor je energierekening. Aanvragen kan tot en met 7 mei.', knop: 'Doe de check' };
  if (md >= 301 && md <= 501)
    return { url: '/toeslag-terugbetalen/', tekst: `<strong>Aangifte gedaan?</strong> Klopt je inkomen in Mijn toeslagen niet meer, pas het dan nu aan. Zo voorkom je terugbetalen.`, knop: 'Zo voorkom je het' };
  if (md >= 701 && md <= 831)
    return { url: '/brief-van-toeslagen/', tekst: `<strong>Definitieve berekening over ${j - 1} gekregen?</strong> Controleer hem binnen 6 weken: daarna kun je geen bezwaar meer maken.`, knop: 'Wat betekent mijn brief?' };
  return null;
}
