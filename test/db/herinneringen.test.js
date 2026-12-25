// Gesimuleerde databasetest: limieten voor de aanmeldingen voor herinneringen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb, ruimBinnenHetUur } from './helpers.js';

const dienst = { id: null, rol: 'service_role' };

test('herinneringen: alleen de Edge Function mag de limiet vragen', async () => {
  const db = await nieuweDb();
  assert.match(await db.fout(db.rpc(null, 'herinnering_toegestaan', { p_email: 'a@example.nl' })), /permission denied/);
  assert.equal(await db.rpc(dienst, 'herinnering_toegestaan', { p_email: 'a@example.nl', p_ip: '1.2.3.4' }), true);
});

test('herinneringen: hoogstens 2 per adres en 5 per IP per uur; geen adres in de database', async () => {
  await ruimBinnenHetUur();
  const db = await nieuweDb();
  const mag = (email, ip) => db.rpc(dienst, 'herinnering_toegestaan', { p_email: email, p_ip: ip });
  assert.equal(await mag('Jan@Example.nl ', '1.1.1.1'), true);
  assert.equal(await mag('jan@example.nl', '1.1.1.2'), true);
  assert.equal(await mag('jan@example.nl', '1.1.1.3'), false, 'derde keer hetzelfde adres');
  for (let i = 0; i < 5; i++) assert.equal(await mag(`p${i}@example.nl`, '9.9.9.9'), true);
  assert.equal(await mag('p9@example.nl', '9.9.9.9'), false, 'zesde keer hetzelfde IP');
  assert.equal(await mag('', '8.8.8.8'), false);
  const rijen = await db.sql('select sleutel from public.rate_limit');
  assert.ok(rijen.length > 0);
  for (const r of rijen) assert.doesNotMatch(r.sleutel, /@|example/);
});
