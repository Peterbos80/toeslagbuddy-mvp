import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { kalender } from '../social/content.js';
import { fotoVoorPost } from '../social/foto-bij.js';
import { MENINGEN } from '../social/meningen.js';
import { ALLE_PAGINAS, paginaVoorPost } from '../social/pagina-bij.js';
import { berichtUit, bronVan } from '../public/js/teller.js';
import { feedFouten, facebookFeed, fbBeeld, fbDia, fbTekst, inFeed, nietGeplaatst, PER_MAAND } from '../social/feed.js';

const url = 'https://www.toeslagbuddy.nl';
const posts = kalender('2026-10-05', { van: '2026-12-21', tot: '2027-06-30', url });

test('Facebook-feed: alleen berichten sinds de start en tot en met vandaag, nieuwste eerst, elk maar één keer', () => {
  const ids = (nu) => [...facebookFeed(posts, { url, nu: Date.parse(nu) }).matchAll(/<guid[^>]*>([^<]+)</g)].map((m) => m[1]);
  const proef = 'flex-2-2026-12-28', deadline = 'seizoen-31december-2026-2026-12-30-b', vanzelf = 'mening-vanzelf-2027-01-02';
  assert.deepEqual(ids('2026-12-26T12:00:00Z'), []);
  assert.deepEqual(ids('2026-12-27T16:50:00Z'), [proef], 'de proef: het bericht van maandag staat er een dag eerder in');
  assert.deepEqual(ids('2026-12-27T18:10:00Z'), [deadline, proef], 'de deadline van 31 december ook');
  assert.deepEqual(ids('2026-12-30T12:00:00Z'), [vanzelf, deadline, proef], 'en ze komen niet nog een keer');
  assert.deepEqual(ids('2027-01-01T04:59:00Z'), [vanzelf, deadline, proef], 'nog niet: het tijdstip ligt in de toekomst');
  assert.equal(ids('2027-01-01T05:15:00Z')[0], 'video-toeslagen-2027-01-01', 'wel bij de dagelijkse publicatie');
  const nu = Date.parse('2027-02-01T05:15:00Z');
  const xml = facebookFeed(posts, { url, nu });
  for (const [, t] of xml.matchAll(/<pubDate>([^<]+)</g)) assert.ok(Date.parse(t) <= nu, t);
  const links = [...xml.matchAll(/<link>([^<]+\?ref=facebook&amp;bericht=[^<]+)</g)].map((m) => m[1]);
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
  const ids = (l) => l.map((p) => p.id).filter((id) => id !== 'mening-vanzelf'); // die ging op 30 december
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
  assert.equal(m[0].id, 'mening-vanzelf');
  assert.ok(m.length >= 16 && m.length <= 18, `${m.length} in 17 weken`);
  assert.equal(new Set(m.slice(0, MENINGEN.length).map((p) => p.id)).size, MENINGEN.length, 'pas herhalen als alles is geweest');
  for (const p of MENINGEN) {
    assert.equal(p.slides[0].label, 'Onze mening');
    assert.match(p.caption, /Onze mening: /, p.id);
    if (/miljard|680\.000|4,6 miljoen|1 op de|‘niet op korte/.test(p.caption)) assert.match(p.caption, /\nBron: /, p.id);
    if (/680\.000|miljard/.test(p.caption)) assert.match(p.caption, /naar schatting/i, p.id);
    if (/plan/i.test(p.slides[0].titel)) assert.match(p.caption, /moeten nog instemmen/, p.id);
    // Zakelijk en niet polariserend (verzoek van de eigenaar, 27 december 2026)
    const alles = [p.caption, ...p.slides.flatMap((d) => [d.titel, d.sub || '', ...(d.lijst || [])])].join('\n');
    assert.doesNotMatch(alles, /\b(VVD|PVV|CDA|D66|GroenLinks|PvdA|SP|BBB|NSC|FvD|JA21|Volt|DENK|ChristenUnie|SGP)\b|minister|ambtena|Den Haag|kabinet|politiek|links, rechts/i, p.id);
    assert.doesNotMatch(alles, /\bstuk\b|kapot|straf|boete|schuld|belachelijk|schande|eens of oneens|voor of tegen|afschaffen|\p{Extended_Pictographic}(?<!👇|👉)/iu, p.id);
    assert.ok(fotoVoorPost(p), `${p.id} heeft een foto`);
    assert.ok(p.slides[0].titel.length <= 66, p.id);
  }
});

