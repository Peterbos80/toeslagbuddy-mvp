// Bewaakt de vaste regels voor het ontwerp (docs/ontwerp.md), zodat de site rustig blijft als er iets bij komt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const css = ['src/site/ontwerp.css', 'src/site/styles.css', 'src/site/css/familie.css', 'src/site/css/vergelijker.css'].map((p) => [p, readFileSync(p, 'utf8')]);
const regels = (patroon) => css.flatMap(([p, s]) => s.split('\n').flatMap((r, i) => [...r.matchAll(patroon)].map((m) => [m[1], `${p}:${i + 1}`])));

test('ontwerp: vaste trap van lettergroottes', () => {
  const trap = new Set(['.8', '.875', '1', '1.125', '1.25', '1.5', '1.8', '2.1']);
  const klein = new Set(['.7', '.68', '.57']); // kleine letters in de disclaimer, één getal in een icoon, 'fictie' bij een verhaal
  const fout = regels(/font-size: ?(\d*\.?\d+)rem/g).filter(([m]) => !trap.has(m) && !klein.has(m) && Number(m) < 2.4);
  assert.deepEqual(fout, [], 'gebruik een maat uit docs/ontwerp.md');
});

test('ontwerp: drie soorten hoeken, plus rond voor labels', () => {
  const fout = regels(/border-radius: ?(\d+)px(?=[;} ]*[;}])/g).filter(([m]) => Number(m) > 6 && m !== '999');
  assert.deepEqual(fout, [], 'gebruik --radius-s, --radius of --radius-l');
});

test('ontwerp: gewone kaarten hebben een rand en geen schaduw', () => {
  const thema = css[0][1].match(/--schaduw: ([^;]+);/g);
  assert.equal(thema.length, 2);
  assert.ok(thema.every((r) => r === '--schaduw: none;'), thema.join(' '));
});

test('ontwerp: elke variabele in de stijl bestaat', () => {
  const alles = css.map(([, s]) => s).join('\n');
  const inCode = ['src/site', 'public/js'].flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(d, f), 'utf8'))).join('\n') + readFileSync('build.js', 'utf8');
  const gebruikt = new Set([...alles.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]));
  const mis = [...gebruikt].filter((v) => !new RegExp(`${v}["']?\\s*:`).test(alles) && !inCode.includes(v));
  assert.deepEqual(mis, [], 'een onbekende variabele geeft een verkeerde letter of kleur');
});

test('ontwerp: eigen iconen, geen emoji', () => {
  const mappen = ['src/site', 'src/i18n', 'public/js'];
  const fout = mappen.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).filter((f) => /[\u{1F300}-\u{1FAFF}]/u.test(readFileSync(join(d, f), 'utf8'))).map((f) => `${d}/${f}`));
  assert.deepEqual(fout, []);
});

test('elk gebruikt icoon bestaat', () => {
  const lees = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), er = new Set([...lees('public/img/iconen.svg').matchAll(/id="([a-z-]+)"/g)].map((m) => m[1])), mis = new Set();
  for (const f of readdirSync(new URL('../dist', import.meta.url), { recursive: true }).filter((x) => x.endsWith('.html'))) for (const [, i] of lees(`dist/${f}`).matchAll(/iconen\.svg#([a-z-]+)/g)) if (!er.has(i)) mis.add(`${f}: ${i}`);
  assert.deepEqual([...mis], []);
});
