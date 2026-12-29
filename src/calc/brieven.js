// BriefBuddy, stap 2: brieven aan Dienst Toeslagen volgens de officiële eisen
// (belastingdienst.nl, gecontroleerd 23 december 2026) en de Algemene wet
// bestuursrecht. Werkt in de browser én in Node; niets wordt verstuurd.
import { plusDagen, laatsteDag, BEZWAAR_DAGEN } from './terugbetalen.js';
import { datumTekst, dagenTot, ymd } from './buddy.js';

export const ADRES = ['Dienst Toeslagen', 'Postbus 4510', '6401 JA  Heerlen'];

const BD = 'https://www.belastingdienst.nl/wps/wcm/connect';
const NIET_EENS = `${BD}/bldcontentnl/belastingdienst/prive/toeslagen/hoe_werken_toeslagen/niet_met_ons_eens_toeslagen`;
export const BRONNEN = {
  terugvordering: `${NIET_EENS}/bezwaar_maken/hoe-maak-ik-bezwaar-tegen-een-terugvorderingsbeschikking`,
  voorschot: `${NIET_EENS}/bezwaar_maken/hoe-maak-ik-bezwaar-tegen-een-voorschotbeschikking`,
  definitief: `${NIET_EENS}/bezwaar_maken/hoe-maak-ik-bezwaar-tegen-een-definitieve-berekening`,
  formulierDefinitief: `${BD}/bldcontentnl/themaoverstijgend/programmas_en_formulieren/formulier_bezwaar_definitieve_berekening`,
  herziening: `${NIET_EENS}/verzoek-om-een-beslissing-over-een-toeslag-te-herzien`,
  ingebrekestelling: `${NIET_EENS}/in_gebreke_stellen/in-gebreke-stellen`,
  kloptNiet: `${BD}/nl/toeslagen/content/mijn-toeslag-klopt-niet`,
  betalingsregeling: `${BD}/nl/toeslag-terugbetalen/content/kan-ik-een-betalingsregeling-krijgen`,
  persoonlijk: `${BD}/nl/toeslag-terugbetalen/content/persoonlijke-betalingsregeling-toeslagen`,
};

export const TOESLAGEN = ['zorgtoeslag', 'huurtoeslag', 'kindgebonden budget', 'kinderopvangtoeslag'];

// Veelvoorkomende redenen, met de bijlagen die je bezwaar onderbouwen
export const REDENEN = {
  inkomen: { label: 'Het inkomen klopt niet', zin: 'Het inkomen waarmee u heeft gerekend, klopt niet.', bijlagen: ['jaaropgaaf of loonstroken over dat jaar', 'aanslag inkomstenbelasting over dat jaar (als je die hebt)'] },
  partner: { label: 'Mijn toeslagpartner klopt niet', zin: 'De gegevens over mijn toeslagpartner kloppen niet.', bijlagen: ['uittreksel uit de BRP van de gemeente, met de verhuisdata', 'huurcontract of bewijs van opzegging'] },
  gezin: { label: 'Mijn gezin of huishouden klopt niet', zin: 'De gegevens over mijn gezin of huishouden kloppen niet.', bijlagen: ['uittreksel uit de BRP van de gemeente'] },
  huur: { label: 'Mijn huur klopt niet', zin: 'De huur waarmee u heeft gerekend, klopt niet.', bijlagen: ['huurcontract', 'brief van de verhuurder over de huurprijs'] },
  opvang: { label: 'De opvanguren of het uurtarief kloppen niet', zin: 'De uren of het uurtarief van de kinderopvang kloppen niet.', bijlagen: ['contract met de kinderopvang', 'jaaropgaaf van de kinderopvang'] },
  verblijf: { label: 'Mijn verblijfsstatus klopt niet', zin: 'De gegevens over mijn verblijfsstatus kloppen niet.', bijlagen: ['kopie van je verblijfsdocument'] },
  anders: { label: 'Iets anders', zin: '', bijlagen: [] },
};

