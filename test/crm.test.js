// Het gebouwde CRM (public/crm/) klopt met de broncode, praat met niemand en is helemaal Nederlands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { crmVersie } from '../scripts/crm-versie.js';
import * as pro from '../src/calc/pro.js';

const wortel = join(import.meta.dirname, '..'), uit = join(wortel, 'public/crm');
const lees = (p) => readFileSync(join(uit, p), 'utf8');
const js = readdirSync(join(uit, 'assets')).filter((f) => f.endsWith('.js')).map((f) => lees(`assets/${f}`)).join('\n');

test('de bouw hoort bij de huidige broncode (anders: node scripts/crm-bouwen.js)', () => {
  const v = JSON.parse(lees('versie.json'));
  assert.equal(v.laag, crmVersie(wortel));
  assert.equal(v.atomicCrm, JSON.parse(readFileSync(join(wortel, 'crm/bron.json'), 'utf8')).commit);
  assert.match(lees('LICENTIE-ATOMIC-CRM.txt'), /MIT/);
});

test('geen meldingen aan de maker, geen afbeeldingen op e-mailadres, geen andere websites', () => {
  assert.deepEqual(js.match(/-telemetry\.|gravatar|favicon\.show|google\.com\/s2|supabase\.co/gi), null);
  const html = lees('index.html');
  assert.match(html, /default-src 'none'/); assert.match(html, /connect-src 'self'/); assert.match(html, /noindex/); assert.match(html, /<html lang="nl"/);
});

test('rekent met de regels van de site zelf', () => {
  const m = js.match(/import\s*\{([^}]*)\}\s*from\s*"\/js\/pro\.js"/);
  assert.ok(m, 'het CRM leest /js/pro.js');
  for (const naam of m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0])) assert.notEqual(typeof pro[naam], 'undefined', `${naam} bestaat in src/calc/pro.js`);
});

test('de verzonnen cliënten hebben geen burgerservicenummer', () => {
  const bron = readFileSync(join(wortel, 'crm/laag/gegevens.ts'), 'utf8');
  assert.deepEqual((bron.match(/\b\d{8,9}\b/g) || []).filter((n) => pro.elfproef(n)), []);
});
