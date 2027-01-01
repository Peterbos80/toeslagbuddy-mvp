// Leest uit de officiële regels van een gemeente twee dingen die echt per gemeente verschillen:
//   kwijtschelding       voor welke belastingen je kwijtschelding kunt krijgen, en of je meer spaargeld mag houden
//   bijzondere bijstand  tot welk inkomen je niets zelf hoeft mee te betalen
// Alles met het artikel of de zin erbij. Niet eenduidig? Dan geven we niets terug.
import { artikelen, regels } from './verordening-lib.js';

const nr = (a) => a.kop.match(/\d+[a-z]?/i)[0];
const glad = (t) => t.replace(/\s+/g, ' ').trim();
// Een regeleinde in de broncode is geen nieuwe regel in de tekst; alleen de opmaak telt
const eenRegel = (html) => String(html).replace(/\r?\n/g, ' ');
const kort = (t, max) => (t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')} …` : t);

// Volgorde = volgorde op de pagina
export const BELASTING = {
  afval: /afvalstoffen(?:heffing|- en riool)|reinigingsheffing/gi,
  riool: /riool(?:-|\s?heffing|recht|afvoer)/gi,
  ozb: /onroerende?\s?-?\s?zaak\s?-?\s?belasting|\bozb\b/gi,
  hond: /hondenbelasting/gi,
};
const DEELS = /voor zover|met uitzondering|met dien verstande|maxim|ten hoogste|hoogstens|vastrecht|vaste (?:tarief|deel|bedrag)|eerste hond|onderde(?:el|len) |in geval van|situaties|te weten|enkel|gebaseerd op|met betrekking tot|wat betreft|gebruikersdeel/i;
const BEDRIJF = /^.{0,30}?belasting(?:en)?\s+(?:gebruik|van niet|niet-woning)|niet-woning/i;
// Kwijtschelding van een bijstandsschuld is iets anders dan kwijtschelding van belasting
export const isBelastingregel = (titel) => /kwijtscheld/i.test(titel) && !/participatiewet|bijstand|hersteloperatie|terugvorder|aflossing|schulden/i.test(titel);

/** Elke belasting die in de tekst staat, met de woorden die erbij horen (tot de volgende belasting of het volgende punt). */
function genoemd(t) {
  const plek = Object.entries(BELASTING).flatMap(([id, r]) => [...t.matchAll(r)].map((m) => [m.index, id])).sort((a, b) => a[0] - b[0]);
  const uit = {};
  plek.forEach(([i, id], n) => {
    const rest = t.slice(i, plek[n + 1]?.[0] ?? i + 400);
    const eind = rest.slice(5).search(/;|•|\s[–-]\s?(?=[A-Za-z])|\s[a-z]\.\s|\s\d{1,2}\.\s/);
    (uit[id] = uit[id] || []).push(eind < 0 ? rest : rest.slice(0, eind + 5));
  });
  return uit;
}

export function leesKwijtschelding(html) {
  const a = artikelen(eenRegel(html));
  const uit = {};
  const b = {};
  const niet = a.find((x) => (/uitgesloten/i.test(x.kop) || /^(?:1\.\s*)?(?:de gemeente verleent|er wordt|voor)[^:]{0,160}geen kwijtschelding/i.test(x.tekst)) && !/uitsluitend/i.test(x.tekst.slice(0, 200)) && !/beperk/i.test(x.kop));
  const wel = a.find((x) => x !== niet && Object.keys(genoemd(x.tekst)).length && /kwijtschelding|belasting|omvang|reikwijdte|toepassing|heffing|^artikel \d+\.?$/i.test(x.kop)
    && !/begrip|definitie|berekening|kosten van bestaan|ondernemer|hardheid/i.test(x.kop) && (!/beperk|volledige/i.test(x.kop) || /uitsluitend/i.test(x.tekst)) && /kwijtschelding/i.test(`${x.kop} ${x.tekst.slice(0, 300)}`));
  const beperkt = a.filter((x) => x !== wel && /beperk|volledige/i.test(x.kop));
  const berekening = a.find((x) => /kosten van bestaan|berekening/i.test(x.kop));
  const elders = genoemd(a.filter((x) => x !== wel && x !== niet).map((x) => x.tekst).join(' '));
  const inBerekening = berekening ? genoemd(berekening.tekst.slice(0, 700)) : {};
  if (wel) {
    const t = glad(wel.tekst);
    const grens = t.search(/(?:voor (?:de |alle )?(?:overige|andere)|(?:verleent|wordt) (?:de gemeente )?geen kwijtschelding)/i);
    const g = genoemd(grens > 40 ? t.slice(0, grens) : t);
    for (const id of ['afval', 'riool', 'ozb', 'hond']) {
      const s = (g[id] || []).filter((x) => id !== 'ozb' || !BEDRIJF.test(x));
      if (s.length) b[id] = id === 'ozb' ? 'ja' : s.some((x) => DEELS.test(x)) ? 'deels' : 'ja';
      // Staat de belasting nog ergens anders in de regel, dan is 'nee' niet zeker
      else if (id !== 'hond' && !elders[id]) b[id] = 'nee';
    }
    // Een lijst met alleen honden of zo zegt niets over de rest
    if (!b.afval || (b.afval === 'nee' && b.riool === 'nee')) for (const k of Object.keys(b)) if (b[k] === 'nee') delete b[k];
  }
  if (niet) {
    const g = genoemd(glad(niet.tekst));
    for (const id of ['afval', 'riool', 'ozb', 'hond']) {
      const s = (g[id] || []).filter((x) => id !== 'ozb' || !BEDRIJF.test(x));
      if (s.length) { if (!wel || !b[id]) b[id] = s.some((x) => DEELS.test(x)) ? 'deels' : 'nee'; }
      else if (!wel && Object.keys(genoemd(a.map((x) => x.tekst).join(' '))).length) { if (inBerekening[id] || id === 'afval' || id === 'riool') b[id] = 'ja'; }
    }
  }
  for (const x of beperkt) {
    const vol = /volledige/i.test(x.kop) || /100 ?%/.test(x.tekst);
    for (const id of Object.keys(genoemd(glad(x.tekst)))) if (b[id] !== 'nee') b[id] = vol || id === 'ozb' ? b[id] || 'ja' : 'deels';
  }
  if (b.ozb === 'deels') delete b.ozb;
  if (b.afval === 'nee') delete b.afval; // komt zo goed als niet voor: dan lazen wij het verkeerd
  const bron = wel || niet || beperkt[0];
  if (bron && Object.values(b).some((v) => v !== 'nee')) {
    uit.b = Object.fromEntries(['afval', 'riool', 'ozb', 'hond'].filter((id) => b[id]).map((id) => [id, b[id]]));
    uit.art = nr(bron);
    uit.zin = kort(glad(bron.tekst), 520);
    const max = glad(bron.tekst).match(/(?:maximaal|maximum van)\s+(\d{2}(?:,\d)?)\s?(?:%|procent) van het/i);
    if (max) uit.max = Number(max[1].replace(',', '.'));
  }
  const spaar = a.find((x) => /financi[eë]le middelen/i.test(`${x.kop} ${x.tekst}`) && /verhoogd|verhoging/i.test(x.tekst));
  if (spaar) { uit.spaar = nr(spaar); if (/€ ?2\.000/.test(spaar.tekst) && /75 ?%/.test(spaar.tekst) && /90 ?%/.test(spaar.tekst)) uit.extra = 2000; }
  return Object.keys(uit).length ? uit : null;
}

const P = '(1[0-5]0|125|100) ?(?:%|procent)';
const TOT = '(?:tot|t/m|(?:niet|is) hoger (?:is )?dan|niet meer (?:bedraagt )?dan|(?:op of )?lager (?:is )?dan|maximaal|ten hoogste)';
const GEEN = '(?:geen (?:sprake van )?draagkracht|nihil|draagkrachtlo(?:os|ze)|niet (?:aangemerkt )?als draagkracht|telt niet mee)';
const PATRONEN = [
  new RegExp(`${TOT}[^.;€]{0,45}${P}[^.;]{0,170}${GEEN}`, 'gi'),
  new RegExp(`${GEEN}[^.;]{0,170}${TOT}[^.;€]{0,30}${P}`, 'gi'),
  new RegExp(`toegang[^.;]{0,60}inkomen tot[^.;€]{0,25}${P}`, 'gi'),
];
const MEER = '(?:meer (?:bedraagt )?dan|hoger (?:is )?(?:dan|ligt dan)|boven(?: de)?|uitgaat boven|uitkomt boven)';
const BOVEN = [new RegExp(`${MEER}[^.;€]{0,25}${P}[^.;]{0,200}draagkracht`, 'gi'), new RegExp(`draagkracht[^.;]{0,200}${MEER}[^.;€]{0,25}${P}`, 'gi')];
// Kosten met een eigen grens (verzekering, bewind, woonkosten) zeggen niets over de gewone grens
const APART = /verzekering|ziektekosten|bewind|curatele|mentor|woonkosten|huisraad|duurzame gebruiks|schuld|schoolkosten|kinderopvang|jongere|collectie|energie|inrichting|uitvaart|in afwijking|alleenstaande ouders met|plus (?:€ ?)?\d|draagkrachtruimte/i;

export function leesBijzonder(html) {
  // Het teken ¶ is een nieuwe regel: daar begint een kop of een nieuw punt
  const t = regels(eenRegel(html)).join(' ¶ ');
  const zoek = (patronen) => patronen.flatMap((p) => [...t.matchAll(p)]).filter((m) => {
    const van = Math.max(t.lastIndexOf('. ', m.index), t.lastIndexOf('¶', m.index), m.index - 160, 0);
    return !APART.test(t.slice(van, m.index + m[0].length));
  }).map((m) => [Number(m[1]), m.index, m.index + m[0].length]);
  let r = zoek(PATRONEN);
  // 'Boven 150% betaal je de helft' zegt niets als er ook een trede van 130% tot 150% is
  const los = !r.length;
  if (los && !/tussen (?:de )?1\d\d ?%? ?(?:%|procent)? ?(?:en|tot)/i.test(t)) r = zoek(BOVEN);
  const waarden = [...new Set(r.map(([g]) => g))];
  // Alleen 'boven X% betaal je mee' vonden we? Dan moet het een gewone grens zijn
  if (waarden.length !== 1 || (los && ![110, 120, 130].includes(waarden[0]))) return null;
  const [, i, j] = r[0];
  const van = Math.max(...['. ', '; ', ': ', '? ', '¶ '].map((s) => { const p = t.lastIndexOf(s, i); return p < 0 ? 0 : p + s.length; }));
  const na = t.slice(j).search(/[.;¶]/);
  const zin = glad(t.slice(van, na < 0 ? j + 200 : j + na).replace(/¶/g, ' ')).replace(/^(?:[a-z]|\d+)[.)]\s+/i, '')
    .replace(/^.{0,120}\?\s+(?=[A-Z])/, '').replace(/^Artikel \d+.{0,70}?\s(?=(?:Voor|Bij|Het|De|Een|Als|Indien)\s)/, '');
  return { g: waarden[0], zin: `${/^[a-zà-ÿ]/.test(zin) ? '… ' : ''}${kort(zin, 360)}` };
}
