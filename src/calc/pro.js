// Controle voor hulpverleners (/hulpverleners/): mist een cliënt geld, of dreigt
// er een terugbetaling? Voor één cliënt of een hele lijst. Per punt staat erbij
// wat de hulpverlener moet doen, en er komt een notitie voor het dossier uit.
// Draait volledig in de browser: cliëntgegevens verlaten het apparaat niet.
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, kinderbijslag, laagInkomen } from './toeslagen.js';
import { aanvraagTot } from './jaarstrook.js';
import { ZORGTOESLAG, HUURTOESLAG, KINDGEBONDEN_BUDGET } from './params.js';
import { BASISJAAR, zorgtoeslagParams, huurtoeslagParams, kgbVermogen } from './params-officieel.js';

// Afwijking per maand waaronder we geen signaal geven (afronding, kleine verschillen)
const MARGE_PER_MAAND = 10;

export const KOLOMMEN = [
  ['clientnr', 'Eigen cliëntnummer (geen naam of BSN)'],
  ['leeftijd', 'Leeftijd cliënt'],
  ['partner', 'Toeslagpartner (ja/nee)'],
  ['inkomen', 'Verwacht toetsingsinkomen dit jaar (samen met partner)'],
  ['vermogen', 'Vermogen op 1 januari (samen met partner)'],
  ['huurt', 'Huurt zelfstandige woning (ja/nee)'],
  ['kale_huur', 'Kale huur per maand'],
  ['personen', 'Aantal personen in de woning'],
  ['volwassenen', 'Aantal volwassenen in de woning'],
  ['inkomen_medebewoners', 'Inkomen medebewoners per jaar'],
  ['aow', 'Iemand in huis met AOW-leeftijd (ja/nee)'],
  ['kinderen', 'Leeftijden kinderen, gescheiden door / (bijv. 4/9)'],
  ['voorschot_zorgtoeslag', 'Huidig voorschot zorgtoeslag per maand'],
  ['voorschot_huurtoeslag', 'Huidig voorschot huurtoeslag per maand'],
  ['voorschot_kgb', 'Huidig voorschot kindgebonden budget per maand'],
  ['langdurig_laag_inkomen', 'Al 3 jaar of langer laag inkomen (ja/nee)'],
];

// Bedragen passen bij 2027: één cliënt mist huurtoeslag, één mist alles, bij één steeg het inkomen
export const VOORBEELD_CSV = [
  KOLOMMEN.map(([k]) => k).join(';'),
  'C-001;42;nee;18500;1200;ja;690;1;1;0;nee;;140;0;0;ja',
  'C-002;38;ja;36000;5000;ja;880;4;2;0;nee;4/9;211;421;430;nee',
  'C-003;71;ja;28000;9000;ja;720;2;2;0;ja;;270;438;0;nee',
  'C-004;19;nee;9000;0;ja;560;1;1;0;nee;;0;0;0;nee',
  'C-005;38;ja;47000;5000;ja;880;4;2;0;nee;4/9;211;421;430;nee',
  'C-006;54;nee;21000;36000;ja;610;2;1;0;nee;17;140;366;569;ja',
].join('\n');

// ── CSV ──────────────────────────────────────────────────────────────
// Oude aanroep: geeft alleen de rijen, maar wel door het privacyfilter.
export function leesCsv(tekst) {
  return leesCsvVeilig(tekst).rijen;
}

// Leest de hele tekst in één keer, zodat velden tussen aanhalingstekens ook
// een puntkomma, komma of regeleinde mogen bevatten ("" = één aanhalingsteken).
// Geeft [{regel, cellen}] terug; regel = regelnummer in het bestand (1 = kop).
function records(tekst, scheiding) {
  const uit = [];
  let cellen = [];
  let cel = '';
  let quote = false;
  let regel = 1;
  let start = 1;
  const klaar = () => {
    cellen.push(cel);
    if (cellen.some((c) => c.trim())) uit.push({ regel: start, cellen });
    cellen = [];
    cel = '';
  };
  for (let i = 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (quote) {
      if (c === '"' && tekst[i + 1] === '"') {
        cel += '"';
        i++;
      } else if (c === '"') quote = false;
      else {
        if (c === '\n') regel++;
        cel += c;
      }
    } else if (c === '"') quote = true;
    else if (c === scheiding) {
      cellen.push(cel);
      cel = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && tekst[i + 1] === '\n') i++;
      klaar();
      regel++;
      start = regel;
    } else cel += c;
  }
  if (cel || cellen.length) klaar();
  return uit;
}

