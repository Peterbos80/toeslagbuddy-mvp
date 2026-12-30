// Het dossier van een cliënt bij een bewindvoerder of budgetcoach: budget, schulden, termijnen en stukken.
// De posten zijn letterlijk die van het formulier 'Rekening en verantwoording' van de Rechtspraak, zodat je
// ze kunt overnemen. Termijnen en grenzen: Aanbevelingen Meerderjarigenbewind (vastgesteld 3 april 2025).
// Alles rekent op het apparaat zelf. Werkt in Node en in de browser.

export const BRON = {
  aanbevelingen: ['Aanbevelingen Meerderjarigenbewind, Curatele en Mentorschap (LOVT, 3 april 2025)', 'https://www.rechtspraak.nl/onderwerpen/bewind/taken-en-verplichtingen-particulier-bewindvoerder'],
  opstarten: ['Bewind opstarten, Rechtspraak.nl', 'https://www.rechtspraak.nl/onderwerpen/bewind/bewind-opstarten'],
  verantwoording: ['Rekening en verantwoording, Rechtspraak.nl', 'https://www.rechtspraak.nl/onderwerpen/rekening-en-verantwoording'],
  formulieren: ['Alle formulieren voor bewindvoering, Rechtspraak.nl', 'https://www.rechtspraak.nl/onderwerpen/bewind/alle-formulieren-voor-bewindvoering'],
};
export const GRENS_TOESTEMMING = 2000;

export const INKOMSTEN = [
  ['salaris', 'Salaris'], ['uitkering', 'Uitkering'], ['pensioen', 'Pensioen'], ['vakantiegeld', 'Vakantiegeld'], ['onderneming', 'Inkomen uit onderneming'],
  ['bijstand-bewind', 'Bijzondere bijstand bewind, mentor of curator'], ['bijstand', 'Bijzondere bijstand overig'], ['huurinkomsten', 'Huurinkomsten'], ['belastingteruggave', 'Belastingteruggave'],
  ['huurtoeslag', 'Huurtoeslag'], ['zorgtoeslag', 'Zorgtoeslag'], ['kinderopvangtoeslag', 'Kinderopvangtoeslag'], ['kgb', 'Kindgebonden budget'], ['reis-in', 'Tegemoetkoming reiskosten'],
  ['ziekte-in', 'Tegemoetkoming ziektekosten of Wlz'], ['rente', 'Rente'], ['dividend', 'Dividend'], ['schenking', 'Schenkingen'], ['nalatenschap', 'Nalatenschap'], ['alimentatie', 'Alimentatie'],
  ['kinderbijslag', 'Kinderbijslag'], ['studiefinanciering', 'Studiefinanciering betrokkene'], ['terugstorting', 'Terugstorting derden'], ['vrijwilliger', 'Vrijwilligersvergoeding'], ['overig-in', 'Overige inkomsten'],
];
export const UITGAVEN = [
  ['leefgeld', 'Leefgeld of zakgeld'], ['huur', 'Huur of kostgeld'], ['hypotheek', 'Hypotheek (rente en aflossing)'], ['zorg-verblijf', 'Eigen bijdrage zorg met verblijf'], ['energie', 'Energie (gas en elektra)'], ['water', 'Water'],
  ['internet', 'Vaste telefoon, televisie en internet'], ['mobiel', 'Mobiele telefoon'], ['servicekosten', 'Servicekosten (te)huis'], ['zorgverzekering', 'Premie zorgverzekering'], ['inboedel', 'Premie brand, inboedel en aansprakelijkheid'],
  ['autoverzekering', 'Premie autoverzekering'], ['uitvaart', 'Premie uitvaartverzekering'], ['verzekering', 'Premie pakket of overige verzekeringen'], ['kleding', 'Kleding en schoenen'], ['verzorging', 'Persoonlijke verzorging'],
  ['schulden', 'Rente en aflossing schulden anders dan hypotheek'], ['bankkosten', 'Bankkosten'], ['debetrente', 'Debetrente'], ['inkomstenbelasting', 'Inkomstenbelasting'], ['wegenbelasting', 'Motorrijtuigenbelasting'],
  ['gemeente', 'Gemeentelijke heffingen'], ['waterschap', 'Waterschapsbelastingen'], ['belasting', 'Overige belastingen'], ['wlz', 'Eigen bijdrage Wlz of ziektekosten'], ['eigenrisico', 'Eigen risico zorgverzekering'], ['wmo', 'Eigen bijdrage Wmo of CAK'],
  ['auto', 'Kosten auto, zonder verzekering en belasting'], ['reiskosten', 'Reiskosten betrokkene'], ['reis-derden', 'Reiskosten derden'], ['hobby', 'Hobby’s, contributies en abonnementen'], ['vakantie', 'Vakantie en uitjes'], ['boetes', 'Boetes'],
  ['cadeaus', 'Cadeaus'], ['giften', 'Giften en schenkingen (machtiging)'], ['machtiging', 'Uitgave volgens machtiging'], ['bewindvoerder', 'Beloning curator of bewindvoerder'], ['mentor', 'Beloning mentor'], ['kinderopvang', 'Kinderopvang'],
  ['juridisch', 'Juridische kosten'], ['medisch', 'Medische kosten en medicatie'], ['alimentatie-uit', 'Alimentatie'], ['boedel', 'Boedelafdracht (Msnp of Wsnp)'], ['dieren', 'Kosten dieren'], ['lbio', 'Ouderbijdrage LBIO'], ['overig-uit', 'Overige uitgaven'],
];
/** Alleen in het budget: geld opzij zetten is geen uitgave in de verantwoording. */
export const SPAREN = ['sparen', 'Opzij zetten voor later'];
export const EIGEN = ['eigen', 'Van of naar een eigen rekening (telt niet mee)'];
const NAMEN = new Map([...INKOMSTEN, ...UITGAVEN, SPAREN, EIGEN]);
export const postNaam = (id) => NAMEN.get(id) || '';
const IS_IN = new Set(INKOMSTEN.map(([id]) => id));
export const isInkomst = (id) => IS_IN.has(id);

