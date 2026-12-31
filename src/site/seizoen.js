// Seizoensbalk: wijst op het moment van het jaar dat er voor geld toe doet.
// De site wordt elke ochtend opnieuw gebouwd, dus de balk wisselt vanzelf.
// Hoogstens 100 tekens met de link erbij: een langere balk duwt de eerste vraag uit beeld.
// 'tot' = laatste dag dat de tekst klopt: public/js/site.js verbergt de balk daarna, ook als er nog niet opnieuw is gebouwd.
// Alleen Nederlands, niet in Familie/Pro/Besparen en niet op de pagina zelf.
export function seizoen(datum = new Date()) {
  const j = datum.getFullYear();
  const md = (datum.getMonth() + 1) * 100 + datum.getDate();
  // Laatste twee weken van het jaar: twee uiterste datums die geld schelen
  if (md >= 1218 && md <= 1231)
    return { url: '/toeslagen-aanvragen/', tot: `${j}-12-31`, anker: '#terug', tekst: `<strong>Nog tot en met 31 december:</strong> <a href="/toeslagen-aanvragen/#terug">toeslag over ${j - 1}</a>, <a href="/belasting-terugvragen/">belasting over ${j - 5}</a> en <a href="/zorgverzekering-overstappen/">zorgverzekering overstappen</a>.` };
  if (md >= 1112 && md <= 1217)
    return { url: '/zorgverzekering-overstappen/', tot: `${j}-12-31`, tekst: `<strong>Zorgverzekering ${j + 1}:</strong> overstappen kan nog tot en met 31 december.`, knop: 'Zo bespaar je' };
  if (md >= 101 && md <= 131)
    return { url: '/zorgtoeslag-berekenen/', tekst: `<strong>Nieuwe bedragen in ${j}.</strong> Klopt je voorschot nog?`, knop: 'Check het in een minuut' };
  if (j === 2027 && ((md >= 201 && md <= 229) || (md >= 420 && md <= 507)))
    return { url: '/noodfonds-energie/', tot: '2027-05-07', tekst: '<strong>Noodfonds Energie:</strong> € 120 tot € 1.800. Aanvragen kan tot en met 7 mei.', knop: 'Doe de check' };
  if (md >= 301 && md <= 501)
    return { url: '/toeslag-terugbetalen/', tekst: `<strong>Aangifte gedaan?</strong> Controleer je inkomen in Mijn toeslagen.`, knop: 'Zo voorkom je terugbetalen' };
  if (md >= 701 && md <= 831)
    return { url: '/brief-van-toeslagen/', tekst: `<strong>Definitieve berekening over ${j - 1}?</strong> Controleer hem binnen 6 weken.`, knop: 'Wat betekent mijn brief?' };
  return null;
}
