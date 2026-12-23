// Behoeftescanner: signalen omzetten in een werklijst, zonder persoonsgegevens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { analyseer, rapportMarkdown, KALENDER } from '../scripts/behoefte-lib.js';
import { ONDERWERPEN, onderwerpenIn } from '../src/calc/onderwerpen.js';

const index = JSON.parse(await readFile(new URL('../dist/js/vraagbaak-index.json', import.meta.url), 'utf8'));
const NU = new Date(2026, 11, 23, 12);

test('Helder telt alleen woorden uit de vaste lijst, nooit namen of getallen', () => {
  assert.deepEqual(onderwerpenIn('Ik ben Piet Jansen, BSN 123456782, thuisbatterij?'), ['thuisbatterij']);
  assert.deepEqual(onderwerpenIn('Mijn buurman heeft een vraag'), []);
  for (const w of ONDERWERPEN) assert.match(w, /^[a-z0-9]+$/);
});

test('onbeantwoorde onderwerpen: opgeteld en op volgorde', () => {
  const r = analyseer({ index, hits: [{ path: 'helder-geen-antwoord/thuisbatterij-salderen', count: 5 }, { path: 'helder-twijfel/alimentatie', count: 3 }, { path: 'helder-geen-antwoord/thuisbatterij', count: 2 }, { path: 'helder-antwoord-zorgtoeslag-berekenen', count: 50 }, { path: 'partner-energie', count: 9 }], nieuwsteJaar: 2027, nu: NU });
  assert.deepEqual(r.helder.map((h) => [h.onderwerp, h.geen, h.twijfel]), [['thuisbatterij', 7, 0], ['salderen', 5, 0], ['alimentatie', 0, 3]]);
});

test('nieuws: alleen recent en alleen wat de site nog niet beantwoordt', () => {
  const nieuws = [
    { titel: 'Hoeveel zorgtoeslag krijg ik in 2027?', datum: '2026-12-20T08:00:00Z', link: 'https://x/1', bron: 'NOS' },
    { titel: 'Kabinet: nieuwe regeling voor thuisbatterijen bij huurwoningen', datum: '2026-12-20T08:00:00Z', link: 'https://x/2', bron: 'NU.nl' },
    { titel: 'Oud nieuws over alimentatie', datum: '2026-01-01T08:00:00Z', link: 'https://x/3', bron: 'NOS' },
  ];
  const r = analyseer({ index, nieuws, nieuwsteJaar: 2027, nu: NU });
  const titels = r.nieuws.map((n) => n.titel);
  assert.ok(!titels.includes('Hoeveel zorgtoeslag krijg ik in 2027?'));
  assert.ok(!titels.includes('Oud nieuws over alimentatie'));
});

test('momenten en oude titels', () => {
  const titels = new Map([['/toeslagen-2027/', 'Toeslagen 2027'], ['/huurtoeslag-berekenen/', 'Huurtoeslag berekenen 2026'], ['/zorgtoeslag-berekenen/', 'Zorgtoeslag berekenen 2027 – en 2026']]);
  const r = analyseer({ index, titels, nieuwsteJaar: 2027, nu: NU });
  assert.deepEqual(r.oud.map((o) => o.slug), ['/huurtoeslag-berekenen/']);
  assert.ok(r.momenten.some((m) => m.pagina === '/toeslagen-2027/' && m.bestaat));
  assert.ok(r.momenten.some((m) => m.pagina === '/zorgverzekering-overstappen/' && !m.bestaat));
  for (const k of KALENDER) assert.ok(k.maanden.every((m) => m >= 1 && m <= 12));
  const md = rapportMarkdown(r, { metHelder: false });
  assert.match(md, /GOATCOUNTER_TOKEN/);
  assert.match(md, /huurtoeslag-berekenen/);
});