// Bij een voorschot maak je alleen bezwaar over gezin of verblijfsstatus;
// de rest geef je door als wijziging (belastingdienst.nl)
export const VOORSCHOT_BEZWAAR = ['partner', 'gezin', 'verblijf'];

// Wat wil je doen? → welke brief (of juist géén brief)
export const SOORTEN = {
  'bezwaar-terugvordering': { titel: 'Bezwaar tegen een brief over terugbetalen', brief: true, termijn: 'bezwaar', bron: 'terugvordering' },
  'bezwaar-definitief': { titel: 'Bezwaar tegen de definitieve berekening', brief: false, formulier: true, termijn: 'bezwaar', bron: 'definitief' },
  'bezwaar-voorschot': { titel: 'Bezwaar tegen een voorschot (gezin of verblijfsstatus)', brief: true, termijn: 'bezwaar', bron: 'voorschot' },
  herziening: { titel: 'Verzoek om een beslissing te herzien (te laat voor bezwaar)', brief: true, termijn: 'herziening', bron: 'herziening' },
  ingebrekestelling: { titel: 'Ingebrekestelling: Dienst Toeslagen beslist te laat', brief: true, termijn: 'beslissen', bron: 'ingebrekestelling' },
};

const isDatum = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
const vandaagIso = (nu) => ymd(nu.getFullYear(), nu.getMonth() + 1, nu.getDate());

/**
 * Termijn voor een brief (datums als 'jjjj-mm-dd').
 * - bezwaar: 6 weken na de datum van de brief (Awb 6:7). We tonen bewust de
 *   strengste datum. Pas na de eerstvolgende werkdag heet de termijn voorbij:
 *   wie op maandag nog mag, sturen we niet weg.
 * - herziening: 5 jaar na het einde van het toeslagjaar; is er bij een late
 *   definitieve berekening minder dan 1 jaar over, dan 1 jaar na die berekening.
 * - beslissen: Dienst Toeslagen beslist op een bezwaar binnen 12 weken na de
 *   datum van de brief waartegen je bezwaar maakte (18 als ze verlengden), op
 *   een aanvraag binnen 13 weken, op een wijziging binnen 8 weken en op een
 *   verzoek om herziening binnen 8 weken (14 als ze verlengden).
 */
// Hoe lang Dienst Toeslagen mag doen over een beslissing (weken, en met verlenging)
export const BESLISTERMIJN = { bezwaar: [12, 18], aanvraag: [13, 13], wijziging: [8, 8], herziening: [8, 14] };

export function termijn(soort, { briefdatum, jaar, verlengd = false, waarop = 'bezwaar' } = {}, nu = new Date()) {
  const s = SOORTEN[soort];
  if (!s) throw new Error(`onbekende brief: ${soort}`);
  const datum = isDatum(briefdatum) ? briefdatum : null;
  if (s.termijn === 'beslissen') {
    if (!datum) return {};
    const [gewoon, lang] = BESLISTERMIJN[waarop] || BESLISTERMIJN.bezwaar;
    const beslis = plusDagen(datum, (verlengd ? lang : gewoon) * 7);
    const d = dagenTot(beslis, nu);
    return { beslisdatum: beslis, magNu: d < 0, dagenTotMogen: Math.max(0, d + 1) };
  }
  let uiterlijk = null;
  if (s.termijn === 'bezwaar' && datum) uiterlijk = plusDagen(datum, BEZWAAR_DAGEN);
  if (s.termijn === 'herziening' && /^\d{4}$/.test(String(jaar || ''))) {
    uiterlijk = `${Number(jaar) + 5}-12-31`;
    if (datum && dagenTot(uiterlijk, new Date(`${datum}T12:00:00`)) < 365) uiterlijk = plusDagen(datum, 365);
  }
  if (!uiterlijk) return {};
  return s.termijn === 'bezwaar' ? laatsteDag(uiterlijk, nu) : { uiterlijk, dagenOver: dagenTot(uiterlijk, nu), verlopen: dagenTot(uiterlijk, nu) < 0 };
}

