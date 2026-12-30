// Geen enkel bericht van ons mag op phishing lijken (agents/veiligemail.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mailfouten, pauze, EERLIJK, CONTROLEPAGINA, NEPMAIL } from '../agents/veiligemail.js';
import { mailDns } from '../scripts/maildns.js';
import { berichten, reageer, antwoorden } from '../agents/post.js';
import { reactie, metSlot } from '../agents/antwoord.js';
import { mail } from '../agents/taken/verkoop.js';
import { kalender, mailHtml } from '../src/calc/herinneringen.js';
import { sjabloonHtml } from '../scripts/brevo.js';

test('alles wat wij nu versturen, komt door de toets', () => {
  for (const b of berichten()) assert.deepEqual(mailfouten(b), [], b.onderwerp);
  for (const segment of ['kinderopvang', 'bewindvoerders', 'gemeenten']) for (const stap of [1, 2, 3]) assert.deepEqual(mailfouten(mail({ stap, segment, organisatie: 'Kantoor X', afmeldcode: '0-0' })), [], `${segment} ${stap}`);
  for (const s of ['telefoon', 'geplaatst', 'gebruik', 'bron']) assert.deepEqual(mailfouten({ onderwerp: 'Re: tip', tekst: reactie(s), antwoord: true }), [], s);
  assert.deepEqual(mailfouten({ onderwerp: 'Re: vraag', tekst: metSlot('Dank voor uw vraag. Het bedrag staat in de tabel.'), antwoord: true }), []);
});

test('het onderwerp zegt de waarheid: de genoemde plaats heeft echt het hoogste bedrag', () => {
  for (const b of berichten()) {
    const [, hoog, laag] = b.onderwerp.match(/^Nieuwstip: inkomenstoeslag (?:in|op) (.+) hoger dan (?:in|op) (.+)$/) || assert.fail(b.onderwerp);
    const bedrag = (g) => Number(b.tekst.match(new RegExp(`(?:In|Op) ${g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} (?:krijgt iemand die alleen woont|is dat) (?:ongeveer )?€ ([\\d.]+)`))[1].replace('.', ''));
    assert.ok(bedrag(hoog) > bedrag(laag), b.onderwerp);
  }
});

test('wat op phishing lijkt, wordt tegengehouden', () => {
  const [goed] = berichten(), met = (extra, onderwerp = goed.onderwerp) => mailfouten({ onderwerp, tekst: `${extra}\n${goed.tekst}` });
  for (const [zin, reden] of [
    ['Log in met uw DigiD om verder te gaan.', /gegevens of geld/], ['Maak € 5 over via deze betaallink.', /gegevens of geld/], ['Bevestig nu uw gegevens.', /bevestigen/], ['Dit is uw laatste waarschuwing.', /onder druk/],
    ['Reageer binnen 24 uur.', /onder druk/], ['U heeft recht op een teruggave.', /belooft geld/], ['Klik hier voor meer.', /klik hier/], ['Kijk op https://toeslagbuddy.nl.evil.example/', /andere website/], ['Kijk op http://www.toeslagbuddy.nl/', /andere website/],
    ['<a href="x">link</a>', /opmaak/], ['https://bit.ly/x', /andere website/],
  ]) assert.ok(met(zin).some((x) => reden.test(x)), zin);
  assert.ok(mailfouten({ ...goed, tekst: goed.tekst.replace(EERLIJK, '') }).some((x) => /overheid/.test(x)));
  assert.ok(mailfouten({ ...goed, tekst: goed.tekst.replaceAll(CONTROLEPAGINA, '') }).some((x) => /na te trekken/.test(x)));
  for (const kop of ['BELANGRIJK bericht over uw toeslag', 'Nu € 621 extra voor uw lezers', 'Bericht van Dienst Toeslagen', 'Re: uw vraag van gisteren', 'Let op!']) assert.ok(met('', kop).length, kop);
});