const rond = (n) => Math.round(n * 100) / 100;
export const euro = (n) => `€ ${(Math.round((Number(n) || 0) * 100) / 100).toLocaleString('nl-NL', Number.isInteger(rond(Number(n) || 0)) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── Datums (jjjj-mm-dd, zonder tijdzones) ──
export const isDatum = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;
const delen = (s) => s.split('-').map(Number);
const maak = (j, m, d) => `${j}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export function plusMaanden(s, n) {
  const [j, m, d] = delen(s), t = j * 12 + (m - 1) + n, jaar = Math.floor(t / 12), maand = (t % 12) + 1;
  return maak(jaar, maand, Math.min(d, new Date(Date.UTC(jaar, maand, 0)).getUTCDate()));
}
export const vandaag = (nu = new Date()) => maak(nu.getFullYear(), nu.getMonth() + 1, nu.getDate());
export const dagenTot = (s, nu = new Date()) => Math.round((Date.parse(`${s}T12:00:00Z`) - Date.parse(`${vandaag(nu)}T12:00:00Z`)) / 86400000);
export const datumTekst = (s) => (isDatum(s) ? new Date(`${s}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

// ── Budget ──
export const PER = { week: ['per week', 52 / 12], vier: ['per 4 weken', 13 / 12], maand: ['per maand', 1], kwartaal: ['per kwartaal', 1 / 3], jaar: ['per jaar', 1 / 12] };
export const perMaand = (r) => (Number(r?.bedrag) || 0) * (PER[r?.per] || PER.maand)[1];

/** Regels [{ post, bedrag, per }] → wat komt erin, wat gaat eruit, wat blijft over (per maand). */
export function budget(regels = []) {
  let bij = 0, af = 0, sparen = 0;
  for (const r of regels) { const m = perMaand(r); if (r.post === SPAREN[0]) sparen += m; else if (isInkomst(r.post)) bij += m; else af += m; }
  return { in: rond(bij), uit: rond(af), sparen: rond(sparen), over: rond(bij - af - sparen) };
}

const TOESLAG_POST = [['zorgtoeslag', 'zorgtoeslag', 'zorgtoeslag'], ['huurtoeslag', 'huurtoeslag', 'huurtoeslag'], ['kgb', 'kindgebondenBudget', 'kindgebonden budget']];
/** Wat we al weten van de toeslagencontrole hoeft niemand nog eens in te vullen. */
export function vulAan(regels = [], situatie = {}, controle = null) {
  const heeft = new Set(regels.map((r) => r.post)), uit = [...regels];
  const zet = (post, bedrag) => { if (!heeft.has(post) && bedrag > 0) uit.push({ post, bedrag: rond(bedrag), per: 'maand' }); };
  if (controle) for (const [post, sleutel] of TOESLAG_POST) zet(post, controle.voorschot?.[sleutel] || 0);
  if (/^ja/i.test(situatie.huurt || '')) zet('huur', Number(String(situatie.kale_huur || '').replace(/\./g, '').replace(',', '.')) || 0);
  return uit;
}

/** Wat valt op in het budget? Ook: een toeslag waar recht op is, maar die niet in het budget staat. */
export function budgetSignalen(regels = [], controle = null) {
  if (!regels.length) return [];
  const b = budget(regels), heeft = new Set(regels.map((r) => r.post)), uit = [];
  if (b.over < 0) uit.push({ soort: 'tekort', tekst: `Er gaat elke maand ${euro(-b.over)} meer uit dan er binnenkomt.` });
  if (controle) for (const [post, sleutel, naam] of TOESLAG_POST) {
    const r = controle.recht?.[sleutel];
    if (r?.recht && r.perMaand > 0 && !heeft.has(post)) uit.push({ soort: 'toeslag', tekst: `Er is recht op ${naam} (${euro(r.perMaand)} per maand), maar die staat niet in het budget.` });
  }
  if (!heeft.has('zorgverzekering')) uit.push({ soort: 'mist', tekst: 'De premie van de zorgverzekering staat er niet in.' });
  if (b.over >= 0 && !b.sparen) uit.push({ soort: 'sparen', tekst: 'Er wordt nog niets opzijgezet voor later. Een klein bedrag per maand helpt al.' });
  return uit;
}

// ── Schulden ──
export const SCHULDSTATUS = { nieuw: 'Nog opvragen', gevraagd: 'Opgevraagd', bekend: 'Bedrag bekend', regeling: 'Regeling loopt', betwist: 'Niet mee eens', betaald: 'Betaald' };
export function schuldTotaal(schulden = []) {
  const open = schulden.filter((s) => s.status !== 'betaald');
  return {
    aantal: open.length, bedrag: rond(open.reduce((n, s) => n + (Number(s.bedrag) || 0), 0)), aflossing: rond(open.reduce((n, s) => n + (Number(s.aflossing) || 0), 0)),
    opvragen: open.filter((s) => s.status === 'nieuw').length, onbekend: open.filter((s) => !(Number(s.bedrag) > 0)).length,
  };
}

// ── Termijnen ──
export const MAATREGELEN = { bewind: 'Beschermingsbewind', curatele: 'Curatele', schuldhulp: 'Schuldhulp of budgetbeheer' };
/**
 * Alle vaste momenten, met datum en bron. Alleen voor bewind en curatele: schuldhulp kent deze termijnen niet.
 * 'vanaf' = vanaf die dag kan het; de rechtbank noemt zelf de uiterste datum.
 */
export function termijnen({ maatregel = 'bewind', start, einde, schulden = [], klaar = {} } = {}, nu = new Date()) {
  if (maatregel === 'schuldhulp' || !isDatum(start)) return [];
  const uit = [], jaarNu = nu.getFullYear(), zet = (id, titel, datum, tekst, bron, vanaf = false) => uit.push({ id, titel, datum, tekst, bron, vanaf, klaar: !!klaar[id], dagen: dagenTot(datum, nu) });
  zet('banken', 'Banken informeren en rekeningen openen', start, 'Direct na de benoeming: een beheerrekening en een leefgeldrekening op naam van de cliënt.', BRON.aanbevelingen);
  zet('boedel', 'Boedelbeschrijving indienen', plusMaanden(start, 4), 'Binnen vier maanden na de start.', BRON.opstarten);
  if (schulden.some((s) => s.status !== 'betaald')) zet('plan', 'Aanvullend plan van aanpak indienen', plusMaanden(start, 4), 'Bij problematische schulden, uiterlijk tegelijk met de boedelbeschrijving.', BRON.aanbevelingen);
  const eindJaar = isDatum(einde) ? delen(einde)[0] : Infinity;
  for (let j = Math.max(delen(start)[0], jaarNu - 2); j <= Math.min(jaarNu, eindJaar - 1); j++) {
    zet(`rv-${j}`, `Rekening en verantwoording over ${j}`, `${j + 1}-01-01`, `Dit kan na 31 december ${j}. De rechtbank noemt de uiterste datum.`, BRON.verantwoording, true);
    zet(`aangifte-${j}`, `Aangifte inkomstenbelasting over ${j}`, `${j + 1}-04-30`, 'Vóór 1 mei, tenzij je uitstel hebt.', ['Belastingdienst', 'https://www.belastingdienst.nl/']);
  }
  if (!isDatum(einde)) for (let n = 1; n < 20; n++) {
    const d = plusMaanden(start, 60 * n);
    if (dagenTot(d, nu) > 365) break;
    if (dagenTot(d, nu) > -730) zet(`evaluatie-${delen(d)[0]}`, 'Tussentijdse evaluatie van de maatregel', d, 'Elke vijf jaar, of eerder als de rechter erom vraagt.', BRON.formulieren);
  }
  if (isDatum(einde)) zet('eind', 'Eindrekening en verantwoording', plusMaanden(einde, 2), 'Binnen twee maanden na het einde van het bewind.', BRON.aanbevelingen);
  return uit.sort((a, b) => a.datum.localeCompare(b.datum) || a.id.localeCompare(b.id));
}
/** De eerste stappen na de start, als taken: [tekst, aantal dagen]. Uit de aanbevelingen A10, B2, B8, B9 en B10; de rest is gewoon handig. */
export function startlijst({ maatregel = 'bewind', schulden = [] } = {}) {
  const rechter = maatregel !== 'schuldhulp', heeftSchuld = schulden.some((s) => s.status !== 'betaald');
  return [
    ...(rechter ? [['Banken informeren, beheerrekening en leefgeldrekening openen', 0], ['Nakijken of het in het Centraal curatele- en bewindregister staat, als dat moet', 7], ['Instanties en bedrijven laten weten dat de post naar jullie komt', 7]] : [['Machtiging laten tekenen', 0]]),
    ['Kennismaken en afspraken maken over leefgeld', 7],
    ['Toeslagen nakijken en ontbrekende toeslagen aanvragen', 7],
    ['Zorgverzekering, aansprakelijkheid en inboedel nakijken', 14],
    ['Budget maken', 14],
    ...(heeftSchuld || !rechter ? [['Bij alle schuldeisers een opgave vragen', 14]] : []),
    ['Regelingen van de gemeente aanvragen, zoals bijzondere bijstand', 21],
    ...(rechter ? [['Bij een eigen woning: inschrijven in het Kadaster. Bij een eigen bedrijf: in het Handelsregister', 21], ['Is er een kluis? Openen met een getuige en de inhoud opschrijven', 21]] : []),
  ];
}

// ── Klachten ──
/** Alle klachten van een jaar op een rij, voor het register van het kantoor. */
export function klachtenlijst(clienten, jaar) {
  const lijst = clienten.flatMap((c) => (c.dossier?.klachten || []).filter((k) => String(k.datum).slice(0, 4) === String(jaar)).map((k) => ({ ...k, dossier: c.title || '–' }))).sort((a, b) => a.datum.localeCompare(b.datum));
  const open = lijst.filter((k) => !k.klaarOp).length;
  return { titel: `Klachtenregister ${jaar}`, tekst: [`KLACHTENREGISTER ${jaar}`, '', `Aantal klachten: ${lijst.length}`, `Nog open: ${open}`, ...lijst.flatMap((k, i) => ['', `${i + 1}. Ontvangen op ${datumTekst(k.datum)}, dossier ${k.dossier}`, `Klacht: ${k.wat}`, `Behandeld door: ${k.wie || 'nog niet bekend'}`, k.klaarOp ? `Afgehandeld op ${datumTekst(k.klaarOp)}: ${k.uitkomst || 'geen uitkomst ingevuld'}` : 'Nog open'])].join('\n') };
}

/** Wat moet er nu, en wat komt eraan? Wat pas later kan, telt niet als te laat. */
export const nuDoen = (lijst, dagen = 30) => lijst.filter((t) => !t.klaar && t.dagen <= dagen);
export const teLaat = (t) => !t.klaar && !t.vanaf && t.dagen < 0;

/** Moet hier toestemming voor zijn? Grens en regels: aanbevelingen B.D1 tot en met B.D3. */
export function toestemming({ bedrag = 0, soort = 'aankoop', wilsbekwaam = false } = {}) {
  const nodig = soort !== 'aankoop' || Number(bedrag) > GRENS_TOESTEMMING;
  return { nodig, van: !nodig ? null : wilsbekwaam ? 'client' : 'rechter',
    tekst: !nodig ? `Tot en met ${euro(GRENS_TOESTEMMING)} per doel per jaar heb je geen toestemming nodig. Tel uitgaven voor hetzelfde doel bij elkaar op.`
      : wilsbekwaam ? 'Je hebt toestemming van de cliënt nodig. Een e-mail, een appje of een getekende offerte is genoeg. Bewaar die bij de verantwoording.'
        : 'Je hebt vooraf een machtiging van de kantonrechter nodig. Geeft de cliënt zelf geen toestemming terwijl die dat wel kan, dan ook.' };
}
