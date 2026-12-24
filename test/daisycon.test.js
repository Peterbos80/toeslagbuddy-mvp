// Daisycon-partneragent: PKCE, versleuteling, keuze en de hele run met een nep-API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  maakVerifier, maakChallenge, autorisatieUrl, versleutel, ontsleutel, schoon, maakClient,
  normaliseer, kies, plan, actief, trackingLink, feedLink, vergoedingen, kiesMedia, voerUit, bestanden, DAISYCON, inkomsten } from '../scripts/partners/daisycon.js';
import { MAX_PER_ONDERWERP, MAX_AANMELDINGEN_PER_RUN } from '../scripts/partners/tradetracker.js';
import { koppelPartners } from '../src/site/partners.js';

const SLEUTEL = 'een-lang-geheim-wachtwoord-123';
const VANDAAG = new Date('2026-12-22');
const stil = () => {};

// Nep-fetch: routes op methode + pad (zonder query); onthoudt alle verzoeken
function nepApi(routes) {
  const verzoeken = [];
  const haal = async (url, o = {}) => {
    const u = new URL(url);
    const sleutel = `${o.method || 'GET'} ${u.origin === 'https://services.daisycon.com' ? u.pathname : u.origin + u.pathname}`;
    verzoeken.push({ url, sleutel, ...o, query: Object.fromEntries(u.searchParams) });
    const r = routes[sleutel];
    if (!r) return { ok: false, status: 404, headers: { get: () => null }, text: async () => '{"message":"niet gevonden"}' };
    const v = typeof r === 'function' ? r(o, u) : r;
    const status = v.status || 200;
    return { ok: status < 400, status, headers: { get: (h) => (h === 'x-total-count' && v.totaal ? String(v.totaal) : null) }, text: async () => (typeof v.body === 'string' ? v.body : JSON.stringify(v.body ?? null)) };
  };
  return { haal, verzoeken };
}

