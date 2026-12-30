// Een cliëntenlijst uit een ander pakket: welke kolom is wat? We herkennen de kolomnamen zelf, en laten de rest kiezen.
// Van een geboortedatum bewaren we de leeftijd, van een postcode de gemeente. Een BSN of rekeningnummer nemen we nooit over.
import { KOLOMMEN, isVerbodenKolom, normaliseerKop } from './pro.js';

/** Waar een kolom naartoe kan. De eerste negen staan niet in onze eigen lijst voor de toeslagencontrole. */
export const DOELEN = [
  ['voornaam', 'Voornaam'], ['tussenvoegsel', 'Tussenvoegsel'], ['achternaam', 'Achternaam'], ['naam', 'Hele naam'], ['geboortedatum', 'Geboortedatum (we bewaren alleen de leeftijd)'],
  ['postcode', 'Postcode (we bewaren alleen de gemeente)'], ['woonplaats', 'Woonplaats (alleen om de gemeente te vinden)'], ['x_post', 'E-mailadres'], ['x_tel', 'Telefoonnummer'], ['x_start', 'Begonnen op'],
  ...KOLOMMEN.map(([k, t]) => [k, k === 'clientnr' ? 'Cliënt- of dossiernummer' : t.replace(/ \(.*/, '')]),
];
const EIGEN = new Set(KOLOMMEN.map(([k]) => k));
const NOOIT = /bsn|burgerservice|sofi|iban|rekening|wachtwoord|paspoort|legitimatie|rijbewijs|digid/;
const HERKEN = [
  ['tussenvoegsel', /tussenv|voorvoegsel|preposition/], ['voornaam', /voorna?am|roepnaam|firstname|givenname/], ['achternaam', /achternaam|familienaam|geslachtsnaam|lastname|surname/],
  ['geboortedatum', /geboorted|gebdat|geborenop|dateofbirth|birthdate/], ['postcode', /postcode|postalcode|zipcode/], ['gemeente', /gemeente/], ['woonplaats', /woonplaats|^plaats|^city$/],
  ['x_post', /e?mail/], ['x_tel', /telefoon|mobiel|gsm|telephone|phone|^tel(nr)?$/], ['x_start', /^start|startdatum|ingangsdatum|begindatum|benoeming|intakedat|datumuitspraak|datumbeschikking/],
  ['clientnr', /^(client|clienten|dossier|klant|cliente?n?)?(nr|nummer|code|id|number)$|^(client|dossier)(nr|nummer|number)/], ['naam', /^(volledige|client|hele|klant)?naam(client|klant)?$|^client$/],
];
const kaal = (k) => String(k).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Wat is deze kolom? '' = niet herkend, 'nooit' = nemen we niet over. */
export function raad(kop) {
  const k = kaal(kop), eigen = normaliseerKop(kop);
  if (NOOIT.test(k)) return 'nooit';
  if (EIGEN.has(eigen) && !isVerbodenKolom(kop) && k !== 'client') return eigen;
  if (/partner|bewindvoerder|contactpersoon|medewerker|verwijzer|curator|kantoor/.test(k)) return '';
  return (HERKEN.find(([, re]) => re.test(k)) || [''])[0];
}
/** Zoek de rij met kolomnamen en zeg per kolom wat we denken. Elk doel komt één keer voor. */
export function kolommenVan(rijen) {
  const punten = rijen.slice(0, 15).map((r) => r.filter((c) => raad(c)).length), kop = Math.max(0, punten.indexOf(Math.max(...punten, 0))), gehad = new Set();
  const kolommen = (rijen[kop] || []).map((k, i) => {
    let veld = raad(k); if (veld !== 'nooit' && gehad.has(veld)) veld = ''; if (veld) gehad.add(veld);
    return { i, kop: String(k).trim(), veld, voorbeeld: veld === 'nooit' ? '' : String(rijen.slice(kop + 1, kop + 30).map((r) => r[i]).find((c) => String(c ?? '').trim()) || '').slice(0, 40) };
  }).filter((k) => k.kop);
  return { kop, kolommen };
}

/** 3-4-1980, 1980-04-03T00:00 of het dagnummer van Excel → 1980-04-03. Anders ''. */
export function datumUit(v) {
  const s = String(v ?? '').trim(); let m;
  const af = (j, mm, d) => { const t = `${j}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`, x = new Date(`${t}T12:00:00Z`); return !Number.isNaN(+x) && x.toISOString().slice(0, 10) === t ? t : ''; };
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return af(m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})/))) return af(m[3], +m[2], +m[1]);
  if (/^\d{5}$/.test(s) && +s > 3000) return new Date(Date.UTC(1899, 11, 30) + +s * 86400000).toISOString().slice(0, 10);
  return '';
}
export function leeftijdOp(geboren, nu = new Date()) {
  const [j, m, d] = geboren.split('-').map(Number), n = nu.getFullYear() - j - (nu.getMonth() + 1 < m || (nu.getMonth() + 1 === m && nu.getDate() < d) ? 1 : 0);
  return n >= 0 && n < 120 ? n : null;
}
/**
 * De lijst met onze eigen kolomnamen, klaar voor leesCsvVeilig. velden = { kolomnummer: doel }.
 * gemeente(postcode, woonplaats) vindt de gemeente; geboortedatum, postcode en woonplaats gaan er daarna uit.
 */
export function vertaal(rijen, kop, velden, { nu = new Date(), gemeente = () => '' } = {}) {
  const kies = Object.entries(velden).filter(([, v]) => v && v !== 'nooit').map(([i, v]) => [Number(i), v]), heeft = (v) => kies.some(([, x]) => x === v);
  const af = [...new Set([...kies.map(([, v]) => v).filter((v) => !['geboortedatum', 'postcode', 'woonplaats'].includes(v)), ...(heeft('geboortedatum') ? ['leeftijd'] : []), ...(heeft('postcode') || heeft('woonplaats') ? ['gemeente'] : [])])];
  return [af, ...rijen.slice(kop + 1).filter((r) => r.some((c) => String(c ?? '').trim())).map((r) => {
    const w = Object.fromEntries(kies.map(([i, v]) => [v, String(r[i] ?? '').trim()]));
    if (w.geboortedatum && !w.leeftijd) { const g = datumUit(w.geboortedatum), l = g && leeftijdOp(g, nu); w.leeftijd = l || l === 0 ? String(l) : ''; }
    if (!w.gemeente && (w.postcode || w.woonplaats)) w.gemeente = gemeente(w.postcode || '', w.woonplaats || '') || '';
    if (w.x_start) w.x_start = datumUit(w.x_start);
    return af.map((v) => w[v] ?? '');
  })];
}
