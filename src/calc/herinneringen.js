// Herinneringen per e-mail: welke mail op welke dag naar welke lijst gaat.
// De momenten komen uit Mijn Buddy (buddy.js), zodat de site, de agenda en
// de mails altijd hetzelfde zeggen. Puur: geen netwerk, geen adressen.
import { vasteMomenten, ymd } from './buddy.js';
import { controlemomenten } from './pro.js';

// Waar je je voor kunt aanmelden. De sleutel gaat mee in het formulier; de
// Brevo-lijst heet zo als `lijst`.
export const LIJSTEN = {
  toeslagen: { naam: 'Toeslagen', lijst: 'ToeslagBuddy herinneringen: toeslagen', uitleg: 'nieuwe bedragen in januari, aangifte, de definitieve berekening en de laatste dag om aan te vragen' },
  zorg: { naam: 'Zorgverzekering', lijst: 'ToeslagBuddy herinneringen: zorgverzekering', uitleg: 'als de nieuwe premies bekend zijn, en vlak voor de laatste dag om over te stappen' },
  vastelasten: { naam: 'Vaste lasten', lijst: 'ToeslagBuddy herinneringen: vaste lasten', uitleg: 'energie vergelijken in januari en vóór de winter, en je abonnementen nalopen' },
  vak: { naam: 'Voor hulpverleners', lijst: 'ToeslagBuddy herinneringen: hulpverleners', uitleg: 'vier keer per jaar wat je dan bij je cliënten controleert, met de gratis controle erbij' },
};

const LIJST_VAN = {
  'voorschot-januari': 'toeslagen',
  aangifte: 'toeslagen',
  definitief: 'toeslagen',
  'aanvragen-vorig-jaar': 'toeslagen',
  zorgpremies: 'zorg',
  'zorg-overstappen': 'zorg',
};

// Momenten die niet in Mijn Buddy staan omdat ze voor iedereen hetzelfde zijn
function vasteLasten(j) {
  return [
    { id: 'energie-januari', datum: ymd(j, 1, 15), titel: 'Nieuw jaar, nieuwe energietarieven: vergelijk je contract', tekst: 'Op 1 januari verandert de energiebelasting, en veel leveranciers passen dan hun tarieven aan. Heb je een contract zonder vaste einddatum? Dan kun je met een maand opzegtermijn overstappen.', url: '/energie-besparen/', knop: 'Vergelijk energie' },
    { id: 'abonnementen-juni', datum: ymd(j, 6, 15), titel: 'Halverwege het jaar: loop je abonnementen na', tekst: 'Streaming, sport, apps en telefoon: kleine bedragen tellen op. Zet ze op een rij en zie wat ze samen per jaar kosten, en wanneer je uiterlijk kunt opzeggen.', url: '/abonnementen-overzicht/', knop: 'Maak je overzicht' },
    { id: 'energie-september', datum: ymd(j, 9, 15), titel: 'Vóór de winter: kijk of je energiecontract nog past', tekst: 'In de winter verbruik je het meest. Kijk wanneer je contract afloopt en vergelijk op tijd; overstappen aan het einde van je contract kost niets.', url: '/energie-besparen/', knop: 'Vergelijk energie' },
  ].map((m) => ({ ...m, lijst: 'vastelasten' }));
}

// Voor bewindvoerders, budgetcoaches en andere hulpverleners: dezelfde vier momenten als op /hulpverleners/
const vakMomenten = (j) => controlemomenten(new Date(j, 0, 1)).map(({ id, datum, titel, tekst }) => ({ id, datum, titel: `Voor je cliënten: ${titel[0].toLowerCase()}${titel.slice(1)}`, tekst, url: '/hulpverleners/#check', knop: 'Controleer je cliënten', lijst: 'vak' }));

export function kalender(j) {
  const uitBuddy = vasteMomenten(j)
    .filter((m) => LIJST_VAN[m.id])
    .map(({ id, datum, titel, tekst, url, knop }) => ({ id, datum, titel, tekst, url, knop, lijst: LIJST_VAN[id] }));
  return [...uitBuddy, ...vasteLasten(j), ...vakMomenten(j)].sort((a, b) => a.datum.localeCompare(b.datum));
}