test('daisycon: PKCE volgens RFC 7636 (testvector) en een geldige autorisatie-url', () => {
  assert.equal(maakChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const v = maakVerifier();
  assert.match(v, /^[A-Za-z0-9_-]{43,128}$/);
  assert.notEqual(v, maakVerifier());
  const u = new URL(autorisatieUrl({ clientId: 'abc', challenge: maakChallenge(v) }));
  assert.equal(u.origin + u.pathname, 'https://login.daisycon.com/oauth/authorize');
  assert.equal(u.searchParams.get('redirect_uri'), 'https://login.daisycon.com/oauth/cli');
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(u.searchParams.get('response_type'), 'code');
  assert.ok(!u.toString().includes(v), 'de verifier zelf staat nooit in de link');
});

test('daisycon: versleutelen heen en terug; verkeerde sleutel of soort faalt netjes', () => {
  const tekst = versleutel({ refresh_token: 'rt-geheim', feeds: ['https://a.example/f'] }, SLEUTEL, 'token');
  assert.ok(!tekst.includes('rt-geheim'));
  assert.deepEqual(ontsleutel(tekst, SLEUTEL, 'token'), { refresh_token: 'rt-geheim', feeds: ['https://a.example/f'] });
  assert.notEqual(tekst, versleutel({ refresh_token: 'rt-geheim', feeds: ['https://a.example/f'] }, SLEUTEL, 'token'), 'elke keer een nieuwe iv');
  assert.throws(() => ontsleutel(tekst, 'een-ander-wachtwoord-456', 'token'), (e) => /DAISYCON_SLEUTEL/.test(e.message) && !e.message.includes('rt-geheim'));
  assert.throws(() => ontsleutel(tekst, SLEUTEL, 'koppel'));
  const geknoeid = JSON.parse(tekst);
  geknoeid.data = Buffer.from('x' + Buffer.from(geknoeid.data, 'base64').toString('latin1').slice(1), 'latin1').toString('base64');
  assert.throws(() => ontsleutel(JSON.stringify(geknoeid), SLEUTEL, 'token'));
  assert.throws(() => versleutel({}, 'kort', 'token'), /minimaal 16/);
});

test('daisycon: fouten van de login lekken geen geheimen of IP-adressen', async () => {
  const { haal } = nepApi({
    'POST https://login.daisycon.com/oauth/access-token': (o) => ({ status: 400, body: { error: 'invalid_request', error_description: `fout voor ${new URLSearchParams(o.body).get('refresh_token')} vanaf 192.168.1.20 met ${new URLSearchParams(o.body).get('client_secret')}` } }),
  });
  const dc = maakClient({ clientId: 'id', clientSecret: 'klantgeheim-999', haal });
  await assert.rejects(dc.ververs('rt-supergeheim-1'), (e) => {
    assert.ok(!e.message.includes('rt-supergeheim-1'));
    assert.ok(!e.message.includes('klantgeheim-999'));
    assert.ok(!e.message.includes('192.168.1.20'));
    assert.match(e.message, /invalid_request/);
    return true;
  });
  const verlopen = maakClient({ clientId: 'id', haal: nepApi({ 'POST https://login.daisycon.com/oauth/access-token': { status: 400, body: { error: 'invalid_grant' } } }).haal });
  await assert.rejects(verlopen.ververs('rt-x-1234'), /Daisycon koppelen/);
  assert.equal(schoon('a geheim b 10.0.0.1', ['geheim']), 'a … b …');
});

test('daisycon: API-fout lekt het toegangstoken niet; token gaat als Bearer mee', async () => {
  const { haal, verzoeken } = nepApi({
    'POST https://login.daisycon.com/oauth/access-token': { body: { access_token: 'at-geheim-777', refresh_token: 'rt-nieuw-1', expires_in: 1800 } },
    'GET /publishers': { status: 403, body: { message: 'Token at-geheim-777 heeft geen rechten' } },
  });
  const dc = maakClient({ clientId: 'id', haal, wacht: async () => {} });
  const r = await dc.ververs('rt-oud-1');
  assert.equal(r.refreshToken, 'rt-nieuw-1');
  const body = new URLSearchParams(verzoeken[0].body);
  assert.equal(body.get('grant_type'), 'refresh_token');
  assert.equal(body.get('client_id'), 'id');
  assert.equal(body.get('redirect_uri'), DAISYCON.terug);
  assert.equal(body.has('client_secret'), false, 'geen lege client_secret meesturen');
  await assert.rejects(dc.publishers(), (e) => !e.message.includes('at-geheim-777') && /HTTP 403/.test(e.message));
  assert.equal(verzoeken[1].headers.Authorization, 'Bearer at-geheim-777');
});

const prog = (id, name, extra = {}) => ({ id, name, status: 'active', display_url: `https://${name.toLowerCase().replace(/\W/g, '')}.example`, url: `https://ds1.nl/c/?si=${id}&li=1&wi=#MEDIA_ID#&ws=#SUB_ID#`, descriptions: [{ description: extra.omschrijving || '' }], productfeed: extra.feed ? 'true' : 'false', startdate: extra.start || '2020-01-01 00:00:00', enddate: extra.eind || null, category_ids: extra.cat || [] });

const PROGRAMMAS = [
  prog(1, 'Zorgvergelijker Klein', { omschrijving: 'zorgverzekering vergelijken' }),
  prog(2, 'Zorgvergelijker Groot', { omschrijving: 'zorgverzekering vergelijken' }),
  prog(3, 'Snel Geld', { omschrijving: 'zorgverzekering', cat: [9] }), // categorie 'Lening' → nooit
  prog(4, 'Oude Zorg', { omschrijving: 'zorgverzekering', eind: '2020-01-01 00:00:00' }),
  prog(5, 'Energie Direct', { omschrijving: 'energie en groene stroom', feed: true }),
  prog(6, 'Toekomst Zorg', { omschrijving: 'zorgverzekering', start: '2027-06-01 00:00:00' }),
  prog(7, 'Glasvezel Nu', { omschrijving: 'internet via glasvezel' }),
  prog(8, 'Casino Royaal', { omschrijving: 'energie bonus' }),
];
const ABONNEMENTEN = [{ status: 'approved', program_ids: [5] }, { status: 'disapproved', program_ids: [7] }];
const COMMISSIES = [{ program_id: 1, compensations: [{ name: 'lead', amount: 5 }] }, { program_id: 2, compensations: [{ name: 'lead', amount: 20 }, { name: 'sale', percentage: 3 }] }, { program_id: 3, compensations: [{ amount: 99 }] }, { program_id: 4, compensations: [{ amount: 50 }] }];
const CATEGORIEEN = [{ id: 9, name: 'Lening' }];

test('daisycon: kiest passende programma\'s, nooit leningen of gokken, hoogste vergoeding eerst', () => {
  const lijst = normaliseer(PROGRAMMAS, { abonnementen: ABONNEMENTEN, commissies: COMMISSIES, categorieen: CATEGORIEEN, mediaId: 42 });
  assert.deepEqual(kies(lijst, 'zorgverzekering', VANDAAG).map((p) => p.id), [2, 1]);
  assert.equal(vergoedingen(COMMISSIES).get('2'), 20);
  assert.equal(actief(lijst.find((p) => p.id === 6), VANDAAG), false, 'nog niet begonnen');
  assert.equal(actief({ ...lijst[0], programmaStatus: 'inactive' }, VANDAAG), false);
  const p = plan(lijst, VANDAAG);
  assert.deepEqual(p.aanmelden.map((a) => a.id), [2, 1]);
  assert.ok(!p.aanmelden.some((a) => [3, 4, 6, 7, 8].includes(a.id)), 'geen lening, verlopen, toekomstig, afgewezen of casino');
  assert.deepEqual(p.links.energie, { url: 'https://ds1.nl/c/?si=5&li=1&wi=42&ws=', campagne: 'Energie Direct', id: 5, vergelijker: false });
  assert.equal(p.links.internet, undefined, 'afgewezen programma geeft geen link');
});

test('daisycon: aanmeldingen begrensd per onderwerp (lopende tellen mee) en per run', () => {
  const veel = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, naam: `P${i + 1}`, tekst: ['zorgverzekering', 'energie', 'internet', 'kinderopvang', 'boekhouden', 'belastingaangifte'][i % 6], status: '', url: '', vergoeding: i, programmaStatus: 'active' }));
  const p = plan(veel, VANDAAG);
  assert.equal(p.aanmelden.length, MAX_AANMELDINGEN_PER_RUN);
  for (const o of ['zorgverzekering', 'energie']) assert.ok(p.aanmelden.filter((a) => a.onderwerp === o).length <= MAX_PER_ONDERWERP);
  for (let i = 0; i < MAX_PER_ONDERWERP; i++) veel[i * 6].status = i % 2 ? 'open' : 'approved';
  const q = plan(veel, VANDAAG);
  assert.equal(q.aanmelden.filter((a) => a.onderwerp === 'zorgverzekering').length, 0);
});

