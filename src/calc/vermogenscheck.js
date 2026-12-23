// Vermogenscheck: zit je vermogen op 1 januari onder de grens voor zorgtoeslag,
// huurtoeslag en kindgebonden budget? Met de officiële grenzen van het nieuwste
// jaar en het jaar ervoor (zie params-officieel.js en params.js).
import { ZORGTOESLAG, HUURTOESLAG, KINDGEBONDEN_BUDGET, JAAR } from './params.js';
import { NIEUWSTE_JAAR, zorgtoeslagParams, huurtoeslagParams, kgbVermogen } from './params-officieel.js';

export function grenzen(jaar = NIEUWSTE_JAAR) {
  const z = (jaar === JAAR ? null : zorgtoeslagParams(jaar)) || ZORGTOESLAG;
  const h = (jaar === JAAR ? null : huurtoeslagParams(jaar)) || HUURTOESLAG;
  const k = jaar === JAAR ? null : kgbVermogen(jaar);
  return {
    jaar,
    zorgtoeslag: { alleen: z.vermogensgrensAlleen, partner: z.vermogensgrensPartner },
    huurtoeslag: { alleen: h.vermogensgrensPerPersoon, partner: h.vermogensgrensPerPersoon * 2, perMedebewoner: h.vermogensgrensPerPersoon },
    kindgebondenBudget: k ? { alleen: k.alleen, partner: k.partner } : { alleen: KINDGEBONDEN_BUDGET.vermogensgrensAlleen, partner: KINDGEBONDEN_BUDGET.vermogensgrensPartner },
  };
}

// vermogen: box 3-vermogen op 1 januari (bezittingen min schulden) van jou en je toeslagpartner samen
const getal = (x) => {
  if (typeof x === 'number') return x;
  const t = String(x ?? '').replace(/[€\s]/g, '');
  if (!t) return NaN;
  const nl = /,\d{1,2}$/.test(t) || /\.\d{3}(\D|$)/.test(t);
  return Number(nl ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''));
};

export function vermogenscheck({ vermogen, partner = false, jaar = NIEUWSTE_JAAR }) {
  const v = getal(vermogen);
  if (!Number.isFinite(v) || v < 0) return { fout: 'vermogen' };
  const nu = grenzen(jaar);
  const vorig = grenzen(jaar - 1);
  const wie = partner ? 'partner' : 'alleen';
  const uitslag = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget'].map((id) => {
    const grens = nu[id][wie];
    const grensVorig = vorig[id][wie];
    const onder = v <= grens;
    return {
      id,
      grens,
      grensVorig,
      onder,
      ruimte: grens - v,
      // Boven de nieuwe grens, maar onder die van vorig jaar: verlies door de verlaging
      doorVerlaging: !onder && v <= grensVorig,
    };
  });
  return { jaar, vermogen: v, partner, uitslag };
}
