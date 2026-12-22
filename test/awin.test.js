// Awin-partneragent: keuze, veilige links, feeds en de hele run met een nep-API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { kies, plan, vergoeding, veiligeAwinLink, standaardLink, feedUrls, voerUit, maakClient } from '../scripts/partners/awin.js';
import { koppelPartners } from '../src/site/partners.js';
import { feedLijst } from '../scripts/deals/bronnen/feed-hulp.js';

const TOKEN = 'awin-token-geheim-9876';
const stil = () => {};
const prog = (id, name, extra = {}) => ({ id, name, displayUrl: `https://${name.toLowerCase().replace(/\W/g, '')}.example`, description: extra.omschrijving || '', clickThroughUrl: `http://www.awin1.com/awclick.php?mid=${id}&id=777`, status: 'Active', ...extra });

function nepAwin(routes) {
  const verzoeken = [];
  const haal = async (url, o = {}) => {
    const u = new URL(url);
    const sleutel = `${o.method || 'GET'} ${u.origin}${u.pathname}${u.searchParams.get('relationship') ? `?${u.searchParams.get('relationship')}` : ''}`;
    verzoeken.push({ url, sleutel, ...o, query: Object.fromEntries(u.searchParams) });
    const r = routes[sleutel] ?? routes[`${o.method || 'GET'} ${u.origin}${u.pathname}`];
    if (!r) return new Response(JSON.stringify({ error: `onbekend ${TOKEN}` }), { status: 404 });
    const v = typeof r === 'function' ? r(o, u) : r;
    return new Response(typeof v.body === 'string' ? v.body : JSON.stringify(v.body ?? null), { status: v.status || 200 });
  };
  return { haal, verzoeken };
}

const A = 'https://api.awin.com';
const AANGESLOTEN = [
  prog(11, 'Zorgvergelijker Klein', { omschrijving: 'zorgverzekering vergelijken' }),
  prog(12, 'Zorgvergelijker Groot', { omschrijving: 'zorgverzekering vergelijken' }),
  prog(13, 'Snel Geld Lenen', { omschrijving: 'zorgverzekering en lening' }),
  prog(14, 'Energie Huis', { omschrijving: 'groene stroom en gas' }),
  prog(15, 'Kledingwinkel', { omschrijving: 'mode' }),
];
const NIET = [prog(21, 'Glasvezel Nu', { omschrijving: 'internet en glasvezel' }), prog(22, 'Casino Internet', { omschrijving: 'internet casino' })];

test('awin: kiest passend, nooit leningen of gokken, hoogste vergoeding eerst', () => {
  assert.deepEqual(kies(AANGESLOTEN, 'zorgverzekering').map((p) => p.id), [11, 12]);
  assert.equal(vergoeding({ commissionRange: [{ min: 2, max: 5, type: 'percentage' }, { min: 10, max: 25, type: 'fix' }] }), 25);
  assert.equal(vergoeding({}), 0);
  const p = plan(AANGESLOTEN, NIET, { 11: 5, 12: 20 });
  assert.equal(p.keuze.zorgverzekering.id, 12);
  assert.equal(p.keuze.energie.id, 14);
  assert.deepEqual(p.tips.map((t) => t.id), [21], 'tip voor internet, geen casino');
  assert.ok(!Object.values(p.keuze).some((x) => x.id === 13));
  assert.deepEqual(kies([prog(31, 'Zorg Oud', { omschrijving: 'zorgverzekering', status: 'Closed' })], 'zorgverzekering'), []);
});