test('daisycon: alleen nette https-links, plaatshouders ingevuld', () => {
  assert.equal(trackingLink('//ds1.nl/c/?si=1&wi=#MEDIA_ID#&ws=#SUB_ID#', 7), 'https://ds1.nl/c/?si=1&wi=7&ws=');
  assert.equal(trackingLink('http://ds1.nl/c/?si=1', 7), 'https://ds1.nl/c/?si=1');
  assert.equal(trackingLink('javascript:alert(1)', 7), '');
  assert.equal(trackingLink('https://x.example/"><script>', 7), '');
  assert.equal(trackingLink('', 7), '');
  assert.equal(feedLink('//daisycon.io/datafeed/?media_id=#MEDIA_ID#&program_id=5', 7), 'https://daisycon.io/datafeed/?media_id=7&program_id=5&type=xml&encoding=utf8&html_transform=none');
  assert.equal(feedLink('ftp://x.example/f', 7), '');
});

test('daisycon: kiest de goedgekeurde media van toeslagbuddy.nl', () => {
  assert.equal(kiesMedia([{ id: 1, location: 'https://ander.example', status: 'active', approval_status: 'approved' }, { id: 2, location: 'https://toeslagbuddy.nl', status: 'active', approval_status: 'approved' }]).id, 2);
  assert.equal(kiesMedia([{ id: 3, location: 'https://toeslagbuddy.nl', approval_status: 'pending' }, { id: 4, location: 'x', approval_status: 'approved' }]).id, 4);
  assert.equal(kiesMedia([]), null);
});