test('feed: zonder sleutel van Meta controleren of IFTTT elk bericht en elke foto kan ophalen', async () => {
  const posts = kalender('2026-10-05', { van: '2026-12-28', tot: '2027-01-10', url }), nu = Date.parse('2027-01-04T17:00:00Z');
  const xml = facebookFeed(posts, { url, nu }), jpg = { ok: true, headers: new Headers({ 'content-type': 'image/jpeg' }) };
  const haal = (feed, foto = () => jpg) => async (u) => (/\.xml$/.test(u) ? { ok: true, text: async () => feed } : foto(u));
  assert.deepEqual(await feedFouten(posts, { url, nu, haal: haal(xml) }), []);
  assert.match((await feedFouten(posts, { url, nu, haal: haal('<rss/>') }))[0], /staat niet in de feed/);
  assert.match((await feedFouten(posts, { url, nu, haal: haal(xml, () => ({ ok: false, status: 404 })) }))[0], /foto van .* niet op te halen/);
  assert.deepEqual(await feedFouten(posts, { url, nu, haal: async () => { throw new Error('traag'); } }), ['de feed is niet te openen (geen antwoord binnen 8 seconden)']);
});

test('toon: ook de berichten van de wekelijkse agent zijn zakelijk en wijzen geen schuldige aan', () => {
  const extra = JSON.parse(readFileSync(new URL('../social/extra.json', import.meta.url), 'utf8'));
  for (const p of extra) assert.doesNotMatch(JSON.stringify(p), /\b(VVD|PVV|CDA|D66|GroenLinks|PvdA|BBB|NSC|FvD|JA21|ChristenUnie|SGP)\b|Den Haag|kapot|belachelijk|schande/i, p.id);
});

test('doorklikken: elk bericht linkt bovenaan naar de pagina over dat onderwerp, en die pagina bestaat', () => {
  const alle = [...posts, ...MENINGEN, { id: 'nieuw-van-de-agent', type: 'extra', caption: 'Kop\n\nTekst. Link in bio.', slides: [{ titel: 'Kop' }] }];
  for (const p of alle) {
    const { pad, knop } = paginaVoorPost(p), regels = fbTekst(p).split('\n').filter(Boolean);
    assert.equal(regels[1], `👉 ${knop}: https://www.toeslagbuddy.nl${pad}`, p.id);
    assert.equal(fbTekst(p).split('👉').length, 2, `${p.id}: één pijl, dus één duidelijke volgende stap`);
  }
  for (const p of posts) assert.ok(p.type === 'extra' || paginaVoorPost(p).pad !== '/', p.id);
  if (existsSync(new URL('../dist/index.html', import.meta.url))) for (const pad of ALLE_PAGINAS) {
    const html = readFileSync(new URL(`../dist${pad}index.html`, import.meta.url), 'utf8');
    assert.match(html, /property="og:image" content="https:\/\/www\.toeslagbuddy\.nl\/[^"]+\.(jpg|png)"/, `${pad} heeft een beeld voor de linkkaart`);
    assert.doesNotMatch(html, /http-equiv="refresh"/, `${pad} is geen doorverwijzing`);
  }
  assert.equal(bronVan({ verwijzer: '', zoek: '?ref=facebook&bericht=x', host: 'www.toeslagbuddy.nl' }), 'facebook');
});

test('kalender: een extra bericht op een vrije dag komt erbij, op volgorde', () => {
  const k = kalender('2026-10-05', { van: '2026-12-28', tot: '2027-01-02', url, extra: [{ datum: '2026-12-29', id: 'los', slides: [], caption: 'x' }, { datum: '2027-02-02', id: 'later', slides: [], caption: 'x' }] });
  assert.deepEqual(k.map((p) => p.datum), ['2026-12-28', '2026-12-29', '2026-12-30', '2027-01-01', '2027-01-02']);
});

test('elk bericht op Facebook is apart te tellen, en alleen een eigen bericht', () => {
  const xml = facebookFeed(posts, { url, nu: Date.parse('2027-02-01T05:15:00Z') });
  const l = [...xml.matchAll(/bericht=([^<&]+)/g)].map((m) => m[1]);
  assert.ok(l.length >= 10);
  for (const b of l) assert.equal(berichtUit(`?ref=facebook&bericht=${b}`), b);
  for (const b of ['', 'jan@voorbeeld.nl', 'ik ben Jan 2027', '123456789', 'x'.repeat(90) + '-2027-01-01', '<b>-2027-01-01']) assert.equal(berichtUit(`?bericht=${encodeURIComponent(b)}`), '', b);
});
