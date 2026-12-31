// Samen regelen: de bezoeker deelt zijn antwoorden uit de ToeslagenRadar met zijn hulpverlener, en die ziet ze
// ingevuld in de controle. Er is geen account en geen server bij: alles staat in de link zelf, achter het #.
// Dat deel van een webadres stuurt een browser nooit mee. De bezoeker verstuurt de link zelf.
//
// Wat er nooit in staat: naam, adres, BSN, en wat iemand aankruiste bij 'Wat speelt er?' (dat kan over schulden of
// gezondheid gaan). Eén uitzondering: 'al drie jaar weinig geld', want daar hoort geld van de gemeente bij.
import { schoonAntwoorden, spaarKeuzes, KRIJGT, AOW_LEEFTIJD } from './radar.js';
import { euro } from './toeslagen.js';

const jn = (x) => (x === null || x === undefined ? '' : x ? 'ja' : 'nee');
const b64 = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const van64 = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
const datumGoed = (d) => /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d || '');
const WONEN = { huur: 'Je huurt een woning', kamer: 'Je huurt een kamer', koop: 'Je hebt een koopwoning', anders: 'Je woont bij iemand in of anders' };
// De controle rekent met deze drie; kinderopvang heeft een eigen rekenhulp
const CONTROLE = { zorgtoeslag: 'voorschot_zorgtoeslag', huurtoeslag: 'voorschot_huurtoeslag', kindgebondenBudget: 'voorschot_kgb' };

/** De antwoorden als tekst voor achter het #: 'overzicht=…'. */
export function maakDeel(antwoorden, datum) {
  const a = schoonAntwoorden(antwoorden), q = new URLSearchParams({ v: '1' });
  const zet = (k, w) => { if (w !== null && w !== undefined && w !== '') q.set(k, String(w)); };
  if (datumGoed(datum)) q.set('d', datum);
  zet('p', jn(a.partner)); zet('l', a.leeftijd); zet('w', a.wonen);
  if (a.wonen === 'huur') { zet('h', a.kaleHuur); zet('m', a.medebewoners || null); zet('im', a.medebewoners ? a.inkomenMedebewoners : null); }
  if (a.kinderen.length) { q.set('k', a.kinderen.map((x, i) => (a.geschat.includes(i) ? 'x' : x)).join('.')); zet('o', jn(a.opvang)); } else if (a.aantal !== null) zet('k', a.aantal ? Array(a.aantal).fill('x').join('.') : '0');
  zet('i', a.inkomen); zet('s', a.spaargeld);
  if (a.speelt.includes('lang')) q.set('lang', 'ja');
  if (a.krijgt) q.set('t', a.krijgt.length ? a.krijgt.join('.') : 'geen');
  zet('g', a.gemeente);
  return `overzicht=${b64(q.toString())}`;
}

