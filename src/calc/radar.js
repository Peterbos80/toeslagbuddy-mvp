// ToeslagenRadar: één keer je situatie invullen, en alles zien wat erbij kan
// horen. De Radar rekent niets opnieuw uit: hij gebruikt de rekenkern
// (toeslagen.js), de kansenlijst (kansen.js), het Noodfonds (warmte.js) en de
// regels van je gemeente (lokaal.js), en zegt er eerlijk bij hoe zeker het is.
//
//   uitgerekend  met de officiële formule en bedragen
//   kans         je past bij de belangrijkste voorwaarde, het bedrag is een schatting of onbekend
//   nodig        hangt af van één ding dat we niet hebben gevraagd
//   beslist      alleen de instantie kan dit zeggen
//
// Werkt in Node (tests, bouwen) en in de browser. Er gaat niets naar een server.
import { allesCheck, laagInkomen, euro } from './toeslagen.js';
import { kansenVoor } from './kansen.js';
import { grenzen } from './vermogenscheck.js';
import { noodfonds, noodfondsStatus, NOODFONDS } from './warmte.js';
import { NIEUWSTE_JAAR, kinderopvangParams } from './params-officieel.js';
import { KINDEROPVANGTOESLAG } from './params.js';
import { aanvraagTot } from './jaarstrook.js';
import { LOKALE_THEMAS, lokaalUrl } from './lokaal.js';
import { bedragVoor, grensVoor, isOud } from './gemeentefeiten.js';
import { AANVRAAG } from './aanvraag.js';

export const AOW_LEEFTIJD = 67;
export const ZEKERHEID = {
  uitgerekend: { naam: 'Uitgerekend', uitleg: 'Met de officiële formule en bedragen. Dienst Toeslagen of de SVB stelt het echte bedrag vast.' },
  kans: { naam: 'Goede kans', uitleg: 'Je past bij de belangrijkste voorwaarde. Het precieze bedrag weet je pas na je aanvraag.' },
  nodig: { naam: 'Nog één ding nodig', uitleg: 'Dit hangt af van iets wat we niet hebben gevraagd. Bij elke regel staat wat.' },
  beslist: { naam: 'De instantie beslist', uitleg: 'Dit kan geen enkele website voor je uitrekenen. Vragen kost niets.' },
};

// Wat iemand kan aanvinken bij 'Wat speelt er?'. De sleutels zijn die van kansen.js.
export const SPEELT = {
  lang: 'Ik heb al drie jaar of langer weinig geld',
  uitkering: 'Ik heb een uitkering (WW, WIA, Ziektewet, Wajong)',
  schulden: 'Ik kan rekeningen niet betalen',
  energie: 'Mijn energierekening is te hoog',
  warmtenet: 'Ik heb stadsverwarming of een warmtenet',
  zorgkosten: 'Ik heb hoge zorgkosten of een beperking',
  student: 'Ik studeer',
  zzp: 'Ik werk als zzp’er',
  inkomen: 'Mijn inkomen verandert dit jaar',
  verbouwen: 'Ik wil mijn huis isoleren of een warmtepomp',
  zon: 'Ik heb zonnepanelen',
  laadpaal: 'Ik laad mijn elektrische auto thuis',
};
// Wat je nu al krijgt: zo zien we wat je misschien laat liggen
export const KRIJGT = {
  zorgtoeslag: 'Zorgtoeslag',
  huurtoeslag: 'Huurtoeslag',
  kindgebondenBudget: 'Kindgebonden budget',
  kinderopvangtoeslag: 'Kinderopvangtoeslag',
};

const GEMEENTE_PAPIEREN = ['Je legitimatiebewijs', 'Je laatste loonstrook of uitkeringsspecificatie', 'Bankafschriften van de laatste maanden'];
const lijst = (...x) => x;

