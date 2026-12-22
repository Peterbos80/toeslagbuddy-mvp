// bol.com-bron (Marketing Catalog API): parser, partnerlink, token, rotatie,
// fouten zonder geheimen en meedoen in verzamel.js. Geen echt netwerk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { bron, bolNaarAanbod, parseBolZoek, partnerLink, bekendeEans, deel, maakClient, haalBol, BOL } from '../scripts/deals/bronnen/bol.js';
import { normaliseer } from '../src/deals/aanbod.js';
import { verzamel } from '../scripts/deals/verzamel.js';

const NU = Date.parse('2026-12-22T10:00:00Z');
const ID = 'client-id-1234';
const GEHEIM = 'super-geheim-5678';
const ENV = { BOL_CLIENT_ID: ID, BOL_CLIENT_SECRET: GEHEIM, BOL_SITE_ID: '123456' };

const product = (ean, titel, prijs, extra = {}) => ({
  ean,
  title: titel,
  url: `https://www.bol.com/nl/nl/p/${titel.toLowerCase().replace(/\W+/g, '-')}/9300000${ean.slice(-6)}/`,
  image: { url: `https://media.s-bol.com/${ean}.jpg` },
  categories: [{ name: extra.categorie || 'Elektronica' }],
  brand: extra.merk,
  offer: { price: prijs, strikethroughPrice: extra.van, condition: extra.staat || 'NEW', deliveryCosts: extra.verzend },
});

// Nep-API: token + zoeken + producten; onthoudt alle verzoeken
function nepBol({ producten = {}, zoek = {}, token = 200, status = {} } = {}) {
  const verzoeken = [];
  let tokens = 0;
  const haal = async (url, o = {}) => {
    verzoeken.push({ url, ...o });
    const u = new URL(url);
    if (url.startsWith('https://login.bol.com/token')) {
      tokens++;
      return new Response(JSON.stringify(token === 200 ? { access_token: `tok-${tokens}`, expires_in: 299 } : { error: 'invalid_client', detail: GEHEIM }), { status: token });
    }
    const s = status[u.pathname];
    if (s) return new Response(JSON.stringify({ detail: `fout met ${GEHEIM}` }), { status: s });
    if (u.pathname.endsWith('/products/search')) return new Response(JSON.stringify({ results: (zoek[u.searchParams.get('search-term')] || []).map((p) => ({ product: p })) }), { status: 200 });
    const m = u.pathname.match(/\/products\/(\d+)$/);
    if (m && producten[m[1]]) return new Response(JSON.stringify(producten[m[1]]), { status: 200 });
    return new Response('{}', { status: 404 });
  };
  return { haal, verzoeken, tokens: () => tokens };
}

test('bol: zoekresultaat wordt aanbod in het DealBuddy-formaat', () => {
  const j = { results: [{ product: product('8710103917052', 'Philips Airfryer XL', '89.99', { van: 129, merk: 'Philips', categorie: 'Keuken' }) }] };
  const [a] = parseBolZoek(j, { nu: NU, siteId: '123456' });
  assert.equal(a.winkel, 'bol');
  assert.equal(a.bron, 'bol');
  assert.equal(a.prijs, 89.99);
  assert.equal(a.vanPrijs, 129);
  assert.equal(a.merk, 'Philips');
  assert.equal(a.verzendkosten, null, 'onbekende verzendkosten niet raden');
  assert.equal(a.affiliate, true);
  assert.match(a.url, /^https:\/\/partner\.bol\.com\/click\/click\?/);
  const n = normaliseer(a, { nu: NU });
  assert.equal(n.product, '8710103917052');
  assert.equal(n.categorie, 'huis');
  assert.equal(n.verzendBekend, false);
  assert.equal(n.afbeelding, 'https://media.s-bol.com/8710103917052.jpg');
});

