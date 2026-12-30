// BriefBuddy is verweven met de rest: elke pagina waar een brief bij hoort, wijst er één keer naar,
// en BriefBuddy kent de brieven van die afzender echt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { NAAR_BRIEF, naarBrief } from '../src/site/naar-brief.js';
import { soortenVan } from '../src/calc/brieflezer.js';

const pagina = (pad) => readFileSync(new URL(`../dist${pad}index.html`, import.meta.url), 'utf8');

test('naar BriefBuddy: elke regeling met een brief wijst ernaar, precies één keer', { skip: !existsSync('dist/index.html') }, () => {
  for (const [pad, [vraag, afzender]] of Object.entries(NAAR_BRIEF)) {
    assert.ok(soortenVan(afzender).length, `${pad}: BriefBuddy kent geen brieven van ${afzender}`);
    assert.ok(vraag.length <= 45, `${pad}: korte vraag`);
    const h = pagina(pad).match(/<main[\s\S]*<\/main>/)[0];
    assert.ok(h.includes('href="/brief-uitleggen/'), pad);
    assert.ok(h.split('class="brief-link"').length <= 2, `${pad}: hoogstens één regel`);
  }
  assert.equal(naarBrief('/zorgtoeslag-berekenen/', '<a href="/brief-uitleggen/">'), '', 'geen tweede verwijzing');
  assert.equal(naarBrief('/privacy/'), '');
});

test('verweven: Radar, Mijn Buddy, Helder, kluis en hulpverleners wijzen naar BriefBuddy, en BriefBuddy wijst terug', { skip: !existsSync('dist/index.html') }, () => {
  for (const pad of ['/', '/toeslagenradar/', '/mijn-buddy/', '/vraag/', '/documentenkluis/', '/hulpverleners/', '/toeslag-terugbetalen/']) assert.match(pagina(pad).match(/<main[\s\S]*<\/main>/)[0], /href="\/brief-uitleggen\//, pad);
  const bb = pagina('/brief-uitleggen/');
  assert.match(bb, /href="\/toeslagenradar\//);
  assert.match(bb, /href="\/brief-maken\//);
  assert.match(bb, /href="\/mijn-buddy\//);
});

test('bij een brief wijst de zijbalk naar hulp bij brieven, niet naar rekenhulpen', { skip: !existsSync('dist/index.html') }, () => {
  for (const pad of ['/brief-uitleggen/', '/brief-maken/', '/brief-incassobureau/', '/bezwaar-woz-waarde/']) {
    const zij = pagina(pad).match(/<aside class="zij">[\s\S]*?<\/aside>/)[0];
    assert.match(zij, /Hulp bij je brief/, pad);
    assert.ok(!zij.includes(`href="${pad}"`), `${pad}: geen link naar zichzelf`);
    for (const [, u] of zij.matchAll(/href="(\/[a-z-]+\/)"/g)) assert.ok(existsSync(`dist${u}index.html`), u);
  }
});
