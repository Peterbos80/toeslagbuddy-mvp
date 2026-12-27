// Het A4 met de uitleg: alles erop, geen nummers, en geen code uit de brief
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bladHtml } from '../dist/js/brief-blad.js';
import { leesBrief } from '../dist/js/brieflezer.js';
import { stapVoor } from '../dist/js/briefbuddy.js';

test('blad: soort brief, datums, taken met vakjes en hulp; geen kenmerk', () => {
  const r = leesBrief('CJIB\nDatum: 20 december 2026\nCJIB-nummer 1234 5678 9012 3456\nEerste aanmaning\nVerhoging van 50%. Te betalen: € 165,00. Betaal vóór 10 januari 2027.', new Date('2026-12-27T12:00:00'));
  const h = bladHtml(r, stapVoor('betalen', { van: 'cjib', soort: r.soort }), '2026-12-27');
  for (const t of ['Aanmaning van het CJIB', '10 januari 2027', '165', '0800 8115', 'blad-vinken', '27 december 2026']) assert.ok(h.includes(t), t);
  assert.doesNotMatch(h.replace(/\s/g, ''), /1234567890123456/);
  assert.doesNotMatch(h, /undefined|null|NaN/);
});

test('blad: onbekende brief en vreemde tekens leveren nette, veilige tekst', () => {
  const r = leesBrief('Geachte <img src=x onerror=alert(1)> heer of mevrouw, dit is een brief zonder bekende afzender. Wilt u reageren? Met vriendelijke groet, <b>Jan</b>');
  const h = bladHtml(r, null, '2026-12-27');
  assert.doesNotMatch(h, /<img|<b>Jan|undefined/);
  assert.match(h, /Datum: _+/);
});
