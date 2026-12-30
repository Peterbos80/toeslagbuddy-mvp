// Eén overzicht: nieuwe antwoorden vullen aan en wissen nooit wat een check niet vroeg.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { vulAan, weetUit, uitHash, veldenVoor, kansenUit, kansenNaarRadar, uitRekenhulp, uitSnelcheck } from '../src/calc/radar-route.js';
import { schoonAntwoorden } from '../src/calc/radar.js';

const gezin = schoonAntwoorden({ partner: false, leeftijd: 34, wonen: 'huur', kaleHuur: 680, kinderen: [4, 9], opvang: false, inkomen: 26000, spaargeld: 'laag', speelt: ['lang'], krijgt: ['zorgtoeslag'] });
const samen = (nieuw) => schoonAntwoorden(vulAan(gezin, nieuw));

test('een gemeente erbij verandert verder niets', () => {
  assert.deepEqual(samen(uitHash('#gemeente=Utrecht')), { ...gezin, gemeente: 'Utrecht' });
});
test('zorgtoeslag nagerekend: nieuw inkomen, de rest blijft staan', () => {
  assert.deepEqual(samen(uitRekenhulp('zorgtoeslag', { partner: false, inkomen: 21000, vermogen: 0 })), { ...gezin, inkomen: 21000 });
});
test('huurtoeslag met één kind minder: de bekende leeftijd van het andere kind blijft', () => {
  const na = samen(uitRekenhulp('huurtoeslag', { volwassenen: 1, personen: 2, kaleHuur: 700, leeftijd: 35, inkomen: 26000, vermogen: 0 }));
  assert.deepEqual([na.kinderen, na.geschat, na.kaleHuur, na.leeftijd], [[4], [], 700, 35]);
  const meer = samen({ aantal: 3, weet: ['aantal'] });
  assert.deepEqual([meer.kinderen, meer.geschat], [[4, 9, 8], [2]], 'van een extra kind weten we de leeftijd nog niet');
});
test('Snelcheck: geen kinderen meer betekent ook geen opvang meer', () => {
  const na = samen(uitSnelcheck({ partner: 'nee', klasse: '1', huurt: true, kinderen: false }));
  assert.deepEqual([na.kinderen, na.aantal, na.opvang, na.inkomen], [[], 0, null, 26000]);
});
test('alleen vragen wat we echt nog niet weten', () => {
  assert.deepEqual(weetUit(schoonAntwoorden({})), []);
  const w = weetUit(gezin);
  assert.ok(!w.includes('plaats') && !w.includes('mede') && w.includes('inkomen') && w.includes('leeftijden'));
  assert.ok(!weetUit(schoonAntwoorden({ kinderen: [8], geschat: [0] })).includes('leeftijden'), 'een geschatte leeftijd blijft een vraag');
});
test('vreemde tekst achter # doet niets', () => {
  for (const h of ['', '#', '#spaargeld=<b>', '#x=1', null]) assert.equal(uitHash(h), null);
  assert.deepEqual(samen(uitHash('#partner=<b>&kinderen=99&speelt=onzin&wonen=boot')), gezin);
});
test('losse rekenhulp en Kansencheck krijgen de antwoorden uit het overzicht', () => {
  assert.deepEqual(Object.fromEntries(veldenVoor('zorgtoeslag', gezin)), { partner: 'nee', inkomen: '26000' });
  assert.equal(veldenVoor('zzp', gezin), null);
  assert.deepEqual(kansenUit(gezin), ['huur', 'laag', 'kinderen']);
  assert.deepEqual(samen(uitHash(new URL(kansenNaarRadar([...kansenUit(gezin), 'zon']), 'https://x.nl').hash)).speelt, ['lang', 'zon']);
});
test('het overzicht gaat nergens heen: alleen opslag in de browser', () => {
  const code = readFileSync(new URL('../public/js/overzicht.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /fetch|sendBeacon|\btel\(|localStorage\.setItem/);
  assert.equal(code.match(/setItem/g).length, 1, 'alleen de gemeente, en alleen in dit tabblad');
  assert.match(code, /sessionStorage\.setItem\(GEMEENTE/);
});