// Per kans: hoe zeker, welke papieren, welke stappen en waar je het officieel regelt.
// De naam, de uitleg en de link naar de rekenhulp komen uit kansen.js.
const REGELEN = {
  zorgtoeslag: { toeslag: 'zorgtoeslag', papieren: lijst('Je DigiD', 'Je geschatte inkomen over het hele jaar', 'Je zorgverzekering'), stappen: lijst('Schat je jaarinkomen, liever iets te hoog dan te laag.', 'Vraag de toeslag aan met je DigiD.', 'Geef het door als je inkomen of je situatie verandert.'), aanvraag: AANVRAAG.zorgtoeslag },
  huurtoeslag: { toeslag: 'huurtoeslag', papieren: lijst('Je DigiD', 'Je huurcontract of de laatste huurbrief', 'De inkomens van iedereen die bij je woont'), stappen: lijst('Zoek je kale huur op, zonder servicekosten.', 'Controleer dat iedereen in huis op jullie adres staat ingeschreven.', 'Vraag de toeslag aan met je DigiD.'), aanvraag: AANVRAAG.huurtoeslag },
  kgb: { toeslag: 'kindgebondenBudget', papieren: lijst('Je DigiD', 'Je geschatte inkomen over het hele jaar'), stappen: lijst('Kijk in Mijn toeslagen of je het al krijgt. Vaak gaat het vanzelf als je al een andere toeslag hebt.', 'Krijg je het niet? Vraag het dan zelf aan.'), aanvraag: AANVRAAG.kindgebondenBudget },
  opvang: { toeslag: 'kinderopvangtoeslag', papieren: lijst('Je DigiD', 'Het contract met de opvang', 'Het registratienummer van de opvang (LRK)'), stappen: lijst('Controleer dat jij en je partner werken, studeren of een traject volgen.', 'Zoek het uurtarief en het aantal uren op in je contract.', 'Vraag de toeslag aan binnen drie maanden na de eerste opvangdag.'), aanvraag: AANVRAAG.kinderopvangtoeslag },
  kinderbijslag: { toeslag: 'kinderbijslag', papieren: lijst('Je DigiD'), stappen: lijst('Na de geboorte krijg je vanzelf een brief van de SVB.', 'Niets ontvangen? Meld je kind dan aan in Mijn SVB.'), aanvraag: AANVRAAG.kinderbijslag },
  noodfonds: { zeker: 'nodig', papieren: lijst('Je laatste energierekening', 'De DigiD van iedereen die meetelt', 'Een e-mailadres en telefoonnummer'), stappen: lijst('Zoek op wat je per maand aan energie betaalt.', 'Doe de check met je eigen bedragen.', 'Vraag de steun aan op de site van het Noodfonds.'), aanvraag: ['Naar het Noodfonds Energie', 'https://www.noodfondsenergie.nl/'] },
  aio: { zeker: 'nodig', nodig: 'Is je AOW niet volledig, bijvoorbeeld omdat je een tijd in het buitenland woonde? Dan maak je kans.', papieren: lijst('Je AOW-specificatie', 'Je inkomen en spaargeld'), stappen: lijst('Kijk op je AOW-specificatie of je de volledige AOW krijgt.', 'Vraag de aanvulling aan bij de SVB.'), aanvraag: ['Naar de SVB', 'https://www.svb.nl'] },
  inkomenstoeslag: { zeker: 'kans', thema: 'inkomenstoeslag', papieren: GEMEENTE_PAPIEREN, stappen: lijst('Controleer de inkomensgrens van je gemeente.', 'Vraag de toeslag aan bij je gemeente. Doe dat elk jaar opnieuw.'), aanvraag: AANVRAAG.gemeente },
  bijzonder: { zeker: 'beslist', thema: 'bijzonder', papieren: lijst(...GEMEENTE_PAPIEREN, 'Een offerte of rekening van de kosten'), stappen: lijst('Vraag het aan vóórdat je de kosten maakt.', 'Leg uit waarom je de kosten niet zelf kunt betalen.', 'Afgewezen? Je kunt binnen zes weken bezwaar maken.'), aanvraag: AANVRAAG.gemeente, brief: true },
  kindregelingen: { zeker: 'kans', thema: 'minima', papieren: lijst(...GEMEENTE_PAPIEREN), stappen: lijst('Vraag je gemeente naar het kindpakket of de stadspas.', 'Vraag school of het wijkteam om een aanvraag bij Leergeld of het Jeugdfonds.'), aanvraag: ['Zoek Leergeld in je buurt', 'https://www.leergeld.nl'] },
  studietoeslag: { zeker: 'beslist', thema: 'studietoeslag', papieren: lijst('Je bewijs van studiefinanciering', 'Een verklaring over je beperking'), stappen: lijst('Vraag de toeslag aan bij je gemeente.', 'De gemeente laat soms een arts meekijken.'), aanvraag: AANVRAAG.gemeente },
  toeslagenwet: { zeker: 'beslist', papieren: lijst('Je uitkeringsspecificatie', 'Het inkomen van je partner'), stappen: lijst('Tel jouw uitkering en het inkomen van je partner bij elkaar op.', 'Is dat samen minder dan het sociaal minimum? Vraag de toeslag dan meteen aan bij het UWV.'), aanvraag: ['Naar het UWV', 'https://www.uwv.nl/'] },
  laadpaal: { zeker: 'nodig', nodig: 'Je laadpaal moet een goedgekeurde meter hebben, en het hangt af van hoeveel je laadt.', papieren: lijst('Merk en type van je laadpaal', 'Hoeveel kWh je per jaar laadt'), stappen: lijst('Bereken eerst wat het oplevert.', 'Kies daarna een tussenpersoon.'), aanvraag: null },
  piek: { zeker: 'nodig', nodig: 'Dit kan nu in Flevoland, Gelderland en Utrecht, via je energieleverancier.', papieren: lijst('Je energiecontract'), stappen: lijst('Vraag je leverancier of hij meedoet.'), aanvraag: null },
  isde: { zeker: 'nodig', nodig: 'Het bedrag hangt af van wat je laat doen en hoeveel vierkante meter het is.', papieren: lijst('De factuur en het betaalbewijs', 'Een foto van het werk op jouw adres'), stappen: lijst('Kijk welke maatregel meetelt en hoeveel je krijgt.', 'Laat het werk doen door een bedrijf. Doe je het zelf, dan krijg je niets.', 'Vraag de subsidie daarna aan bij de RVO, binnen 24 maanden.'), aanvraag: ['Naar de RVO', 'https://www.rvo.nl/subsidies-financiering/isde/woningeigenaren'] },
  'gemeente-woning': { zeker: 'nodig', nodig: 'De voorwaarden en de pot verschillen per gemeente.', thema: 'woning', papieren: lijst('Een offerte', 'De WOZ-waarde van je huis'), stappen: lijst('Vraag de subsidie aan vóórdat de klus begint.'), aanvraag: AANVRAAG.gemeente },
  iack: { zeker: 'nodig', nodig: 'Je werkt, je kind is jonger dan 12, en je bent alleen of verdient minder dan je partner.', papieren: lijst('Je jaaropgaaf', 'Je DigiD'), stappen: lijst('Bereken wat je er echt van overhoudt.', 'Doe aangifte, of vraag een voorlopige aanslag aan. Dan krijg je het elke maand.'), aanvraag: ['Naar Mijn Belastingdienst', 'https://mijn.belastingdienst.nl'] },
  belasting: { zeker: 'nodig', nodig: 'Je hebt gewerkt, en over dat jaar nog geen aangifte gedaan.', papieren: lijst('Je jaaropgaven', 'Je DigiD', 'Je rekeningnummer'), stappen: lijst('Begin met het oudste jaar. Dat vervalt op 31 december.', 'Vul de aangifte in en kijk naar het bedrag.', 'Krijg je geld terug? Verstuur hem dan.'), aanvraag: ['Naar Mijn Belastingdienst', 'https://mijn.belastingdienst.nl'] },
  zorgkosten: { zeker: 'nodig', nodig: 'Alleen kosten die niet vergoed zijn en boven een drempel uitkomen, tellen mee.', papieren: lijst('Rekeningen van zorgkosten die je zelf betaalde', 'Je aangifte'), stappen: lijst('Tel op wat je zelf hebt betaald. Je eigen risico telt niet mee.', 'Reken uit of je boven de drempel komt.', 'Vul de kosten in bij je belastingaangifte.'), aanvraag: ['Naar Mijn Belastingdienst', 'https://mijn.belastingdienst.nl'] },
  kwijtschelding: { zeker: 'kans', thema: 'kwijtschelding', papieren: lijst(...GEMEENTE_PAPIEREN, 'Je aanslag van de gemeente'), stappen: lijst('Kijk op de aanslag van je gemeente wie de afzender is.', 'Vraag daar kwijtschelding aan, het liefst meteen na de aanslag.', 'Vraag ook het waterschap om kwijtschelding.'), aanvraag: AANVRAAG.gemeente },
  schulden: { zeker: 'beslist', thema: 'schulden', papieren: lijst('Een lijst met je schulden, zo goed als het gaat'), stappen: lijst('Bel je gemeente en vraag naar schuldhulp.', 'Liever eerst anoniem? Bel Geldfit: 0800 8115.'), aanvraag: ['Naar Geldfit', 'https://www.geldfit.nl'], brief: true },
  warmte: { zeker: 'nodig', nodig: 'Je warmterekening laat zien of je te veel betaalt.' },
  energie: { zeker: 'nodig', nodig: 'Je verbruik en je contract bepalen wat je kunt besparen.' },
  salderen: { zeker: 'nodig', nodig: 'Hoeveel stroom je teruglevert, bepaalt wat het je kost.' },
  zorgverzekering: { zeker: 'nodig', nodig: 'Vergelijk je premie met die van andere verzekeraars.' },
  impact: { zeker: 'nodig', nodig: 'Je nieuwe inkomen.' },
  zzp: { zeker: 'nodig', nodig: 'Je winst tot nu toe.' },
  vermogen: { zeker: 'nodig', nodig: 'Je spaargeld op 1 januari.' },
};
// Wanneer je hier opnieuw naar moet kijken
const OPNIEUW = {
  zorgtoeslag: 'Als je inkomen, je spaargeld of je partner verandert. En elk jaar in januari.',
  huurtoeslag: 'Als je huur of inkomen verandert, of als er iemand bij je komt wonen of weggaat.',
  kgb: 'Als je inkomen verandert, of als je kind 12, 16 of 18 wordt.',
  opvang: 'Als je uren, het uurtarief, je werk of je inkomen verandert.',
  kinderbijslag: 'Elk halfjaar kan het bedrag veranderen. Het stopt als je kind 18 wordt.',
  noodfonds: 'Als de aanvraag opengaat, en bij een hogere energierekening.',
  aio: 'Als je inkomen of spaargeld verandert, of als je gaat samenwonen.',
  inkomenstoeslag: 'Elk jaar. Je moet hem elk jaar zelf opnieuw aanvragen.',
  bijzonder: 'Zodra je hoge kosten ziet aankomen, dus vóór je betaalt.',
  kindregelingen: 'Elk schooljaar, en als je inkomen verandert.',
  kwijtschelding: 'Elk jaar als de aanslag van je gemeente komt.',
  belasting: 'Elk jaar vóór 31 december. Dan vervalt het oudste jaar.',
  zorgverzekering: 'Elk jaar in november en december.',
};
const OPNIEUW_ANDERS = 'Als je inkomen, je huis of je gezin verandert. En elk jaar in januari.';
const NIET_IN_RADAR = new Set(['student']); // zit al in de uitgerekende toeslagen