test('daisycon: zonder geheimen of koppeling gebeurt er niets', async () => {
  const map = mkdtempSync(join(tmpdir(), 'daisycon-'));
  const regels = [];
  const { haal, verzoeken } = nepApi({});
  assert.deepEqual(await voerUit({ argv: [], env: {}, haal, map, log: (r) => regels.push(r) }), { gedaan: false });
  assert.match(regels[0], /niet gekoppeld/);
  assert.deepEqual(await voerUit({ argv: ['--feeds'], env: {}, haal, map, log: (r) => regels.push(r) }), { feeds: [] });
  assert.equal(regels.length, 1, '--feeds zonder geheimen drukt niets af');
  assert.equal(verzoeken.length, 0);
});

test('daisycon: koppelen in twee stappen, daarna een volledige run met nieuwe refresh token', async () => {
  const map = mkdtempSync(join(tmpdir(), 'daisycon-'));
  const f = bestanden(map);
  const env = { DAISYCON_CLIENT_ID: 'client-1', DAISYCON_SLEUTEL: SLEUTEL };
  const samenvatting = join(map, 'samenvatting.md');
  const regels = [];
  const log = (r) => regels.push(String(r));

  // Stap 1: link, verifier versleuteld bewaard
  await voerUit({ argv: ['--koppel-start'], env: { ...env, GITHUB_STEP_SUMMARY: samenvatting }, haal: nepApi({}).haal, map, log });
  assert.ok(existsSync(f.koppel));
  const { verifier } = ontsleutel(readFileSync(f.koppel, 'utf8'), SLEUTEL, 'koppel');
  const link = new URL(regels.find((r) => r.startsWith('https://login.daisycon.com/')));
  assert.equal(link.searchParams.get('code_challenge'), maakChallenge(verifier));
  assert.match(readFileSync(samenvatting, 'utf8'), /login\.daisycon\.com\/oauth\/authorize/);

  // Stap 2: code inwisselen
  let refreshTeller = 0;
  const tokenRoute = (o) => {
    const b = new URLSearchParams(o.body);
    if (b.get('grant_type') === 'authorization_code') {
      assert.equal(b.get('code'), 'code-abc');
      assert.equal(b.get('code_verifier'), verifier);
      return { body: { access_token: 'at-1', refresh_token: 'rt-1', expires_in: 1800 } };
    }
    refreshTeller++;
    return b.get('refresh_token') === `rt-${refreshTeller}` ? { body: { access_token: `at-${refreshTeller + 1}`, refresh_token: `rt-${refreshTeller + 1}`, expires_in: 1800 } } : { status: 400, body: { error: 'invalid_grant' } };
  };
  await voerUit({ argv: ['--koppel-af'], env: { ...env, DAISYCON_CODE: ' code-abc ' }, haal: nepApi({ 'POST https://login.daisycon.com/oauth/access-token': tokenRoute }).haal, map, log, vandaag: VANDAAG });
  assert.ok(!existsSync(f.koppel), 'koppelbestand opgeruimd');
  assert.equal(ontsleutel(readFileSync(f.staat, 'utf8'), SLEUTEL, 'token').refresh_token, 'rt-1');
  assert.ok(!readFileSync(f.staat, 'utf8').includes('rt-1'));

  // Dagelijkse run
  const api = nepApi({
    'POST https://login.daisycon.com/oauth/access-token': tokenRoute,
    'GET /publishers': { body: [{ id: 11, name: 'Ik' }] },
    'GET /publishers/11/media': { body: [{ id: 42, location: 'https://toeslagbuddy.nl', status: 'active', approval_status: 'approved' }] },
    'GET /publishers/11/programs': { body: PROGRAMMAS, totaal: PROGRAMMAS.length },
    'GET /publishers/11/media/42/subscriptions': { body: ABONNEMENTEN },
    'GET /publishers/11/transactions': { body: [{ date: '2026-12-20T10:00:00', parts: [{ media_id: 42, status: 'open', commission: 77.31 }] }] },
    'GET /publishers/11/media/42/commissions': { body: COMMISSIES },
    'GET /categories': { body: CATEGORIEEN },
    'POST /publishers/11/programs/2/subscriptions/42': { body: { media_id: 42, status: 'open' } },
    'POST /publishers/11/programs/1/subscriptions/42': { status: 400, body: { message: 'Media niet goedgekeurd' } },
    'GET /publishers/11/productfeeds.v2/program': { body: [{ id: 1, url: '//daisycon.io/datafeed/?media_id=#MEDIA_ID#&program_id=5', language_code: 'nl' }, { id: 2, url: '//daisycon.io/datafeed/?program_id=5&l=de', language_code: 'de' }] },
  });
  regels.length = 0;
  const gemeten = [];
  await voerUit({ argv: [], env, haal: api.haal, map, log, vandaag: VANDAAG, wacht: async () => {}, meet: async (l) => gemeten.push(...l) });
  assert.equal(gemeten.find((x) => x.maat === 'commissie')?.waarde, 77.31, 'inkomsten gaan naar de privé-database');
  const vraagT = api.verzoeken.find((v) => v.sleutel === 'GET /publishers/11/transactions');
  assert.deepEqual([vraagT.query.start, vraagT.query.end], ['2026-08-24 00:00:00', '2026-12-22 23:59:59']);
  const staat = ontsleutel(readFileSync(f.staat, 'utf8'), SLEUTEL, 'token');
  assert.equal(staat.refresh_token, 'rt-2', 'nieuwe refresh token bewaard');
  assert.equal(staat.publisher, 11);
  assert.equal(staat.media, 42);
  assert.deepEqual(staat.feeds, ['https://daisycon.io/datafeed/?media_id=42&program_id=5&type=xml&encoding=utf8&html_transform=none']);
  const aanmeldingen = api.verzoeken.filter((v) => v.method === 'POST' && v.sleutel.includes('/subscriptions/'));
  assert.deepEqual(aanmeldingen.map((v) => v.sleutel), ['POST /publishers/11/programs/2/subscriptions/42', 'POST /publishers/11/programs/1/subscriptions/42']);
  assert.ok(regels.some((r) => /✗ Zorgvergelijker Klein: .*HTTP 400/.test(r)));
  assert.equal(api.verzoeken.find((v) => v.sleutel === 'GET /publishers/11/programs').query.placeholder_media_id, '42');
  const uit = JSON.parse(readFileSync(f.uit, 'utf8'));
  assert.deepEqual(uit, { bijgewerkt: '2026-12-22', links: { energie: { url: 'https://ds1.nl/c/?si=5&li=1&wi=42&ws=', campagne: 'Energie Direct', id: 5, vergelijker: false } }, media: 42, tools: {} });
  const openbaar = regels.join('\n') + readFileSync(f.uit, 'utf8');
  assert.ok(!/77[.,]31|commissie van|"conversies"/.test(openbaar), 'inkomsten nooit in de log of in een bestand');
  assert.ok(!regels.join('\n').match(/at-\d|rt-\d|code-abc/), 'geen tokens in de log');

  // De site neemt de link over
  const config = { partners: { energie: { url: '' } } };
  assert.deepEqual(koppelPartners(config, map), ['energie (daisycon)']);
  assert.equal(config.partners.energie.url, 'https://ds1.nl/c/?si=5&li=1&wi=42&ws=');

  // --feeds leest alleen het bestand: geen enkel netwerkverzoek, token blijft gelijk
  const leeg = nepApi({});
  const gedrukt = [];
  await voerUit({ argv: ['--feeds'], env: { DAISYCON_SLEUTEL: SLEUTEL }, haal: leeg.haal, map, log: (r) => gedrukt.push(r) });
  assert.deepEqual(gedrukt, staat.feeds);
  assert.equal(leeg.verzoeken.length, 0);

  // --droog: niets aanmelden, geen links schrijven, maar wél de nieuwe token bewaren
  const voor = readFileSync(f.uit, 'utf8');
  const droog = nepApi(Object.fromEntries(Object.entries({
    'POST https://login.daisycon.com/oauth/access-token': tokenRoute,
    'GET /publishers/11/programs': { body: [] },
    'GET /publishers/11/media/42/subscriptions': { body: [] },
    'GET /publishers/11/media': { body: [{ id: 42, location: 'https://toeslagbuddy.nl' }] },
  })));
  await voerUit({ argv: ['--droog'], env, haal: droog.haal, map, log: stil, vandaag: VANDAAG, wacht: async () => {} });
  assert.equal(ontsleutel(readFileSync(f.staat, 'utf8'), SLEUTEL, 'token').refresh_token, 'rt-3');
  assert.equal(readFileSync(f.uit, 'utf8'), voor);
  assert.ok(!droog.verzoeken.some((v) => v.method === 'POST' && v.sleutel.includes('/subscriptions/')));
});