// Scheidingsteken kiezen op basis van de kopregel (buiten aanhalingstekens)
function kiesScheiding(tekst) {
  const kop = tekst.split(/\r?\n|\r/).find((r) => r.trim()) || '';
  const tel = { ';': 0, ',': 0, '\t': 0 };
  let quote = false;
  for (const c of kop) {
    if (c === '"') quote = !quote;
    else if (!quote && c in tel) tel[c]++;
  }
  return Object.entries(tel).reduce((a, b) => (b[1] > a[1] ? b : a), [';', 0])[0];
}

const ALIASSEN = {
  client: 'clientnr', clientnummer: 'clientnr', nr: 'clientnr', id: 'clientnr', dossier: 'clientnr', dossiernr: 'clientnr',
  client_nr: 'clientnr', clientcode: 'clientnr', client_id: 'clientnr', clientid: 'clientnr', dossiernummer: 'clientnr', nummer: 'clientnr',
  toetsingsinkomen: 'inkomen', jaarinkomen: 'inkomen', verzamelinkomen: 'inkomen', bruto_jaarinkomen: 'inkomen', inkomen_per_jaar: 'inkomen', verwacht_inkomen: 'inkomen',
  huur: 'kale_huur', kalehuur: 'kale_huur', huur_per_maand: 'kale_huur', kale_huur_per_maand: 'kale_huur', huurprijs: 'kale_huur',
  spaargeld: 'vermogen', huurwoning: 'huurt', aantal_personen: 'personen', aantal_volwassenen: 'volwassenen', leeftijd_kinderen: 'kinderen', leeftijden_kinderen: 'kinderen',
  toeslagpartner: 'partner',
  zorgtoeslag: 'voorschot_zorgtoeslag', huurtoeslag: 'voorschot_huurtoeslag',
  kgb: 'voorschot_kgb', kindgebonden_budget: 'voorschot_kgb', voorschot_kindgebonden_budget: 'voorschot_kgb',
};

// Kleine letters, zonder accenten (ë → e), spaties en streepjes als _
const zonderAccent = (k) => String(k).normalize('NFD').replace(/[̀-ͯ]/g, '');
function normaliseerKop(k) {
  const s = zonderAccent(k).trim().toLowerCase().replace(/[\s-]+/g, '_').replace(/[^a-z0-9_]/g, '');
  return ALIASSEN[s] || s;
}

export function getal(v) {
  if (v === null || v === undefined) return 0;
  const s = String(v).trim().replace(/\s|€/g, '');
  if (!s) return 0;
  const schoon = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/[.,](?=\d{3}(\D|$))/g, '');
  const n = Number(schoon);
  return Number.isFinite(n) ? n : 0;
}

const ja = (v) => /^(ja|j|yes|y|1|true|x)$/i.test(String(v || '').trim());

// Excel maakt van 4/9 een datum: 4-sep, 4-9-2026 of (bij 4/9/12) 4-9-2012. Van 4,9 maakt het een getal.
// Wij lezen dan toch de leeftijden, en melden dat (importMeldingen).
const MAANDEN = { jan: 1, feb: 2, mrt: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };
const EXCELDATUM = /^(\d{1,2})[-\/. ]([a-z]{3}[a-z.]*|\d{1,2})(?:[-\/. ](\d{2}|\d{4}))?$/i;
export function excelDatum(v, nu = new Date()) {
  const m = String(v ?? '').trim().match(EXCELDATUM);
  if (!m) return null;
  const maand = MAANDEN[m[2].slice(0, 3).toLowerCase()];
  // 4/9 en 4/9/12 zijn gewoon leeftijden; pas een maandnaam of een heel jaartal wijst op Excel
  if (!maand && !(m[3]?.length === 4)) return null;
  const jaar = Number(m[3] || 0);
  // Zonder derde leeftijd vult Excel zelf het jaar van nu in
  const derde = jaar && Math.abs((jaar < 100 ? 2000 + jaar : jaar) - nu.getFullYear()) > 1 ? [jaar % 100] : [];
  return [Number(m[1]), maand || Number(m[2]), ...derde];
}
const leeftijden = (v) => (excelDatum(v) || String(v || '').split(/[^\d]+/).filter(Boolean).map(Number)).filter((n) => n < 18);