const n = (x) => (x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? null : Math.max(0, Number(x)));
const dag = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Drie knoppen voor spaargeld, met de officiële grenzen van dit jaar. */
export function spaarKeuzes(partner = false, jaar = NIEUWSTE_JAAR) {
  const g = grenzen(jaar);
  const wie = partner ? 'partner' : 'alleen';
  const laag = g.huurtoeslag[wie];
  const hoog = Math.min(g.zorgtoeslag[wie], g.kindgebondenBudget[wie]);
  return { laag, hoog, waarde: { laag: 0, midden: laag + 1, hoog: hoog + 1 }, tekst: { laag: `${euro(laag)} of minder`, midden: `Meer dan ${euro(laag)}, tot en met ${euro(hoog)}`, hoog: `Meer dan ${euro(hoog)}` } };
}

/** Antwoorden netjes maken: alleen bekende waarden, ook na openen van bewaarde gegevens. */
export function schoonAntwoorden(a = {}) {
  const kies = (x, ok) => (ok.includes(x) ? x : null);
  const uit = (x, ok) => (Array.isArray(x) ? [...new Set(x.filter((y) => ok.includes(y)))] : []);
  const jn = (x) => (x === true || x === false ? x : null);
  return {
    partner: jn(a.partner),
    leeftijd: n(a.leeftijd) !== null && a.leeftijd <= 120 ? Math.round(n(a.leeftijd)) : null,
    wonen: kies(a.wonen, ['huur', 'kamer', 'koop', 'anders']),
    kaleHuur: n(a.kaleHuur),
    aangepast: a.aangepast === true, // woning aangepast om een handicap; komt mee van de huurtoeslaghulp
    medebewoners: Math.min(10, Math.round(n(a.medebewoners) || 0)),
    inkomenMedebewoners: n(a.inkomenMedebewoners),
    kinderen: (Array.isArray(a.kinderen) ? a.kinderen : []).map(n).filter((x) => x !== null && x < 18).map(Math.round).slice(0, 12),
    aantal: Array.isArray(a.kinderen) && a.kinderen.length ? null : n(a.aantal) === null ? null : Math.min(12, Math.round(n(a.aantal))),
    geschat: (Array.isArray(a.geschat) ? a.geschat : []).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x < 12), // kinderen zonder leeftijd: we rekenen met 8 jaar
    opvang: jn(a.opvang),
    opvangUren: n(a.opvangUren),
    inkomen: n(a.inkomen),
    spaargeld: kies(a.spaargeld, ['laag', 'midden', 'hoog']),
    speelt: uit(a.speelt, Object.keys(SPEELT)),
    krijgt: Array.isArray(a.krijgt) ? uit(a.krijgt, Object.keys(KRIJGT)) : null, // null = niet beantwoord
    gemeente: typeof a.gemeente === 'string' && /^[\p{L}'’().\- ]{2,40}$/u.test(a.gemeente) ? a.gemeente : null,
  };
}