const regel = (s) => String(s ?? '').trim();
const ingevuld = (s, leeg) => regel(s) || leeg;

/** De brief als platte tekst, klaar om te printen, ondertekenen en op te sturen. */
export function maakBrief(soort, g = {}, nu = new Date()) {
  const s = SOORTEN[soort];
  if (!s || !s.brief) throw new Error(`voor ${soort} maak je geen eigen brief`);
  const toeslag = TOESLAGEN.includes(g.toeslag) ? g.toeslag : 'toeslag';
  const jaar = /^\d{4}$/.test(String(g.jaar || '')) ? ` ${g.jaar}` : '';
  const nummer = ingevuld(g.nummer, '[beschikkingsnummer, staat bovenaan de brief]');
  const briefdatum = isDatum(g.briefdatum) ? datumTekst(g.briefdatum) : '[datum van de brief]';
  const reden = REDENEN[g.reden] || REDENEN.anders;
  const toelichting = regel(g.toelichting);
  const zin = (t) => (t && !/[.!?]$/.test(t) ? `${t}.` : t);
  const waarom = [reden.zin, zin(toelichting)].filter(Boolean).join(' ') || '[Leg in je eigen woorden uit wat er niet klopt.]';
  const bijlagen = (g.bijlagen?.length ? g.bijlagen : reden.bijlagen).filter(Boolean);
  const naam = ingevuld(g.naam, '[je naam]');

  const kop = [naam, ingevuld(g.adres, '[straat en huisnummer]'), ingevuld(g.postcode, '[postcode en woonplaats]'), `Telefoon (overdag): ${ingevuld(g.telefoon, '[telefoonnummer]')}`, '', ...ADRES, '', `${ingevuld(g.plaats, '[plaats]')}, ${datumTekst(vandaagIso(nu))}`, ''];
  let betreft;
  let romp;
  if (soort === 'herziening') {
    betreft = ['Betreft: Verzoek om een beslissing te herzien', `Kenmerk of beschikkingsnummer: ${nummer}`];
    romp = [
      `Hierbij verzoek ik u uw beslissing van ${briefdatum} over mijn ${toeslag}${jaar} te herzien.`,
      '',
      `Ik ben het om de volgende reden niet eens met deze beslissing. ${waarom}`,
      '',
      'Ik vraag u de beslissing te herzien en mijn toeslag opnieuw te berekenen met de juiste gegevens.',
    ];
  } else if (soort === 'ingebrekestelling') {
    const waarop = { bezwaar: 'mijn bezwaarschrift', aanvraag: 'mijn aanvraag of wijziging', definitief: 'de definitieve berekening van mijn toeslag', herziening: 'mijn verzoek om herziening' }[g.waarop] || 'mijn bezwaarschrift';
    betreft = ['Betreft: Ingebrekestelling wegens niet tijdig beslissen', `Kenmerk of beschikkingsnummer: ${nummer}`];
    romp = [
      `Op ${isDatum(g.ingediend) ? datumTekst(g.ingediend) : '[datum waarop je het indiende]'} heb ik ${waarop} over mijn ${toeslag}${jaar} ingediend. De termijn waarbinnen u moest beslissen, is voorbij. Ik heb geen bericht gekregen dat u meer tijd nodig heeft.`,
      '',
      'Hierbij stel ik u in gebreke. Ik verzoek u alsnog binnen 2 weken na ontvangst van deze brief te beslissen.',
    ];
  } else {
    const onderwerp = soort === 'bezwaar-voorschot' ? 'voorschotbeschikking' : 'beschikking over het terugbetalen van toeslag';
    betreft = [`Betreft: Bezwaar tegen ${soort === 'bezwaar-voorschot' ? 'voorschotbeschikking' : 'beschikking'} ${nummer}`];
    romp = [
      `Hierbij maak ik bezwaar tegen uw ${onderwerp} van ${briefdatum}, beschikkingsnummer ${nummer}, over mijn ${toeslag}${jaar}.`,
      '',
      `Ik ben het om de volgende reden niet eens met deze beschikking. ${waarom}`,
      '',
      'Ik verzoek u de beschikking te herzien en mijn toeslag opnieuw te berekenen met de juiste gegevens.',
      ...(g.uitstel && soort === 'bezwaar-terugvordering' ? ['', 'Ook verzoek ik u om uitstel van betaling zolang mijn bezwaar in behandeling is.'] : []),
    ];
  }
  const tekst = [
    ...kop,
    ...betreft,
    'Burgerservicenummer: ____________________ (vul je BSN hier met de hand in)',
    '',
    'Geachte heer, mevrouw,',
    '',
    ...romp,
    ...(bijlagen.length ? ['', 'Bijlagen (kopieën):', ...bijlagen.map((b) => `- ${b}`)] : []),
    '',
    `U kunt mij overdag bereiken op ${ingevuld(g.telefoon, '[telefoonnummer]')}.`,
    '',
    'Met vriendelijke groet,',
    '',
    '',
    '[handtekening]',
    naam,
  ].join('\n');

  const checklist = [
    'Vul je BSN met de hand in en zet je handtekening onder de brief.',
    ...(bijlagen.length ? [`Stuur kopieën mee, geen originelen. Zet op elke pagina ${soort === 'herziening' ? 'rechtsboven je BSN' : 'het beschikkingsnummer'}.`] : []),
    `Stuur de brief per post naar ${ADRES.join(', ').replace(/\s+/g, ' ')}. Mailen kan niet.`,
    'Maak een kopie of foto van alles wat je opstuurt.',
    'Tip: stuur aangetekend, dan kun je bewijzen dat je brief op tijd was.',
  ];
  return { titel: s.titel, tekst, checklist, adres: ADRES, bron: BRONNEN[s.bron] };
}