test('bol: aanbod naast het product, tweedehands, ongeldig en uitgesloten', () => {
  const p = product('8710103917052', 'Koptelefoon', 50);
  const los = { product: { ...p, offer: undefined }, offer: { price: 45, deliveryCosts: 0 } };
  assert.equal(bolNaarAanbod(los, { nu: NU }).prijs, 45);
  assert.equal(bolNaarAanbod(los, { nu: NU }).verzendkosten, 0);
  assert.equal(bolNaarAanbod(product('8710103917052', 'Oud', 10, { staat: 'SECONDHAND' })), null);
  assert.equal(bolNaarAanbod({ ...p, offer: { price: 0 } }), null);
  assert.equal(bolNaarAanbod({ ...p, offer: undefined }), null);
  assert.equal(bolNaarAanbod(product('8710103917052', 'Vape starterset', 20)), null);
  assert.deepEqual(parseBolZoek(null), []);
  assert.deepEqual(parseBolZoek({ results: 'x' }), []);
  // Geen bol-url → geen link (nooit een vreemde link in de site)
  assert.equal(bolNaarAanbod({ ...p, url: 'https://evil.example/x' }, { siteId: '123456' }).url, null);
});

test('bol: partnerlink alleen om https-bol-links, met numeriek site-ID', () => {
  const u = 'https://www.bol.com/nl/nl/p/iets/9300000123456/';
  const l = new URL(partnerLink(u, '123456', 'Iets & meer'));
  assert.equal(l.origin + l.pathname, BOL.partner);
  assert.equal(l.searchParams.get('s'), '123456');
  assert.equal(l.searchParams.get('url'), u);
  assert.equal(l.searchParams.get('name'), 'Iets & meer');
  assert.equal(partnerLink(u, ''), u, 'zonder site-ID de gewone link');
  assert.equal(partnerLink(u, 'abc"><script>'), u);
  assert.equal(partnerLink('http://www.bol.com/x'), null);
  assert.equal(partnerLink('https://bol.com.evil.example/x', '123456'), null);
  assert.equal(bolNaarAanbod(product('8710103917052', 'X', 5), {}).affiliate, false);
});

test('bol: bekende EANs uit de historie (geen demo, geen interne codes) en rotatie per uur', () => {
  const historie = { producten: new Map([
    ['8710103917052', { id: '8710103917052' }],
    ['2000000010007', { id: '2000000010007' }],
    ['4006381333931', { id: '4006381333931', demo: true }],
    ['maison-bloesem', { id: 'maison-bloesem' }],
    ['5000112548167', { id: '5000112548167' }],
  ]) };
  assert.deepEqual(bekendeEans(historie), ['5000112548167', '8710103917052']);
  const rij = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(deel(rij, 10, NU), rij);
  const een = deel(rij, 2, NU);
  const twee = deel(rij, 2, NU + 3600000);
  assert.equal(een.length, 2);
  assert.notDeepEqual(een, twee, 'volgend uur een ander stuk');
  assert.deepEqual(deel([], 3, NU), []);
});

test('bol: token één keer per run, opnieuw na 401; fouten zonder geheimen', async () => {
  const nep = nepBol({ zoek: { airfryer: [product('8710103917052', 'Airfryer', 80)] } });
  const c = maakClient({ clientId: ID, clientSecret: GEHEIM, haal: nep.haal, pauze: 0 });
  await c.zoek('airfryer');
  await c.zoek('airfryer');
  assert.equal(nep.tokens(), 1, 'token hergebruikt');
  const tokenVerzoek = nep.verzoeken[0];
  assert.equal(tokenVerzoek.method, 'POST');
  assert.equal(tokenVerzoek.headers.Authorization, `Basic ${Buffer.from(`${ID}:${GEHEIM}`).toString('base64')}`);
  for (const v of nep.verzoeken) assert.ok(!v.url.includes(GEHEIM) && !v.url.includes(ID), 'geheimen nooit in de url');
  const zoekUrl = new URL(nep.verzoeken[1].url);
  assert.equal(zoekUrl.searchParams.get('include-offer'), 'true');
  assert.equal(zoekUrl.searchParams.get('country-code'), 'NL');

  const fout = nepBol({ token: 401 });
  await assert.rejects(maakClient({ clientId: ID, clientSecret: GEHEIM, haal: fout.haal }).zoek('x'), (e) => /BOL_CLIENT_ID/.test(e.message) && !e.message.includes(GEHEIM));
  const serverFout = nepBol({ status: { '/marketing/catalog/v1/products/search': 500 } });
  await assert.rejects(maakClient({ clientId: ID, clientSecret: GEHEIM, haal: serverFout.haal, pauze: 0 }).zoek('x'), (e) => /HTTP 500/.test(e.message) && !e.message.includes(GEHEIM));
});

