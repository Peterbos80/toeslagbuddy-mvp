import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { kalender } from '../social/content.js';
import { facebookFeed, fbBeeld, fbDia, fbTekst, inFeed, PER_MAAND } from '../social/feed.js';

const url = 'https://www.toeslagbuddy.nl';
const posts = kalender('2026-10-05', { van: '2026-12-21', tot: '2027-06-30', url });

test('Facebook-feed: alleen berichten tot en met vandaag, nieuwste eerst, elk maar één keer', () => {
  const xml = facebookFeed(posts, { url, vandaag: '2026-12-28' });
  const ids = [...xml.matchAll(/<guid[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.match(ids[0], /2026-12-28$/);
  assert.ok(!ids.some((i) => i.endsWith('2026-12-30')), 'morgen staat er nog niet in');
  assert.equal(new Set(ids).size, ids.length);
  assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;|quot;)/);
});

test('Facebook-feed: past altijd in het gratis pakket van IFTTT (31 dagen achter elkaar)', () => {
  const dagen = kalender('2026-10-05', { van: '2026-12-21', tot: '2028-12-31', url }).filter(inFeed).map((p) => Date.parse(p.datum) / 864e5);
  for (const d of dagen) assert.ok(dagen.filter((e) => e >= d && e < d + 31).length <= PER_MAAND);
  assert.ok(dagen.length > 330, 'nog steeds ruim drie berichten per week');
});

test('Facebook-feed: elk bericht heeft een adres en een beeld, zonder Swipe of bio', () => {
  for (const p of posts) {
    assert.match(fbTekst(p), /www\.toeslagbuddy\.nl/, p.id);
    assert.doesNotMatch(fbTekst(p), /swipe|\bbio\b/i, p.id);
    if (p.type === 'video') {
      assert.ok(existsSync(new URL(`../public${fbBeeld(p, url).replace(url, '')}`, import.meta.url)), fbBeeld(p, url));
      assert.doesNotMatch(fbTekst(p), /met ondertitels/);
    } else assert.doesNotMatch(fbDia(p).sub || '', /swipe|→/i, p.id);
  }
});
