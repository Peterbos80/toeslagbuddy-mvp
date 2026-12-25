import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kalender, vandaag, mailHtml, campagneNaam, LIJSTEN } from '../src/calc/herinneringen.js';

test('kalender: elke lijst krijgt mails, elke mail hoort bij een bestaande lijst', () => {
  const k = kalender(2027);
  for (const lijst of Object.keys(LIJSTEN)) assert.ok(k.some((m) => m.lijst === lijst), lijst);
  for (const m of k) {
    assert.ok(LIJSTEN[m.lijst], m.id);
    assert.match(m.datum, /^2027-\d{2}-\d{2}$/);
    assert.match(m.url, /^\//);
    assert.ok(m.titel && m.tekst && m.knop, m.id);
  }
  assert.deepEqual([...new Set(k.map(campagneNaam))].length, k.length, 'namen zijn uniek');
});

test('kalender: de vaste momenten van Mijn Buddy', () => {
  const k = kalender(2027);
  const op = (id) => k.find((m) => m.id === id)?.datum;
  assert.equal(op('voorschot-januari'), '2027-01-05');
  assert.equal(op('definitief'), '2027-07-01');
  assert.equal(op('aanvragen-vorig-jaar'), '2027-12-01');
  assert.equal(op('zorgpremies'), '2027-11-12');
  assert.equal(op('zorg-overstappen'), '2027-12-20');
  assert.match(k.find((m) => m.id === 'aanvragen-vorig-jaar').titel, /2026/);
});

test('vandaag: alleen de mails van die dag', () => {
  assert.deepEqual(vandaag('2027-11-12').map((m) => m.id), ['zorgpremies']);
  assert.deepEqual(vandaag('2027-11-13'), []);
  assert.deepEqual(vandaag('2028-01-05').map((m) => m.id), ['voorschot-januari']);
});

test('mail: afmeldlink, afzender, link met ref en ge-escapete tekst', () => {
  const m = { ...kalender(2027).find((x) => x.id === 'definitief'), titel: 'A <b> & "c"' };
  const html = mailHtml(m);
  assert.match(html, /\{\{ unsubscribe \}\}/);
  assert.match(html, /particulier initiatief van Peter Bos \(geen bedrijf\)/);
  assert.match(html, /href="https:\/\/www\.toeslagbuddy\.nl\/brief-van-toeslagen\/\?ref=mail#definitief"/);
  assert.match(html, /A &lt;b&gt; &amp; &quot;c&quot;/);
  assert.doesNotMatch(html, /<b>/);
});
