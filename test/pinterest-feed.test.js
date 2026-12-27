import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { kalender } from '../social/content.js';
import { pins, pinterestFeed } from '../social/pinterest.js';
import { ALLE_PAGINAS } from '../social/pagina-bij.js';
import { berichtUit, bronVan } from '../public/js/teller.js';
import { verificatie } from '../src/site/vindbaar.js';

const url = 'https://www.toeslagbuddy.nl', nu = Date.parse('2027-02-20T12:00:00Z');
const posts = kalender('2026-10-05', { van: '2026-12-21', tot: '2027-06-30', url });

test('Pinterest-feed: alleen beeld dat blijft kloppen, elk met een eigen pagina en een staand plaatje', () => {
  const l = pins(posts, { url, nu });
  assert.ok(l.length > 7, `${l.length} pins`);
  assert.equal(new Set(l.map((p) => p.id)).size, l.length);
  for (const p of l) {
    assert.doesNotMatch(p.id, /^(mening|seizoen|video|extra)/, 'geen standpunt, deadline of stilstaande video');
    assert.doesNotMatch(`${p.titel} ${p.tekst}`, /bio\b|swipe|link hier/i, 'geen verwijzing die alleen op Instagram klopt');
    assert.ok(Date.parse(p.tijd) <= nu && p.titel.length > 8 && p.tekst.length > 20, p.id);
    assert.ok(ALLE_PAGINAS.includes(p.pad) || existsSync(`dist${p.pad}index.html`), p.pad);
    if (p.beeld.includes('/beeld/')) assert.ok(existsSync(`public${p.beeld.slice(url.length)}`), p.beeld);
  }
});
test('Pinterest-feed: geldige RSS 2.0, link op het eigen domein en als Pinterest te tellen', () => {
  const xml = pinterestFeed(posts, { url, nu });
  assert.match(xml, /<rss version="2\.0"/);
  assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;|quot;)/);
  const items = xml.split('<item>').slice(1);
  for (const i of items) {
    const link = i.match(/<link>([^<]+)/)[1].replace(/&amp;/g, '&');
    assert.ok(link.startsWith(`${url}/`));
    assert.equal(bronVan({ verwijzer: '', zoek: new URL(link).search, host: 'www.toeslagbuddy.nl' }), 'pinterest');
    assert.equal(berichtUit(new URL(link).search), new URL(link).searchParams.get('bericht'), 'elk bericht is apart te tellen');
    assert.ok(i.match(/<title>([^<]*)/)[1].replace(/&\w+;/g, '&').length <= 100);
    assert.match(i, /<enclosure url="https:[^"]+\.jpg" type="image\/jpeg"/);
  }
});
test('Pinterest kan het domein controleren met de code in de instellingen', () => {
  assert.match(verificatie({ vindbaar: { extra: [{ name: 'p:domain_verify', content: '0123456789abcdef' }] } }), /<meta name="p:domain_verify" content="0123456789abcdef">/);
  assert.equal(verificatie({ vindbaar: { extra: [{ name: 'x"><script', content: '0123456789abcdef' }] } }), '');
});
