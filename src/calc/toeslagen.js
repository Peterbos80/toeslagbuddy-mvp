// Rekenmotor voor alle toeslagen. Pure functies zonder afhankelijkheden,
// zodat dezelfde code in de browser en in de tests draait.
import {
  MINIMUM_TOESLAG_PER_JAAR,
  ZORGTOESLAG,
  HUURTOESLAG,
  KINDGEBONDEN_BUDGET,
  KINDEROPVANGTOESLAG,
  KINDERBIJSLAG,
} from './params.js';
import { BASISJAAR, REKENJAREN, isOfficieel, zorgtoeslagParams, huurtoeslagParams, kinderopvangParams, kgbVermogen, kgbParams } from './params-officieel.js';
import { teksten } from '../i18n/i18n.js';

// Rekenjaar: een jaar met officieel gepubliceerde bedragen (officieel-data.js),
// anders het basisjaar 2026 (params.js).
export { REKENJAREN };
const jaarVan = (i) => (isOfficieel(i && i.jaar) ? Number(i.jaar) : BASISJAAR);
const isNieuw = (i) => jaarVan(i) !== BASISJAAR;

const num = (v) => {
  const n = typeof v === 'string' ? Number(v.replace(/\./g, '').replace(',', '.')) : Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Uitbetaling per maand: Dienst Toeslagen keert hele euro's uit (naar beneden afgerond).
const perMaand = (jaar) => Math.floor(jaar / 12);

// `taal` in de invoer ('nl' of 'en') bepaalt de taal van de reden zonder recht.
const T = (i) => teksten(i && i.taal).calc;

function resultaat(jaar, reden, extra = {}, t = teksten().calc) {
  const heeftRecht = jaar >= MINIMUM_TOESLAG_PER_JAAR;
  const bedragJaar = heeftRecht ? Math.round(jaar * 100) / 100 : 0;
  return {
    recht: heeftRecht,
    perJaar: bedragJaar,
    perMaand: heeftRecht ? perMaand(bedragJaar) : 0,
    reden: heeftRecht ? null : reden || t.inkomenTeHoog,
    ...extra,
  };
}

/**
 * Zorgtoeslag.
 * @param {{partner?: boolean, inkomen: number, vermogen?: number, leeftijd?: number, taal?: string}} i
 *   inkomen = (gezamenlijk) toetsingsinkomen per jaar
 */
export function zorgtoeslag(i) {
  const p = isNieuw(i) ? zorgtoeslagParams(jaarVan(i)) : ZORGTOESLAG;
  const t = T(i);
  const inkomen = num(i.inkomen);
  const vermogen = num(i.vermogen);
  const jaartal = { jaar: jaarVan(i) };
  if (i.leeftijd !== undefined && num(i.leeftijd) < 18) {
    return resultaat(0, t.zorgLeeftijd, jaartal, t);
  }
  const grens = i.partner ? p.vermogensgrensPartner : p.vermogensgrensAlleen;
  if (vermogen > grens) {
    return resultaat(0, t.vermogenGrens(euro(grens, 0, i.taal)), jaartal, t);
  }
  if (isNieuw(i)) {
    // Formule die de officiële tabellen van dat jaar exact volgt (scripts/officieel-lib.js)
    const max = i.partner ? p.maxJaarPartner : p.maxJaarAlleen;
    const jaar = Math.max(0, max - p.afbouwpercentage * Math.max(0, inkomen - p.drempelinkomen));
    return resultaat(jaar, null, jaartal, t);
  }
  const personen = i.partner ? 2 : 1;
  const pct = i.partner ? p.normpercentagePartner : p.normpercentageAlleen;
  const normpremie = pct * p.drempelinkomen + p.afbouwpercentage * Math.max(0, inkomen - p.drempelinkomen);
  const jaar = Math.max(0, personen * p.standaardpremie - normpremie);
  return resultaat(jaar, null, { normpremie: Math.round(normpremie), ...jaartal }, t);
}

/**
 * Huurtoeslag (systeem vanaf 2026).
 * @param {{
 *   kaleHuur: number, inkomen: number, vermogen?: number,
 *   personen?: number, volwassenen?: number, leeftijd?: number,
 *   aow?: boolean, aangepasteWoning?: boolean, zelfstandig?: boolean, taal?: string,
 *   partner?: boolean
 * }} i
 *   vermogen = van jou, je kinderen onder de 18 en je toeslagpartner samen. De grens geldt per
 *   persoon; alleen toeslagpartners tellen hun grens bij elkaar op. Een medebewoner met te veel
 *   vermogen kost je de hele huurtoeslag. Is `partner` niet bekend, dan staat dat in `letOp`.
 *   letOp = zinnen over wat we niet weten en wat het bedrag kan veranderen.
 */
export function huurtoeslag(i) {
  const p = isNieuw(i) ? huurtoeslagParams(jaarVan(i)) : HUURTOESLAG;
  const t = T(i);
  const kaleHuur = num(i.kaleHuur);
  const inkomen = num(i.inkomen);
  const vermogen = num(i.vermogen);
  const personen = Math.max(1, Math.round(num(i.personen) || 1));
  const volwassenen = Math.max(1, Math.round(num(i.volwassenen) || Math.min(personen, 2)));
  const leeftijd = i.leeftijd === undefined ? 30 : num(i.leeftijd);

  if (i.zelfstandig === false) {
    return resultaat(0, t.huurZelfstandig, {}, t);
  }
  if (leeftijd < 18) {
    return resultaat(0, t.huurLeeftijd, {}, t);
  }
  const perPersoon = p.vermogensgrensPerPersoon;
  const partnerOnbekend = i.partner === undefined && volwassenen > 1;
  const vermogensgrens = perPersoon * (i.partner || partnerOnbekend ? 2 : 1);
  if (vermogen > vermogensgrens) {
    return resultaat(0, t.huurVermogen(euro(vermogensgrens, 0, i.taal)), {}, t);
  }
  if (kaleHuur <= 0) return resultaat(0, t.huurLeeg, {}, t);

  const een = personen === 1;
  const maxHuur = leeftijd < p.leeftijdVolledig ? p.maximaleHuurgrensJong : p.maximaleHuurgrens;
  const rekenhuur = Math.min(kaleHuur, maxHuur);
  const basishuur = een ? p.basishuurEen : p.basishuurMeer;
  const aftopping = personen <= 2 ? p.aftoppingsgrensKlein : p.aftoppingsgrensGroot;

  const deel1 = Math.max(0, Math.min(rekenhuur, p.kwaliteitskortingsgrens) - basishuur) * p.percentageTotKwaliteitskorting;
  const deel2 = Math.max(0, Math.min(rekenhuur, aftopping) - Math.max(basishuur, p.kwaliteitskortingsgrens)) * p.percentageTotAftopping;
  const bovenAftopping = i.aow || i.aangepasteWoning;
  const deel3 = bovenAftopping ? Math.max(0, rekenhuur - Math.max(basishuur, aftopping)) * p.percentageBovenAftopping : 0;
  const maxPerMaand = deel1 + deel2 + deel3;

  const ijkpunt = een ? p.inkomensijkpuntEen : p.inkomensijkpuntMeer;
  const afbouw = een ? p.afbouwpercentageEen : p.afbouwpercentageMeer;
  const verminderingPerMaand = (afbouw * Math.max(0, inkomen - ijkpunt)) / 12;
  const maand = Math.max(0, maxPerMaand - verminderingPerMaand);

  const reden = maxPerMaand <= 0 ? t.huurBasishuur : null;
  const letOp = [];
  if (partnerOnbekend && vermogen > perPersoon) letOp.push(t.huurLetOpPartner(euro(perPersoon, 0, i.taal), euro(perPersoon * 2, 0, i.taal)));
  else if (volwassenen > (i.partner ? 2 : 1)) letOp.push(t.huurLetOpVermogen(euro(perPersoon, 0, i.taal)));
  if (leeftijd < p.leeftijdVolledig && volwassenen > 1 && kaleHuur > p.maximaleHuurgrensJong) letOp.push(t.huurLetOpLeeftijd);
  return resultaat(maand * 12, reden, {
    rekenhuur: round2(rekenhuur),
    basishuur,
    maximaalPerMaand: round2(maxPerMaand),
    verminderingPerMaand: round2(verminderingPerMaand),
    huurBovenGrens: kaleHuur > maxHuur,
    letOp,
    jaar: jaarVan(i),
  }, t);
}

/**
 * Kindgebonden budget.
 * @param {{partner?: boolean, inkomen: number, vermogen?: number, kinderen: number[], taal?: string}} i
 *   kinderen = leeftijden van de kinderen
 */
export function kindgebondenBudget(i) {
  const officieel = isNieuw(i) ? kgbParams(jaarVan(i)) : null;
  const p = officieel || KINDGEBONDEN_BUDGET;
  const t = T(i);
  const kinderen = (i.kinderen || []).map(num).filter((l) => l < 18);
  if (!kinderen.length) return resultaat(0, t.kgbKinderen, {}, t);
  const vermogen = num(i.vermogen);
  // Nieuw jaar waarvan alleen de vermogensgrens bekend is: de bedragen rekenen dan nog met 2026
  const v = isNieuw(i) ? kgbVermogen(jaarVan(i)) : null;
  const grens = v ? (i.partner ? v.partner : v.alleen) : i.partner ? p.vermogensgrensPartner : p.vermogensgrensAlleen;
  if (vermogen > grens) return resultaat(0, t.vermogenGrens(euro(grens, 0, i.taal)), {}, t);

  let maximum = 0;
  for (const leeftijd of kinderen) {
    maximum += p.bedragPerKind;
    if (leeftijd >= 16) maximum += p.extra16tot17;
    else if (leeftijd >= 12) maximum += p.extra12tot15;
  }
  if (!i.partner) maximum += p.alleenstaandeOuderkop;

  const drempel = i.partner ? p.drempelinkomenPartner : p.drempelinkomenAlleen;
  const vermindering = p.afbouwpercentage * Math.max(0, num(i.inkomen) - drempel);
  const jaar = Math.max(0, maximum - vermindering);
  return resultaat(jaar, null, { maximum, vermindering: Math.round(vermindering), jaar: jaarVan(i), bedragenVan: officieel ? jaarVan(i) : BASISJAAR }, t);
}

// Vergoedingspercentage kinderopvangtoeslag: voor elk jaar de volledige officiële tabel.
export function kotPercentage(inkomen, eersteKind = true, jaar = BASISJAAR) {
  const { tabel } = isOfficieel(jaar) ? kinderopvangParams(jaar) : KINDEROPVANGTOESLAG;
  const x = num(inkomen);
  const rij = tabel.find(([tot]) => x <= tot);
  return eersteKind ? rij[1] : rij[2];
}

/**
 * Kinderopvangtoeslag.
 * @param {{inkomen: number, kinderen: {soort: 'dagopvang'|'bso'|'gastouder', uren: number, uurprijs: number}[], taal?: string}} i
 *   uren = opvanguren per maand
 */
export function kinderopvangtoeslag(i) {
  const p = isNieuw(i) ? kinderopvangParams(jaarVan(i)) : KINDEROPVANGTOESLAG;
  const t = T(i);
  const kinderen = (i.kinderen || [])
    .map((k) => {
      const soort = p.maxUurprijs[k.soort] ? k.soort : 'dagopvang';
      const uren = Math.min(num(k.uren), p.maxUrenPerMaand);
      const uurprijs = num(k.uurprijs);
      const vergoedbaar = Math.min(uurprijs, p.maxUurprijs[soort]);
      return { soort, uren, uurprijs, vergoedbaar, kosten: uren * uurprijs };
    })
    .filter((k) => k.uren > 0 && k.uurprijs > 0)
    .sort((a, b) => b.kosten - a.kosten); // hoogste kosten = 'eerste kind'

  if (!kinderen.length) return resultaat(0, t.kotLeeg, {}, t);

  let maand = 0;
  let kosten = 0;
  const perKind = kinderen.map((k, idx) => {
    const pct = kotPercentage(i.inkomen, idx === 0, jaarVan(i));
    const toeslag = pct * k.vergoedbaar * k.uren;
    maand += toeslag;
    kosten += k.kosten;
    return { ...k, percentage: pct, toeslagPerMaand: round2(toeslag) };
  });
  const r = resultaat(maand * 12, null, {
    perKind,
    kostenPerMaand: round2(kosten),
    eigenBijdragePerMaand: round2(kosten - maand),
    jaar: jaarVan(i),
  }, t);
  // Kinderopvangtoeslag wordt niet naar beneden afgerond op hele euro's.
  if (r.recht) r.perMaand = round2(maand);
  return r;
}

/**
 * Kinderbijslag (SVB). Geen inkomenstoets.
 * @param {{kinderen: number[], taal?: string}} i leeftijden
 */
export function kinderbijslag(i) {
  const p = KINDERBIJSLAG.jaren[jaarVan(i)] || KINDERBIJSLAG.perKwartaal;
  const kinderen = (i.kinderen || []).map(num).filter((l) => l < 18);
  if (!kinderen.length) return resultaat(0, T(i).kbKinderen, {}, T(i));
  const kwartaal = kinderen.reduce((s, l) => s + (l < 6 ? p.tot6 : l < 12 ? p.tot12 : p.tot18), 0);
  const jaar = kwartaal * 4;
  return {
    recht: true,
    perJaar: round2(jaar),
    perKwartaal: round2(kwartaal),
    perMaand: Math.round(jaar / 12),
    reden: null,
    jaar: jaarVan(i),
    bedragenVan: KINDERBIJSLAG.jaren[jaarVan(i)] ? jaarVan(i) : BASISJAAR,
  };
}

/**
 * Alles-check: berekent alle toeslagen in één keer en geeft tips voor
 * andere regelingen (gemeente, UWV, SVB).
 */
export function allesCheck(i) {
  const partner = !!i.partner;
  const kinderen = (i.kinderen || []).map(num).filter((l) => l < 18);
  const personen = 1 + (partner ? 1 : 0) + num(i.medebewoners) + kinderen.length;
  const volwassenen = 1 + (partner ? 1 : 0) + num(i.medebewoners);
  const aow = !!i.aow;
  const taal = i.taal;
  const jaar = jaarVan(i);

  const res = {
    zorgtoeslag: zorgtoeslag({ partner, inkomen: i.inkomen, vermogen: i.vermogen, leeftijd: i.leeftijd, taal, jaar }),
    huurtoeslag: i.huurt
      ? huurtoeslag({
          kaleHuur: i.kaleHuur,
          inkomen: num(i.inkomen) + num(i.inkomenMedebewoners),
          vermogen: i.vermogen,
          partner,
          personen,
          volwassenen,
          leeftijd: i.leeftijd,
          aangepasteWoning: i.aangepasteWoning,
          aow,
          taal,
          jaar,
        })
      : null,
    kindgebondenBudget: kinderen.length ? kindgebondenBudget({ partner, inkomen: i.inkomen, vermogen: i.vermogen, kinderen, taal, jaar }) : null,
    kinderopvangtoeslag: i.opvang && i.opvang.length ? kinderopvangtoeslag({ inkomen: i.inkomen, kinderen: i.opvang, taal, jaar }) : null,
    kinderbijslag: kinderen.length ? kinderbijslag({ kinderen, taal, jaar }) : null,
  };

  const totaalJaar = Object.values(res).reduce((s, r) => s + (r && r.recht ? r.perJaar : 0), 0);
  return {
    ...res,
    totaalPerJaar: Math.round(totaalJaar),
    // De som van de regels die je ziet: Dienst Toeslagen betaalt per toeslag hele euro's uit
    totaalPerMaand: Math.round(Object.values(res).reduce((s, r) => s + (r && r.recht ? r.perMaand : 0), 0)),
    jaar,
    tips: tips({ ...i, partner, kinderen, aow }),
  };
}

// Heuristiek voor gemeentelijke regelingen: veel gemeenten hanteren een
// grens rond 120–130% van het sociaal minimum. Het drempelinkomen van de
// zorgtoeslag ligt rond het bruto minimumloon; de bijstandsnorm voor een
// alleenstaande is 70% van die voor gehuwden.
export function laagInkomen(inkomen, partner) {
  const sociaalMinimum = ZORGTOESLAG.drempelinkomen * (partner ? 1 : 0.75);
  return num(inkomen) <= sociaalMinimum * 1.3;
}

function tips(i) {
  // Met veel spaargeld is hulp van de gemeente niet aan de orde (zelfde regel als in de Radar)
  const p = isNieuw(i) ? huurtoeslagParams(jaarVan(i)) : HUURTOESLAG;
  const laag = laagInkomen(i.inkomen, i.partner) && num(i.vermogen) <= p.vermogensgrensPerPersoon * (i.partner ? 2 : 1);
  const t = [];
  if (laag) {
    t.push('kwijtschelding', 'bijzondere-bijstand');
    if (i.langdurigLaag) t.push('individuele-inkomenstoeslag');
    if (i.kinderen.length) t.push('kindregelingen');
  }
  if (i.uitkering) t.push('toeslagenwet');
  if (i.aow && laag) t.push('aio-aanvulling');
  if (i.partner && i.partnerZonderInkomen) t.push('heffingskorting-partner');
  return t;
}

/** Bedrag in euro's, opgemaakt voor de taal: 'nl' → € 1.532, 'en' → €1,532 */
export function euro(n, decimalen = 0, taal = 'nl') {
  return new Intl.NumberFormat(teksten(taal).locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimalen,
    maximumFractionDigits: decimalen,
  }).format(n);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