function reken(a, jaar) {
  const p = kinderopvangParams(jaar) || KINDEROPVANGTOESLAG;
  const opvang = a.opvang && a.opvangUren ? a.kinderen.filter((l) => l < 13).slice(0, 6).map((l) => { const soort = l < 4 ? 'dagopvang' : 'bso'; return { soort, uren: a.opvangUren, uurprijs: p.maxUurprijs[soort] }; }) : [];
  return allesCheck({
    partner: !!a.partner, leeftijd: a.leeftijd ?? 30, aow: (a.leeftijd || 0) >= AOW_LEEFTIJD,
    inkomen: a.inkomen, vermogen: spaarKeuzes(!!a.partner, jaar).waarde[a.spaargeld || 'laag'],
    aangepasteWoning: a.aangepast, huurt: a.wonen === 'huur' && a.kaleHuur > 0, kaleHuur: a.kaleHuur || 0, medebewoners: a.medebewoners, inkomenMedebewoners: a.inkomenMedebewoners || 0,
    kinderen: a.kinderen, opvang, jaar,
  });
}

/** Waarom dit bij je past, in jouw eigen antwoorden. */
function waaromPast(k, a, { laag, aow }) {
  const eigen = a.inkomen === null ? null : `${a.partner ? 'Jullie inkomen' : 'Je inkomen'} van ${euro(a.inkomen)} per jaar`;
  const kind = a.kinderen.length === 1 ? '1 kind' : `${a.kinderen.length} kinderen`;
  const koos = (x) => `Je koos ‘${SPEELT[x]}’.`;
  const LAAG = eigen && laag ? `${eigen} is laag genoeg om dit na te vragen.` : a.speelt.includes('lang') ? koos('lang') : a.speelt.includes('uitkering') ? koos('uitkering') : a.speelt.includes('schulden') ? koos('schulden') : null;
  const vast = {
    zorgtoeslag: eigen ? `${eigen} ligt onder de grens${a.spaargeld ? ', en je spaargeld ook' : ''}.` : 'Dit is er voor iedereen vanaf 18 jaar met een inkomen onder de grens.',
    huurtoeslag: eigen && a.kaleHuur ? `Bij een kale huur van ${euro(a.kaleHuur)} is ${eigen[0].toLowerCase()}${eigen.slice(1)} niet te hoog.` : 'Je woont in een huurwoning.',
    kgb: `Je hebt ${kind} onder de 18${eigen ? ', en je inkomen ligt onder de grens' : ''}.`,
    opvang: 'Je kind gaat naar de opvang.',
    kinderbijslag: `Je hebt ${kind} onder de 18.`,
    noodfonds: eigen ? `${eigen} ligt onder de grens van het Noodfonds.` : a.speelt.includes('energie') ? koos('energie') : LAAG,
    aio: 'Je hebt de AOW-leeftijd en een laag inkomen.',
    kindregelingen: `Je hebt ${kind} en een laag inkomen.`,
    iack: 'Je hebt een kind jonger dan 12.',
    toeslagenwet: koos('uitkering'),
    zorgverzekering: 'Iedereen met een zorgverzekering kan overstappen.',
  };
  if (vast[k.id]) return vast[k.id];
  const x = (k.als || []).find((y) => a.speelt.includes(y));
  if (x) return koos(x);
  if (LAAG && (k.als || []).includes('laag')) return LAAG;
  if (a.wonen === 'koop' && (k.als || []).includes('koop')) return 'Je hebt een koopwoning.';
  if (aow && (k.als || []).includes('aow')) return 'Je hebt de AOW-leeftijd.';
  if (a.kinderen.length && (k.als || []).includes('kinderen')) return `Je hebt ${kind} onder de 18.`;
  return LAAG || 'Dit past bij wat je hebt ingevuld.';
}

