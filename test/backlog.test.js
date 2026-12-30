// De centrale backlog: elk punt compleet, niets op DONE zonder bewijs, en geen privécijfers in de openbare documenten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { documenten, fouten, lees } from '../scripts/backlog.js';
import * as groei from '../scripts/backlog-groei.js';

test('backlog: elk punt is compleet en DONE heeft bewijs', () => assert.deepEqual(fouten(lees()), []));
test('backlog: geen mailadressen van personen of sleutels in de openbare documenten', () => {
  const tekst = Object.values(documenten(lees())).join('\n');
  assert.deepEqual((tekst.match(/[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || []).filter((m) => !/@toeslagbuddy\.nl$|@electric-sql|@anthropic/.test(m)), []);
  assert.doesNotMatch(tekst, /sbp_|eyJ[a-zA-Z0-9]{20}|BEGIN PRIVATE KEY|EAA[A-Za-z0-9]{20}/);
});

test('commerciële backlog: elk punt compleet, elke batch gedekt, bestanden bestaan en documenten zijn bijgewerkt', () => {
  const d = groei.lees();
  assert.deepEqual(groei.fouten(d), []);
  for (const i of d.items) for (const b of i.bestanden) assert.ok(existsSync(b), `${i.id}: ${b}`);
  for (const [pad, tekst] of Object.entries(groei.documenten(d))) assert.equal(readFileSync(pad, 'utf8'), tekst, `${pad}: draai node scripts/backlog-groei.js`);
});
