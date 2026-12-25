// Vindbaarheid als regressietest: titels, omschrijvingen, koppen, canonieke
// adressen, interne links en een eerlijke wijzigingsdatum. Faalt dit, dan gaat
// de site niet live.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inhoudAfdruk, wijzigingsdatums } from '../src/site/vindbaar.js';
import { verschil } from '../scripts/indexnow.js';

const skip = !existsSync('dist/sitemap.xml') && 'eerst bouwen';
const slugs = skip ? [] : [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
const lees = (s) => readFileSync(`dist${s}index.html`, 'utf8');
const plat = (t) => t.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&euro;/g, '€').replace(/&nbsp;/g, ' ');

test('elke pagina: titel en omschrijving passen in het zoekresultaat en zijn uniek', { skip }, () => {
  const titels = new Map(), oms = new Map(), fout = [];
  for (const s of slugs) {
    const h = lees(s);
    const t = plat((h.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''), d = plat((h.match(/name="description" content="([^"]*)"/) || [])[1] || '');
    if (t.length < 15 || t.length > 62) fout.push(`${s} titel ${t.length}: ${t}`);
    if (d.length < 70 || d.length > 162) fout.push(`${s} omschrijving ${d.length}: ${d}`);
    if (titels.has(t)) fout.push(`${s} zelfde titel als ${titels.get(t)}`);
    if (oms.has(d)) fout.push(`${s} zelfde omschrijving als ${oms.get(d)}`);
    titels.set(t, s); oms.set(d, s);
  }
  assert.deepEqual(fout, []);
});

test('elke pagina: één h1, juiste canonical, taal, gestructureerde gegevens en niet op noindex', { skip }, () => {
  const fout = [];
  for (const s of slugs) {
    const h = lees(s);
    if ((h.match(/<h1[\s>]/g) || []).length !== 1) fout.push(`${s}: geen of meer h1`);
    if (!h.includes(`<link rel="canonical" href="https://www.toeslagbuddy.nl${s}"`)) fout.push(`${s}: canonical`);
    if (!/<html[^>]* lang="(nl|en)"/.test(h)) fout.push(`${s}: taal`);
    if (!h.includes('application/ld+json')) fout.push(`${s}: gestructureerde gegevens`);
    if (/<meta name="robots" content="[^"]*noindex/.test(h)) fout.push(`${s}: noindex in de sitemap`);
    for (const [, a] of h.matchAll(/<img\b([^>]*)>/g)) if (!/\balt=/.test(a)) fout.push(`${s}: afbeelding zonder alt`);
    for (const [, j] of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(j); } catch { fout.push(`${s}: kapotte ld+json`); }
  }
  assert.deepEqual(fout, []);
});

test('geen wezen: elke pagina wordt vanaf minstens drie andere pagina\'s gelinkt, en vanuit de tekst waar dat telt', { skip }, () => {
  const alle = new Map(slugs.map((s) => [s, 0])), tekst = new Map(slugs.map((s) => [s, 0]));
  for (const s of slugs) {
    const h = lees(s), main = (h.match(/<main[\s\S]*?<\/main>/) || [''])[0];
    const uit = (x) => new Set([...x.matchAll(/href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((u) => u !== s));
    for (const u of uit(h)) if (alle.has(u)) alle.set(u, alle.get(u) + 1);
    for (const u of uit(main)) if (tekst.has(u)) tekst.set(u, tekst.get(u) + 1);
  }
  assert.deepEqual([...alle].filter(([, n]) => n < 3).map(([s]) => s), []);
  const belangrijk = ['/uitbetaaldatum-toeslagen/', '/samenwonen-toeslagen/', '/uit-elkaar-toeslagen/', '/toeslagpartner/', '/inkomensgrenzen-toeslagen/', '/brief-van-toeslagen/', '/alle-regelingen/', '/eigen-risico-berekenen/', '/verhuizen-checklist/', '/en/payment-dates/'];
  for (const s of belangrijk) assert.ok(tekst.get(s) >= 2, `${s}: ${tekst.get(s)} links vanuit de tekst`);
});

test('wijzigingsdatum: alleen als we hem echt weten', () => {
  const nu = { '/a/': '1', '/b/': '2', '/c/': '3', '/d/': '4' };
  assert.deepEqual(wijzigingsdatums(nu, null, '2026-12-25'), {}, 'zonder vorige stand geen datum');
  assert.deepEqual(wijzigingsdatums(nu, { paginas: { '/a/': 'x' } }, '2026-12-25'), { '/b/': '2026-12-25', '/c/': '2026-12-25', '/d/': '2026-12-25' }, 'nieuwe pagina\'s wel, bestaande onbekend');
  const vorige = { paginas: { '/a/': 'x', '/b/': 'x', '/c/': 'x' }, inhoud: { '/a/': '1', '/b/': '9', '/c/': '3' }, datums: { '/a/': '2026-12-01', '/b/': '2026-12-01' } };
  assert.deepEqual(wijzigingsdatums(nu, vorige, '2026-12-25'), { '/a/': '2026-12-01', '/b/': '2026-12-25', '/d/': '2026-12-25' });
});

test('inhoudsafdruk: een ander menu of een andere versie is geen wijziging, andere tekst wel', () => {
  const p = (menu, tekst) => `<title>T</title><header>${menu}</header><main><nav>${menu}</nav><p>${tekst}</p><script src="/js/a.js?v=${menu}"></script></main>`;
  assert.equal(inhoudAfdruk(p('oud', 'zelfde')), inhoudAfdruk(p('nieuw', 'zelfde')));
  assert.notEqual(inhoudAfdruk(p('oud', 'zelfde')), inhoudAfdruk(p('oud', 'anders')));
});

test('IndexNow: gewijzigd, nieuw én verdwenen', () => {
  assert.deepEqual(verschil({ '/a/': '1', '/b/': '2', '/weg/': '3' }, { '/a/': '1', '/b/': '9', '/nieuw/': '4' }), ['/b/', '/nieuw/', '/weg/']);
});