test('daisycon: koppel-af zonder lopende poging of met verkeerde code geeft een duidelijke fout', async () => {
  const map = mkdtempSync(join(tmpdir(), 'daisycon-'));
  const env = { DAISYCON_CLIENT_ID: 'c', DAISYCON_SLEUTEL: SLEUTEL, DAISYCON_CODE: 'code-geheim-5' };
  await assert.rejects(voerUit({ argv: ['--koppel-af'], env, haal: nepApi({}).haal, map, log: stil }), /stap 1/);
  await voerUit({ argv: ['--koppel-start'], env, haal: nepApi({}).haal, map, log: stil });
  const { haal } = nepApi({ 'POST https://login.daisycon.com/oauth/access-token': { status: 400, body: { error: 'invalid_grant', error_description: 'code code-geheim-5 ongeldig' } } });
  await assert.rejects(voerUit({ argv: ['--koppel-af'], env, haal, map, log: stil }), (e) => /opnieuw/.test(e.message) && !e.message.includes('code-geheim-5'));
  assert.ok(existsSync(bestanden(map).koppel), 'bij een fout blijft de poging staan');
});

test('daisycon: tokenbestand en koppelbestand worden door de site genegeerd', () => {
  const map = mkdtempSync(join(tmpdir(), 'daisycon-'));
  writeFileSync(bestanden(map).staat, versleutel({ refresh_token: 'x-geheim' }, SLEUTEL, 'token'));
  const config = { partners: { energie: { url: '' } } };
  assert.deepEqual(koppelPartners(config, map), []);
});

