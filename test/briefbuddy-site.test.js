// BriefBuddy is overal hetzelfde: één naam, één volgorde en werkende links. Een pagina
// die over brieven gaat, verwijst er ook naar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { routeVoor, wensen } from '../src/calc/briefbuddy.js';

const DIST = new URL('../dist/', import.meta.url).pathname;
const paginas = [];
(function loop(map) {
  for (const n of readdirSync(map)) {
    const p = join(map, n);
    if (statSync(p).isDirectory()) loop(p);
    else if (n === 'index.html') {
      const html = readFileSync(p, 'utf8');
      if (!/http-equiv="refresh"/.test(html)) paginas.push({ url: `/${p.slice(DIST.length, -10)}`, html, hoofd: (html.match(/<main[\s\S]*?<\/main>/) || [''])[0] });
    }
  }
})(DIST);
const zichtbaar = (h) => h.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('één naam: nergens meer brievenmaker of een eigen naam per pagina', () => {
  for (const p of paginas) assert.doesNotMatch(zichtbaar(p.html), /brievenmaker|Bezwaarbrief maken\b/i, p.url);
  for (const map of ['public/js', 'src/calc']) for (const n of readdirSync(new URL(`../${map}/`, import.meta.url)).filter((x) => x.endsWith('.js'))) assert.doesNotMatch(readFileSync(new URL(`../${map}/${n}`, import.meta.url), 'utf8'), /brievenmaker/i, n);
});

test('elke pagina die over brieven gaat, verwijst naar BriefBuddy', () => {
  const zonder = ['/stijl/', '/privacy/']; // iconenlijst en juridische tekst
  const mist = paginas.filter((p) => !p.url.startsWith('/en/') && !zonder.includes(p.url))
    .filter((p) => (zichtbaar(p.hoofd).match(/\bbrie(?:f|ven)\b/gi) || []).length >= 2 && !/href="\/brief-(maken|uitleggen)\//.test(p.hoofd));
  assert.deepEqual(mist.map((p) => p.url), []);
});

test('alle links naar brief maken komen op een bestaande keuze uit', () => {
  let n = 0;
  for (const p of paginas) for (const m of p.html.matchAll(/href="(\/brief-maken\/\?[^"]+)"/g)) {
    const q = new URLSearchParams(m[1].replace(/&amp;/g, '&').split('?')[1]);
    const van = q.get('van') || 'toeslagen';
    assert.ok(wensen(van).some(([w]) => w === q.get('wat')) && (van === 'toeslagen' || routeVoor(van, q.get('wat'))), `${p.url}: ${m[1]}`);
    n++;
  }
  assert.ok(n >= 2);
});

test('de drie stappen staan op elke BriefBuddy-pagina, met de juiste stap', () => {
  for (const [url, stap] of [['/brief-uitleggen/', 1], ['/brief-van-toeslagen/', 1], ['/brief-maken/', 2]]) {
    const { html } = paginas.find((p) => p.url === url);
    const balk = html.match(/<nav class="stappenbalk bb-balk"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(balk, url);
    assert.equal((html.match(/class="stappenbalk/g) || []).length, 1, `${url}: één stappenbalk`);
    assert.match(balk, new RegExp(`class="sb-stap nu"><a href="[^"]+" aria-current="step"><span class="sb-nr">${stap}<`), url);
    assert.match(html, /<a href="\/brief-uitleggen\/"[^>]*>Brief gekregen<small>BriefBuddy /, 'in het menu');
    assert.doesNotMatch(html, /blok-omlaag/, `${url}: naast een brief geen blok over vaste lasten`);
  }
  assert.match(paginas.find((p) => p.url === '/brief-maken/').html, /id="versturen"/);
  assert.ok(existsSync(join(DIST, 'briefbuddy/index.html')), '/briefbuddy/ werkt ook');
});

test('uitleg over AI staat er alleen als het model gekoppeld is', () => {
  // De tests draaien zonder server, dus ook zonder model
  for (const url of ['/brief-maken/', '/privacy/', '/colofon/']) assert.doesNotMatch(zichtbaar(paginas.find((p) => p.url === url).html), /Laat AI dit netjes|AI in BriefBuddy|AI schrijft je verhaal/, url);
});