/** Tekst voor het vak 'reden' op het officiële bezwaarformulier (definitieve berekening). */
export function redenVoorFormulier(g = {}) {
  const reden = REDENEN[g.reden] || REDENEN.anders;
  const t = regel(g.toelichting);
  return [reden.zin, t && !/[.!?]$/.test(t) ? `${t}.` : t].filter(Boolean).join(' ');
}

/** Een datum uit gewone tekst: "3 december", "3 dec 2026", "03-12-2026", "3/12". Nooit in de toekomst. */
const MAAND_KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export function leesDatum(tekst, nu = new Date()) {
  const t = String(tekst || '').toLowerCase();
  let j; let m; let d; let jaarGegeven = false;
  let r = t.match(/\b(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{4}|\d{2}))?\b/);
  if (r) {
    [d, m] = [Number(r[1]), Number(r[2])];
    if (r[3]) { j = r[3].length === 2 ? 2000 + Number(r[3]) : Number(r[3]); jaarGegeven = true; }
  } else if ((r = t.match(/\b(\d{1,2})\s+(jan|feb|mrt|maart|apr|mei|jun|jul|aug|sep|okt|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/))) {
    d = Number(r[1]);
    m = MAAND_KORT.indexOf(r[2].startsWith('maa') ? 'mrt' : r[2].slice(0, 3)) + 1;
    if (r[3]) { j = Number(r[3]); jaarGegeven = true; }
  } else return null;
  if (!j) j = nu.getFullYear();
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  let iso = ymd(j, m, d);
  if (!isDatum(iso) || new Date(`${iso}T12:00:00Z`).getUTCDate() !== d) return null;
  if (dagenTot(iso, nu) > 0) {
    if (jaarGegeven) return null;
    iso = ymd(j - 1, m, d);
  }
  return iso;
}

/** Een agendamoment voor buddy.js/ics(): de laatste dag om je brief te versturen. */
export function agendaMoment(soort, uiterlijk) {
  const s = SOORTEN[soort];
  return { id: `brief-maken-${soort}`, datum: uiterlijk, stap: 2, titel: `Laatste dag: ${s.titel.toLowerCase()}`, tekst: 'Stuur je brief een paar dagen eerder op, het liefst aangetekend.', url: '/brief-maken/' };
}
