// Versleuteling van het CRM: wie de database leest, ziet niets, en geknoei valt op.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuwKantoor, nieuwWachtwoord, nieuweHerstelcode, openKantoor, openRegel, sluitRegel } from '../src/calc/kantoor.js';

const K = '11111111-1111-4111-8111-111111111111', R = 100000, WW = 'vier rode fietsen buiten';
const cliënt = { first_name: 'Samira', last_name: 'Voorbeeld', huur: 690 };

test('openen met wachtwoord en met herstelcode; niet met iets anders', async () => {
  const n = await nieuwKantoor(K, WW, R);
  const regel = await sluitRegel(n.sleutel, K, { soort: 'contacts', id: 7, versie: 1 }, cliënt);
  assert.doesNotMatch(JSON.stringify({ regel, sloten: n.sloten }) + Buffer.from(regel.data, 'base64').toString('latin1'), /Samira|Voorbeeld|690|fietsen/);
  for (const geheim of [WW, n.herstelcode, n.herstelcode.toLowerCase().replace(/-/g, ' ')]) assert.deepEqual(await openRegel(await openKantoor(K, n.sloten, geheim), K, regel), cliënt);
  for (const fout of ['', 'vier rode fietsen binnen', nieuweHerstelcode()]) assert.equal(await openKantoor(K, n.sloten, fout), null);
  assert.equal(await openKantoor('22222222-2222-4222-8222-222222222222', n.sloten, WW), null, 'slot van een ander kantoor');
  assert.equal(await openKantoor(K, { ...n.sloten, wachtwoord: { ...n.sloten.wachtwoord, rondes: 1000 } }, WW), null, 'te weinig rondes');
});

test('verwisselen, terugzetten of wijzigen op de server valt op', async () => {
  const { sleutel } = await nieuwKantoor(K, WW, R), r = await sluitRegel(sleutel, K, { soort: 'contacts', id: 7, versie: 2 }, cliënt);
  for (const anders of [{ id: 8 }, { soort: 'deals' }, { versie: 3 }, { data: r.data.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) }]) await assert.rejects(openRegel(sleutel, K, { ...r, ...anders }));
  await assert.rejects(openRegel(sleutel, '22222222-2222-4222-8222-222222222222', r));
});

test('nieuw wachtwoord: zelfde gegevens, oude wachtwoord en oude herstelcode werken niet meer', async () => {
  const n = await nieuwKantoor(K, WW, R), r = await sluitRegel(n.sleutel, K, { soort: 'tasks', id: 1, versie: 1 }, cliënt);
  assert.equal(await nieuwWachtwoord(K, n.sloten, 'fout wachtwoord', 'nieuwe zin van woorden', R), null);
  const w = await nieuwWachtwoord(K, n.sloten, n.herstelcode, 'nieuwe zin van woorden', R);
  assert.deepEqual(await openRegel(await openKantoor(K, w.sloten, 'nieuwe zin van woorden'), K, r), cliënt);
  assert.equal(await openKantoor(K, w.sloten, WW), null); assert.equal(await openKantoor(K, w.sloten, n.herstelcode), null);
  assert.notEqual(w.herstelcode, n.herstelcode); assert.match(w.herstelcode, /^([A-HJ-NP-Z2-9]{4}-){5}[A-HJ-NP-Z2-9]{4}$/);
});
