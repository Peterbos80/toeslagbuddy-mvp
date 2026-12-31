// Helder – de vraagbaak van ToeslagBuddy.
//
// Geen taalmodel: Helder zoekt het beste antwoord in de gecontroleerde teksten
// van de site (veelgestelde vragen, pagina's, officiële bronnen) en rekent met
// dezelfde rekenmotor als de rekenhulpen. Zo kan Helder geen bedragen of regels
// verzinnen. Alles gebeurt in de browser; de vraag gaat nergens heen.
//
// Werkt in Node (tests, bouwen) en in de browser (plat in /js/).
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, kinderbijslag, REKENJAREN } from './toeslagen.js';
import { termijn, leesDatum } from './brieven.js';
import { noodIn } from './helder-nood.js';
import { ONDERWERPEN } from './onderwerpen.js';

// ── Tekst ─────────────────────────────────────────────────────────────────

const STOP = new Set(('ik je jij jou u uw mijn me mij we wij ons onze de het een en of op in voor met van aan bij naar om uit tot over door is ben bent zijn was heb hebt heeft hebben ' +
  'wat hoe wanneer waar welke welk wie waarom kan kun kunt kunnen moet moeten mag mogen wil wilt willen zal zou als dan dat die dit deze er nog al ook wel maar ' +
  'te zo heel erg even graag eigenlijk precies toch dus want omdat hier daar iets niks niets alles iemand krijgen krijg krijgt ga gaat gaan doe doen doet word wordt worden ' +
  'per jaar maand euro eur ongeveer veel weinig meer minder hallo hoi beste vraag vragen weet weten iets lees zie zien welkom krieg kriege kriegen mien gin noe geet svp aub alsjeblieft weer morgen vandaag gisteren nu straks dag wordt geef schrijf').split(' '));

// Stukken van samengestelde woorden: 'zorgtoeslag' telt ook als 'zorg' en 'toeslag'.
const DELEN = ['kinderopvang', 'opvang', 'toeslag', 'zorg', 'huur', 'kind', 'budget', 'bijslag', 'vermogen', 'inkomen', 'terug', 'betaal', 'risico',
  'verzeker', 'energie', 'internet', 'student', 'partner', 'regeling', 'premie', 'grens', 'bezwaar', 'aanvra', 'brief', 'verpleeg', 'erf', 'zonne', 'salder', 'warmte', 'laadpaal', 'subsidie', 'isolatie', 'noodfonds', 'gemeente', 'pensioen'];

