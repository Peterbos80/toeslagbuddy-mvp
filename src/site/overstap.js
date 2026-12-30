// Zorgverzekering overstappen: wat kan er vandaag? De site wordt elke ochtend gebouwd,
// dus deze teksten wisselen vanzelf op 1 januari, 1 februari en 12 november.
// Bron (gecontroleerd op 30 december 2026): Rijksoverheid, 'Overstappen naar een andere
// zorgverzekeraar': opzeggen kan tot uiterlijk 31 december; wie zelf opzegde, heeft tot
// 1 februari om een nieuwe af te sluiten, met terugwerkende kracht vanaf 1 januari.
export const BRON_OVERSTAP = 'https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/zorgverzekering/vraag-en-antwoord/zorgverzekering/overstappen-zorgverzekeraar';

export function overstapMoment(nu = new Date()) {
  const j = nu.getFullYear();
  const md = (nu.getMonth() + 1) * 100 + nu.getDate();
  if (md >= 1112)
    return {
      fase: 'open', voor: j + 1,
      titel: `Zorgverzekering overstappen ${j + 1}: zo bespaar je`,
      intro: `Overstappen kan nog tot en met 31 december ${j}. Je zorgtoeslag verandert daar niet door, maar je premie wel.`,
      tegel: `Overstappen kan tot en met 31 december ${j}`,
      tabel: `Tot en met 31 december ${j}; je nieuwe verzekering gaat in op 1 januari`,
      kop: 'Ja, je kunt nu nog overstappen',
      uitleg: `<p>Sluit uiterlijk op 31 december ${j} een nieuwe verzekering af. Je nieuwe verzekeraar zegt de oude dan voor je op. De nieuwe gaat in op 1 januari ${j + 1}.</p>`,
      antwoord: `Tot en met 31 december ${j}. Je nieuwe verzekering gaat dan in op 1 januari ${j + 1}. Heb je je oude verzekering zelf vóór 1 januari opgezegd, dan heb je tot 1 februari om een nieuwe af te sluiten.`,
    };
  if (md <= 131)
    return {
      fase: 'januari', voor: j,
      titel: `Zorgverzekering overstappen ${j}: kan het nog?`,
      intro: `Voor ${j} is het te laat om over te stappen, behalve als je je oude verzekering vóór 1 januari zelf hebt opgezegd. Dan heb je nog tot en met 31 januari.`,
      tegel: `Voor ${j} te laat. Zelf opgezegd? Tot en met 31 januari`,
      tabel: `Voor ${j} is het te laat. Zegde je zelf op vóór 1 januari? Dan tot en met 31 januari. Anders weer vanaf half november`,
      kop: `Overstappen voor ${j}: meestal te laat`,
      uitleg: `<ul>
<li><strong>Zegde je vóór 1 januari zelf op?</strong> Sluit dan uiterlijk 31 januari ${j} een nieuwe verzekering af. Die geldt met terugwerkende kracht vanaf 1 januari.</li>
<li><strong>Niet opgezegd?</strong> Dan loopt je oude verzekering door. Overstappen kan weer vanaf half november, voor ${j + 1}.</li>
</ul>`,
      antwoord: `Voor ${j} kon dat tot en met 31 december ${j - 1}. Heb je je oude verzekering zelf vóór 1 januari opgezegd, dan kun je nog tot en met 31 januari ${j} een nieuwe afsluiten. Anders kan het weer vanaf half november, voor ${j + 1}.`,
    };
  return {
    fase: 'wachten', voor: j + 1,
    titel: `Zorgverzekering overstappen ${j + 1}: wanneer en hoe`,
    intro: `Overstappen kan weer vanaf half november tot en met 31 december ${j}. Je zorgtoeslag verandert daar niet door, maar je premie wel.`,
    tegel: `Weer vanaf half november, voor ${j + 1}`,
    tabel: `Elk jaar van half november tot en met 31 december; je nieuwe verzekering gaat in op 1 januari`,
    kop: 'Nu niet, wel weer vanaf half november',
    uitleg: `<p>Verzekeraars maken hun premies voor ${j + 1} uiterlijk 12 november bekend. Daarna kun je overstappen tot en met 31 december ${j}. Tot die tijd loopt je verzekering door.</p>`,
    antwoord: `Elk jaar van half november tot en met 31 december. Voor ${j + 1} is dat tot en met 31 december ${j}.`,
  };
}