test('zichtbareUrl: client-id procent-gecodeerd, verder dezelfde link', async () => {
  const { zichtbareUrl, autorisatieUrl } = await import('../scripts/partners/daisycon.js');
  const url = autorisatieUrl({ clientId: 'abc-123', challenge: 'x' });
  const z = zichtbareUrl(url, 'abc-123');
  assert.ok(!z.includes('abc-123'));
  assert.equal(new URL(z).searchParams.get('client_id'), 'abc-123');
});

test('daisycon: alleen Nederlandse campagnes, geen Belgische of Duitse', async () => {
  const { nederlands } = await import('../scripts/partners/daisycon.js');
  assert.equal(nederlands({ naam: 'Energievergelijker BE', tekst: 'Energievergelijker BE energie vergelijken' }), false);
  assert.equal(nederlands({ naam: 'Energie Direct', tekst: 'Energie Direct energiedirect.be stroom' }), false);
  assert.equal(nederlands({ naam: 'Stroomanbieter DE', tekst: 'Strom Deutschland' }), false);
  assert.equal(nederlands({ naam: 'Energie Direct', tekst: 'Energie Direct energiedirect.nl stroom en gas' }), true);
  assert.equal(nederlands({ naam: 'Budget Energie', tekst: 'Budget Energie budgetenergie.nl' }), true);
  assert.equal(nederlands({ naam: 'BEN mobiel', tekst: 'BEN ben.nl sim only' }), true, 'BEN is geen landcode');
});