// Woorden die mensen gebruiken → woorden die in de teksten staan
const SYNONIEMEN = {
  zorgpremie: 'premie zorgverzekering', hoevol: 'hoeveel berekenen', huursubsidie: 'huurtoeslag huur', zorgtoelage: 'zorgtoeslag', kgb: 'kindgebonden budget', kot: 'kinderopvangtoeslag', trug: 'terug terugbetalen', wnr: 'wanneer uitbetaald', sportschool: 'abonnement abonnementen', vakantiegeld: 'vakantiegeld toetsingsinkomen', bijverdienen: 'verdienen inkomensgrens',
  snap: 'betekent', snapt: 'betekent', snappen: 'betekent', begrijp: 'betekent', begrijpen: 'betekent', bezwaarbrief: 'bezwaar brief maken', voorbeeldbrief: 'brief maken', herziening: 'herzien', ingebrekestelling: 'ingebrekestelling gebreke',
  bezwaarschrift: 'bezwaar', toeslagenschandaal: 'toeslagenaffaire', kinderopvangtoeslagaffaire: 'toeslagenaffaire', slachtoffer: 'gedupeerd', studeer: 'student studiefinanciering', studeren: 'student', kamers: 'huur huurtoeslag kamer',
 bijstandsuitkering: 'bijstand uitkering laag inkomen',
  huren: 'huur', huurwoning: 'huur huurtoeslag', kamer: 'huur huurtoeslag kamer', woning: 'huur', appartement: 'huur', huisbaas: 'huur',
  zorgverzekering: 'zorgverzekering zorg', premie: 'premie zorgverzekering', verzekering: 'zorgverzekering',
  creche: 'kinderopvang opvang', kinderdagverblijf: 'kinderopvang opvang dagopvang', bso: 'kinderopvang opvang', gastouder: 'kinderopvang opvang gastouder', oppas: 'kinderopvang',
  kinderen: 'kind', kids: 'kind', zoon: 'kind', dochter: 'kind', baby: 'kind', zwanger: 'kind', kindje: 'kind',
  terugbetalen: 'terug terugbetalen', terugvordering: 'terug terugbetalen', schuld: 'terugbetalen betalingsregeling', schulden: 'terugbetalen betalingsregeling geldzorgen',
  aanmaning: 'aanmaning terugbetalen', invordering: 'terugbetalen invorderingsrente', rente: 'invorderingsrente',
  termijnen: 'betalingsregeling', gespreid: 'betalingsregeling', aflossen: 'betalingsregeling', afbetalen: 'betalingsregeling',
  oneens: 'bezwaar', klopt: 'bezwaar klopt', fout: 'bezwaar', onterecht: 'bezwaar', protest: 'bezwaar',
  beschikking: 'brief beschikking', voorschot: 'voorschot', definitieve: 'definitieve berekening', envelop: 'brief', post: 'brief',
  spaargeld: 'vermogen spaargeld', sparen: 'vermogen', gespaard: 'vermogen', spaarrekening: 'vermogen', beleggingen: 'vermogen', erfenis: 'erfenis vermogen', bank: 'vermogen',
  salaris: 'inkomen', loon: 'inkomen', verdien: 'inkomen', verdienen: 'inkomen', bruto: 'inkomen toetsingsinkomen', netto: 'inkomen', uitkering: 'uitkering laag inkomen', bijstand: 'bijstand uitkering laag inkomen regelingen',
  pensioen: 'aow pensioen', pensioenverhoging: 'pensioen hoger inkomen omhoog', pensioenindexatie: 'pensioen hoger inkomen omhoog', indexatie: 'pensioen hoger omhoog', gepensioneerd: 'aow', oudedag: 'aow', aow: 'aow',
  studiefinanciering: 'student studiefinanciering', duo: 'student', studentenkamer: 'student kamer huur', mbo: 'student', hbo: 'student', universiteit: 'student',
  zzp: 'zzp zelfstandig', zzper: 'zzp', zelfstandige: 'zzp', freelancer: 'zzp', ondernemer: 'zzp', eenmanszaak: 'zzp', kvk: 'zzp',
  samenwonen: 'toeslagpartner partner', samenwonend: 'toeslagpartner partner', getrouwd: 'toeslagpartner partner', trouwen: 'toeslagpartner partner', vriend: 'partner', vriendin: 'partner', man: 'partner', vrouw: 'partner',
  scheiden: 'scheiding alleenstaand partner', scheiding: 'scheiding alleenstaand partner', gescheiden: 'alleenstaand', alleenstaand: 'alleenstaand', alleenstaande: 'alleenstaand',
  overleden: 'overlijden', overlijden: 'overlijden', weduwe: 'overlijden', weduwnaar: 'overlijden', dood: 'overlijden',
  stroom: 'energie', gas: 'energie', energierekening: 'energie', energiecontract: 'energie', elektriciteit: 'energie',
  telefoon: 'internet mobiel', mobiel: 'internet mobiel', wifi: 'internet', abonnement: 'internet mobiel',
  aanvraag: 'aanvragen', aanvragen: 'aanvragen', regelen: 'aanvragen', recht: 'recht',
  volgend: '2027', nieuwe: '2027',
  gemeente: 'gemeente regelingen', minima: 'regelingen', voedselbank: 'regelingen', kwijtschelding: 'kwijtschelding regelingen', bijzondere: 'bijzondere bijstand',
  ouders: 'ouders', moeder: 'ouders', vader: 'ouders', verpleeghuis: 'verpleeghuis', mantelzorg: 'mantelzorg', wmo: 'wmo', testament: 'testament erfenis', erfbelasting: 'erfbelasting',
  zonnepanelen: 'zonnepanelen salderen', salderen: 'salderen zonnepanelen', thuisbatterij: 'thuisbatterij salderen',
  stadsverwarming: 'warmte stadsverwarming warmterekening warmtebedrijf', stadswarmte: 'warmte stadsverwarming', warmtenet: 'warmte stadsverwarming warmterekening', blokverwarming: 'warmte stadsverwarming verhuurder', warmterekening: 'warmte warmterekening stadsverwarming', warmtebedrijf: 'warmte warmtebedrijf',
  noodfonds: 'noodfonds energie steun', energiefonds: 'noodfonds energie steun', energietoeslag: 'noodfonds energie steun', energiesteun: 'noodfonds energie steun', afsluiten: 'afgesloten afsluiten betalingsregeling', afgesloten: 'afgesloten afsluiten betalingsregeling',
  laadpaal: 'laadpaal thuisladen vergoeding', thuisladen: 'laadpaal thuisladen vergoeding', ere: 'laadpaal thuisladen vergoeding ere', eres: 'laadpaal thuisladen vergoeding ere', opladen: 'thuisladen laadpaal', laden: 'thuisladen laadpaal',
  subsidie: 'subsidie', isoleren: 'isolatie subsidie', isolatie: 'isolatie subsidie', warmtepomp: 'warmtepomp subsidie', isde: 'isde subsidie isolatie warmtepomp', dubbelglas: 'glas subsidie', triple: 'glas subsidie', verduurzamen: 'subsidie isolatie',
  stadspas: 'gemeente regelingen minima', kindpakket: 'gemeente regelingen', postcode: 'postcode gemeente', plaatselijk: 'gemeente regelingen', lokale: 'gemeente regelingen', lokaal: 'gemeente regelingen',
  verhuizen: 'verhuizen wijziging', verhuis: 'verhuizen wijziging', wijziging: 'wijziging doorgeven', doorgeven: 'doorgeven wijziging',
  rekenen: 'berekenen', uitrekenen: 'berekenen', berekening: 'berekenen', hoeveel: 'hoeveel berekenen',
  omhoog: 'stijgt hoger verhoging', gestegen: 'stijgt hoger wijziging doorgeven', stijgt: 'hoger wijziging', verhoging: 'hoger',
  budgetcoach: 'hulpverleners', hulpverlener: 'hulpverleners', wijkteam: 'hulpverleners', schuldhulpverlener: 'hulpverleners', bewindvoerder: 'hulpverleners', vrijwilliger: 'hulpverleners', maatschappelijk: 'hulpverleners',
};

