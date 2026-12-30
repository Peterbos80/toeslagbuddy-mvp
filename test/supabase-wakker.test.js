import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POORTEN, poorten, wekker } from '../scripts/supabase-wakker.js';

test('supabase-wekker: niets doen zonder instellingen, anders één databasevraag met de openbare sleutel', async () => {
  assert.equal((await wekker({ url: '', sleutel: '' })).gedaan, false);
  const verzoeken = [];
  const uit = await wekker({ url: 'https://abc.supabase.co/', sleutel: 'anon' }, async (u, o) => (verzoeken.push([u, o]), { status: 200 }));
  assert.equal(uit.status, 200);
  assert.equal(verzoeken[0][0], 'https://abc.supabase.co/rest/v1/berichten?select=id&limit=1');
  assert.equal(verzoeken[0][1].headers.apikey, 'anon');
});

test('poorten: goed als een functie bestaat én weigert; fout als hij ontbreekt of iets teruggeeft', async () => {
  const doe = (antwoord) => poorten({ url: 'https://x.supabase.co/', sleutel: 's' }, async (u, o) => { assert.equal(o.method, 'POST'); return antwoord(u.split('/').pop()); });
  const nee = (message) => ({ ok: false, status: 400, json: async () => ({ message }) });
  assert.ok((await doe((f) => nee(/^crm_/.test(f) ? 'permission denied for function x' : 'link_ongeldig'))).every((p) => p.goed));
  assert.ok((await doe(() => nee('Could not find the function public.x in the schema cache'))).every((p) => !p.goed));
  assert.equal((await doe(() => ({ ok: true, status: 200, json: async () => [] }))).filter((p) => !p.goed).length, POORTEN.length);
});