/** Terug naar antwoorden. Alles wat we niet kennen, valt weg; een kapotte link geeft null. */
export function leesDeel(hash) {
  const m = String(hash || '').match(/^#?overzicht=([A-Za-z0-9_-]{6,900})$/);
  if (!m) return null;
  let q;
  try { q = new URLSearchParams(van64(m[1])); } catch { return null; }
  if (q.get('v') !== '1') return null;
  const getal = (k) => (/^\d{1,9}(\.\d{1,2})?$/.test(q.get(k) || '') ? Number(q.get(k)) : null);
  const ja = (k) => ({ ja: true, nee: false })[q.get(k)] ?? null;
  const k = q.get('k'), rij = k && k !== '0' ? k.split('.').slice(0, 12) : [];
  const t = q.get('t');
  const antwoorden = schoonAntwoorden({
    partner: ja('p'), leeftijd: getal('l'), wonen: q.get('w'), kaleHuur: getal('h'), medebewoners: getal('m'), inkomenMedebewoners: getal('im'),
    kinderen: rij.map((x) => (/^\d{1,2}$/.test(x) ? Number(x) : 8)), geschat: rij.flatMap((x, i) => (/^\d{1,2}$/.test(x) ? [] : [i])), aantal: k === '0' ? 0 : null,
    opvang: ja('o'), inkomen: getal('i'), spaargeld: q.get('s'), speelt: q.get('lang') === 'ja' ? ['lang'] : [], krijgt: t ? (t === 'geen' ? [] : t.split('.')) : null, gemeente: q.get('g'),
  });
  return { antwoorden, datum: datumGoed(q.get('d')) ? q.get('d') : null };
}

const opsom = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l[l.length - 1]}`);

/** Wat er in de link staat, voor de bezoeker zelf: die moet het kunnen lezen voordat hij iets verstuurt. */
export function staatErin(antwoorden) {
  const a = schoonAntwoorden(antwoorden), l = [];
  if (a.leeftijd !== null) l.push(`Je bent ${a.leeftijd} jaar`);
  if (a.partner !== null) l.push(a.partner ? 'Je hebt een toeslagpartner' : 'Je hebt geen toeslagpartner');
  if (a.wonen) l.push(`${WONEN[a.wonen]}${a.wonen === 'huur' && a.kaleHuur ? ` van ${euro(a.kaleHuur)} per maand` : ''}`);
  if (a.wonen === 'huur' && a.medebewoners) l.push(`Er ${a.medebewoners === 1 ? 'woont nog 1 volwassene' : `wonen nog ${a.medebewoners} volwassenen`} in huis${a.inkomenMedebewoners !== null ? `, met een inkomen van ${euro(a.inkomenMedebewoners)} per jaar` : ''}`);
  const n = a.kinderen.length || a.aantal;
  if (n !== null) {
    const weet = a.kinderen.filter((_, i) => !a.geschat.includes(i));
    l.push(!n ? 'Je hebt geen kinderen onder de 18' : `Je hebt ${n === 1 ? '1 kind' : `${n} kinderen`}${weet.length ? ` (${opsom(weet.map(String))} jaar)` : ''}${a.opvang ? ', met kinderopvang' : ''}`);
  }
  if (a.inkomen !== null) l.push(`${a.partner ? 'Jullie inkomen' : 'Je inkomen'} is ${euro(a.inkomen)} per jaar`);
  if (a.spaargeld) { const t = spaarKeuzes(!!a.partner).tekst[a.spaargeld]; l.push(`Je spaargeld: ${t[0].toLowerCase()}${t.slice(1)}`); }
  if (a.speelt.includes('lang')) l.push('Je hebt al drie jaar of langer weinig geld');
  if (a.krijgt) l.push(a.krijgt.length ? `Je krijgt nu: ${opsom(a.krijgt.map((x) => KRIJGT[x].toLowerCase()))}` : 'Je krijgt nu nog geen toeslag');
  if (a.gemeente) l.push(`Je woont in de gemeente ${a.gemeente}`);
  return l;
}

/**
 * De antwoorden in de velden van de controle voor hulpverleners.
 * velden = invullen; moet = zonder dit rekent de controle verkeerd; vraag = wat je cliënt niet zeker of niet precies wist.
 */
export function naarControle(antwoorden) {
  const a = schoonAntwoorden(antwoorden), moet = [], vraag = [], keuze = spaarKeuzes(!!a.partner);
  const huurt = a.wonen === 'huur', s = (x) => (x === null || x === undefined ? '' : String(x).replace('.', ','));
  const velden = {
    leeftijd: s(a.leeftijd), partner: jn(a.partner) || 'nee', inkomen: s(a.inkomen), vermogen: a.spaargeld ? s(keuze.waarde[a.spaargeld]) : '',
    kinderen: a.kinderen.join(', '), huurt: huurt ? 'ja' : 'nee', kale_huur: huurt ? s(a.kaleHuur) : '', volwassenen: s(1 + (a.partner ? 1 : 0) + (huurt ? a.medebewoners : 0)),
    inkomen_medebewoners: huurt && a.medebewoners ? s(a.inkomenMedebewoners) : '', aow: a.leeftijd >= AOW_LEEFTIJD ? 'ja' : 'nee',
    langdurig_laag_inkomen: a.speelt.includes('lang') ? 'ja' : 'nee', gemeente: a.gemeente || '',
  };
  if (a.leeftijd === null) moet.push(['leeftijd', 'de leeftijd']);
  if (a.inkomen === null) moet.push(['inkomen', 'het inkomen']);
  if (huurt && a.kaleHuur === null) moet.push(['kale_huur', 'de kale huur']);
  for (const [k, veld] of Object.entries(CONTROLE)) if (a.krijgt?.includes(k)) moet.push([veld, `hoeveel ${KRIJGT[k].toLowerCase()} je cliënt nu krijgt`]);
  if (!a.krijgt) vraag.push('Welke toeslagen je cliënt nu krijgt.');
  if (a.partner === null) vraag.push('Of er een toeslagpartner is.');
  if (!a.wonen) vraag.push('Of je cliënt een woning huurt.');
  if (a.geschat.length) vraag.push(`De leeftijd van ${a.geschat.length === 1 ? 'een kind' : 'de kinderen'}. We rekenen nu met 8 jaar.`);
  if (!a.kinderen.length && a.aantal === null) vraag.push('Of er kinderen onder de 18 zijn.');
  if (huurt && a.medebewoners && a.inkomenMedebewoners === null) vraag.push('Het inkomen van de andere bewoners.');
  if (a.spaargeld === 'laag') vraag.push(`Het precieze spaargeld. Je cliënt koos ‘${keuze.tekst.laag}’. We rekenen nu met ${euro(0)}.`);
  else if (a.spaargeld) vraag.push(`Het precieze spaargeld. Je cliënt koos ‘${keuze.tekst[a.spaargeld].toLowerCase()}’.`);
  else vraag.push('Hoeveel spaargeld er is.');
  if (a.opvang) vraag.push('De kinderopvang. Die zit niet in deze controle.');
  return { velden, moet, vraag };
}

// ── De berichten. Ze gaan uit het eigen mailprogramma; wij zien niet aan wie ──
const SITE = 'https://www.toeslagbuddy.nl';
export const linkVoorHulpverlener = (antwoorden, datum) => `${SITE}/hulpverleners/?ref=clientvraag#${maakDeel(antwoorden, datum)}`;
export const VRAAG_LINK = `${SITE}/toeslagenradar/?ref=hulpverlener#samen`;

export const mailMetLink = (link) => ({
  onderwerp: 'Wil je meekijken met mijn toeslagen?',
  tekst: `Hoi,

Wil jij met mij nakijken of mijn toeslagen kloppen? Ik heb de vragen van ToeslagBuddy al beantwoord. Als je deze link opent, staan mijn antwoorden ingevuld:

${link}

De link is alleen voor jou. Stuur hem niet door.

Groet,`,
});
export const vraagAanClient = `Hoi,

Wil je dit invullen? Dan kan ik nakijken of je alle toeslagen krijgt. Het duurt ongeveer vijf minuten.

1. Open deze link: ${VRAAG_LINK}
2. Beantwoord de vragen. Weet je iets niet? Sla het over.
3. Klik aan het eind op ‘Deel met mijn hulpverlener’ en stuur mij de link die je krijgt.

Je naam en je burgerservicenummer hoef je nergens in te vullen.

Groet,`;
export const mailto = ({ onderwerp, tekst }) => `mailto:?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(tekst)}`;