test('ook herinneringen en de bevestigingsmail zeggen dat we niet van de overheid zijn', () => {
  for (const m of kalender(2027)) assert.deepEqual(mailfouten({ onderwerp: m.titel, tekst: `${m.tekst} ToeslagBuddy Peter Bos ${EERLIJK} ${CONTROLEPAGINA}` }).filter((x) => !/onderwerp/.test(x)), [], m.titel);
  for (const html of [sjabloonHtml(), ...kalender(2027).map((m) => mailHtml(m))]) {
    assert.ok(html.includes(EERLIJK)); assert.match(html, /\/over\/#mail"/); assert.doesNotMatch(html, /klik op|klik hier/i);
    for (const [, u] of html.matchAll(/href="([^"]+)"/g)) assert.match(u, /^(https:\/\/www\.toeslagbuddy\.nl\/|\{\{ (doubleoptin|unsubscribe) \}\}$)/, u);
  }
  // De pagina waar elke mail naar verwijst, bestaat en zegt hetzelfde
  const pagina = readFileSync(new URL('../src/site/pages.js', import.meta.url), 'utf8');
  assert.match(pagina, /<h2 id="mail">/); assert.match(pagina, /Geen DigiD, geen BSN, geen bankgegevens en geen geld/);
});

test('tussen twee berichten zit een wisselende pauze', () => {
  assert.equal(pauze(() => 0), 30000); assert.equal(pauze(() => 1), 90000);
});

test('een verdacht antwoord gaat niet weg, en wie ons nep noemt, zet alle mail stil', async () => {
  const vragen = [];
  const opslag = { sql: async (s) => { vragen.push(s); return /from agents\.contacten/.test(s) ? [{ id: 1, sleutel: 'krant.nl', adres: 'redactie@krant.nl' }] : /post_binnen/.test(s) ? [{ id: 5 }] : []; } };
  const post = { sendMail: async () => assert.fail('mag niet versturen') };
  assert.equal(await reageer({ opslag, post, van: 'x@gmail.com', binnen: 1, onderwerp: 'Vraag', tekst: metSlot('Log in met uw wachtwoord.'), automatisch: false }), false);
  assert.equal(vragen.length, 0);
  await antwoorden({ opslag, post, van: 'x@gmail.com', mails: [{ id: '<a>', van: 'redactie@krant.nl', onderwerp: 'Re: tip', tekst: 'Dit lijkt wel phishing. Stop hiermee.', verwijst: [], koppen: {} }] });
  assert.ok(vragen.some((s) => /agents\.stop\('mail'/.test(s)));
  assert.ok(NEPMAIL.test('Dit is oplichting')); assert.ok(!NEPMAIL.test('Mogen we de cijfers gebruiken?'));
});

test('DNS: zegt eerlijk of een ander uit onze naam kan mailen', async () => {
  const dns = (r) => async (n, t) => { const x = r[`${t} ${n}`]; if (!x) throw Object.assign(new Error('x'), { code: 'ENODATA' }); return x; };
  const goed = { 'TXT toeslagbuddy.nl': [['v=spf1 include:spf.improvmx.com include:spf.brevo.com ~all'], ['iets anders']], 'TXT _dmarc.toeslagbuddy.nl': [['v=DMARC1; p=quarantine; rua=mailto:x@y.nl']], 'CNAME brevo1._domainkey.toeslagbuddy.nl': ['b1.x.dkim.brevo.com'] };
  assert.deepEqual((await mailDns(dns(goed))).map((r) => r.ok), [true, true, true]);
  assert.match((await mailDns(dns({ ...goed, 'TXT _dmarc.toeslagbuddy.nl': [['v=DMARC1; p=none']] })))[2].uitleg, /nog niet tegengehouden/);
  assert.deepEqual((await mailDns(dns({}))).map((r) => r.ok), [false, false, false]);
  assert.equal((await mailDns(async () => { throw Object.assign(new Error('x'), { code: 'ETIMEOUT' }); }))[0].ok, null);
});