// Uitdrukkingen van meer woorden
const UITDRUKKINGEN = [
  [/\bvraag\w*\b.{0,40}\baan\b/, 'aanvragen'],
  [/\buit elkaar\b/, 'scheiding alleenstaand toeslagpartner'],
  [/\b(komt|komen|gaat|gaan|trekt|trekken)\b.{0,25}\b(wonen|in)\b/, 'samenwonen toeslagpartner'],
  [/\bterug (geven|betalen|storten|sturen|moeten)\b/, 'terugbetalen'],
  [/\bvaste lasten\b/, 'besparen vaste lasten'],
  [/\bmet pensioen\b/, 'aow aow aow toeslagen gepensioneerd'],
  [/\bnog\b.{0,20}\b(over|voor|van) (20\d\d|vorig jaar)\b/, 'terugwerkende kracht toeslag aanvragen'],
  [/\bhuur\b.{0,30}\b(omhoog|hoger|stijgt|verhoogd)\b/, 'huur huurtoeslag huurverhoging doorgeven'],
  [/\b(wanneer|hoe laat|welke dag)\b.{0,45}\b(geld|uitbetaald|betaald|gestort|binnen|rekening)\b/, 'uitbetaald uitbetaald betaaldag'],
  [/\bwaar blijf(t|en)\b/, 'uitbetaald uitbetaald betaaldag'],
  [/\bte veel\b.{0,12}\b(toeslag\w*|geld)\b.{0,12}\b(gekregen|gehad|ontvangen)\b/, 'terugbetalen terugbetalen terug'],
  [/\b(loon|salaris|inkomen)\b.{0,20}\b(verhoog\w*|omhoog|hoger|gestegen|stijgt)\b|\b(meer|hoger) (loon|salaris)\b/, 'hoger inkomen doorgeven stijgt'],
  [/\babonnement\w*\b.{0,20}\b(op|opzeggen|stoppen)\b|\bsportschool\b/, 'abonnementen abonnementen opzegtermijn opzeggen'],
  [/\bagenda\b/, 'buddy buddy momenten'],
  [/\b(geen|minder)\b.{0,12}\b(toeslag|geld)\b.{0,12}\b(gekregen|gehad|ontvangen|binnen)\b/, 'uitbetaald minder toeslag gekregen maand'],
  [/\bpensioen\b.{0,30}\b(omhoog|hoger|stijgt|erbij|verhoogd|geindexeerd)\b|\b(hoger|meer)\b.{0,12}\bpensioen\b/, 'pensioen omhoog hoger inkomen doorgeven terugbetalen'],
  [/\b(rekening|warmte|energie|gas|stroom)\b.{0,40}\bniet\b.{0,20}\bbetalen\b/, 'betalingsregeling afgesloten energie rekening betalen noodfonds'],
  [/\bstroom\b.{0,30}\b(beschikbaar|piek|piekuren)\b/, 'piekuren vergoeding laadpaal'],
  [/\bmag ik (sparen|hebben)\b/, 'vermogensgrens vermogen'],
  // Los geschreven: 'kinder bijslag', 'zorg toeslag'
  [/\bkinder bijslag\b/, 'kinderbijslag kinderbijslag svb berekenen hoeveel'],
  [/\bzorg toeslag\b/, 'zorgtoeslag'],
  [/\bhuur toeslag\b/, 'huurtoeslag'],
  [/\bkinder ?opvang toeslag\b/, 'kinderopvangtoeslag'],
  [/\b(ander|lager)\b.{0,8}\bbedrag\b/, 'anders januari december minder toeslag gekregen'],
];

export function normaliseer(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Lichte Nederlandse stam: 'toeslagen' → 'toeslag', 'betalen' → 'betal'
export function stam(w) {
  let s = w;
  if (s.length > 5 && s.endsWith('heden')) s = `${s.slice(0, -5)}heid`;
  else if (s.length > 5 && s.endsWith('ingen')) s = s.slice(0, -2);
  else if (s.length > 4 && s.endsWith('zen')) s = `${s.slice(0, -3)}s`; // grenzen → grens
  else if (s.length > 4 && s.endsWith('ven')) s = `${s.slice(0, -3)}f`; // brieven → brief
  else if (s.length > 4 && s.endsWith('en')) s = s.slice(0, -2);
  else if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1);
  if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1);
  if (s.length > 3 && /([bdfgklmnprst])\1$/.test(s)) s = s.slice(0, -1);
  return s;
}

function woorden(t, { synoniemen = false } = {}) {
  const uit = [];
  let n = normaliseer(t);
  if (synoniemen) for (const [re, extra] of UITDRUKKINGEN) if (re.test(n)) n += ` ${extra}`;
  for (const w of n.split(' ')) {
    if (!w || STOP.has(w) || (w.length < 2 && !/\d/.test(w))) continue;
    const erbij = [w];
    if (synoniemen && SYNONIEMEN[w]) erbij.push(...SYNONIEMEN[w].split(' '));
    for (const x of erbij) {
      uit.push(stam(x));
      for (const d of DELEN) if (x.length > d.length + 2 && x.includes(d)) uit.push(stam(d));
    }
  }
  return uit;
}

// Woorden zonder onderwerp: ze zeggen niets over of een antwoord past
const VULWOORD = new Set('hoeveel berekenen niet geen telt tellen mee zomaar mezelf zelf eigen man echt gewoon ook kost kosten geld goed grote kleine eerste tweede week dagen maanden jaren tijd huis staat komt kom zit zitten maak maken steeds altijd soms nooit anders betekent zonder tussen tijdens sinds kwijt heten heet keer legt gewonnen vertel zet blijft wilt woon wonen'.split(' '));

// Aantal tikfouten tussen twee woorden (ook twee omgewisselde letters tellen als één)
function verschil(a, b, max) {
  let voor2 = [];
  let voor = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nu = [i];
    let laagst = i;
    for (let j = 1; j <= b.length; j++) {
      const k = a[i - 1] === b[j - 1] ? 0 : 1;
      nu[j] = Math.min(voor[j] + 1, nu[j - 1] + 1, voor[j - 1] + k);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nu[j] = Math.min(nu[j], voor2[j - 2] + 1);
      laagst = Math.min(laagst, nu[j]);
    }
    if (laagst > max) return max + 1;
    voor2 = voor;
    voor = nu;
  }
  return voor[b.length];
}

