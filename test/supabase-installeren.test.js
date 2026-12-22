import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakApi, migreer, authInstellingen, zetInConfig } from '../scripts/supabase-installeren.js';

const nepApi = (gedaan = []) => {
  const vragen = [];
  return {
    vragen,
    sql: async (q) => (vragen.push(q), /select 1 from toeslagbuddy_installatie/.test(q) ? (gedaan.some((n) => q.includes(`'${n}'`)) ? [{ '?column?': 1 }] : []) : []),
  };
};

test('supabase-installatie: migraties maar één keer, in volgorde', async () => {
  const api = nepApi(['a.sql']);
  const uit = await migreer(api, [{ naam: 'a.sql', sql: 'A' }, { naam: 'b.sql', sql: 'B' }]);
  assert.deepEqual(uit, ['b.sql']);
  assert.match(api.vragen[0], /pg_cron/);
  assert.ok(!api.vragen.includes('A') && api.vragen.includes('B'));
});

test('supabase-installatie: inloggen via Brevo met code van 6 cijfers', () => {
  const a = authInstellingen({ site: 'https://www.toeslagbuddy.nl', smtpUser: 'u', smtpKey: 'k', afzender: 'info@toeslagbuddy.nl' });
  assert.equal(a.mailer_otp_length, 6);
  assert.equal(a.smtp_host, 'smtp-relay.brevo.com');
  assert.match(a.mailer_templates_magic_link_content, /\{\{ \.Token \}\}/);
  assert.match(a.uri_allow_list, /\/pro\/app\//);
});

test('supabase-installatie: alleen de anon key komt in site.config.js, nooit service_role', () => {
  const jwt = (rol) => `x.${Buffer.from(JSON.stringify({ role: rol })).toString('base64')}.y`;
  const tekst = "supabaseUrl: '', // x\n    supabaseAnonKey: '',";
  const uit = zetInConfig(tekst, { url: 'https://abcdef.supabase.co', anon: jwt('anon') });
  assert.match(uit, /supabaseUrl: 'https:\/\/abcdef\.supabase\.co'/);
  assert.throws(() => zetInConfig(tekst, { url: 'https://abcdef.supabase.co', anon: jwt('service_role') }));
  assert.throws(() => zetInConfig(tekst, { url: 'https://evil.example', anon: jwt('anon') }));
});

test('supabase-installatie: Management API met token en juiste paden', async () => {
  const verzoeken = [];
  const api = maakApi({ token: 't', ref: 'abc', haal: async (u, o) => (verzoeken.push([u, o]), { ok: true, text: async () => '[]' }) });
  await api.sql('select 1');
  await api.geheimen([{ name: 'X', value: 'y' }]);
  assert.equal(verzoeken[0][0], 'https://api.supabase.com/v1/projects/abc/database/query');
  assert.equal(verzoeken[0][1].headers.Authorization, 'Bearer t');
  assert.equal(verzoeken[1][0], 'https://api.supabase.com/v1/projects/abc/secrets');
});

test('supabase-installatie: migraties die de GitHub-koppeling van Supabase al deed, worden overgeslagen', async () => {
  const vragen = [];
  const api = { sql: async (q) => (vragen.push(q), /schema_migrations/.test(q) ? [{ version: '20260930' }] : []) };
  const uit = await migreer(api, [{ naam: '20260930_suite.sql', sql: 'SUITE' }, { naam: '20261108_deals.sql', sql: 'DEALS' }]);
  assert.deepEqual(uit, ['20261108_deals.sql']);
  assert.ok(!vragen.includes('SUITE'));
});
