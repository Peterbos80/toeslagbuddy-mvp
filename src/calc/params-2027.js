// Parameters 2027, afgeleid uit de automatisch opgehaalde officiële bedragen
// (officieel-data.js, zie params-officieel.js). Wat nog niet officieel is
// gepubliceerd (kinderbijslag), rekent met 2026.
import { zorgtoeslagParams, huurtoeslagParams, kinderopvangParams, kgbVermogen, kgbParams, gecontroleerd } from './params-officieel.js';

export const JAAR_2027 = 2027;
export const GECONTROLEERD_2027 = gecontroleerd(2027);
export const ZORGTOESLAG_2027 = zorgtoeslagParams(2027);
export const HUURTOESLAG_2027 = huurtoeslagParams(2027);
export const KINDEROPVANGTOESLAG_2027 = kinderopvangParams(2027);
export const KINDGEBONDEN_BUDGET_VERMOGEN_2027 = kgbVermogen(2027);
export const KINDGEBONDEN_BUDGET_2027 = kgbParams(2027);
