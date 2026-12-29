// Ouders en zorg: de checklist (met officiële bron) en het logboek waarvan de keten in de database klopt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { voegToe, controleerKeten, maandoverzicht, geldend, naarCent, reeks } from '../src/familie/logboek.js';
import { FASES, voortgang, alleStappen } from '../src/familie/checklist.js';

test('logboek: alleen toevoegen, keten met hashes, correcties en maandoverzicht', async () => {
  const regels = [];
  regels.push(await voegToe(regels, { datum: '2026-11-03', bedragCent: 4250, richting: 'uit', categorie: 'boodschappen', omschrijving: 'Boodschappen voor pa', door: 'marieke', bonId: 'b1' }));
  regels.push(await voegToe(regels, { datum: '2026-11-07', bedragCent: 10000, richting: 'uit', categorie: 'contant', omschrijving: 'Opname voor de kapper en de tuinman', door: 'ruud' }));
  regels.push(await voegToe(regels, { datum: '2026-11-20', bedragCent: 150000, richting: 'in', categorie: 'inkomen', omschrijving: 'AOW', door: 'marieke' }));
  regels.push(await voegToe(regels, { datum: '2026-10-28', bedragCent: 999, richting: 'uit', categorie: 'overig', omschrijving: 'Oktober', door: 'ruud' }));
  assert.equal(await controleerKeten(regels), null);
  const m = maandoverzicht(regels, '2026-11');
  assert.equal(m.uitCent, 14250);
  assert.equal(m.inCent, 150000);
  assert.equal(m.zonderBon, 1);
  assert.equal(m.contantCent, 10000);
  assert.deepEqual(m.perPersoon, { marieke: 4250, ruud: 10000 });
  // Corrigeren = nieuwe regel; de oude telt niet meer mee maar blijft staan
  regels.push(await voegToe(regels, { datum: '2026-11-07', bedragCent: 8000, richting: 'uit', categorie: 'contant', omschrijving: 'Opname (was 100, moet 80 zijn)', door: 'ruud', corrigeertId: regels[1].id }));
  assert.equal(regels.length, 5);
  assert.equal(geldend(regels).length, 4);
  assert.equal(maandoverzicht(regels, '2026-11').uitCent, 12250);
  // Achteraf knoeien valt op
  regels[0].bedragCent = 1;
  assert.equal(await controleerKeten(regels), regels[0].id);
  await assert.rejects(voegToe([], { datum: '2026-11-03', bedragCent: 0, omschrijving: 'x' }), /bedrag/);
  await assert.rejects(voegToe([], { datum: 'gisteren', bedragCent: 100, omschrijving: 'x' }), /datum/);
  assert.equal(naarCent('1.250,50'), 125050);
  assert.equal(naarCent('12,5'), 1250);
  assert.equal(naarCent('abc'), null);
  assert.deepEqual(reeks([], '2026-11', 3).map((r) => r.maand), ['2026-09', '2026-10', '2026-11']);
});

test('checklist: elke stap met een bron verwijst naar een bestaande bron', () => {
  assert.equal(FASES.length, 4);
  const bronIds = new Set(JSON.parse(readFileSync(new URL('../data/familie/bronnen.json', import.meta.url), 'utf8')).bronnen.map((b) => b.id));
  for (const s of alleStappen()) if (s.bron) assert.ok(bronIds.has(s.bron), `bron ${s.bron} van stap ${s.id} bestaat niet`);
  assert.deepEqual(voortgang({ arts: true, uitvaart: true }), { klaar: 2, totaal: alleStappen().length, deel: 2 / alleStappen().length });
});
