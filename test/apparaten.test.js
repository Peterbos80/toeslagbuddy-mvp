// Bewaakt dat de scripts en stijlen ook werken op toestellen die geen update meer krijgen
// (ondergrens: iPhone met iOS 15, Chrome en Firefox van 2022).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { metTerugval, zonderMix } from '../src/site/css-terugval.js';

const DIST = join(import.meta.dirname, '../dist');
const TE_NIEUW = [
  [/\(\?<[=!]/, 'lookbehind in een reguliere expressie (iOS 16.4)'],
  [/\.at\(/, '.at() (iOS 15.4)'],
  [/\bstructuredClone\(/, 'structuredClone (iOS 15.4)'],
  [/^(?![\s\S]*getRandomValues)[\s\S]*randomUUID\(/, 'crypto.randomUUID zonder terugval (iOS 15.4)'],
  [/\.(toSorted|toReversed|toSpliced|findLast|findLastIndex)\(/, 'nieuwe lijstfuncties (iOS 16)'],
  [/\b(Object|Map)\.groupBy\(|Array\.fromAsync\(|Promise\.withResolvers\(/, 'functies uit 2024'],
];

test('scripts die een pagina laadt, gebruiken niets wat iOS 15 niet kent', () => {
  const wachtrij = new Set(), gezien = new Set();
  const loop = (map) => { for (const e of readdirSync(map, { withFileTypes: true })) { const f = join(map, e.name); if (e.isDirectory()) loop(f); else if (f.endsWith('.html')) for (const m of readFileSync(f, 'utf8').matchAll(/<script[^>]*src="\/js\/([\w-]+\.js)/g)) wachtrij.add(m[1]); } };
  loop(DIST);
  const mis = [];
  for (const naam of wachtrij) {
    if (gezien.has(naam) || !existsSync(join(DIST, 'js', naam))) continue;
    gezien.add(naam);
    const code = readFileSync(join(DIST, 'js', naam), 'utf8');
    for (const m of code.matchAll(/(?:from\s*|import\(\s*|import\s*)['"`]\.?\/?(?:js\/)?([\w-]+\.js)/g)) wachtrij.add(m[1]);
    for (const [re, wat] of TE_NIEUW) if (re.test(code)) mis.push(`${naam}: ${wat}`);
  }
  assert.ok(gezien.size > 30, `maar ${gezien.size} scripts gevonden`);
  assert.deepEqual(mis, []);
});

test('kleuren met color-mix hebben een terugval voor oudere browsers', () => {
  assert.equal(zonderMix('1px solid color-mix(in srgb,var(--a) 25%,transparent)'), '1px solid var(--a)');
  assert.equal(zonderMix('color-mix(in srgb,var(--a,#0b7a5e) 7%,var(--bg,#fff))'), 'var(--bg,#fff)');
  const css = metTerugval('.a{color:red;background:color-mix(in srgb,var(--x) 60%,blue)}@media (min-width:1px){.b{border:1px solid color-mix(in srgb,var(--y) 9%,white);top:0}}');
  assert.ok(css.endsWith('@supports not (color:color-mix(in srgb,red 50%,blue)){.a{background:var(--x)}@media (min-width:1px){.b{border:1px solid white}}}'), css);
  for (const f of readdirSync(join(DIST, 'css')).filter((x) => x.endsWith('.css'))) {
    const s = readFileSync(join(DIST, 'css', f), 'utf8');
    const [voor, na = ''] = s.split('@supports not (color:color-mix(in srgb,red 50%,blue))');
    if (voor.includes('color-mix(')) assert.ok(na && !na.includes('color-mix('), f);
    assert.equal((s.match(/{/g) || []).length, (s.match(/}/g) || []).length, `${f}: accolades`);
  }
});

test('elke pagina is in te zoomen en past zich aan het scherm aan', () => {
  for (const f of ['index.html', 'zorgtoeslag-berekenen/index.html', 'widget/kinderopvang/index.html', 'en/index.html']) {
    const v = readFileSync(join(DIST, f), 'utf8').match(/<meta name="viewport" content="([^"]+)"/)[1];
    assert.match(v, /width=device-width/);
    assert.doesNotMatch(v, /user-scalable=no|maximum-scale/);
  }
});
