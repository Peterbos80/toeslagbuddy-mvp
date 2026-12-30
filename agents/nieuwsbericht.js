// Het nieuwsbericht per redactie: echte cijfers over de eigen regio, uit de officiële regels van gemeenten.
// Alleen vaste zinnen en gecontroleerde bedragen (data/gemeente-feiten.json); er is geen AI die iets verzint.
import { persFeiten } from '../src/calc/gemeentefeiten.js';
import { EERLIJK, NATREKKEN } from './veiligemail.js';

export const THEMA = 'inkomenstoeslag-2027';
export const PAGINA = 'https://www.toeslagbuddy.nl/pers/';
const NAMEN = { "'s-Gravenhage": 'Den Haag', "'s-Hertogenbosch": 'Den Bosch' };
export const naamVan = (g) => (NAMEN[g] || g).replace(/ \((L|NH)\)$/, '');
const EILAND = ['Ameland', 'Goeree-Overflakkee', 'Schiermonnikoog', 'Terschelling', 'Texel', 'Vlieland'];
const plek = (x) => `${EILAND.includes(x.g) ? 'op' : 'in'} ${naamVan(x.g)}`;
const euro = (n) => `€ ${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;
const geld = (x) => `${x.geschat ? 'ongeveer ' : ''}${euro(x.bedrag)}`;
const zin = (x) => `${plek(x).replace(/^./, (c) => c.toUpperCase())} krijgt iemand die alleen woont ${geld(x)} per jaar`;

export const VOET = `Met vriendelijke groet,

ToeslagBuddy
www.toeslagbuddy.nl
Een gratis initiatief van Peter Bos, geen bedrijf.

${EERLIJK}
${NATREKKEN}

Dit bericht is automatisch gemaakt en verstuurd. We mailen u op dit adres omdat u op uw website vraagt om nieuws of tips. Liever niet? Antwoord met 'stop', dan krijgt u nooit meer een bericht van ons.`;

/** Welke gemeenten horen bij deze redactie? null = heel Nederland. */
const gebiedVan = (m, provincies) => m.gebied || (m.provincie ? provincies[m.provincie] : null);

/** { thema, onderwerp, tekst } voor één redactie, of null als er over de eigen regio niets te melden is. */
export function nieuwsbericht(m, { feiten, provincies }) {
  const alle = persFeiten(feiten), jaar = Number(feiten.norm.vanaf.slice(0, 4));
  if (alle.length < 40) return null; // te weinig om 'het laagste' en 'het hoogste' te durven noemen
  const gebied = gebiedVan(m, provincies);
  const hier = gebied ? alle.filter((x) => gebied.includes(x.g)) : alle;
  if (!hier.length) return null;
  const vanJaar = (x) => (!x.geschat && x.jaar < jaar ? ` (bedrag van ${x.jaar})` : '');
  const regel = (x) => `- ${naamVan(x.g)}: ${geld(x)}${vanJaar(x)}`;
  let [een, ander] = [hier[0], hier[hier.length - 1]];
  // Weinig verschil in de eigen regio? Dan is het verschil met de rest van het land het nieuws
  if (ander.bedrag - een.bedrag < 40) ander = een.bedrag - alle[0].bedrag > alle[alle.length - 1].bedrag - een.bedrag ? alle[0] : alle[alle.length - 1];
  const veel = hier.length > 10;
  const rij = veel ? [...hier.slice(0, 5), ...hier.slice(-5)] : hier;
  const kop = `${veel ? 'De vijf laagste en de vijf hoogste bedragen' : 'De bedragen'} die we ${gebied ? 'in uw regio ' : ''}vonden, per jaar voor iemand die alleen woont:`;
  const tekst = `Beste redactie,

Wie al jaren van een laag inkomen leeft, kan van de gemeente elk jaar een extra bedrag krijgen: de individuele inkomenstoeslag. Hoeveel dat is, hangt af van waar je woont. ${zin(een)}${vanJaar(een)}. ${plek(ander).replace(/^./, (c) => c.toUpperCase())} is dat ${geld(ander)}${vanJaar(ander)}. Ook mensen met een baan kunnen het krijgen. Meestal moet je het zelf aanvragen.
${hier.length > 1 ? `\n${kop}\n${rij.map(regel).join('\n')}\n` : ''}
Hoe we dit weten: we lazen de regels die gemeenten op overheid.nl publiceren. Van ${alle.length} gemeenten konden we het bedrag van nu goed vaststellen.${[...rij, een, ander].some((x) => x.geschat) ? ` 'Ongeveer' betekent dat de gemeente een percentage van de bijstandsnorm noemt. Wij rekenden dat om naar ${jaar}.` : ''}

Alle bedragen, met de link naar de officiële regel van elke gemeente, staan op ${PAGINA}
U mag ze vrij gebruiken, met een link naar die pagina. Een gemeente kan een bedrag net hebben aangepast, dus vraag het vóór publicatie even na bij de gemeente.

Vragen? Beantwoord dan deze mail.

${VOET}`;
  const [laag, hoog] = een.bedrag <= ander.bedrag ? [een, ander] : [ander, een];
  return { thema: THEMA, onderwerp: `Nieuwstip: inkomenstoeslag ${plek(hoog)} hoger dan ${plek(laag)}`, tekst };
}
