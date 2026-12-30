import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seizoen } from '../src/site/seizoen.js';

const d = (s) => new Date(`${s}T08:00:00`);
test('seizoensbalk wisselt vanzelf met de datum', () => {
  assert.equal(seizoen(d('2026-11-28')).url, '/zorgverzekering-overstappen/');
  assert.match(seizoen(d('2026-12-17')).tekst, /Zorgverzekering 2027/);
  assert.match(seizoen(d('2026-12-31')).tekst, /31 december:<\/strong> <a href=\"\/toeslagen-aanvragen\/#terug\">toeslag over 2025/);
  assert.equal(seizoen(d('2026-12-31')).anker, '#terug');
  assert.equal(seizoen(d('2027-01-15')).url, '/zorgtoeslag-berekenen/');
  assert.equal(seizoen(d('2027-02-15')).url, '/noodfonds-energie/');
  assert.equal(seizoen(d('2027-05-07')).url, '/noodfonds-energie/');
  assert.equal(seizoen(d('2027-05-08'))?.url === '/noodfonds-energie/', false);
  assert.equal(seizoen(d('2027-04-10')).url, '/toeslag-terugbetalen/');
  assert.match(seizoen(d('2027-08-31')).tekst, /over 2026/);
  assert.equal(seizoen(d('2027-09-01')), null);
  assert.equal(seizoen(d('2027-06-15')), null);
});

test('toeslag over vorig jaar: in december bovenaan de pagina, daarna weg', async () => {
  const { laatsteKans } = await import('../src/site/pages.js');
  assert.match(laatsteKans(d('2026-12-28')), /31 december: toeslag over 2025/);
  assert.equal(laatsteKans(d('2027-01-01')), '');
});

test('seizoensbalk blijft het hele jaar kort: hij staat boven de eerste vraag', () => {
  const lang = new Map();
  for (let i = 0; i < 800; i++) {
    const z = seizoen(new Date(2026, 9, 1 + i, 8));
    if (!z) continue;
    const t = `${z.tekst.replace(/<[^>]+>/g, '')} ${z.knop || ''}`.trim();
    if (t.length > 100) lang.set(t, t.length);
  }
  assert.deepEqual([...lang], []);
});