test('daisycon: "dienstverlening" is geen lening; een lening in de naam of categorie blijft uitgesloten', () => {
  const lijst = normaliseer([
    prog(21, 'Zorgverzekeraar A', { omschrijving: 'Goede dienstverlening en zorgverlening. Betaal met creditcard.' }),
    prog(22, 'Zorgverzekering plus lening', { omschrijving: 'zorgverzekering' }),
    prog(23, 'Webshop', { omschrijving: 'Bestel via internet, met zorgverzekering als cadeau' }),
  ], { mediaId: 42 });
  assert.deepEqual(kies(lijst, 'zorgverzekering', VANDAAG).map((p) => p.id), [21]);
});

test('daisycon: vergelijker krijgt voorrang als hoofdlink, andere aanbieders als opties', () => {
  const ab = [{ status: 'approved', program_ids: [31, 32, 33, 34] }];
  const lijst = normaliseer([prog(31, 'Energie Een'), prog(32, 'Daisycon: Energievergelijker NL'), prog(33, 'Energie Drie'), prog(34, 'Energie Vier')], { abonnementen: ab, commissies: [{ program_id: 31, compensations: [{ amount: 90 }] }], mediaId: 42 });
  const p = plan(lijst, VANDAAG);
  assert.equal(p.links.energie.id, 32);
  assert.equal(p.links.energie.vergelijker, true);
  assert.deepEqual(p.links.energie.opties.map((o) => o.id), [31, 33]);
  assert.deepEqual(p.tools, { energie: 32 });
  assert.equal(p.stand.energie.goed, 4);
});

test('daisycon: inkomsten per dag, alleen onze website, afgekeurd wordt 0 en geen klantgegevens', () => {
  const t = [
    { date: '2026-12-20T10:00:00', anonymous_ip: '10.0.0.0', age: '40', parts: [{ media_id: 5, status: 'open', commission: 25 }, { media_id: 5, status: 'approved', commission: 10.005, date: '2026-12-21T09:00:00' }] },
    { date: '2026-12-19T10:00:00', parts: [{ media_id: 5, status: 'disapproved', commission: 40 }] },
    { date: '2026-12-19T10:00:00', parts: [{ media_id: 9, status: 'approved', commission: 99 }] },
    { date: 'onzin', parts: [{ media_id: 5, status: 'open', commission: 1 }] },
  ];
  const r = inkomsten(t, 5, '2026-12-22');
  const van = (dag, maat) => r.find((x) => x.dag === dag && x.maat === maat)?.waarde;
  assert.deepEqual([van('2026-12-20', 'commissie'), van('2026-12-20', 'conversies'), van('2026-12-19', 'commissie'), van('2026-12-19', 'conversies'), van('2026-12-22', 'omzetbron')], [25, 1, 0, 0, 1]);
  assert.ok(Math.abs(van('2026-12-21', 'commissie') - 10) < 0.02);
  // Goedgekeurd staat apart: alleen dat is gerealiseerde omzet
  assert.deepEqual([van('2026-12-20', 'commissie_goed'), van('2026-12-19', 'commissie_goed')], [0, 0]);
  assert.ok(Math.abs(van('2026-12-21', 'commissie_goed') - 10) < 0.02);
  assert.ok(!/10\.0\.0|40/.test(JSON.stringify(r)));
  assert.deepEqual(inkomsten([], 5, '2026-12-22').map((x) => x.maat), ['omzetbron']);
});
