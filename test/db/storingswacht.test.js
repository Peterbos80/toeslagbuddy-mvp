// Storingswacht: één mail bij twee fouten achter elkaar, één mail als de site weer werkt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';

test('storingswacht: pas na twee fouten een bericht, daarna stil, en een bericht bij herstel', async () => {
  const db = await nieuweDb();
  assert.equal((await db.sql('select private.storingswacht() as r'))[0].r, 'geen pg_net');
  await db.sql('create schema net');
  await db.sql('create table net._http_response (id bigint, status_code integer, content text)');
  await db.sql('create sequence net.nr');
  await db.sql(`create function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 5000) returns bigint language sql as $$ select nextval('net.nr') $$`);
  const beurt = async (code, tekst = '<title>ToeslagBuddy</title>') => {
    if (code) await db.sql(`insert into net._http_response select max(verzoek), ${code}, '${tekst}' from private.storingswacht`);
    else await db.sql(`update private.storingswacht set gestart = gestart - interval '6 minutes'`);
    return (await db.sql('select private.storingswacht() as r'))[0].r;
  };
  const berichten = async () => (await db.sql(`select onderwerp from public.berichten where soort = 'storing' order by aangemaakt`)).map((b) => b.onderwerp);
  await db.sql('select private.storingswacht()');
  assert.equal(await beurt(200), 'goed');
  assert.equal(await beurt(503), 'goed');
  assert.deepEqual(await berichten(), []);
  assert.equal(await beurt(0), 'storing');
  assert.equal(await beurt(200, 'een heel andere pagina'), 'storing');
  assert.deepEqual(await berichten(), ['De site werkt niet']);
  await beurt(200);
  assert.equal(await beurt(200), 'hersteld');
  assert.deepEqual(await berichten(), ['De site werkt niet', 'De site werkt weer']);
  for (const wie of [null, await db.gebruiker('gast@x.nl')]) await assert.rejects(db.als(wie, 'select private.storingswacht()'), /permission denied/);
});