// ── Zoeken (BM25) ─────────────────────────────────────────────────────────

/** Zoekindex klaarmaken uit de documenten van de bouw (vraagbaak-index.json). */
export function maakZoeker(index) {
  const metBron = (d) => (d.b ? { ...d, b: d.b.map((b) => (typeof b === 'number' ? index.bronnen[b] : b)) } : d);
  // De titel van de pagina staat in het bestand maar één keer (schrijfIndex)
  const titels = new Map(index.docs.filter((d) => d.s === 'pagina').map((d) => [d.u, d.t]));
  const metTitel = (d) => { const t = titels.get(d.u.split('#')[0]); return d.s === 'faq' && !d.t ? { ...d, t } : d.s === 'sectie' && !d.pt ? { ...d, pt: t } : d; };
  const docs = index.docs.map(metBron).map(metTitel).map((d) => {
    // De vraag of titel telt zwaarder dan de tekst
    const kop = woorden(`${d.v || ''} ${d.t || ''}`);
    const lijf = woorden(`${d.a || ''} ${d.p || ''}`);
    const tf = new Map();
    for (const w of kop) tf.set(w, (tf.get(w) || 0) + 3);
    for (const w of lijf) tf.set(w, (tf.get(w) || 0) + 1);
    return { ...d, tf, kop: new Set(kop), lengte: kop.length * 3 + lijf.length };
  });
  const df = new Map();
  for (const d of docs) for (const w of d.tf.keys()) df.set(w, (df.get(w) || 0) + 1);
  const gem = docs.reduce((s, d) => s + d.lengte, 0) / Math.max(1, docs.length);
  const N = docs.length;
  const idf = (w) => Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));
  // Bekende woorden, om typefouten te herstellen ('huurtoelsag' → 'huurtoeslag')
  const bekend = new Map();
  for (const w of [...ONDERWERPEN, ...Object.keys(SYNONIEMEN)]) bekend.set(w, 1);
  for (const d of index.docs) for (const w of normaliseer(`${d.v || ''} ${d.t || ''}`).split(' ')) if (w.length > 5 && !/\d/.test(w)) bekend.set(w, (bekend.get(w) || 0) + 1);
  const goedGespeld = (w) => /^(kinder|gebonden|opvang|regering)$/.test(w) || bekend.has(w) || STOP.has(w) || df.has(stam(w));
  function herstel(w) {
    if (w.length < 6 || /\d/.test(w) || goedGespeld(w)) return null;
    const mag = w.length >= 8 ? 2 : 1;
    let beste = null;
    for (const [k, keer] of bekend) {
      if (k[0] !== w[0] || Math.abs(k.length - w.length) > mag) continue;
      const afstand = verschil(w, k, mag);
      if (afstand <= mag && (!beste || afstand < beste.afstand || (afstand === beste.afstand && keer > beste.keer))) beste = { k, afstand, keer };
    }
    return beste?.k || null;
  }
  return {
    docs,
    /** Herstelt typefouten in woorden die Helder kent. Geeft ook terug wat er is veranderd. */
    verbeter(vraag) {
      const gelezen = [];
      const tekst = String(vraag || '').slice(0, 600).replace(/[A-Za-zÀ-ÿ]{6,}/g, (w) => {
        const goed = herstel(normaliseer(w));
        if (goed) gelezen.push([w, goed]);
        return goed || w;
      });
      return { tekst, gelezen };
    },
    /** Welk deel van wat iemand vroeg, komt echt in dit antwoord voor? Zeldzame woorden tellen zwaarder. */
    raakt(vraag, d) {
      const n = normaliseer(vraag);
      // Uitdrukkingen ('uit elkaar', 'terug geven') tellen als geheel
      const gedekt = new Set();
      for (const [re, extra] of UITDRUKKINGEN) {
        const m = n.match(re);
        if (m && extra.split(' ').some((x) => d.tf.has(stam(x)))) m[0].split(' ').forEach((w, i, l) => { if (i === 0 || i === l.length - 1 || SYNONIEMEN[w] || df.has(stam(w))) gedekt.add(w); });
      }
      let raak = 0;
      let totaal = 0;
      for (const w of new Set(n.split(' '))) {
        if (!w || STOP.has(w) || VULWOORD.has(w) || w.length < 2 || /^\d{1,3}$/.test(w)) continue;
        const heel = [stam(w), ...(SYNONIEMEN[w] || '').split(' ').filter(Boolean).map(stam)];
        const vol = gedekt.has(w) || heel.some((x) => d.tf.has(x));
        const deel = !vol && woorden(w).some((x) => d.tf.has(x));
        const gewicht = Math.min(3.5, Math.max(ONDERWERPEN.has(w) || gedekt.has(w) ? 2.5 : 1, idf(stam(w))));
        totaal += gewicht;
        raak += vol ? gewicht : deel ? gewicht * 0.4 : 0;
      }
      return totaal ? raak / totaal : 0;
    },
    zoek(vraag, n = 5) {
      const q = [...new Set(woorden(vraag, { synoniemen: true }))];
      const watIs = /^(wat (is|zijn|betekent|houdt)|wat is een|uitleg)\b/.test(normaliseer(vraag));
      // Zelfde soort vraag ("hoe…", "wanneer…", "kan ik…"): die veelgestelde vraag past meestal beter
      const vraagwoord = normaliseer(vraag).match(/^(hoe lang|hoe|wanneer|waarom|waar|wat|welke|kan ik|kun ik|moet ik|mag ik|krijg ik)\b/)?.[1];
      if (!q.length) return [];
      const letterlijk = normaliseer(vraag);
      const k1 = 1.2;
      const b = 0.75;
      const scores = docs.map((d) => {
        let s = 0;
        let geraakt = 0;
        for (const w of q) {
          const f = d.tf.get(w);
          if (!f) continue;
          geraakt++;
          s += idf(w) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.lengte) / gem)));
        }
        // Woorden uit de vraag in de titel of veelgestelde vraag: sterker
        const inKop = q.filter((w) => d.kop.has(w)).length / q.length;
        s *= 1 + 0.6 * inKop;
        // Een veelgestelde vraag is een kant-en-klaar antwoord: iets voorrang
        if (d.s === 'faq') s *= 1.15;
        if (vraagwoord && d.s === 'faq' && normaliseer(d.v).startsWith(vraagwoord)) s *= 1.12;
        // Precies deze vraag staat op de site: dan is dat het antwoord
        if (d.v && normaliseer(d.v) === letterlijk) s *= 3;
        if (watIs && d.s === 'pagina') s *= 1.6;
        // Korte beschrijvingen in het overzicht van alle regelingen: iets minder
        if (d.u.startsWith('/alle-regelingen/') && d.s === 'sectie') s *= 0.7;
        return { d, s, dekking: geraakt / q.length, inKop };
      });
      return scores.filter((x) => x.s > 0).sort((a, b2) => b2.s - a.s).slice(0, n);
    },
  };
}