// ── Check per cliënt ────────────────────────────────────────────────
export function checkClient(rij, { jaar = BASISJAAR } = {}) {
  const c = {
    clientnr: rij.clientnr || '?',
    leeftijd: rij.leeftijd ? getal(rij.leeftijd) : undefined,
    partner: ja(rij.partner),
    inkomen: getal(rij.inkomen),
    vermogen: getal(rij.vermogen),
    huurt: ja(rij.huurt),
    kaleHuur: getal(rij.kale_huur),
    personen: getal(rij.personen) || 1,
    volwassenen: getal(rij.volwassenen) || 1,
    inkomenMedebewoners: getal(rij.inkomen_medebewoners),
    aow: ja(rij.aow),
    kinderen: leeftijden(rij.kinderen),
    voorschot: {
      zorgtoeslag: getal(rij.voorschot_zorgtoeslag),
      huurtoeslag: getal(rij.voorschot_huurtoeslag),
      kindgebondenBudget: getal(rij.voorschot_kgb),
    },
    langdurigLaag: ja(rij.langdurig_laag_inkomen),
  };

  const recht = {
    zorgtoeslag: zorgtoeslag({ jaar, partner: c.partner, inkomen: c.inkomen, vermogen: c.vermogen, leeftijd: c.leeftijd }),
    huurtoeslag: c.huurt
      ? huurtoeslag({
          jaar,
          partner: !!c.partner,
          kaleHuur: c.kaleHuur,
          inkomen: c.inkomen + c.inkomenMedebewoners,
          vermogen: c.vermogen,
          personen: c.personen,
          volwassenen: c.volwassenen,
          leeftijd: c.leeftijd,
          aow: c.aow,
        })
      : null,
    kindgebondenBudget: c.kinderen.length
      ? kindgebondenBudget({ jaar, partner: c.partner, inkomen: c.inkomen, vermogen: c.vermogen, kinderen: c.kinderen })
      : null,
  };

  const signalen = [];
  const aanvragen = (naam) => `Vraag ${naam.toLowerCase()} aan in Mijn toeslagen. Over ${jaar} kan dat tot en met ${aanvraagTot(jaar)}.`;
  const NAAM = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };

  for (const k of Object.keys(NAAM)) {
    const r = recht[k];
    const berekend = r && r.recht ? r.perMaand : 0;
    const voorschot = c.voorschot[k];
    const verschil = berekend - voorschot;
    if (voorschot === 0 && berekend > MARGE_PER_MAAND) {
      signalen.push({
        soort: 'gemist',
        prioriteit: 1,
        toeslag: NAAM[k],
        bedragJaar: berekend * 12,
        tekst: `${NAAM[k]} lijkt niet aangevraagd. Mogelijk recht op ± € ${berekend} per maand.`,
        doen: aanvragen(NAAM[k]),
      });
    } else if (verschil < -MARGE_PER_MAAND) {
      signalen.push({
        soort: 'terugbetaling',
        prioriteit: 1,
        toeslag: NAAM[k],
        bedragJaar: -verschil * 12,
        tekst:
          berekend === 0
            ? `${NAAM[k]}: waarschijnlijk géén recht (${r ? r.reden : 'geen situatie voor deze toeslag'}). Het voorschot is nu € ${voorschot} p/m.`
            : `${NAAM[k]}: voorschot € ${voorschot} p/m is hoger dan berekend recht (± € ${berekend}).`,
        doen:
          berekend === 0
            ? `Zet ${NAAM[k].toLowerCase()} stop in Mijn toeslagen en zet geld opzij voor wat al te veel is betaald.`
            : 'Geef het juiste inkomen of de wijziging door in Mijn toeslagen. Doe dat binnen 4 weken na de verandering.',
      });
    } else if (voorschot > 0 && verschil > MARGE_PER_MAAND) {
      signalen.push({
        soort: 'te-laag',
        prioriteit: 2,
        toeslag: NAAM[k],
        bedragJaar: verschil * 12,
        tekst: `${NAAM[k]}: voorschot € ${voorschot} p/m is lager dan berekend recht (± € ${berekend}).`,
        doen: 'Kijk in Mijn toeslagen met welk inkomen, welke huur en welk gezin wordt gerekend, en verbeter wat niet klopt.',
      });
    }
  }

  // Kinderbijslag: geen voorschotgegeven, alleen herinnering bij kinderen
  if (c.kinderen.length) {
    const kb = kinderbijslag({ kinderen: c.kinderen });
    if (kb.recht) {
      signalen.push({ soort: 'info', prioriteit: 3, toeslag: 'Kinderbijslag', bedragJaar: 0, tekst: `Controleer of kinderbijslag (SVB) wordt ontvangen: ± € ${kb.perKwartaal.toFixed(2).replace('.', ',')} per kwartaal.` });
    }
  }

  // Vermogensgrenzen: dichtbij of erboven
  const zt = (jaar > BASISJAAR && zorgtoeslagParams(jaar)) || ZORGTOESLAG;
  const ht = (jaar > BASISJAAR && huurtoeslagParams(jaar)) || HUURTOESLAG;
  const kv = jaar > BASISJAAR ? kgbVermogen(jaar) : null;
  const grenzen = [
    ['zorgtoeslag', c.partner ? zt.vermogensgrensPartner : zt.vermogensgrensAlleen],
    ...(c.huurt ? [['huurtoeslag', ht.vermogensgrensPerPersoon * (c.partner ? 2 : 1)]] : []),
    ...(c.kinderen.length ? [['kindgebonden budget', kv ? (c.partner ? kv.partner : kv.alleen) : c.partner ? KINDGEBONDEN_BUDGET.vermogensgrensPartner : KINDGEBONDEN_BUDGET.vermogensgrensAlleen]] : []),
  ];
  for (const [naam, grens] of grenzen) {
    if (c.vermogen <= grens && c.vermogen >= grens * 0.9) {
      signalen.push({ soort: 'vermogen', prioriteit: 2, toeslag: naam, bedragJaar: 0, tekst: `Vermogen (${euroHeel(c.vermogen)}) zit dicht bij de grens voor ${naam} (${euroHeel(grens)}). Let op de peildatum 1 januari.`, doen: `Kijk op 1 januari hoeveel er op de rekeningen staat. Boven de grens vervalt het recht voor het hele jaar.` });
    }
  }

  // Leeftijdsovergangen volgend jaar
  for (const l of c.kinderen) {
    if (l === 11) signalen.push({ soort: 'leeftijd', prioriteit: 3, toeslag: 'Kindgebonden budget', bedragJaar: 0, tekst: 'Kind wordt 12: kindgebonden budget gaat omhoog.' });
    if (l === 15) signalen.push({ soort: 'leeftijd', prioriteit: 3, toeslag: 'Kindgebonden budget', bedragJaar: 0, tekst: 'Kind wordt 16: kindgebonden budget gaat omhoog; kinderbijslag alleen bij school/studie.' });
    if (l === 17) signalen.push({ soort: 'leeftijd', prioriteit: 2, toeslag: 'Kind wordt 18', bedragJaar: 0, tekst: 'Kind wordt 18: kinderbijslag en kindgebonden budget stoppen; kind heeft eigen zorgverzekering nodig en mogelijk eigen zorgtoeslag. Telt mogelijk mee als medebewoner voor huurtoeslag.' });
  }
  if (c.leeftijd === 17) signalen.push({ soort: 'leeftijd', prioriteit: 2, toeslag: 'Zorgtoeslag', bedragJaar: 0, tekst: 'Cliënt wordt 18: zorgverzekering afsluiten en zorgtoeslag aanvragen.' });
  if (c.huurt && c.leeftijd === 20) signalen.push({ soort: 'leeftijd', prioriteit: 3, toeslag: 'Huurtoeslag', bedragJaar: 0, tekst: 'Cliënt wordt 21: huurtoeslag wordt vanaf dan tot de volledige huurgrens berekend.' });

  // Gemeentelijke regelingen bij laag inkomen
  if (laagInkomen(c.inkomen, c.partner)) {
    signalen.push({ soort: 'gemeente', prioriteit: 3, toeslag: 'Gemeente', bedragJaar: 0, tekst: 'Laag inkomen: controleer kwijtschelding gemeentelijke belastingen/waterschap en bijzondere bijstand.' });
    if (c.langdurigLaag) signalen.push({ soort: 'gemeente', prioriteit: 2, toeslag: 'Gemeente', bedragJaar: 0, tekst: 'Langdurig laag inkomen: individuele inkomenstoeslag aanvragen bij de gemeente (21 jaar t/m AOW-leeftijd).' });
    if (c.kinderen.length) signalen.push({ soort: 'gemeente', prioriteit: 3, toeslag: 'Gemeente', bedragJaar: 0, tekst: 'Kinderen: check kindpakket/meedoenregeling, Stichting Leergeld en Jeugdfonds Sport & Cultuur.' });
  }

  signalen.sort((a, b) => a.prioriteit - b.prioriteit || b.bedragJaar - a.bedragJaar);
  const som = (soort) => signalen.filter((s) => s.soort === soort).reduce((t, s) => t + s.bedragJaar, 0);
  return {
    clientnr: c.clientnr,
    jaar,
    recht,
    voorschot: c.voorschot,
    signalen,
    gemistPerJaar: Math.round(som('gemist') + som('te-laag')),
    risicoPerJaar: Math.round(som('terugbetaling')),
  };
}

