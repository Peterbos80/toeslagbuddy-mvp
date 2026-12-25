// Gesimuleerde databasetest: beoordelingen plaatsen, openbaar lezen en beheren.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb, ruimBinnenHetUur } from './helpers.js';

const dienst = { id: null, rol: 'service_role' };
const plaats = (db, x = {}) => db.rpc(dienst, 'beoordeling_plaatsen', { p_onderdeel: 'zorgtoeslag', p_sterren: 5, p_tekst: 'Heel duidelijk', p_voornaam: 'Sam', p_status: 'zichtbaar', p_ip: null, ...x });

test('beoordelingen: alleen de Edge Function plaatst; niemand leest de tabel rechtstreeks', async () => {
  const db = await nieuweDb();
  assert.match(await db.fout(db.rpc(null, 'beoordeling_plaatsen', { p_onderdeel: 'site', p_sterren: 5, p_tekst: '', p_voornaam: '', p_status: 'zichtbaar' })), /permission denied/);
  for (const wie of [null, dienst]) assert.match(await db.fout(db.als(wie, 'select * from public.beoordelingen')), /permission denied/);
  assert.match(await db.fout(db.rpc(null, 'beheer_beoordelingen')), /permission denied/);
});

test('beoordelingen: lage en hoge scores tellen, alleen zichtbare teksten zijn openbaar', async () => {
  const db = await nieuweDb();
  assert.equal(await plaats(db), true);
  assert.equal(await plaats(db, { p_sterren: 1, p_tekst: 'Snap er niets van', p_voornaam: '' }), true);
  assert.equal(await plaats(db, { p_sterren: 2, p_tekst: 'wacht op lezen', p_status: 'wacht' }), true);
  assert.equal(await plaats(db, { p_sterren: 4, p_tekst: '  ', p_voornaam: '' }), true);
  assert.equal(await plaats(db, { p_onderdeel: 'rooktest' }), true);
  const o = await db.rpc(null, 'beoordelingen_openbaar');
  assert.deepEqual(o.onderdelen, { zorgtoeslag: [1, 1, 0, 1, 1] });
  assert.deepEqual(o.teksten.map((t) => [t.sterren, t.tekst, t.voornaam]).sort(), [[1, 'Snap er niets van', null], [5, 'Heel duidelijk', 'Sam']]);
  assert.match(o.teksten[0].datum, /^\d{4}-\d\d-\d\d$/);
  assert.ok(!JSON.stringify(o).includes('"id"'));
});

test('beoordelingen: hoogstens 5 per IP per uur, en het IP staat nergens leesbaar', async () => {
  await ruimBinnenHetUur();
  const db = await nieuweDb();
  for (let i = 0; i < 5; i++) assert.equal(await plaats(db, { p_ip: '9.9.9.9' }), true);
  assert.equal(await plaats(db, { p_ip: '9.9.9.9' }), false);
  assert.equal(await plaats(db, { p_ip: '9.9.9.8' }), true);
  assert.ok(!JSON.stringify(await db.sql('select * from public.rate_limit')).includes('9.9.9.9'));
});

test('beoordelingen: ongeldige waarden komen er niet in', async () => {
  const db = await nieuweDb();
  for (const x of [{ p_sterren: 6 }, { p_sterren: 0 }, { p_tekst: 'x'.repeat(301) }, { p_status: 'raar' }, { p_onderdeel: "x'; drop" }]) assert.ok(await db.fout(plaats(db, x)), JSON.stringify(x));
});

test('beoordelingen: oude teksten die niet zichtbaar zijn worden gewist, de score blijft', async () => {
  const db = await nieuweDb();
  await plaats(db);
  await plaats(db, { p_sterren: 2, p_status: 'wacht' });
  await db.sql(`update public.beoordelingen set aangemaakt = now() - interval '91 days'`);
  await db.sql('select private.beoordelingen_opruimen()');
  assert.deepEqual((await db.sql('select sterren, tekst, status from public.beoordelingen order by sterren')), [{ sterren: 2, tekst: null, status: 'verborgen' }, { sterren: 5, tekst: 'Heel duidelijk', status: 'zichtbaar' }]);
});

test('beoordelingen: beheer leest wachtende eerst, verbergt tekst en verwijdert misbruik; alles in het logboek', async () => {
  const db = await nieuweDb();
  const beh = await db.gebruiker('ik@toeslagbuddy.nl');
  await db.sql('insert into public.beheerders (user_id) values ($1)', [beh.id]);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [beh.id]);
  const mfa = { ...beh, aal: 'aal2' };
  await plaats(db, { p_sterren: 2, p_tekst: 'wacht', p_status: 'wacht' });
  await plaats(db);
  assert.match(await db.fout(db.rpc(beh, 'beheer_beoordelingen')), /geen_beheerder/, 'zonder tweede stap niet');
  const [eerste, tweede] = await db.rpc(mfa, 'beheer_beoordelingen');
  assert.equal(eerste.status, 'wacht');
  assert.match(await db.fout(db.rpc(mfa, 'beheer_beoordeling_zetten', { beoordeling: eerste.id, actie: 'mooier' })), /ongeldig/);
  await db.rpc(mfa, 'beheer_beoordeling_zetten', { beoordeling: tweede.id, actie: 'verborgen' });
  let o = await db.rpc(null, 'beoordelingen_openbaar');
  assert.deepEqual(o, { onderdelen: { zorgtoeslag: [0, 1, 0, 0, 1] }, teksten: [] }, 'verborgen tekst: score blijft tellen');
  await db.rpc(mfa, 'beheer_beoordeling_zetten', { beoordeling: eerste.id, actie: 'zichtbaar' });
  o = await db.rpc(null, 'beoordelingen_openbaar');
  assert.equal(o.teksten.length, 1);
  assert.equal((await db.rpc(mfa, 'beheer_beoordeling_zetten', { beoordeling: tweede.id, actie: 'verwijderen' })).length, 1);
  const log = await db.sql(`select actie, details from public.audit_log where actie like 'beoordeling_%' order by wanneer`);
  assert.deepEqual(log.map((l) => l.actie).sort(), ['beoordeling_verborgen', 'beoordeling_verwijderen', 'beoordeling_zichtbaar']);
  assert.ok(!JSON.stringify(log).includes('duidelijk'));
});
