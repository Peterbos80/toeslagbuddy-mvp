// Behoud: geen bestaand adres en geen bestaand beeld mag stilletjes verdwijnen (docs/optimalisatie/nulmeting.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BESTAND, media, paginas, vergelijk } from '../scripts/nulmeting.js';

const v = vergelijk(JSON.parse(readFileSync(BESTAND, 'utf8')), { paginas: paginas(), media: media() });
// Alleen met een reden: { '/adres/': 'waarom' } of { 'pad/bestand.webp': 'waarom' }
const BEWUST = {};
// Een zin die inhoudelijk verandert, wordt door stem.yml opnieuw ingesproken; de oude opname vervalt dan. Dat elke zin
// een opname heeft, bewaakt test/stem.test.js.
const OPNAME = /^public\/stem\/[0-9a-f]+\.mp3$/;
const ongepland = (l) => l.map((x) => (Array.isArray(x) ? x[0] : x)).filter((x) => !BEWUST[x]);

test('behoud: elk adres van de nulmeting bestaat nog, als pagina of als doorverwijzing', () => assert.deepEqual(ongepland(v.paginas_weg), []));
test('behoud: elke pagina die in Google mocht staan, mag dat nog', () => assert.deepEqual(ongepland(v.paginas_niet_meer_vindbaar), []));
test('behoud: geen gestructureerde gegevens verdwenen', () => assert.deepEqual(ongepland(v.gegevens_weg), []));
test('behoud: elke foto, video, icoon en geluid van de nulmeting bestaat nog', () => assert.deepEqual(ongepland(v.media_weg).filter((x) => !OPNAME.test(x)), []));
