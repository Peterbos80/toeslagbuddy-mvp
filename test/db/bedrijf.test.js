// De stand van het bedrijf voor CEO en audit: alleen totalen, nooit een naam of adres.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';
import { VRAAG_BEDRIJF } from '../../agents/bedrijf.js';

test('de stand bevat alleen aantallen, geen namen of adressen van organisaties', async () => {
  const db = await nieuweDb();
  await db.pg.exec(`reset role; insert into agents.leads (sleutel, organisatie, website, segment, bron, status, mailadres, toestemming) values ('geheim.nl', 'Stichting Geheim', 'https://geheim.nl/', 'bewind', 'register', 'pilot', 'info@geheim.nl', 'gegeven')`);
  const { bedrijf } = (await db.sql(VRAAG_BEDRIJF))[0];
  assert.equal(bedrijf.leads.pilot, 1);
  assert.equal(bedrijf.mails, 0);
  assert.deepEqual(bedrijf.kantoren, {});
  assert.doesNotMatch(JSON.stringify(bedrijf), /geheim|@/i);
});
