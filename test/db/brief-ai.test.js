// BriefBuddy met AI: de limiet per uur telt per bezoeker en voor de hele site, zonder IP-adres te bewaren.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb, ruimBinnenHetUur } from './helpers.js';

const dienst = { id: null, rol: 'service_role' };

test('limiet: 8 keer per uur per bezoeker, 120 voor de hele site; alleen voor de server', async () => {
  await ruimBinnenHetUur();
  const db = await nieuweDb();
  const mag = async (ip) => (await db.als(dienst, `select public.brief_ai_mag('${ip}') as r`))[0].r;
  for (let i = 0; i < 8; i++) assert.equal(await mag('9.9.9.9'), 'ja');
  assert.equal(await mag('9.9.9.9'), 'te_veel');
  assert.equal(await mag('8.8.8.8'), 'ja');
  assert.ok(!JSON.stringify(await db.sql('select * from public.rate_limit')).includes('9.9.9.9'));
  await db.sql(`update public.rate_limit set teller = 120 where teller = 9`);
  for (let i = 0; i < 115; i++) await mag(`1.1.1.${i}`);
  assert.equal(await mag('7.7.7.7'), 'op');
  for (const wie of [null, await db.gebruiker('gast@x.nl')]) await assert.rejects(db.als(wie, `select public.brief_ai_mag('1')`), /permission denied/);
});