/** Welke antwoorden missen nog, en bij welke stap vul je ze in? */
function watOntbreekt(a) {
  const l = [];
  const mis = (id, stap, tekst) => l.push({ id, stap, tekst });
  if (a.partner === null) mis('partner', 1, 'of je een toeslagpartner hebt');
  if (a.leeftijd === null) mis('leeftijd', 1, 'je leeftijd');
  if (a.wonen === null) mis('wonen', 2, 'hoe je woont');
  if (a.wonen === 'huur' && !a.kaleHuur) mis('huur', 2, 'je kale huur');
  if (a.wonen === 'huur' && a.medebewoners > 0 && a.inkomenMedebewoners === null) mis('mede', 2, 'wat de anderen in huis verdienen');
  if (!a.kinderen.length && a.aantal === null) mis('aantal', 3, 'of je kinderen hebt');
  if (a.geschat.length) mis('leeftijden', 3, a.kinderen.length === 1 ? 'hoe oud je kind is' : 'hoe oud je kinderen zijn');
  if (a.opvang && a.kinderen.length && !a.opvangUren) mis('opvang', 3, 'hoeveel uur opvang je hebt');
  if (a.inkomen === null) mis('inkomen', 4, a.partner ? 'jullie inkomen' : 'je inkomen');
  if (a.spaargeld === null) mis('spaargeld', 4, 'je spaargeld');
  if (a.krijgt === null) mis('krijgt', 6, 'welke toeslagen je al krijgt');
  if (!a.gemeente) mis('plaats', 6, 'in welke gemeente je woont');
  return l;
}

/** Vanaf welke energierekening maakt dit huishouden kans op het Noodfonds? null = inkomen te hoog */
export function noodfondsVanaf({ volwassenen = 1, inkomenPerJaar = 0 }) {
  const r = noodfonds({ volwassenen, inkomen: inkomenPerJaar / 12, kosten: 1e6 });
  return r.recht ? Math.ceil(r.drempel) : null;
}

/**
 * De hele uitslag.
 * @param {object} antwoorden  zie schoonAntwoorden
 * @param {{ nu?: Date, jaar?: number, lokaal?: object }} opties  lokaal = data/lokaal.json
 */
