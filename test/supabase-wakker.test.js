import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wekker } from '../scripts/supabase-wakker.js';

test('supabase-wekker: niets doen zonder instellingen, anders één databasevraag met de openbare sleutel', async () => {
  assert.equal((await wekker({ url: '', sleutel: '' })).gedaan, false);
  const verzoeken = [];
  const uit = await wekker({ url: 'https://abc.supabase.co/', sleutel: 'anon' }, async (u, o) => (verzoeken.push([u, o]), { status: 200 }));
  assert.equal(uit.status, 200);
  assert.equal(verzoeken[0][0], 'https://abc.supabase.co/rest/v1/berichten?select=id&limit=1');
  assert.equal(verzoeken[0][1].headers.apikey, 'anon');
});