export function checkLijst(rijen, opties = {}) {
  const clienten = rijen.filter((r) => Object.values(r).some((v) => String(v).trim())).map((r) => checkClient(r, opties));
  return {
    clienten,
    totaal: {
      aantal: clienten.length,
      metActie: clienten.filter((c) => c.signalen.some((s) => s.prioriteit <= 2)).length,
      gemistPerJaar: clienten.reduce((t, c) => t + c.gemistPerJaar, 0),
      risicoPerJaar: clienten.reduce((t, c) => t + c.risicoPerJaar, 0),
    },
  };
}

const euroHeel = (n) => `€ ${Math.round(n).toLocaleString('nl-NL')}`;

/** De uitkomst in één zin: wat is er aan de hand met deze cliënt? */
export function oordeel(c) {
  const mist = Math.round(c.gemistPerJaar / 12);
  const teveel = Math.round(c.risicoPerJaar / 12);
  if (mist && teveel) {
    return { soort: 'beide', kop: 'Hier klopt meer niet', tekst: `Deze cliënt mist waarschijnlijk ongeveer ${euroHeel(mist)} per maand en krijgt ook ongeveer ${euroHeel(teveel)} per maand te veel.` };
  }
  if (mist) return { soort: 'mist', kop: 'Deze cliënt mist waarschijnlijk geld', tekst: `Ongeveer ${euroHeel(mist)} per maand. Dat is ${euroHeel(c.gemistPerJaar)} per jaar.` };
  if (teveel) return { soort: 'terug', kop: 'Hier dreigt een terugbetaling', tekst: `Deze cliënt krijgt ongeveer ${euroHeel(teveel)} per maand te veel. Na een jaar is dat ${euroHeel(c.risicoPerJaar)}.` };
  if (c.signalen.some((s) => s.prioriteit === 2)) return { soort: 'let-op', kop: 'De toeslagen kloppen, maar er verandert iets', tekst: 'Er staat hieronder iets om op tijd te regelen.' };
  return { soort: 'klopt', kop: 'De toeslagen kloppen', tekst: 'We vonden geen groot verschil tussen wat je cliënt krijgt en waar recht op is.' };
}

