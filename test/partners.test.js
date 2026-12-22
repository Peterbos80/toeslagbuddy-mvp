import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { envelop, naarObject, ontleed, lijstVan, wsdlInfo, maakClient, pastBij, ONDERWERPEN, kies, plan, vergoeding, veiligeLink } from '../scripts/partners/tradetracker.js';
import { koppelPartners } from '../src/site/partners.js';

const camp = (ID, name, status = 'notsignedup', extra = {}) => ({ ID: String(ID), name, URL: `https://${name.toLowerCase().replace(/\W/g, '')}.example`, info: { campaignDescription: extra.omschrijving || '', assignmentStatus: status, trackingURL: status === 'accepted' ? `https://tc.tradetracker.net/?c=${ID}&m=0&a=1&r=&u=` : '', commission: { leadCommission: String(extra.lead || 0) }, stopDate: extra.stop || '' } });

test('partneragent: SOAP-bericht is geldig en ontsnapt waarden', () => {
  const x = envelop('getCampaigns', { affiliateSiteID: 5, options: { query: 'a<b&c', limit: 10 } });
  assert.match(x, /<ns1:getCampaigns><affiliateSiteID>5<\/affiliateSiteID><options><query>a&lt;b&amp;c<\/query><limit>10<\/limit><\/options><\/ns1:getCampaigns>/);
});

test('partneragent: SOAP-antwoord met items wordt een lijst', () => {
  const xml = `<SOAP-ENV:Envelope><SOAP-ENV:Body><ns1:getCampaignsResponse><campaigns><item><ID>1</ID><name>Zorg A</name><info><assignmentStatus>accepted</assignmentStatus></info></item><item><ID>2</ID><name>B</name></item></campaigns></ns1:getCampaignsResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>`;
  const r = naarObject(ontleed(xml).kinderen[0].kinderen[0].kinderen[0].kinderen[0]);
  assert.equal(r.length, 2);
  assert.equal(r[0].info.assignmentStatus, 'accepted');
});

test('partneragent: huidige API (SOAP 1.2 document/literal) uit de WSDL, en lijsten in alle vormen', async () => {
  const wsdl = `<definitions xmlns:soap12="http://schemas.xmlsoap.org/wsdl/soap12/" targetNamespace="https://ws.tradetracker.com/soap/affiliate"><types><xsd:schema elementFormDefault="qualified"/></types><binding><soap12:binding style="document" transport="http://schemas.xmlsoap.org/soap/http"/><operation name="getCampaigns"><soap12:operation soapAction="https://ws.tradetracker.com/soap/affiliate/getCampaigns"/></operation></binding><service><port><soap12:address location="https://ws.tradetracker.com/soap/affiliate"/></port></service></definitions>`;
  const i = wsdlInfo(wsdl);
  assert.deepEqual([i.soap12, i.document, i.gekwalificeerd], [true, true, true]);
  assert.match(envelop('getCampaigns', { affiliateSiteID: 5 }, i), /<env:Envelope xmlns:env="http:\/\/www\.w3\.org\/2003\/05\/soap-envelope"><env:Body><getCampaigns xmlns="https:\/\/ws\.tradetracker\.com\/soap\/affiliate"><affiliateSiteID>5<\/affiliateSiteID><\/getCampaigns>/);
  const verzoeken = [];
  const haal = async (u, o) => {
    verzoeken.push([u, o]);
    if (u.endsWith('?wsdl')) return { ok: true, text: async () => wsdl };
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => '<e:Envelope><e:Body><getCampaignsResponse><campaigns><campaign><ID>1</ID><name>A</name></campaign><campaign><ID>2</ID><name>B</name></campaign></campaigns></getCampaignsResponse></e:Body></e:Envelope>' };
  };
  const lijst = await maakClient({ customerID: 1, passphrase: 'x', haal }).campagnes(5, { limit: 1 });
  assert.deepEqual(lijst.map((c) => c.ID), ['1', '2']);
  assert.match(verzoeken[1][1].headers['Content-Type'], /application\/soap\+xml; charset=utf-8; action="https:\/\/ws\.tradetracker\.com\/soap\/affiliate\/getCampaigns"/);
  // Andere vormen: los element, één item, leeg
  const w = (x) => ontleed(`<r>${x}</r>`).kinderen[0];
  assert.equal(lijstVan(w('<campaign><ID>7</ID><name>X</name></campaign>')).length, 1);
  assert.equal(lijstVan(w('<campaigns><item><ID>7</ID><name>X</name></item></campaigns>')).length, 1);
  assert.deepEqual(lijstVan(w('<campaigns/>')), []);
});