test('awin: alleen https-links van Awin zelf; http wordt https', () => {
  assert.equal(veiligeAwinLink('http://www.awin1.com/awclick.php?mid=1&id=2'), 'https://www.awin1.com/awclick.php?mid=1&id=2');
  assert.equal(veiligeAwinLink('https://www.awin1.com/cread.php?awinmid=1&awinaffid=2'), 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=2');
  assert.equal(veiligeAwinLink('https://tidd.ly/abc'), 'https://tidd.ly/abc');
  assert.equal(veiligeAwinLink('https://evil.example/awin1.com'), null);
  assert.equal(veiligeAwinLink('javascript:alert(1)'), null);
  assert.equal(veiligeAwinLink('https://www.awin1.com/x"><script>'), null);
  assert.equal(standaardLink(12, 777), 'https://www.awin1.com/cread.php?awinmid=12&awinaffid=777');
  assert.equal(standaardLink('1;x', 777), null);
});

test('awin: fouten lekken het token niet en verbergen het publisher-ID', async () => {
  const { haal, verzoeken } = nepAwin({ [`GET ${A}/publishers/777/programmes?joined`]: { status: 401, body: { error: TOKEN } } });
  const aw = maakClient({ token: TOKEN, haal, pauze: 0 });
  await assert.rejects(aw.programmas(777, 'joined'), (e) => /HTTP 401/.test(e.message) && /AWIN_API_TOKEN/.test(e.message) && !e.message.includes(TOKEN) && !e.message.includes('777'));
  assert.equal(verzoeken[0].headers.Authorization, `Bearer ${TOKEN}`);
  assert.ok(!verzoeken[0].url.includes(TOKEN), 'token nooit in de url');
});

test('awin: hele run – account zoeken, links maken, schrijven, site leest ze', async () => {
  const map = mkdtempSync(join(tmpdir(), 'awin-'));
  const uit = join(map, 'awin.json');
  try {
    const { haal, verzoeken } = nepAwin({
      [`GET ${A}/accounts`]: { body: { userId: 1, accounts: [{ accountId: 555, accountType: 'advertiser' }, { accountId: 777, accountType: 'publisher' }] } },
      [`GET ${A}/publishers/777/programmes?joined`]: { body: AANGESLOTEN },
      [`GET ${A}/publishers/777/programmes?notjoined`]: { body: NIET },
      [`GET ${A}/publishers/777/programmedetails?joined`]: (o, u) => ({ body: { commissionRange: [{ min: 1, max: { 11: 5, 12: 20, 14: 30 }[u.searchParams.get('advertiserId')] || 0, type: 'fix' }] } }),
      [`POST ${A}/publishers/777/linkbuilder/generate`]: (o) => {
        const b = JSON.parse(o.body);
        return b.advertiserId === 14 ? { status: 500, body: {} } : { body: { url: `https://www.awin1.com/cread.php?awinmid=${b.advertiserId}&awinaffid=777&ued=` } };
      },
    });
    const log = [];
    const r = await voerUit({ argv: [], env: { AWIN_API_TOKEN: TOKEN }, haal, uit, log: (m) => log.push(m), pauze: 0, vandaag: new Date('2026-12-22') });
    assert.equal(r.gedaan, true);
    const j = JSON.parse(readFileSync(uit, 'utf8'));
    assert.equal(j.bijgewerkt, '2026-12-22');
    assert.equal(j.links.zorgverzekering.id, 12);
    assert.match(j.links.zorgverzekering.url, /^https:\/\/www\.awin1\.com\/cread\.php\?awinmid=12&awinaffid=777/);
    assert.equal(j.links.energie.url, 'https://www.awin1.com/awclick.php?mid=14&id=777', 'link builder mislukt → clickThroughUrl als https');
    assert.match(log.join('\n'), /Tip: vraag deelname aan bij Glasvezel Nu \[internet\]/);
    assert.ok(!log.join('\n').includes(TOKEN));
    assert.ok(!readFileSync(uit, 'utf8').match(/commission|transact|token/i), 'geen opbrengsten of geheimen in de repo');
    // Geen details opgevraagd voor programma's die nergens bij passen
    assert.ok(!verzoeken.some((v) => v.query.advertiserId === '15'));
    const config = { partners: { zorgverzekering: { url: '' }, energie: { url: 'https://eigen.example/' } } };
    koppelPartners(config, map);
    assert.equal(config.partners.zorgverzekering.url, j.links.zorgverzekering.url);
    assert.equal(config.partners.energie.url, 'https://eigen.example/', 'eigen link gaat voor');

    // Tweede run zonder wijzigingen schrijft niets
    const r2 = await voerUit({ argv: ['--droog'], env: { AWIN_API_TOKEN: TOKEN, AWIN_PUBLISHER_ID: '777' }, haal, uit, log: stil, pauze: 0 });
    assert.equal(r2.gedaan, false);
  } finally {
    rmSync(map, { recursive: true, force: true });
  }
});

test('awin: zonder token niets; --droog schrijft niets', async () => {
  const map = mkdtempSync(join(tmpdir(), 'awin-'));
  try {
    const log = [];
    const r = await voerUit({ argv: [], env: {}, haal: () => assert.fail('geen netwerk zonder token'), uit: join(map, 'awin.json'), log: (m) => log.push(m) });
    assert.equal(r.gedaan, false);
    assert.match(log[0], /Geen AWIN_API_TOKEN/);
    const { haal } = nepAwin({
      [`GET ${A}/publishers/777/programmes?joined`]: { body: AANGESLOTEN },
      [`GET ${A}/publishers/777/programmes?notjoined`]: { body: [] },
      [`GET ${A}/publishers/777/programmedetails`]: { body: {} },
      [`POST ${A}/publishers/777/linkbuilder/generate`]: { body: { url: 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=777' } },
    });
    await voerUit({ argv: ['--droog'], env: { AWIN_API_TOKEN: TOKEN, AWIN_PUBLISHER_ID: '777' }, haal, uit: join(map, 'awin.json'), log: stil, pauze: 0 });
    assert.ok(!existsSync(join(map, 'awin.json')));
    const geenFeeds = await voerUit({ argv: ['--feeds'], env: {}, haal: () => assert.fail('geen netwerk'), log: stil });
    assert.deepEqual(geenFeeds.feeds, []);
  } finally {
    rmSync(map, { recursive: true, force: true });
  }
});

test('awin: --feeds geeft download-url\'s van actieve NL-feeds, leesbaar voor AWIN_FEED_URLS', async () => {
  const csv = [
    '"Advertiser ID","Advertiser Name","Primary Region","Membership Status","Feed ID","Feed Name","Language","Vertical","Last Imported","Last Checked","No of products","URL"',
    '"1","Coolwinkel","NL","active","101","Alles","nl","Electronics","","","10",""',
    '"2","Ander Land","DE","active","102","Alles","de","Electronics","","","10",""',
    '"3","Niet Lid","NL","notjoined","103","Alles","nl","Home","","","10",""',
    '"4","Online Casino","NL","active","104","Spellen","nl","Gambling","","","10",""',
  ].join('\n');
  const sleutel = 'feedsleutel-abc';
  const urls = feedUrls(csv, sleutel);
  assert.equal(urls.length, 1);
  assert.match(urls[0], /^Coolwinkel=https:\/\/productdata\.awin\.com\/datafeed\/download\/apikey\/feedsleutel-abc\/language\/nl\/fid\/101\/columns\/aw_deep_link%2Cproduct_name%2C/);
  const [f] = feedLijst(urls.join('\n'));
  assert.equal(f.naam, 'Coolwinkel');
  assert.match(f.url, /\/format\/csv\//);
  const { haal } = nepAwin({ 'GET https://productdata.awin.com/datafeed/list/apikey/feedsleutel-abc': { body: csv } });
  const log = [];
  const r = await voerUit({ argv: ['--feeds'], env: { AWIN_FEED_SLEUTEL: sleutel }, haal, log: (m) => log.push(m) });
  assert.equal(r.feeds.length, 1);
  assert.equal(log.length, 1, 'alleen de url\'s, één per regel');
});
