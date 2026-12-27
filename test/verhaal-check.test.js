// BriefBuddy: vraag stellen als een verhaal zichzelf tegenspreekt, en zwijgen als dat niet zeker is
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tegenspraak } from '../src/calc/verhaal-check.js';

const nu = new Date(2026, 11, 27);
const vraag = (t) => tegenspraak(t, nu);

test('twee datums of twee bedragen voor hetzelfde: we vragen of het klopt', () => {
  assert.match(vraag('Ik heb deze rekening betaald op 4 november 2026. Op 6 november 2026 heb ik het bedrag overgemaakt.')[0], /4 november 2026 en 6 november 2026/);
  assert.match(vraag('Mijn huur is € 690. Ik betaal elke maand huur, € 720,50.')[0], /€\s690 en €\s720,50/);
});

test('een datum in de toekomst of een dag die niet bestaat', () => {
  assert.match(vraag('Ik heb betaald op 4 november 2027.')[0], /moet nog komen/);
  assert.match(vraag('Ik ben verhuisd op 31 juni.')[0], /31 juni bestaat niet/);
});

test('gewone verhalen krijgen geen vraag', () => {
  for (const t of [
    '', 'Ik heb deze rekening al betaald op 4 november 2026, zie mijn bankafschrift.',
    'U rekent met een huur van € 720. Mijn huur is € 690.',
    'Mijn huur was € 690. Mijn huur is nu € 720.',
    'Ik heb de eerste termijn betaald op 4 november 2026. Ik heb de tweede termijn betaald op 4 december 2026.',
    'Ik heb een brief ontvangen op 3 december 2026. Ik heb betaald op 5 december 2026.',
    'De rekening is € 250. De boete is € 40.',
    'Mijn huurtoeslag is € 200. Mijn huur is € 690.',
    'Ik verdien € 1.850 en mijn partner € 900. Mijn inkomen is dus lager.',
    'Ik wil graag betalen vóór 4 februari 2027.',
  ]) assert.deepEqual(vraag(t), [], t);
});

test('hoogstens twee vragen, en nooit hetzelfde twee keer', () => {
  const v = vraag('Betaald op 31 juni en 31 juni. Betaald op 30 februari. Betaald op 31 april.');
  assert.equal(v.length, 2);
  assert.notEqual(v[0], v[1]);
});
