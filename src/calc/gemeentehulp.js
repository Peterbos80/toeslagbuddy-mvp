// Kwijtschelding en bijzondere bijstand per gemeente: dezelfde woorden op de pagina's en in de zoeker.
// De feiten komen uit data/gemeente-hulp.json (scripts/gemeente-hulp.js, elke week uit de officiële regels).
//   k: { n: CVDR-nummer, b: { afval|riool|ozb|hond: ja|deels|nee }, max: %, spaar: artikel, extra: € }
//   b: { n: CVDR-nummer, g: % van de bijstandsnorm }

export const BELASTINGEN = {
  afval: 'Afvalstoffenheffing',
  riool: 'Rioolheffing',
  ozb: 'OZB voor je eigen huis',
  hond: 'Hondenbelasting',
};
export const ANTWOORD = { ja: 'Ja', deels: 'Voor een deel', nee: 'Nee' };

/** Hoeveel meer spaargeld je mag houden. De regel noemt € 2.000 voor een stel; alleen is 75%, een ouder alleen 90%. */
export const EXTRA_SPAARGELD = { alleen: 1500, ouder: 1800, samen: 2000 };

/** Eén zin: waarvoor kun je hier kwijtschelding krijgen? */
export function kwijtZin(b) {
  const naam = { afval: 'de afvalstoffenheffing', riool: 'de rioolheffing', ozb: 'de OZB voor je eigen huis', hond: 'de hondenbelasting' };
  const lijst = (x) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} en ${x[x.length - 1]}`);
  const met = (s) => Object.keys(naam).filter((id) => b?.[id] === s).map((id) => naam[id]);
  const [ja, deels, nee] = ['ja', 'deels', 'nee'].map(met);
  return [
    ja.length ? `Je kunt kwijtschelding vragen voor ${lijst(ja)}.` : '',
    deels.length ? `Voor ${lijst(deels)} geldt een beperking: dan krijg je bijvoorbeeld alleen het vaste deel, of een maximum.` : '',
    nee.length ? `Voor ${lijst(nee)} kan het niet.` : '',
  ].filter(Boolean).join(' ');
}
