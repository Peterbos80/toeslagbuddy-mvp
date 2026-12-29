// Tabellen die rechtstreeks uit de rekenmotor worden gegenereerd, zodat
// uitleg en rekenhulp nooit uit elkaar lopen.
// Elke tabel heeft een taal ('nl' of 'en'); de koppen staan in src/i18n (tabellen).
import { KGB_JAAR } from '../calc/params-officieel.js';
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, euro as euroNl } from '../calc/toeslagen.js';
import { HUURTOESLAG, MAX_INKOMEN_ZORGTOESLAG } from '../calc/params.js';
import { huurtoeslagParams } from '../calc/params-officieel.js';
import { teksten } from '../i18n/i18n.js';

function tabel(kop, rijen, bijschrift = '') {
  return `<div class="tabel-scroll"><table>${bijschrift ? `<caption>${bijschrift}</caption>` : ''}<thead><tr>${kop.map((k) => (k ? `<th scope="col">${k}</th>` : '<td></td>')).join('')}</tr></thead>
<tbody>${rijen.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Hoogste inkomen waarbij nog recht bestaat (op hele euro's).
export function maxInkomen(fn, invoer) {
  let lo = 0;
  let hi = 400000;
  if (!fn({ ...invoer, inkomen: lo }).recht) return 0;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (fn({ ...invoer, inkomen: mid }).recht) lo = mid;
    else hi = mid;
  }
  return lo;
}

// Maximaal inkomen voor zorgtoeslag: het officiële bedrag, of (nog niet overgenomen) onze berekening op € 100.
export const maxInkomenZorg = (jaar, partner = false) => MAX_INKOMEN_ZORGTOESLAG[jaar]?.[partner ? 1 : 0] ?? Math.round(maxInkomen(zorgtoeslag, { partner, jaar }) / 100) * 100;

// Opmaak per taal: bedrag, een maandbedrag uit de rekenmotor en de koppen
const opmaak = (taal) => {
  const euro = (n, d = 0) => euroNl(n, d, taal);
  const t = teksten(taal).tabellen;
  return { euro, t, m: (r) => (r.recht ? euro(r.perMaand) : t.nul) };
};

export function zorgtoeslagTabel(taal = 'nl', jaar = undefined) {
  const { euro, t, m } = opmaak(taal);
  const inkomens = [15000, 20000, 25000, 28000, 30000, 32000, 34000, 36000, 38000, 40000, 42000, 44000, 46000, 48000, 50000];
  return tabel(
    [t.toetsingsinkomen, t.alleenstaand, t.metPartner],
    inkomens.map((i) => [euro(i), m(zorgtoeslag({ inkomen: i, jaar })), m(zorgtoeslag({ inkomen: i, partner: true, jaar }))]),
  );
}

export function huurtoeslagTabel(personen = 1, taal = 'nl', jaar = undefined) {
  const { euro, t, m } = opmaak(taal);
  const huren = [450, 550, 650, 750, 850, ((jaar && huurtoeslagParams(jaar)) || HUURTOESLAG).maximaleHuurgrens];
  const inkomens = [15000, 20000, 25000, 30000, 35000, 40000];
  return tabel(
    [t.inkomenHuur, ...huren.map((h) => euro(h))],
    inkomens.map((i) => [euro(i), ...huren.map((h) => m(huurtoeslag({ kaleHuur: h, inkomen: i, personen, volwassenen: Math.min(personen, 2), jaar })))]),
  );
}

export function huurtoeslagGrensTabel(taal = 'nl', jaar = undefined) {
  const { euro, t } = opmaak(taal);
  const huren = [500, 600, 700, 800, ((jaar && huurtoeslagParams(jaar)) || HUURTOESLAG).maximaleHuurgrens];
  return tabel(
    [t.kaleHuur, t.alleenstaand, t.tweePersonen, t.drieOfMeer],
    huren.map((h) => [
      euro(h, h % 1 ? 2 : 0),
      euro(maxInkomen(huurtoeslag, { kaleHuur: h, personen: 1, jaar })),
      euro(maxInkomen(huurtoeslag, { kaleHuur: h, personen: 2, volwassenen: 2, jaar })),
      euro(maxInkomen(huurtoeslag, { kaleHuur: h, personen: 3, volwassenen: 2, jaar })),
    ]),
  );
}

export function kgbTabel(taal = 'nl', jaar = KGB_JAAR) {
  const { euro, t, m } = opmaak(taal);
  const inkomens = [20000, 30000, 40000, 50000, 60000, 70000, 80000, 90000];
  return tabel(
    [t.inkomenPerJaar, ...t.kgbKoppen],
    inkomens.map((i) => [
      euro(i),
      m(kindgebondenBudget({ inkomen: i, partner: true, kinderen: [5], jaar })),
      m(kindgebondenBudget({ inkomen: i, partner: true, kinderen: [5, 8], jaar })),
      m(kindgebondenBudget({ inkomen: i, kinderen: [5], jaar })),
      m(kindgebondenBudget({ inkomen: i, kinderen: [5, 8], jaar })),
    ]),
  );
}

export function kgbGrensTabel(taal = 'nl', jaar = KGB_JAAR) {
  const { euro, t } = opmaak(taal);
  const rijen = [1, 2, 3, 4].map((n) => {
    const kinderen = Array(n).fill(5);
    return [
      t.kinderenJong(n),
      euro(maxInkomen(kindgebondenBudget, { kinderen, partner: true, jaar })),
      euro(maxInkomen(kindgebondenBudget, { kinderen, jaar })),
    ];
  });
  return tabel([t.aantalKinderen, t.metPartner, t.alleenstaandeOuder], rijen);
}

export { tabel };