test('partneragent: inloggen bewaart de sessie en fouten lekken de sleutel niet', async () => {
  const verzoeken = [];
  const haal = async (u, o) => {
    if (u.endsWith('?wsdl')) return { ok: false, text: async () => '' };
    verzoeken.push(o);
    if (o.body.includes('authenticate')) return { ok: true, status: 200, headers: { get: () => 'PHPSESSID=abc; path=/' }, text: async () => '<Envelope><Body><authenticateResponse/></Body></Envelope>' };
    return { ok: false, status: 500, headers: { get: () => null }, text: async () => '<Envelope><Body><Fault><faultstring>Ongeldig: geheim123</faultstring></Fault></Body></Envelope>' };
  };
  const tt = maakClient({ customerID: 1, passphrase: 'geheim123', haal });
  await tt.inloggen();
  await assert.rejects(tt.sites(), (e) => !e.message.includes('geheim123'));
  assert.equal(verzoeken[1].headers.Cookie, 'PHPSESSID=abc');
  assert.match(verzoeken[0].headers.SOAPAction, /affiliate\/authenticate"$/);
});

test('partneragent: kiest passende campagnes, nooit leningen of gokken, hoogste vergoeding eerst', () => {
  const lijst = [
    camp(1, 'Zorgvergelijker Klein', 'notsignedup', { omschrijving: 'zorgverzekering vergelijken', lead: 5 }),
    camp(2, 'Zorgvergelijker Groot', 'notsignedup', { omschrijving: 'zorgverzekering vergelijken', lead: 20 }),
    camp(3, 'Snel Geld Lenen', 'notsignedup', { omschrijving: 'zorgverzekering en lening', lead: 99 }),
    camp(4, 'Oude Zorg', 'notsignedup', { omschrijving: 'zorgverzekering', lead: 50, stop: '2020-01-01' }),
    camp(5, 'Energie Direct', 'accepted', { omschrijving: 'energie en groene stroom', lead: 15 }),
  ];
  assert.deepEqual(kies(lijst, 'zorgverzekering', new Date('2026-12-22')).map((c) => c.ID), ['2', '1']);
  assert.equal(vergoeding(lijst[1]), 20);
  const p = plan(lijst, new Date('2026-12-22'));
  assert.deepEqual(p.aanmelden.map((a) => a.id), [2, 1]);
  assert.equal(p.links.energie.id, 5);
  assert.ok(!p.aanmelden.some((a) => a.id === 3 || a.id === 4));
  assert.ok(veiligeLink(p.links.energie.url));
  assert.ok(!veiligeLink('javascript:alert(1)'));
});

test('partneragent: gevonden links vullen de site aan; een eigen link gaat voor', () => {
  const map = mkdtempSync(join(tmpdir(), 'partners-'));
  writeFileSync(join(map, 'tradetracker.json'), JSON.stringify({ links: { energie: { url: 'https://tc.tradetracker.net/?c=5' }, zorgverzekering: { url: 'https://tc.tradetracker.net/?c=2' }, internet: { url: 'javascript:alert(1)' } } }));
  const config = { partners: { energie: { url: '' }, zorgverzekering: { url: 'https://eigen.example/link' }, internet: { url: '' } } };
  const uit = koppelPartners(config, map);
  assert.equal(config.partners.energie.url, 'https://tc.tradetracker.net/?c=5');
  assert.equal(config.partners.zorgverzekering.url, 'https://eigen.example/link');
  assert.equal(config.partners.internet.url, '');
  assert.deepEqual(uit, ['energie (tradetracker)']);
});

test('partneragent: een webshop die toevallig "energie" of "kinderopvang" noemt telt niet mee', () => {
  const c = (name, cat, omschrijving) => ({ ID: '9', name, URL: 'https://x.example', info: { category: { name: cat }, campaignDescription: omschrijving } });
  assert.equal(pastBij(c('Loxam.nl', 'Zakelijk & Bouw', 'Verhuur van aggregaten voor energie op de bouwplaats'), ONDERWERPEN.energie), false);
  assert.equal(pastBij(c('Sunweb Winter', 'Reizen', 'Wintersport met kinderopvang in het hotel'), ONDERWERPEN.kinderopvang), false);
  assert.equal(pastBij(c('heritage-hype.com', 'Mode', 'Bestel snel via internet'), ONDERWERPEN.internet), false);
  assert.equal(pastBij(c('Energiek.nl', 'Energie', ''), ONDERWERPEN.energie), true);
  assert.equal(pastBij(c('Overstappen.nl', 'Energie & Telecom', 'Vergelijk internet en energie'), ONDERWERPEN.internet), true);
});
