import test from 'node:test';
import assert from 'node:assert/strict';
import { koppeling, laatsteBerichten, verslag, voorFacebook } from '../social/meta.js';
import { kalender } from '../social/content.js';

const nep = (antwoorden) => async (url, o) => {
  assert.ok(!url.includes('geheim'), 'het token staat nooit in een adres');
  assert.match(o.headers.Authorization, /^Bearer /);
  const [status, d] = antwoorden[url.includes('/me/accounts') ? 'accounts' : url.includes('/me/permissions') ? 'rechten' : 'me'] || [200, {}];
  return new Response(JSON.stringify(d), { status });
};
const insta = { id: '178', username: 'toeslagbuddy' };

test('één sleutel van de pagina is genoeg voor Facebook en Instagram', async () => {
  const k = await koppeling({ FB_PAGE_TOKEN: ' geheim ' }, nep({ me: [200, { id: '61', name: 'Toeslagbuddy', instagram_business_account: insta }] }));
  assert.deepEqual([k.pagina, k.instagram], [{ id: '61', naam: 'Toeslagbuddy', token: 'geheim' }, { id: '178', naam: 'toeslagbuddy', token: 'geheim' }]);
  assert.ok(!verslag(k).join().includes('geheim'));
  const lang = `EAA${'x1Z'.repeat(20)}`;
  const geplakt = await koppeling({ FB_PAGE_TOKEN: `{ "data": [ { "access_token": "${lang}", "name": "Toeslagbuddy" } ] }` }, nep({ me: [200, { id: '61', name: 'Toeslagbuddy' }] }));
  assert.equal(geplakt.pagina.token, lang);
  const zonder = await koppeling({ FB_PAGE_TOKEN: 'geheim' }, nep({ me: [200, { id: '61', name: 'Toeslagbuddy' }] }));
  assert.equal(zonder.instagram, null);
  assert.match(verslag(zonder).join('\n'), /✓ Facebook[\s\S]*– Instagram/);
});

test('token van een persoon: de pagina wordt gevonden, met waarschuwing', async () => {
  const persoon = [400, { error: { code: 100, message: 'nonexisting field' } }];
  const k = await koppeling({ FB_PAGE_TOKEN: 'geheim' }, nep({ me: persoon, accounts: [200, { data: [{ id: '1', name: 'Anders', access_token: 'a' }, { id: '61', name: 'Toeslagbuddy', access_token: 'p' }] }] }));
  assert.equal(k.pagina.token, 'p');
  assert.match(verslag(k).join('\n'), /60 dagen/);
  assert.match((await koppeling({ FB_PAGE_TOKEN: 'geheim' }, nep({ me: persoon, accounts: [200, { data: [] }] }))).fout, /geen toegang/);
  const pagina = [200, { data: [{ id: '61', name: 'Toeslagbuddy', access_token: 'p' }] }];
  const zonderRecht = [200, { data: [{ permission: 'pages_show_list', status: 'granted' }, { permission: 'pages_manage_posts', status: 'declined' }] }];
  assert.match((await koppeling({ FB_PAGE_TOKEN: 'geheim' }, nep({ me: persoon, accounts: pagina, rechten: zonderRecht }))).fout, /pages_manage_posts/);
});

test('verlopen sleutel, geen sleutel en losse nummers van vroeger', async () => {
  assert.match((await koppeling({ FB_PAGE_TOKEN: 'geheim' }, nep({ me: [400, { error: { code: 190, message: 'expired' } }] }))).fout, /verlopen/);
  assert.match(verslag(await koppeling({}, null)).join('\n'), /ontbreekt/);
  const oud = await koppeling({ FB_PAGE_ID: '61', FB_PAGE_TOKEN: 'geheim', IG_USER_ID: '178', IG_ACCESS_TOKEN: 'i' }, null);
  assert.deepEqual([oud.pagina.id, oud.instagram.token], ['61', 'i']);
});

test('Facebook krijgt een echte link in het bericht, en geen enkel voorbeeld eindigt op € 0', () => {
  for (const p of kalender('2026-10-05', 40)) {
    const t = voorFacebook(p.caption);
    assert.doesNotMatch(t, /\bbio\b/i, `${p.id}: ${t.slice(0, 80)}`);
    assert.equal(t.split('www.toeslagbuddy.nl').length, 2, p.id);
    assert.ok((t.match(/#/g) || []).length <= 3, p.id);
    assert.doesNotMatch(p.caption, /Totaal: € 0\b/, p.id);
  }
});

test('laatste berichten op de pagina: alleen wat openbaar op de pagina staat, nooit het token', async () => {
  const b = await laatsteBerichten({ id: '61', token: 'geheim' }, {}, nep({ me: [200, { data: [{ created_time: 't', message: 'Kop\n\nTekst', is_published: true, full_picture: 'x' }] }] }));
  assert.deepEqual(b, [{ tijd: 't', tekst: 'Kop', regels: 2, foto: true, openbaar: true }]);
});

test('koppeling: zegt wanneer de sleutel verliep, en pakt uit een lijst de goede pagina', async () => {
  const verlopen = async () => ({ ok: false, status: 400, json: async () => ({ error: { code: 190, error_subcode: 463, message: 'Error validating access token: Session has expired on Sunday, 27-Dec-26 09:00:00 PST. The current time is Sunday, 27-Dec-26 09:01:00 PST.' } }) });
  assert.equal((await koppeling({ FB_PAGE_TOKEN: 'x' }, verlopen)).fout, 'de sleutel is verlopen op Sunday, 27-Dec-26 09:00:00');
  let gebruikt = '';
  const a = `EAA${'a'.repeat(40)}`, b = `EAA${'b'.repeat(40)}`;
  const k = await koppeling({ FB_PAGE_TOKEN: JSON.stringify({ data: [{ name: 'Andere pagina', access_token: a }, { name: 'Toeslagbuddy', access_token: b }] }) }, async (_, o) => { gebruikt = o.headers.Authorization; return { ok: true, json: async () => ({ id: '1', name: 'Toeslagbuddy' }) }; });
  assert.equal(gebruikt, `Bearer ${b}`);
  assert.equal(k.pagina.token, b);
  assert.deepEqual(k.let, [], 'het token van de pagina geeft geen waarschuwing');
});
