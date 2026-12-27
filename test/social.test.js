import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vernieuwToken, conceptUploaden } from '../social/tiktok.js';
import { kalender, seizoenPost } from '../social/content.js';
import { readFileSync, existsSync } from 'node:fs';
import { updates, tiktokScripts, VERBODEN } from '../social/updates.js';

test('social: kalender heeft 4 posts per week met geldige teksten', () => {
  const posts = kalender('2026-10-05', 6);
  assert.equal(posts.length, 24);
  // Buiten het seizoen: de eerste 6 weken geen dubbele carrousels
  const carrousels = posts.filter((p) => p.type !== 'video');
  assert.equal(new Set(carrousels.map((p) => p.id)).size, carrousels.length);
  for (const p of posts) {
    assert.ok(p.caption.length < 2200, 'Instagram-limiet 2.200 tekens');
    assert.ok((p.caption.match(/#/g) || []).length <= 30, 'max. 30 hashtags');
    if (p.type === 'video') assert.match(p.video, /\/video\/uitleg\/[a-z-]+-verticaal\.mp4$/);
    else assert.ok(p.slides.length >= 2 && p.slides.length <= 10, 'carrousel 2–10 slides');
  }
  // Rekenvoorbeelden zijn altijd als fictief gemarkeerd
  for (const p of posts.filter((p) => p.type === 'rekenvoorbeeld')) {
    assert.ok(p.slides.some((s) => s.label === 'Rekenvoorbeeld · fictief'));
  }
});

test('social: TikTok-concept wordt correct aangevraagd', async () => {
  const verzoeken = [];
  const nep = async (url, opties) => {
    verzoeken.push({ url, opties });
    if (url.endsWith('/oauth/token/')) return { ok: true, json: async () => ({ access_token: 'abc' }) };
    return { ok: true, json: async () => ({ data: { publish_id: 'p1' }, error: { code: 'ok' } }) };
  };
  const token = await vernieuwToken({ clientKey: 'k', clientSecret: 's', refreshToken: 'r' }, nep);
  const id = await conceptUploaden('https://www.toeslagbuddy.nl/social/x/video.mp4', token, nep);
  assert.equal(id, 'p1');
  assert.match(verzoeken[1].url, /\/post\/publish\/inbox\/video\/init\/$/);
  assert.equal(verzoeken[1].opties.headers.Authorization, 'Bearer abc');
  assert.deepEqual(JSON.parse(verzoeken[1].opties.body), { source_info: { source: 'PULL_FROM_URL', video_url: 'https://www.toeslagbuddy.nl/social/x/video.mp4' } });
});

test('social: TikTok-fout wordt doorgegeven', async () => {
  const nep = async () => ({ ok: false, json: async () => ({ error: { code: 'access_token_invalid' } }) });
  await assert.rejects(conceptUploaden('https://x/v.mp4', 't', nep), /access_token_invalid/);
});

test('social: persona-updates passen op X en volgen de spelregels', () => {
  assert.ok(updates.length >= 12);
  for (const u of updates) {
    assert.ok(u.tekst.length <= 280, `te lang voor X: ${u.tekst.slice(0, 40)}`);
    for (const v of VERBODEN) assert.ok(!v.test(u.tekst), `spelregel geschonden: ${u.tekst.slice(0, 40)}`);
  }
  for (const t of tiktokScripts) assert.ok(t.hook && t.beats.length >= 3 && t.cta);
});

test('social: de kalender loopt door, volgt het seizoen en laat agent-posts voorgaan', () => {
  // Ver na de start (geen einde meer)
  const later = kalender('2026-10-05', { van: '2027-08-02', tot: '2027-08-29' });
  assert.equal(later.length, 16);
  // Overstapseizoen: om de week een seizoenspost op woensdag
  const nov = kalender('2026-10-05', { van: '2026-11-16', tot: '2026-12-13' });
  assert.ok(nov.some((p) => p.id === 'seizoen-overstappen-2026'));
  assert.equal(seizoenPost(new Date('2027-06-15T12:00:00Z')), null);
  // Posts van de AI-agent gaan voor op hun datum
  const extra = [{ datum: '2026-11-25', id: 'agent-test', slides: [{ soort: 'haak', titel: 'x' }, { soort: 'cta', titel: 'y' }], caption: 'z' }];
  const metExtra = kalender('2026-10-05', { van: '2026-11-23', tot: '2026-11-29', extra });
  assert.equal(metExtra.find((p) => p.datum === '2026-11-25').id, 'agent-test');
  // Alle video's in de rotatie bestaan echt
  for (const p of kalender('2026-10-05', 8).filter((p) => p.type === 'video')) {
    assert.ok(existsSync(new URL(`../public${p.video.replace('https://www.toeslagbuddy.nl', '')}`, import.meta.url)), p.video);
  }
});

test('social: extra.json van de agent is geldig', () => {
  const extra = JSON.parse(readFileSync(new URL('../social/extra.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(extra));
  for (const p of extra) {
    assert.match(p.datum, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert.ok(p.slides.length >= 2 && p.slides.length <= 10);
    assert.ok(p.caption.length < 2200 && (p.caption.match(/#/g) || []).length <= 30);
    assert.doesNotMatch(JSON.stringify(p), /belastingdienst\.nl\/.*logo|Rijksoverheid-logo/i);
  }
});

test('social: het totaal is precies de som van de bedragen in het bericht', () => {
  const getal = (t) => Number(t.replace(/\D/g, ''));
  for (const p of kalender('2026-10-05', 40).filter((p) => p.type === 'rekenvoorbeeld')) {
    const delen = [...p.caption.matchAll(/✅ [^:]+: €\s?([\d.]+) p\/m/g)].map((m) => getal(m[1]));
    const totaal = getal(p.caption.match(/Totaal: €\s?([\d.]+) per maand/)[1]);
    assert.equal(delen.reduce((a, b) => a + b, 0), totaal, p.id);
  }
});
