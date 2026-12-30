// Een cliëntenlijst uit Excel (.xlsx) inlezen: titelregel, verborgen blad, namen en BSN eruit,
// en de bekende valkuil dat Excel van "4/9" (twee kinderen) een datum maakt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { leesXlsx } from '../src/calc/xlsx.js';
import { rijenAlsCsv, leesCsvVeilig, importMeldingen, checkLijst, checkClient, excelDatum } from '../src/calc/pro.js';

const lees = async (f) => { const b = readFileSync(new URL(`./fixtures/lijst/${f}`, import.meta.url)); return leesXlsx(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

test('Excel-bestand: kopregel onder de titel, eigen kolomnamen, geen namen of BSN', async () => {
  const rijen = await lees('export.xlsx');
  assert.equal(rijen[0][0], 'Export cliënten 2027', 'het zichtbare blad, niet het verborgen blad');
  const r = leesCsvVeilig(rijenAlsCsv(rijen));
  assert.equal(r.fout, null);
  assert.deepEqual(r.verwijderdeKolommen, ['Naam cliënt', 'BSN']);
  assert.doesNotMatch(JSON.stringify(r.rijen), /111222333|Zonen|Voorbeeld/);
  assert.deepEqual(r.rijen.map((x) => x.clientnr), ['C-001', 'C-005']);
  assert.equal(r.rijen[0].kale_huur, '690,25');
  assert.equal(r.rijen[1].huurt, 'ja');
  assert.equal(r.rijen[1].kinderen, '4/9');
  assert.deepEqual(r.zonderInkomen, ['C-007']);
  const m = importMeldingen(r).join(' ');
  assert.match(m, /C-005: 4 en 9/);
  assert.match(m, /inkomen ontbreekt: C-007/);
  const { clienten } = checkLijst(r.rijen, { jaar: 2027 });
  assert.ok(clienten[0].signalen.some((s) => s.soort === 'gemist' && s.toeslag === 'Huurtoeslag'));
  assert.ok(clienten[1].recht.kindgebondenBudget.perMaand > 0, 'de kinderen tellen mee');
});

test('zonder kolom inkomen geen uitkomst: anders lijkt iedereen geld te missen', async () => {
  const r = leesCsvVeilig(rijenAlsCsv(await lees('zonder-inkomen.xlsx')));
  assert.equal(r.rijen.length, 0);
  assert.match(r.fout, /geen kolom met het inkomen[\s\S]*clientnr, leeftijd, huurt/);
});

test('leeftijden van kinderen, ook als Excel er een datum van maakt', () => {
  const nu = new Date(2026, 11, 30);
  for (const [v, uit] of [['4-sep', [4, 9]], ['4-9-2026', [4, 9]], ['4-9-2027', [4, 9]], ['4-9-2012', [4, 9, 12]], ['1-mrt', [1, 3]], ['3-okt-15', [3, 10, 15]]]) assert.deepEqual(excelDatum(v, nu), uit, v);
  for (const v of ['4/9', '4/9/12', '4, 9 en 12', '17', '', 'geen']) assert.equal(excelDatum(v, nu), null, v);
  const kgb = (kinderen) => checkClient({ inkomen: '20000', kinderen }, { jaar: 2027 }).recht.kindgebondenBudget?.perMaand;
  for (const v of ['4-sep', '4,9', '4 en 9', '9/4', '4 + 9']) assert.equal(kgb(v), kgb('4/9'), v);
  assert.equal(kgb('geen'), undefined);
});

test('geen Excel-bestand, of een zip die veel te groot uitpakt: een nette fout', async () => {
  await assert.rejects(() => leesXlsx(new TextEncoder().encode('clientnr;inkomen\nC-1;20000').buffer), /geen-zip/);
  await assert.rejects(() => leesXlsx(new ArrayBuffer(0)), /geen-zip/);
  // Eén bestand in de zip dat uitpakt tot 60 MB
  const naam = Buffer.from('xl/workbook.xml'), data = deflateRawSync(Buffer.alloc(60 * 1024 * 1024, 32));
  const lokaal = Buffer.alloc(30); lokaal.writeUInt32LE(0x04034b50, 0); lokaal.writeUInt16LE(8, 8); lokaal.writeUInt16LE(naam.length, 26);
  const kop = Buffer.alloc(46); kop.writeUInt32LE(0x02014b50, 0); kop.writeUInt16LE(8, 10); kop.writeUInt32LE(data.length, 20); kop.writeUInt16LE(naam.length, 28);
  const eind = Buffer.alloc(22); eind.writeUInt32LE(0x06054b50, 0); eind.writeUInt16LE(1, 10); eind.writeUInt32LE(30 + naam.length + data.length, 16);
  const zip = Buffer.concat([lokaal, naam, data, kop, naam, eind]);
  await assert.rejects(() => leesXlsx(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length)), /te-groot/);
});