// ── Situatie herkennen (getallen en omstandigheden) ───────────────────────

const TELWOORD = { een: 1, één: 1, eén: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10 };

function leesGetal(tekst) {
  let t = tekst.replace(/\s/g, '').replace(/[,.-]+$/, '');
  let maal = 1;
  if (/k$/i.test(t)) { maal = 1000; t = t.slice(0, -1); }
  // 2.500 en 2.500,50 (Nederlands) ↔ 2500.50
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');
  else if (/^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n * maal : NaN;
}

// Negen cijfers, ook met punten, streepjes of spaties ertussen (111.222.333)
const NEGEN = /\d(?:[ .-]?\d){8}/g;
const elfproef = (m) => {
  const c = m.split('').map(Number);
  return !/^0+$/.test(m) && (c.slice(0, 8).reduce((s, x, i) => s + x * (9 - i), 0) - c[8]) % 11 === 0;
};
function bsnPlekken(tekst) {
  const t = String(tekst);
  const genoemd = /\b(bsn|burger ?service ?(nummer|nr)|sofi ?(nummer|nr)?)\b/i.test(t);
  const uit = [];
  // Reeksen cijfers los bekijken, zodat een langer nummer (telefoon, IBAN) niet meetelt
  for (const reeks of t.matchAll(/\d(?:[ .-]?\d)*/g)) {
    const cijfers = reeks[0].replace(/\D/g, '');
    if (genoemd ? cijfers.length === 8 || cijfers.length === 9 : cijfers.length === 9 && elfproef(cijfers) && /^(\d{9}|\d{3}([ .-])\d{3}\2\d{3}|\d{4}([ .-])\d{2}\3\d{3}|\d{2}([ .-])\d{3}\4\d{4})$/.test(reeks[0])) uit.push([reeks.index, reeks[0].length]);
    else if (genoemd && cijfers.length > 9) for (const m of reeks[0].matchAll(NEGEN)) if (elfproef(m[0].replace(/\D/g, ''))) uit.push([reeks.index + m.index, m[0].length]);
  }
  return uit;
}
/** BSN-controle (elfproef): zo waarschuwen we als iemand per ongeluk een BSN typt. */
export const lijktBsn = (tekst) => bsnPlekken(tekst).length > 0;
/** Dezelfde tekst, met het nummer eruit: zo komt een BSN nergens in beeld. */
export function zonderBsn(tekst, teken = '•••••••••') {
  let uit = String(tekst);
  for (const [i, n] of bsnPlekken(tekst).reverse()) uit = uit.slice(0, i) + teken + uit.slice(i + n);
  return uit;
}

/**
 * Haal uit de vraag wat we kunnen gebruiken om te rekenen.
 * @returns {{inkomen?:number, inkomenPerMaand?:boolean, netto?:boolean, huur?:number, vermogen?:number,
 *   partner?:boolean, samen?:boolean, kinderen?:number[], kinderenOnbekend?:boolean, leeftijd?:number, aow?:boolean, jaar?:number}}
 */
export function herkenSituatie(vraag) {
  const ruw = String(vraag || '');
  const t = ruw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const s = {};

  // Samenwonen of 'wij' maakt iemand nog geen toeslagpartner. Alleen zeker bij trouwen,
  // geregistreerd partnerschap, een samenlevingscontract of als iemand het zelf zegt.
  if (/\b(getrouwd|gehuwd|geregistreerd partner\w*|toeslagpartners?|samenlevingscontract|met (mijn|m'?n) (vrouw|man|echtgenoot|echtgenote)|mijn (vrouw|man) en ik)\b/.test(t)) s.partner = true;
  else if (/\b(samen ?wonen|wonen samen|woon samen|samenwonend|met (mijn|m'?n) (partner|vriend|vriendin)|wij|we|ons inkomen|verdienen samen|samen verdienen|mijn (partner|vriend|vriendin) en ik)\b/.test(t)) s.samen = true;
  if (/\b(alleen ?staand|alleenstaande|alleen wonend|woon alleen|ik ben alleen|single|gescheiden)\b/.test(t) || /\b(geen|zonder|niet getrouwd en geen) (elkaars )?(toeslag)?partners?\b/.test(t)) { if (s.samen) s.medebewoner = true; s.partner = false; delete s.samen; }
  if (/\b(aow|gepensioneerd|met pensioen)\b/.test(t)) s.aow = true;
  const jaar = t.match(/\b(202[6-9])\b/);
  if (jaar && REKENJAREN.includes(Number(jaar[1]))) s.jaar = Number(jaar[1]);

  // Kinderen: "2 kinderen van 3 en 7", "een dochter van 5", "kinderen van 4, 8 en 13"
  const leeftijden = [];
  for (const m of t.matchAll(/\b(?:kind|kinderen|kids|dochter|zoon|dochters|zonen|tweeling)\b[^.?!]{0,12}?\bvan\s+((?:\d{1,2}(?:\s*(?:,|en|&)\s*)?)+)(?:\s*jaar)?/g)) {
    for (const n of m[1].match(/\d{1,2}/g) || []) leeftijden.push(Number(n));
  }
  const aantal = t.match(/\b(\d|een|twee|drie|vier|vijf|zes)\s+(kinderen|kind|kids|dochters?|zonen|zoons?)\b/);
  const aantalKinderen = aantal ? (TELWOORD[aantal[1]] ?? Number(aantal[1])) : 0;
  if (/\bgeen kinderen\b/.test(t)) s.kinderen = [];
  else if (leeftijden.length) s.kinderen = leeftijden.filter((l) => l < 18);
  else if (aantalKinderen) { s.kinderen = Array(aantalKinderen).fill(8); s.kinderenOnbekend = true; }

  // Leeftijd: "ik ben 20", "20 jaar oud", "leeftijd 67"
  const lft = t.match(/\bik ben (\d{1,3})(?: jaar)?\b(?! (?:euro|eur))|\b(\d{1,3}) jaar oud\b|\bleeftijd:? (\d{1,3})\b/);
  const leeftijdPos = lft ? lft.index : -1;
  if (lft) s.leeftijd = Number(lft[1] || lft[2] || lft[3]);

  // Getallen, elk bij het dichtstbijzijnde trefwoord
  const SOORTEN = [
    ['huur', /(kale )?huur(prijs)?|huur ik|betaal ik aan huur/g],
    ['vermogen', /spaargeld|vermogen|gespaard|spaarrekening|op de bank|beleggingen|erfenis|spaar/g],
    ['inkomen', /verdien\w*|inkomen|salaris|loon|uitkering|pensioen|bruto|netto|toetsingsinkomen|omzet|winst|bijstand/g],
  ];
  const afstand = (voor, na, re) => {
    let d = Infinity;
    for (const m of voor.matchAll(re)) d = Math.min(d, voor.length - (m.index + m[0].length));
    for (const m of na.matchAll(re)) d = Math.min(d, m.index + 6); // erachter telt iets minder
    return d;
  };
  for (const m of ruw.matchAll(/(?:€\s*)?(\d[\d.,]*(?:\s?k\b)?)(?:\s*(duizend|ton)\b)?/gi)) {
    let n = leesGetal(m[1]);
    if (m[2] === 'duizend') n *= 1000;
    if (m[2] === 'ton') n *= 100000;
    if (!Number.isFinite(n)) continue;
    const pos = m.index;
    const eind = pos + m[0].length;
    const euro = /€|eur/i.test(ruw.slice(Math.max(0, pos - 2), eind + 5));
    if (lft && pos >= leeftijdPos && pos <= leeftijdPos + lft[0].length) continue;
    if (s.kinderen && leeftijden.includes(n) && n < 18 && !euro) continue;
    if (n >= 2020 && n <= 2035 && !euro) continue; // jaartal
    if (n < 18 && !euro) continue; // aantallen (kinderen, personen)
    const voor = t.slice(Math.max(0, pos - 40), pos);
    const na = t.slice(eind, eind + 30);
    let soort = null;
    let best = 35;
    for (const [naam, re] of SOORTEN) {
      const d = afstand(voor, na, re);
      if (d < best) { best = d; soort = naam; }
    }
    if (!soort && n >= 5000 && s.inkomen === undefined) soort = 'inkomen';
    if (!soort && n >= 300 && s.inkomen === undefined && /^\s*(euro\s*)?(bruto\s*|netto\s*)?(per maand|p\/?m\b|in de maand)/.test(na)) soort = 'inkomen';
    if (soort === 'huur') { if (n >= 100 && n <= 3000) s.huur = n; continue; }
    if (soort === 'vermogen') { s.vermogen = n; continue; }
    if (soort === 'inkomen' && n >= 100) {
      const ctx = `${voor} ${na}`;
      const perMaand = /^\s*(euro\s*)?(bruto\s*|netto\s*)?(per maand|p\/?m\b|pm\b|maandelijks|in de maand|per mnd|\/\s*maand)/.test(na) || /maandsalaris|maandloon|per maand/.test(voor.slice(-20));
      const perJaar = /^\s*(euro\s*)?(bruto\s*|netto\s*)?(per jaar|p\/?j\b|jaarlijks|\/\s*jaar)/.test(na) || /jaarinkomen|jaarsalaris|per jaar/.test(voor.slice(-20));
      const maand = perMaand || (!perJaar && n < 5000);
      s.inkomen = maand ? n * 12 : n;
      s.inkomenPerMaand = maand;
      if (/netto/.test(ctx)) s.netto = true;
    }
  }
  // Samen met een kind op één adres: dan ben je toeslagpartner (/toeslagpartner/)
  if (s.samen && s.kinderen?.length) { s.partner = true; delete s.samen; }
  return s;
}

/** Wat Helder van eerdere vragen in dit gesprek onthoudt, aangevuld met de nieuwe vraag. */
export function voegSamen(oud = {}, nieuw = {}) {
  const uit = { ...oud };
  for (const [k, v] of Object.entries(nieuw)) if (v !== undefined) uit[k] = v;
  if (oud.samen && nieuw.partner === false) uit.medebewoner = true;
  if (uit.partner !== false) delete uit.medebewoner;
  if (uit.partner !== undefined) delete uit.samen; // al bekend: niet opnieuw vragen
  if (uit.samen && uit.kinderen?.length) { uit.partner = true; delete uit.samen; }
  return uit;
}

// ── Rekenen ───────────────────────────────────────────────────────────────

export function bereken(s) {
  if (s.inkomen === undefined && !s.kinderen?.length) return [];
  const jaar = s.jaar || REKENJAREN[0];
  const partner = !!s.partner;
  const kinderen = s.kinderen || [];
  const uit = [];
  if (s.inkomen !== undefined) {
    uit.push({ soort: 'zorgtoeslag', url: '/zorgtoeslag-berekenen/', r: zorgtoeslag({ inkomen: s.inkomen, partner, vermogen: s.vermogen, leeftijd: s.leeftijd, jaar }) });
    // Woont er iemand mee die geen toeslagpartner is? Zijn inkomen telt voor huurtoeslag mee en dat kennen we niet
    if (s.huur !== undefined && !s.medebewoner) {
      const personen = 1 + (partner ? 1 : 0) + kinderen.length;
      uit.push({ soort: 'huurtoeslag', url: '/huurtoeslag-berekenen/', r: huurtoeslag({ partner, kaleHuur: s.huur, inkomen: s.inkomen, vermogen: s.vermogen, personen, volwassenen: 1 + (partner ? 1 : 0), leeftijd: s.leeftijd ?? 30, aow: !!s.aow, jaar }) });
    }
    if (kinderen.length) uit.push({ soort: 'kindgebondenBudget', url: '/kindgebonden-budget-berekenen/', r: kindgebondenBudget({ inkomen: s.inkomen, partner, vermogen: s.vermogen, kinderen, jaar }) });
  }
  if (kinderen.length) uit.push({ soort: 'kinderbijslag', url: '/kinderbijslag-berekenen/', r: kinderbijslag({ kinderen, jaar }) });
  return uit.map((x) => ({ ...x, jaar }));
}

// ── Antwoord ──────────────────────────────────────────────────────────────

const PRAAT = [
  [/^(hallo|hoi|hey|hee|goedemorgen|goedemiddag|goedenavond|dag)\b[\s!.]*$/, 'groet'],
  [/^(dank|bedankt|dankjewel|dank je|thanks|top|super|fijn)\b/, 'dank'],
  [/\b(ben (je|jij) (echt )?(een )?(mens|robot|bot|ai|echt|persoon|chatgpt|chatbot|computer|van de (belastingdienst|overheid|toeslagen|gemeente))|wie ben (jij|je)|wat ben (jij|je)|ben jij echt|praat ik met|chatgpt|wie zit (hier|er) ?achter)\b/, 'wie'],
  [/^(wat kan (jij|je)|wat kun (jij|je)|wat doe (jij|je)|hoe werk(t)? (jij|je|dit|helder)|waarmee kan (jij|je) helpen)\b.{0,20}$/, 'kan'],
  [/\b(medewerker|echt (persoon|mens)|iemand) (spreken|bellen|aan de lijn)\b|^(kan ik (jullie|iemand|toeslagen) bellen|telefoonnummer|klantenservice)\b|\btelefoonnummer\b.{0,20}\b(toeslagen|belastingdienst)\b/, 'bellen'],
  [/^(is (dit|het|helder|deze site) gratis|kost (dit|het) (iets|geld|wat)|wat kost dit)$/, 'gratis'],
  [/^(bewaar|onthoud|sla) (je|jij|jullie) (dit|dat|mijn|alles|iets|wat)\b/, 'privacy'],
];
const SCHELD = /\b(kut\w*|klote\w*|fuck\w*|kanker\w*|tering\w*|tyfus\w*|godver\w*|oplichters?|dieven|stomme?|idioot|idioten|sukkels?|eikels?|lul|shit|hoer\w*)\b/g;
const ENGELS = new Set('the my you your do does can how much what when where which get have got cannot cant pay am are for and english benefit allowance housing rent letter from tax office help me please need money'.split(' '));
const lijktEngels = (t) => /\bspeak english\b|^english$/.test(t) || t.split(' ').filter((w) => ENGELS.has(w)).length >= 3;

export const ZEKER = 6; // score waarboven Helder het antwoord stellig geeft
export const RAAK = { zeker: 0.55, twijfel: 0.34 }; // deel van de vraag dat in het antwoord terugkomt

/**
 * Het antwoord op een vraag.
 * @returns {{soort:'nood'|'praat'|'antwoord'|'twijfel'|'onbekend'|'bsn', praat?:string, beste?:object, meer?:object[],
 *   situatie:object, berekening:object[], vraagNaar?:string[]}}
 */
// Brief aan Dienst Toeslagen: bezwaar, herziening of in gebreke stellen.
// Met een datum in de vraag rekent Helder de termijn uit en verwijst door
// naar BriefBuddy, al ingevuld.
export function briefActie(vraag, nu = new Date()) {
  const t = normaliseer(vraag);
  const traag = /\b(in gebreke|ingebrekestelling|te laat met beslissen|nog (steeds |altijd )?(geen|niks|niets) (antwoord|reactie|beslissing|gehoord)|hoor (maar )?(niets|niks)|duurt (zo |veel te |te )?lang)\b/.test(t);
  const bezwaar = /\b(bezwaar|bezwaarschrift|beroep|niet eens|oneens|klopt niet|klopt het niet|onterecht|onjuist|herzien|herziening)\b/.test(t);
  if (!traag && !bezwaar) return null;
  if (traag && !/\bbezwaar (maken|indienen)\b/.test(t)) return { wat: 'traag', url: '/brief-maken/?wat=traag' };
  const brief = /\bvoorschot/.test(t) ? 'voorschot' : /\b(definitieve?|eindafrekening|jaarafrekening)\b/.test(t) ? 'definitief' : /\b(terug ?betal|terugvorder|terug moet|moet .*terug)/.test(t) ? 'terugbetalen' : '';
  const datum = leesDatum(vraag, nu);
  const uit = { wat: 'klopt', brief, datum, url: `/brief-maken/?wat=klopt${brief ? `&brief=${brief}` : ''}${datum ? `&datum=${datum}` : ''}` };
  if (datum) Object.assign(uit, termijn('bezwaar-terugvordering', { briefdatum: datum }, nu));
  return uit;
}

export function beantwoord(gevraagd, zoeker, eerder = {}, nu = new Date()) {
  const praat = (soort) => ({ soort: 'praat', praat: soort, situatie: eerder, berekening: [] });
  // Nood gaat voor alles, ook als er een BSN in de zin staat
  const nood = noodIn(normaliseer(gevraagd));
  if (nood) return { soort: 'nood', nood, situatie: eerder, berekening: [] };
  if (lijktBsn(gevraagd)) return { soort: 'bsn', situatie: eerder, berekening: [] };
  for (const [re, soort] of PRAAT) if (re.test(normaliseer(gevraagd))) return praat(soort);
  if (lijktEngels(normaliseer(gevraagd))) return praat('engels');
  // Schelden mag: is er verder een vraag, dan gaat het antwoord daarover
  const kalm = normaliseer(gevraagd).replace(SCHELD, ' ').trim();
  if (kalm !== normaliseer(gevraagd) && kalm.split(/\s+/).filter((w) => w && !STOP.has(w)).length < 2) return praat('boos');
  const { tekst: vraag, gelezen } = zoeker.verbeter ? zoeker.verbeter(gevraagd) : { tekst: gevraagd, gelezen: [] };
  const tekst = normaliseer(vraag);

  const nieuw = herkenSituatie(vraag);
  const situatie = /\b(opnieuw|wis alles|begin opnieuw|reset)\b/.test(tekst) ? nieuw : voegSamen(eerder, nieuw);
  const heeftGetallen = Object.keys(nieuw).length > 0;
  const berekening = heeftGetallen || /\b(hoeveel|reken|uitrekenen|krijg ik)\b/.test(tekst) ? bereken(situatie) : [];
  // Samenwonen zonder dat bekend is of jullie toeslagpartners zijn: eerst vragen, niet stil aannemen
  const partnerOnbekend = !!situatie.samen && situatie.partner === undefined && berekening.some((x) => x.soort !== 'kinderbijslag');

  const treffers = zoeker.zoek(vraag, 6);
  // Zelfde pagina niet twee keer bovenaan
  const gezien = new Set();
  const sleutel = (d) => (d.s === 'faq' ? d.v : d.t).toLowerCase();
  const uniek = treffers.filter((x) => (gezien.has(sleutel(x.d)) ? false : gezien.add(sleutel(x.d))));
  const [beste, ...rest] = uniek;
  const meer = rest.filter((x) => x.d.u !== beste?.d.u).slice(0, 3).map((x) => x.d);

  // Om te kunnen rekenen: vraag door naar wat ontbreekt
  const vraagNaar = [];
  if (/\b(hoeveel|wat kan ik|waar heb ik recht|krijg ik|reken)\b/.test(tekst) && situatie.inkomen === undefined) vraagNaar.push('inkomen');
  // Inkomen genoemd maar geen huur: vraag ernaar, dan rekent Helder ook huurtoeslag uit
  if ((/\bhuurtoeslag|huur\b/.test(tekst) || nieuw.inkomen !== undefined) && situatie.huur === undefined && situatie.inkomen !== undefined) vraagNaar.push('huur');

  if (partnerOnbekend) vraagNaar.push('partner');

  let soort = 'onbekend';
  if (beste && ((beste.s >= ZEKER && beste.dekking >= 0.34) || (beste.dekking === 1 && beste.inKop === 1 && beste.s >= 1))) soort = 'antwoord';
  else if (beste && beste.s >= ZEKER / 2) soort = 'twijfel';
  // Gaat het antwoord maar over een klein deel van de vraag? Dan niet stellig zijn, of eerlijk zeggen dat het er niet is
  const letterlijk = beste?.d.v && normaliseer(beste.d.v) === tekst;
  const raakt = beste && zoeker.raakt && !letterlijk ? zoeker.raakt(vraag, beste.d) : 1;
  if (soort === 'antwoord' && raakt < RAAK.zeker) soort = 'twijfel';
  if (raakt < RAAK.twijfel) soort = 'onbekend';
  if (berekening.length && soort === 'onbekend') soort = 'antwoord';
  const brief = briefActie(vraag, nu);
  if (brief && soort === 'onbekend') soort = 'antwoord';
  // Een echte vraag, of alleen een situatie ("ik verdien 2000 en huur 800")?
  const vraagt = /\?|^(wat|hoe|wanneer|waar|waarom|welke|welk|wie|moet|moeten|kan|kun|kunnen|mag|krijg|heb|is|zijn|telt|tellen|geldt)\b/.test(tekst);
  return { soort, beste: beste?.d, score: beste?.s || 0, meer, situatie, berekening: partnerOnbekend ? [] : berekening, vraagNaar, vraagt, brief, gelezen, raakt };
}