export function radar(antwoorden, { nu = new Date(), jaar = NIEUWSTE_JAAR, lokaal = null, feiten = null } = {}) {
  const a = schoonAntwoorden(antwoorden);
  const vandaag = dag(nu);
  const weetInkomen = a.inkomen !== null;
  const r = weetInkomen ? reken(a, jaar) : null;
  const vorig = weetInkomen && jaar - 1 >= 2026 ? reken(a, jaar - 1) : null;
  const laag = weetInkomen ? laagInkomen(a.inkomen, !!a.partner) && a.spaargeld !== 'midden' && a.spaargeld !== 'hoog' : a.speelt.includes('lang') || a.speelt.includes('uitkering');
  const aow = (a.leeftijd || 0) >= AOW_LEEFTIJD;

  const s = new Set(a.speelt);
  if (a.wonen === 'huur') s.add('huur');
  if (a.wonen === 'koop') s.add('koop');
  if (a.kinderen.length) s.add('kinderen');
  if (a.kinderen.length && a.opvang) s.add('opvang');
  if (aow) s.add('aow');
  if (laag) s.add('laag');

  const af = [];
  const items = [];
  const gekozen = kansenVoor([...s], nu).filter((k) => !NIET_IN_RADAR.has(k.id) && !(k.id === 'iack' && !(a.kinderen.some((l) => l < 12) && !aow && a.inkomen !== 0)));
  // Het Noodfonds is er ook voor middeninkomens: dan niet wachten tot iemand 'energie' aanvinkt
  const fonds = weetInkomen ? noodfondsVanaf({ volwassenen: 1 + (a.partner ? 1 : 0) + a.medebewoners, inkomenPerJaar: a.inkomen + (a.inkomenMedebewoners || 0) }) : null;
  const status = noodfondsStatus(nu);
  if (status !== 'dicht' && fonds !== null && !gekozen.some((k) => k.id === 'noodfonds')) gekozen.push(...kansenVoor(['energie'], nu).filter((k) => k.id === 'noodfonds'));
  if (s.has('uitkering')) gekozen.push({ id: 'toeslagenwet', soort: 'erbij', naam: 'Toeslag op je uitkering (Toeslagenwet)', wat: 'Het UWV vult je uitkering aan als je samen met je partner onder het sociaal minimum komt.', waarde: 'Elke maand', url: '/regelingen-laag-inkomen/#toeslagenwet', knop: 'Lees voor wie dit is' });

  const regelsVan = (thema) => (thema && a.gemeente && lokaal?.gemeenten?.[a.gemeente]?.[thema] ? lokaal.gemeenten[a.gemeente][thema].map(([titel, nr, sinds]) => ({ titel, url: lokaalUrl(nr), sinds })) : []);

  for (const k of gekozen) {
    const g = REGELEN[k.id] || { zeker: 'nodig' };
    const it = { id: k.id, soort: k.soort, naam: k.naam, wat: k.wat, waarde: k.waarde, url: k.url, knop: k.knop, zeker: g.zeker, nodig: g.nodig || null, papieren: g.papieren || [], stappen: g.stappen || [], aanvraag: g.aanvraag || null, brief: !!g.brief, perMaand: 0, krijgt: false, waarom: waaromPast(k, a, { laag, aow }), opnieuw: OPNIEUW[k.id] || OPNIEUW_ANDERS, noot: null, wanneer: k.wanneer || null, tot: k.tot || null, van: k.van && k.van > vandaag ? k.van : null };
    if (g.toeslag) {
      it.krijgt = !!a.krijgt?.includes(g.toeslag);
      const u = r?.[g.toeslag];
      if (!weetInkomen && g.toeslag !== 'kinderbijslag') { it.zeker = 'nodig'; it.nodig = 'Vul je jaarinkomen in, dan rekenen we het bedrag uit.'; } else if (g.toeslag === 'huurtoeslag' && !a.kaleHuur) { it.zeker = 'nodig'; it.nodig = 'Vul je kale huur in, dan rekenen we het bedrag uit.'; } else if (g.toeslag === 'kinderopvangtoeslag' && !a.opvangUren) { it.zeker = 'nodig'; it.nodig = 'Het aantal uren opvang per maand en het uurtarief.'; } else {
        const x = u || (g.toeslag === 'kinderbijslag' ? allesCheck({ kinderen: a.kinderen, inkomen: 0, jaar }).kinderbijslag : null);
        if (!x || !x.recht) { af.push({ id: k.id, naam: k.naam, reden: x?.reden || 'Bij deze gegevens krijg je dit waarschijnlijk niet.' }); continue; }
        it.zeker = g.toeslag === 'kinderopvangtoeslag' ? 'kans' : 'uitgerekend';
        it.perMaand = Math.round(x.perMaand);
        it.perJaar = Math.round(x.perJaar);
        if (x.bedragenVan && x.bedragenVan !== jaar) it.noot = `Het bedrag voor ${jaar} is nog niet bekend. Dit is het bedrag van ${x.bedragenVan}.`;
        if (g.toeslag === 'kinderopvangtoeslag') it.nodig = `${a.partner ? 'Jij en je partner werken, studeren of volgen allebei een traject naar werk' : 'Je werkt, studeert of volgt een traject naar werk'}. We rekenen met het hoogste uurtarief dat meetelt.`;
        if (g.toeslag === 'huurtoeslag') it.nodig = ['Je woning heeft een eigen voordeur, keuken, wc en douche of bad.', ...(x.letOp || [])].join(' ');
        const v = vorig?.[g.toeslag];
        if (v?.recht && ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget'].includes(g.toeslag)) it.vorig = { jaar: jaar - 1, perJaar: Math.round(v.perJaar), tot: aanvraagTot(jaar - 1) };
      }
    }
    if (k.id === 'noodfonds') {
      if (weetInkomen && fonds === null) { af.push({ id: k.id, naam: k.naam, reden: 'Je inkomen is hoger dan de grens van het Noodfonds.' }); continue; }
      it.nodig = fonds === null ? 'Je energierekening en je inkomen per maand.' : `Je energierekening. Betaal je meer dan ongeveer ${euro(fonds)} per maand aan energie, dan maak je kans.`;
      it.waarde = `${euro(NOODFONDS.min)} tot ${euro(NOODFONDS.max)}`;
    }
    if (k.id === 'inkomenstoeslag') {
      if (a.leeftijd !== null && a.leeftijd < 21) { af.push({ id: k.id, naam: k.naam, reden: 'Dit kan vanaf 21 jaar.' }); continue; }
      const f = a.gemeente ? feiten?.gemeenten?.[a.gemeente] : null;
      const wie = a.partner ? (a.kinderen.length ? 'samenkind' : 'samen') : a.kinderen.length ? 'ouder' : 'alleen';
      const x = f && bedragVoor(f, wie, feiten.norm);
      const grens = f && grensVoor(f, !!a.partner, feiten.norm);
      if (x) it.waarde = `${isOud(f, jaar) ? 'Minstens ' : x.geschat ? 'Ongeveer ' : ''}${euro(x.bedrag)} per jaar`;
      const inkomenEis = grens ? `Je inkomen is hoogstens ongeveer ${euro(grens)} netto per maand` : null;
      if (inkomenEis) it.nodig = `${inkomenEis}${f.j ? `, al ${f.j} jaar lang` : ''}.`;
      if (!s.has('lang')) { it.zeker = 'nodig'; it.nodig = inkomenEis ? `${inkomenEis}, al ${f.j ? `${f.j} jaar` : 'een paar jaar'} lang.` : 'Je moet al een paar jaar een laag inkomen hebben, meestal drie jaar.'; }
      if (feiten?.paginas?.[a.gemeente]) { it.url = feiten.paginas[a.gemeente]; it.knop = 'Zo werkt het in jouw gemeente'; }
    }
    if (g.thema) { it.thema = g.thema; it.regels = regelsVan(g.thema); if (a.gemeente) it.gemeente = a.gemeente; }
    items.push(it);
  }
  if (a.wonen === 'kamer') af.push({ id: 'huurtoeslag', naam: 'Huurtoeslag', reden: 'Voor een kamer krijg je meestal geen huurtoeslag. Er zijn uitzonderingen, bijvoorbeeld voor sommige woongroepen en studentenhuizen.' });

  // Krijg je iets wat bij deze antwoorden niet (meer) past? Dan dreigt terugbetalen: dat zeggen we als eerste.
  const ID_VAN = { zorgtoeslag: 'zorgtoeslag', huurtoeslag: 'huurtoeslag', kindgebondenBudget: 'kgb', kinderopvangtoeslag: 'opvang' };
  const eigenReden = { huurtoeslag: a.wonen && a.wonen !== 'huur' && a.wonen !== 'kamer' ? 'Je vulde in dat je niet huurt.' : null, kindgebondenBudget: a.aantal === 0 ? 'Je vulde in dat je geen kinderen onder de 18 hebt.' : null, kinderopvangtoeslag: a.opvang === false || a.aantal === 0 ? 'Je vulde in dat je geen kinderopvang gebruikt.' : null };
  const klopt = (a.krijgt || []).filter((t) => !items.some((x) => x.id === ID_VAN[t])).map((t) => ({ id: ID_VAN[t], naam: KRIJGT[t], reden: af.find((x) => x.id === ID_VAN[t])?.reden || eigenReden[t] })).filter((x) => x.reden);

  // Kinderopvangtoeslag staat apart: dat geld gaat naar je opvangkosten en is hier een schatting
  const uitgerekend = items.filter((x) => x.zeker === 'uitgerekend' && x.perMaand > 0);
  const opvang = items.find((x) => x.id === 'opvang' && x.perMaand > 0) || null;
  const gemist = a.krijgt ? uitgerekend.filter((x) => !x.krijgt && x.id !== 'kinderbijslag') : [];
  const som = (l) => l.reduce((t, x) => t + x.perMaand, 0);
  // Doe dit eerst: gemist geld (hoogste bedrag voorop), dan een aanvraagtermijn die loopt, dan een goede kans
  const punten = (x) => (x.krijgt || x.soort === 'let-op' ? 0 : (gemist.includes(x) ? 2000 + x.perMaand : 0) + (x === opvang ? 1000 : 0) + (x.soort === 'erbij' && x.zeker === 'kans' ? 300 : 0) + (x.id === 'noodfonds' ? 400 : 0) + (x.id === 'zorgverzekering' ? 350 : 0) + (x.id === 'schulden' ? 900 : 0) + (!a.krijgt && x.perMaand ? 500 + x.perMaand : 0));
  const eerst = items.map((x) => [punten(x), x]).filter(([p, x]) => p > 0 && x.id !== 'kinderbijslag').sort((x, y) => y[0] - x[0]).slice(0, 3).map(([, x]) => x);

  const aannames = [];
  if (a.leeftijd === null) aannames.push('Je leeftijd is niet ingevuld. We rekenen alsof je tussen de 21 en de AOW-leeftijd bent.');
  if (a.spaargeld === null) aannames.push('Je spaargeld is niet ingevuld. We rekenen alsof je onder de grens zit.');
  if (a.partner === null) aannames.push('We rekenen alsof je geen toeslagpartner hebt.');
  if (a.wonen === null) aannames.push('We weten niet hoe je woont. Daarom staat huurtoeslag niet in je lijst.');
  if (a.wonen === 'huur' && a.medebewoners > 0 && a.inkomenMedebewoners === null) aannames.push('Het inkomen van de anderen in huis is niet ingevuld. We rekenen met € 0. Verdienen zij iets, dan is je huurtoeslag lager.');
  if (!a.kinderen.length && a.aantal === null) aannames.push('We rekenen alsof je geen kinderen onder de 18 hebt.');
  if (a.geschat.length) aannames.push(`De leeftijd van ${a.geschat.length === 1 ? 'een kind' : `${a.geschat.length} kinderen`} is niet ingevuld. We rekenen met 8 jaar.`);
  if (!weetInkomen) aannames.push('Zonder inkomen kunnen we geen bedragen uitrekenen.');
  if (r) aannames.push(`We rekenen met de officiële bedragen van ${jaar} en met een inkomen van ${euro(a.inkomen)} over het hele jaar.`);

  return {
    jaar, items, af, eerst, klopt, ontbreekt: watOntbreekt(a), aannames, laag, antwoorden: a,
    totaal: { perMaand: som(uitgerekend), perJaar: uitgerekend.reduce((t, x) => t + (x.perJaar || 0), 0) },
    gemist: { perMaand: som(gemist), ids: gemist.map((x) => x.id) },
    opvang: opvang ? { perMaand: opvang.perMaand, krijgt: opvang.krijgt } : null,
    themas: [...new Set(items.map((x) => x.thema).filter((t) => t && LOKALE_THEMAS[t]))],
    alsnog: vandaag <= `${jaar - 1}-12-31` ? { jaar: jaar - 2, tot: aanvraagTot(jaar - 2) } : { jaar: jaar - 1, tot: aanvraagTot(jaar - 1) },
  };
}

/** Wat is er veranderd sinds de vorige keer? Voor wie de Radar op zijn apparaat bewaarde. */
export function verschil(vorige, nu) {
  if (!vorige || !Array.isArray(vorige.ids)) return null;
  const ids = nu.items.map((x) => x.id);
  const naam = Object.fromEntries(nu.items.map((x) => [x.id, x.naam]));
  return { perMaand: nu.totaal.perMaand - (vorige.perMaand || 0), nieuw: ids.filter((i) => !vorige.ids.includes(i)).map((i) => naam[i]), jaar: vorige.jaar !== nu.jaar ? nu.jaar : null };
}

/** De uitslag als gewone tekst, om te kopiëren of mee te nemen. */
export function alsTekst(u, { gedaan = [] } = {}) {
  const r = [`Mijn ToeslagenRadar ${u.jaar}`, ''];
  if (u.totaal.perMaand) r.push(`Uitgerekend: ongeveer ${euro(u.totaal.perMaand)} per maand. Dit is een indicatie, geen toezegging.`, '');
  for (const x of u.items) {
    r.push(`${gedaan.includes(x.id) ? '[x]' : '[ ]'} ${x.naam}${x.perMaand ? `: ongeveer ${euro(x.perMaand)} per maand` : ''} (${ZEKERHEID[x.zeker].naam.toLowerCase()})`);
    if (x.nodig) r.push(`    Let op: ${x.nodig}`);
    if (x.noot) r.push(`    ${x.noot}`);
    if (x.aanvraag) r.push(`    ${x.aanvraag[0]}: ${x.aanvraag[1]}`);
    r.push(`    Uitleg: https://www.toeslagbuddy.nl${x.url}`);
  }
  r.push('', 'Dit is een indicatie. De instantie die het geld uitkeert, beslist.', 'Gemaakt met https://www.toeslagbuddy.nl/toeslagenradar/');
  return r.join('\n');
}
