import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kalender } from '../social/content.js';
import { fotoVoorPost } from '../social/foto-bij.js';
import { MENINGEN } from '../social/meningen.js';
import { facebookFeed, fbBeeld, fbDia, fbTekst, inFeed, nietGeplaatst, PER_MAAND } from '../social/feed.js';

const url = 'https://www.toeslagbuddy.nl';
const posts = kalender('2026-10-05', { van: '2026-12-21', tot: '2027-06-30', url });

test('Facebook-feed: alleen berichten sinds de start en tot en met vandaag, nieuwste eerst, elk maar één keer', () => {
  const ids = (nu) => [...facebookFeed(posts, { url, nu: Date.parse(nu) }).matchAll(/<guid[^>]*>([^<]+)</g)].map((m) => m[1]);
  const proef = 'flex-2-2026-12-28', deadline = 'seizoen-31december-2026-2026-12-30-b', boete = 'mening-boete-2027-01-02';
  assert.deepEqual(ids('2026-12-26T12:00:00Z'), []);
  assert.deepEqual(ids('2026-12-27T16:50:00Z'), [proef], 'de proef: het bericht van maandag staat er een dag eerder in');
  assert.deepEqual(ids('2026-12-27T18:10:00Z'), [deadline, proef], 'de deadline van 31 december ook');
  assert.deepEqual(ids('2026-12-30T12:00:00Z'), [boete, deadline, proef], 'en ze komen niet nog een keer');
  assert.deepEqual(ids('2027-01-01T04:59:00Z'), [boete, deadline, proef], 'nog niet: het tijdstip ligt in de toekomst');
  assert.equal(ids('2027-01-01T05:15:00Z')[0], 'video-toeslagen-2027-01-01', 'wel bij de dagelijkse publicatie');
  const nu = Date.parse('2027-02-01T05:15:00Z');
  const xml = facebookFeed(posts, { url, nu });
  for (const [, t] of xml.matchAll(/<pubDate>([^<]+)</g)) assert.ok(Date.parse(t) <= nu, t);
  const links = [...xml.matchAll(/<link>([^<]+\?bericht=[^<]+)</g)].map((m) => m[1]);
  assert.equal(new Set(links).size, 10, 'elk bericht heeft een eigen adres');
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
    assert.equal(fbBeeld(p, url), `${url}/social/${p.id}/facebook.jpg`);
    assert.doesNotMatch(fbDia(p).sub || '', /swipe|→/i, p.id);
    if (p.type === 'video') {
      assert.doesNotMatch(fbTekst(p), /met ondertitels/);
      assert.doesNotMatch(fbDia(p).titel, /🎬/u);
      assert.ok(fotoVoorPost(p), `${p.id} heeft een foto nodig`);
    }
  }
});

test('Facebook: een bericht dat na zes uur niet op de pagina staat, valt op', () => {
  const nu = (t) => Date.parse(t);
  const ids = (l) => l.map((p) => p.id).filter((id) => id !== 'mening-boete'); // die ging op 30 december
  assert.deepEqual(ids(nietGeplaatst(posts, [], nu('2027-01-01T08:00:00Z'))).includes('video-toeslagen'), false, 'binnen de marge nog geen alarm');
  assert.deepEqual(ids(nietGeplaatst(posts, [], nu('2027-01-01T17:00:00Z'))), ['video-toeslagen']);
  const p = posts.find((x) => x.id === 'video-toeslagen' && x.datum === '2027-01-01');
  assert.deepEqual(ids(nietGeplaatst(posts, [{ tekst: fbTekst(p).split('\n')[0].slice(0, 90) }], nu('2027-01-01T17:00:00Z'))), []);
  assert.deepEqual(ids(nietGeplaatst(posts, [{ tekst: fbTekst(p).replace(/\n+/g, ' ') }], nu('2027-01-01T17:00:00Z'))), [], 'ook als de regels aan elkaar zijn geplakt');
  assert.equal(nietGeplaatst(posts, [{ tekst: fbTekst(p), tijd: '2026-11-01T09:00:00+0000' }], nu('2027-01-01T17:00:00Z')).length, 2, 'een oud bericht met dezelfde tekst telt niet');
  assert.equal(nietGeplaatst(posts, [{ tekst: '' }], nu('2027-01-01T17:00:00Z')).length, 2, 'een bericht zonder tekst (profielfoto) telt niet');
});

test('Facebook-beeld: tekst blijft ruim binnen het deel dat Facebook altijd laat zien', () => {
  const css = readFileSync(new URL('../social/render.js', import.meta.url), 'utf8').match(/function facebookHtml[\s\S]*?\n}/)[0];
  const [, zij, onder] = css.match(/\.t\{padding:\d+px (\d+)px (\d+)px/).map(Number);
  assert.ok(zij >= 0.16 * 1080, 'op 27 december viel 12% van elke zijkant weg');
  assert.ok(onder >= 0.1 * 1350, 'een vierkante uitsnede laat 10% onderaan weg');
});

test('meningen: elke week één, herkenbaar als mening, met bron bij elk getal en zonder partij of persoon', () => {
  const alle = kalender('2026-10-05', { van: '2027-01-01', tot: '2027-04-30', url });
  const m = alle.filter((p) => p.type === 'mening');
  assert.equal(m[0].id, 'mening-boete');
  assert.ok(m.length >= 16 && m.length <= 18, `${m.length} in 17 weken`);
  assert.equal(new Set(m.slice(0, MENINGEN.length).map((p) => p.id)).size, MENINGEN.length, 'pas herhalen als alles is geweest');
  for (const p of MENINGEN) {
    assert.equal(p.slides[0].label, 'Onze mening');
    assert.match(p.caption, /Onze mening: /, p.id);
    if (/miljard|680\.000|1 op de|‘niet op korte/.test(p.caption)) assert.match(p.caption, /\nBron: /, p.id);
    if (/680\.000|miljard/.test(p.caption)) assert.match(p.caption, /naar schatting/i, p.id);
    assert.doesNotMatch(p.caption, /\b(VVD|PVV|CDA|D66|GroenLinks|PvdA|SP|BBB|NSC|FvD|JA21|Volt|DENK|ChristenUnie|SGP)\b|minister |ambtenaren/, p.id);
    assert.ok(p.slides[0].titel.length <= 66, p.id);
  }
});