test('bol: haal = zoektermen + bekende EANs, binnen het budget; 429 stopt netjes', async () => {
  const nep = nepBol({
    zoek: { lego: [product('5702017154206', 'LEGO Classic doos', 29.99, { categorie: 'Speelgoed' })] },
    producten: { '8710103917052': product('8710103917052', 'Philips Airfryer', 79) },
  });
  const uit = await haalBol({ env: { ...ENV, BOL_MAX_VERZOEKEN: '5' }, nu: NU, fetch: nep.haal, pauze: 0, zoektermen: ['lego'], bekendeEans: ['8710103917052', '4006381333931'] });
  assert.deepEqual(uit.map((a) => a.ean).sort(), ['5702017154206', '8710103917052']);
  assert.ok(nep.verzoeken.filter((v) => v.url.includes('/catalog/')).length <= 5);

  let n = 0;
  const druk = async (url) => {
    if (url.startsWith('https://login.bol.com')) return new Response(JSON.stringify({ access_token: 't', expires_in: 300 }), { status: 200 });
    n++;
    return n === 1 ? new Response(JSON.stringify({ results: [{ product: product('5702017154206', 'LEGO', 30) }] }), { status: 200 }) : new Response('{}', { status: 429, headers: { 'Retry-After': '30' } });
  };
  const log = [];
  const deels = await haalBol({ env: ENV, nu: NU, fetch: druk, pauze: 0, zoektermen: ['lego', 'puzzel'], bekendeEans: ['8710103917052', '5000112548167'], log: (m) => log.push(m) });
  assert.equal(deels.length, 1, 'wat al binnen was blijft');
  assert.equal(n, 2, 'na 429 geen verzoeken meer');
  assert.match(log.join('\n'), /te veel verzoeken/);

  const kapot = nepBol({ token: 401 });
  await assert.rejects(haalBol({ env: ENV, nu: NU, fetch: kapot.haal, pauze: 0, zoektermen: ['x'], bekendeEans: [], log: () => {} }), /geen enkel verzoek/);
});

test('bol: zonder sleutels uit; met sleutels doet hij mee in verzamel.js', async () => {
  assert.equal(bron.actief({}), false);
  assert.equal(bron.actief({ BOL_CLIENT_ID: 'x' }), false);
  assert.equal(bron.actief(ENV), true);
  const map = mkdtempSync(join(tmpdir(), 'bol-'));
  try {
    const nep = nepBol({ zoek: { airfryer: [product('8710103917052', 'Philips Airfryer XL', 89.99)] } });
    const status = await verzamel({ env: { ...ENV, BOL_ZOEKTERMEN: 'airfryer' }, nu: NU, map, fetch: nep.haal, log: () => {}, bronnen: [{ ...bron, haal: (c) => haalBol({ ...c, pauze: 0 }) }] });
    const s = status.bronnen.find((b) => b.naam === 'bol');
    assert.equal(s.status, 'ok');
    assert.equal(s.aantal, 1);
    assert.equal(status.demo, false, 'een echte bron zet de demo uit');
    const pad = join(map, 'historie', '8710103917052.json');
    assert.ok(existsSync(pad));
    const r = JSON.parse(readFileSync(pad, 'utf8'));
    assert.equal(r.winkels.bol.prijs, 89.99);
    assert.equal(r.bronnen.bol, '2026-12-22');
    assert.ok(!JSON.stringify(status).includes(GEHEIM));
  } finally {
    rmSync(map, { recursive: true, force: true });
  }
});