// Overzicht voor de aanmeldpagina: elk jaar dezelfde dagen, zonder jaartal
const KORT = {
  'voorschot-januari': 'nieuwe toeslagbedragen: klopt je voorschot nog?',
  aangifte: 'je belastingaangifte kan, uiterlijk 1 mei',
  definitief: 'de definitieve berekening van je toeslag komt eraan',
  'aanvragen-vorig-jaar': 'toeslag over vorig jaar aanvragen kan nog tot en met 31 december',
  zorgpremies: 'de nieuwe zorgpremies zijn bekend: vergelijk',
  'zorg-overstappen': 'de laatste dagen om over te stappen van zorgverzekering',
  'energie-januari': 'nieuwe energietarieven: vergelijk je contract',
  'abonnementen-juni': 'loop je abonnementen na',
  'energie-september': 'vóór de winter: past je energiecontract nog?',
  'hulpverlener-nieuw-jaar': 'vermogen en nieuw voorschot van je cliënten controleren',
  'hulpverlener-definitief': 'definitieve berekeningen van je cliënten controleren',
  'hulpverlener-aanvragen': 'toeslag over vorig jaar nog aanvragen voor je cliënten',
  'hulpverlener-volgend-jaar': 'inkomen van je cliënten voor volgend jaar bijwerken',
};
const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const jaaroverzicht = () => kalender(2027).map((m) => ({
  wanneer: `${Number(m.datum.slice(8))} ${MAAND[Number(m.datum.slice(5, 7)) - 1]}`,
  lijst: m.lijst,
  kort: KORT[m.id] || m.titel,
}));

// De mails van één dag (datum als 'jjjj-mm-dd', in Nederlandse tijd)
export const vandaag = (datum) => kalender(Number(datum.slice(0, 4))).filter((m) => m.datum === datum);

// Naam van de campagne in Brevo: maakt versturen idempotent
export const campagneNaam = (m) => `tb-herinnering-${m.id}-${m.datum}`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// De mail zelf. {{ unsubscribe }} vult Brevo in met de afmeldlink.
export function mailHtml(m, { basis = 'https://www.toeslagbuddy.nl', beheerder = 'Peter Bos', contact = 'info@toeslagbuddy.nl' } = {}) {
  const lijst = LIJSTEN[m.lijst];
  const link = `${basis}${m.url.includes('#') ? m.url.replace('#', '?ref=mail#') : `${m.url}?ref=mail`}`;
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.titel)}</title></head>
<body style="margin:0;padding:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif;color:#1d2b28">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="margin:0 0 16px;font-weight:bold;color:#1f6b59">ToeslagBuddy</p>
<div style="background:#ffffff;border-radius:12px;padding:24px">
<h1 style="font-size:22px;line-height:1.3;margin:0 0 12px">${esc(m.titel)}</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 20px">${esc(m.tekst)}</p>
<p style="margin:0"><a href="${esc(link)}" style="display:inline-block;background:#1f6b59;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${esc(m.knop)}</a></p>
</div>
<p style="font-size:13px;line-height:1.5;color:#4a5a56;margin:16px 0 0">Je krijgt deze mail omdat je je op toeslagbuddy.nl hebt aangemeld voor herinneringen over ${esc(lijst.naam.toLowerCase())}. <a href="{{ unsubscribe }}" style="color:#1f6b59">Afmelden</a> kan altijd, met één klik.</p>
<p style="font-size:13px;line-height:1.5;color:#4a5a56;margin:8px 0 0">ToeslagBuddy is een gratis particulier initiatief van ${esc(beheerder)} (geen bedrijf). Vragen? Mail naar ${esc(contact)}.</p>
<p style="font-size:13px;line-height:1.5;color:#4a5a56;margin:8px 0 0">We horen niet bij de overheid of Dienst Toeslagen. We vragen nooit om DigiD, een BSN, bankgegevens of geld, en sturen geen bijlagen. <a href="${basis}/over/#mail" style="color:#1f6b59">Zo zie je of een mail echt van ons is</a>.</p>
</div>
</body></html>`;
}