const TOESLAGNAAM = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };

/** Per toeslag: wat krijgt de cliënt nu, en waar is recht op? (per maand) */
export function vergelijking(c) {
  return Object.entries(TOESLAGNAAM)
    .filter(([k]) => c.recht[k] || c.voorschot[k])
    .map(([k, naam]) => ({ naam, nu: c.voorschot[k], recht: c.recht[k]?.recht ? c.recht[k].perMaand : 0 }));
}

/** Wat moet er gebeuren? Dezelfde actie voor meer toeslagen staat er één keer. */
export function acties(c) {
  const uit = new Map();
  for (const s of c.signalen.filter((x) => x.prioriteit <= 2)) {
    const sleutel = s.doen || s.tekst;
    if (!uit.has(sleutel)) uit.set(sleutel, { soort: s.soort, doen: sleutel, redenen: [] });
    if (s.doen) uit.get(sleutel).redenen.push(s.tekst);
  }
  return [...uit.values()];
}

/** Platte tekst voor het cliëntdossier: wat is ingevuld, wat komt eruit, wat moet er gebeuren. */
export function dossiernotitie(rij, c, { datum = new Date() } = {}) {
  const ingevuld = KOLOMMEN.slice(1)
    .filter(([k]) => String(rij[k] ?? '').trim() !== '')
    .map(([k, uitleg]) => `- ${uitleg.replace(/ \((ja\/nee|bijv\..*?|geen .*?)\)|, gescheiden door.*$/g, '')}: ${rij[k]}`);
  const o = oordeel(c);
  return [
    `Controle toeslagen ${c.jaar}`,
    `Datum: ${datum.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    `Cliënt: ${c.clientnr}`,
    '',
    'Ingevuld',
    ...ingevuld,
    '',
    'Uitkomst per maand',
    ...vergelijking(c).map((v) => `- ${v.naam}: krijgt nu ${euroHeel(v.nu)}, recht op ongeveer ${euroHeel(v.recht)}`),
    `${o.kop}. ${o.tekst}`,
    '',
    'Actie',
    ...(acties(c).length ? acties(c).flatMap((a) => [`[ ] ${a.doen}`, ...a.redenen.map((r) => `    ${r}`)]) : ['Geen actie nodig.']),
    '',
    'Berekend met ToeslagBuddy (toeslagbuddy.nl/hulpverleners). Dit is een indicatie. Dienst Toeslagen beslist.',
  ].join('\r\n');
}

/** De vier vaste controles per jaar, vanaf vandaag gesorteerd (voor in de agenda). */
export function controlemomenten(nu = new Date()) {
  const vandaag = `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;
  const vast = [
    ['01-12', 'nieuw-jaar', 'Januari', 'Vermogen en nieuw voorschot controleren', 'Noteer het vermogen op 1 januari en vergelijk het voorschot van dit jaar met waar je cliënt recht op heeft.'],
    ['06-15', 'definitief', 'Juni', 'Definitieve berekeningen controleren', 'Klopt de definitieve berekening over vorig jaar? Bezwaar maken kan binnen 6 weken na de datum op de brief.'],
    ['11-01', 'aanvragen', 'November', 'Laatste kans: toeslag over vorig jaar aanvragen', 'Zorgtoeslag, huurtoeslag en kindgebonden budget over vorig jaar aanvragen kan tot en met 31 december.'],
    ['12-01', 'volgend-jaar', 'December', 'Inkomen voor volgend jaar bijwerken', 'Controleer met welk inkomen en welke huur Dienst Toeslagen volgend jaar rekent.'],
  ];
  return vast
    .map(([md, id, maand, titel, tekst]) => {
      const j = nu.getFullYear() + (`${nu.getFullYear()}-${md}` < vandaag ? 1 : 0);
      return { id: `hulpverlener-${id}`, datum: `${j}-${md}`, maand, titel, tekst, url: '/hulpverleners/#check' };
    })
    .sort((a, b) => a.datum.localeCompare(b.datum));
}

// Actielijst als CSV (puntkomma, opent direct goed in Nederlandse Excel)
export function actielijstCsv(resultaat) {
  const regels = [['clientnr', 'prioriteit', 'soort', 'regeling', 'bedrag_per_jaar', 'uitkomst', 'wat_te_doen'].join(';')];
  for (const c of resultaat.clienten) {
    for (const s of c.signalen) {
      regels.push([c.clientnr, s.prioriteit, s.soort, s.toeslag, Math.round(s.bedragJaar), s.tekst, s.doen || ''].map(celCsv).join(';'));
    }
  }
  return '﻿' + regels.join('\r\n');
}

// Eén cel voor de export. Tegen formule-injectie: een cel die begint met
// = + - @ (ook de brede varianten), tab of regeleinde krijgt een ' ervoor,
// zodat Excel of LibreOffice het als tekst toont en niet uitvoert.
export function celCsv(waarde) {
  let v = String(waarde ?? '');
  if (/^[=+\-@\t\r\n＝＋－＠]/.test(v)) v = "'" + v;
  return /[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Rijen uit Excel (xlsx.js) als tekst voor leesCsvVeilig. Een titel of lege regels boven de kolomnamen slaan we over. */
export function rijenAlsCsv(rijen) {
  const bekend = new Set(KOLOMMEN.map(([k]) => k));
  const kop = rijen.slice(0, 15).findIndex((r) => r.filter((c) => bekend.has(normaliseerKop(c))).length >= 2);
  const cel = (v) => (/[;"\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return rijen.slice(Math.max(kop, 0)).filter((r) => r.some((c) => String(c).trim())).map((r) => r.map((c) => cel(String(c))).join(';')).join('\n');
}

// ── Privacyfilter en grenzen bij het inlezen ────────────────────────
export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_RIJEN = 10000;

// Kolommen met persoonsgegevens die niet nodig zijn. Ook als deel van een
// kolomnaam ('Naam cliënt', 'BSN_partner', 'E-mailadres'), zonder accenten.
const VERBODEN = [
  'bsn', 'burgerservicenummer', 'sofinummer', 'naam', 'voornaam', 'achternaam', 'tussenvoegsel', 'initialen',
  'geboortedatum', 'geboren', 'adres', 'straat', 'huisnummer', 'postcode', 'woonplaats', 'iban', 'rekeningnummer',
  'email', 'telefoon', 'mobiel',
];
const kaleKop = (k) => zonderAccent(k).toLowerCase().replace(/[^a-z0-9]/g, '');
export function isVerbodenKolom(kop) {
  const k = kaleKop(kop);
  return VERBODEN.some((v) => k.includes(v));
}

/** Elfproef voor een BSN: 9 cijfers (spaties, punten en streepjes mogen). */
export function elfproef(waarde) {
  const s = String(waarde ?? '').trim();
  if (!/^[\d\s.-]+$/.test(s)) return false;
  const cijfers = s.replace(/\D/g, '');
  if (!/^\d{9}$/.test(cijfers) || /^0+$/.test(cijfers)) return false;
  let som = 0;
  for (let i = 0; i < 8; i++) som += Number(cijfers[i]) * (9 - i);
  som -= Number(cijfers[8]);
  return som % 11 === 0;
}

// Binair bestand? Een .xlsx is een zip (begint met PK), .xls heeft veel NUL-tekens.
function lijktBinair(tekst) {
  if (tekst.startsWith('PK\u0003\u0004')) return true;
  const begin = tekst.slice(0, 8192);
  const nul = (begin.match(/\u0000/g) || []).length;
  const kapot = (begin.match(/�/g) || []).length;
  return nul > 8 || (begin.length > 200 && kapot > begin.length / 10);
}

function bytes(tekst) {
  if (tekst.length > MAX_BYTES) return tekst.length; // minstens zoveel bytes
  if (tekst.length * 3 <= MAX_BYTES) return tekst.length; // kan niet te groot zijn
  return new TextEncoder().encode(tekst).length;
}

const nl = (n) => n.toLocaleString('nl-NL');

/**
 * Veilig inlezen: laat kolommen met persoonsgegevens weg, weigert een BSN als
 * cliëntnummer en weigert te grote of binaire bestanden (xlsx).
 * @returns {{rijen: object[], verwijderdeKolommen: string[], geweigerd: {regel: number, reden: string}[], fout: string|null}}
 */
export function leesCsvVeilig(tekst) {
  const leeg = (fout = null) => ({ rijen: [], verwijderdeKolommen: [], geweigerd: [], fout });
  const t = String(tekst ?? '');
  if (bytes(t) > MAX_BYTES) {
    return leeg(`Dit bestand is groter dan 5 MB. Splits de lijst in kleinere bestanden van maximaal ${nl(MAX_RIJEN)} cliënten.`);
  }
  if (lijktBinair(t)) {
    return leeg('Dit lijkt een Excel-bestand (.xlsx) en geen CSV. Open het in Excel en kies ‘Opslaan als’ → ‘CSV (gescheiden door lijstscheidingsteken)’. Sla op als CSV en probeer het opnieuw.');
  }
  const schoon = t.replace(/^﻿/, '');
  if (!schoon.trim()) return leeg();
  const alle = records(schoon, kiesScheiding(schoon));
  if (alle.length - 1 > MAX_RIJEN) {
    return leeg(`Deze lijst heeft ${nl(alle.length - 1)} regels. Het maximum is ${nl(MAX_RIJEN)}. Splits de lijst in kleinere bestanden.`);
  }
  const [kopRecord, ...data] = alle;
  const koppen = kopRecord.cellen.map((k) => k.trim());
  const verwijderdeKolommen = koppen.filter((k) => k && isVerbodenKolom(k));
  const houden = koppen.map((k, i) => [normaliseerKop(k), i]).filter(([, i]) => koppen[i] && !isVerbodenKolom(koppen[i]));
  // Zonder inkomen zou iedereen recht lijken te hebben op het hoogste bedrag
  if (data.length && !houden.some(([k]) => k === 'inkomen')) {
    return { ...leeg(`We vinden geen kolom met het inkomen. Noem die kolom ‘inkomen’. Dit zijn de kolommen die we zien: ${koppen.filter((k) => k && !isVerbodenKolom(k)).slice(0, 12).join(', ') || 'geen'}.`), verwijderdeKolommen };
  }
  const geweigerd = [], zonderInkomen = [], datums = [];
  const rijen = [];
  for (const { regel, cellen } of data) {
    const rij = {};
    for (const [k, i] of houden) rij[k] = (cellen[i] ?? '').trim();
    if (elfproef(rij.clientnr)) {
      geweigerd.push({ regel, reden: 'Het cliëntnummer lijkt op een BSN. Gebruik een eigen cliëntnummer, bijvoorbeeld C-001.' });
      continue;
    }
    if (!/\d/.test(rij.inkomen)) { zonderInkomen.push(rij.clientnr || `regel ${regel}`); continue; }
    const d = excelDatum(rij.kinderen);
    if (d) { datums.push(`${rij.clientnr || `regel ${regel}`}: ${d.join(' en ')}`); rij.kinderen = d.join('/'); }
    rijen.push(rij);
  }
  return { rijen, verwijderdeKolommen, geweigerd, zonderInkomen, datums, fout: null };
}

/** Meldingen in gewone taal bij de uitkomst van leesCsvVeilig (om te tonen in de app). */
export function importMeldingen({ verwijderdeKolommen = [], geweigerd = [], zonderInkomen = [], datums = [], fout = null } = {}) {
  if (fout) return [fout];
  const m = [];
  if (verwijderdeKolommen.length) {
    m.push(`We hebben ${verwijderdeKolommen.length === 1 ? 'deze kolom' : 'deze kolommen'} weggelaten, omdat er persoonsgegevens in staan die niet nodig zijn: ${verwijderdeKolommen.join(', ')}. Laat ze de volgende keer weg uit je export.`);
  }
  if (geweigerd.length) {
    const regels = geweigerd.slice(0, 10).map((g) => g.regel).join(', ') + (geweigerd.length > 10 ? ' en meer' : '');
    m.push(`${geweigerd.length === 1 ? '1 cliënt is' : `${geweigerd.length} cliënten zijn`} niet gecontroleerd, omdat het cliëntnummer op een BSN lijkt (regel ${regels}). Gebruik een eigen cliëntnummer, geen BSN.`);
  }
  const eerste = (l) => l.slice(0, 5).join('; ') + (l.length > 5 ? ` en nog ${l.length - 5}` : '');
  if (zonderInkomen.length) m.push(`${zonderInkomen.length === 1 ? '1 cliënt is' : `${zonderInkomen.length} cliënten zijn`} niet gecontroleerd, omdat het inkomen ontbreekt: ${eerste(zonderInkomen)}. Is er echt geen inkomen? Vul dan 0 in.`);
  if (datums.length) m.push(`Excel heeft van leeftijden een datum gemaakt. Wij lezen dit als leeftijden van kinderen. Klopt het? ${eerste(datums)}.`);
  return m;
}
