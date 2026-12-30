// Noodstop en post op echte Postgres: de grenzen staan in de database, dus daar toetsen we ze.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';
import { maakOpslag } from '../../agents/opslag.js';
import { metSlot } from '../../agents/antwoord.js';
import { antwoorden, berichten, overzicht, reageer, versturen, zoeken, MEDIA } from '../../agents/post.js';

let db, opslag;
const uitgegaan = [];
const post = { sendMail: async (m) => { uitgegaan.push(m); return { messageId: `<${uitgegaan.length}@gmail.com>` }; } };
const van = 'voorbeeld.pers@gmail.com', opt = () => ({ opslag, post, van, wacht: 0 });
const haal = async (url) => (/robots/.test(url) ? { status: 404, tekst: '', url } : { status: 200, tekst: `Nieuwstip? Mail de redactie: redactie@${new URL(url).hostname.replace('www.', '')}`, url });
const lijst = berichten();
const een = async (q) => (await db.sql(q))[0];
const mail = (naar, tekst, extra = {}) => ({ id: `<in-${Math.random()}>`, van: naar.to, onderwerp: `Re: ${naar.subject}`, tekst, verwijst: [], koppen: {}, ...extra });
before(async () => { db = await nieuweDb(); opslag = maakOpslag((q) => db.sql(q)); });

test('zoeken: adres alleen met bewijs, en niets zonder uitnodiging', async () => {
  await zoeken({ opslag, haal: async (u) => (/oogtv/.test(u) ? { status: 200, tekst: 'Algemeen: info@oogtv.nl', url: u } : haal(u)), max: 100 });
  assert.equal(Number((await een('select count(*) as n from agents.contacten')).n), MEDIA.media.length);
  assert.equal((await een(`select status from agents.contacten where sleutel = 'oogtv.nl'`)).status, 'zoeken');
  assert.match((await een(`select bewijs from agents.contacten where sleutel = 'rtvnoord.nl'`)).bewijs, /Nieuwstip/);
  await assert.rejects(db.sql(`insert into agents.contacten (sleutel, naam, website, adres) values ('x.nl', 'X krant', 'https://x.nl/', 'info@x.nl')`), 'geen adres zonder bewijs');
});

test('zoeken: een bewaard adres waar bij staat dat het niet voor persberichten is, vervalt meteen', async () => {
  const doel = `sleutel = 'rtvnoord.nl'`, was = await een(`select adres, bewijs, bewijs_url from agents.contacten where ${doel}`);
  await db.sql(`update agents.contacten set adres = 'info@rtvnoord.nl', bewijs = 'Persberichten: redactie. Directie (niet voor persberichten): info@rtvnoord.nl' where ${doel}`);
  let gelezen = 0;
  await zoeken({ opslag, haal: async (u) => { gelezen++; return { status: 200, tekst: 'Algemeen: info@rtvnoord.nl', url: u }; }, max: 5 });
  const nu = await een(`select adres, status from agents.contacten where ${doel}`);
  assert.deepEqual([nu.adres, nu.status], [null, 'zoeken']);
  assert.ok(gelezen > 0, 'de website is meteen opnieuw gelezen');
  await db.sql(`update agents.contacten set adres = '${was.adres}', bewijs = '${was.bewijs.replace(/'/g, "''")}', bewijs_url = '${was.bewijs_url}', status = 'klaar', gezien = now(), bekeken = now() where ${doel}`);
});

test('versturen: rustig opbouwen, van 5 naar 30 per dag, nooit twee keer, eerst de belangrijkste', async () => {
  const dagLater = () => db.sql(`update agents.post set op = op - interval '25 hours'`);
  const eerder = (n, i) => db.sql(`insert into agents.post (contact, richting, sleutel, klasse, status, op, tekst) select c.id, 'uit', 'oud-${i}-' || g, 'nieuws', 'verstuurd', now() - interval '400 days', 'We horen niet bij de overheid' from generate_series(1, ${n}) g, agents.contacten c where c.sleutel = 'oud.nl'`);
  await db.sql(`insert into agents.contacten (sleutel, naam, website, adres, bewijs, bewijs_url, gezien, status) values ('oud.nl', 'Oude krant', 'https://oud.nl/', 'redactie@oud.nl', 'Nieuws? Mail redactie@oud.nl', 'https://oud.nl/', now() - interval '400 days', 'benaderd')`);
  assert.equal((await versturen({ ...opt(), lijst, max: 50 })).goed, 5, 'de eerste dagen 5 per dag');
  assert.match((await een(`select bewijs from agents.post where klasse = 'nieuws' and op > now() - interval '1 hour' limit 1`)).bewijs, /^https:.+ \| .*Nieuwstip/, 'de uitnodiging staat bij elk bericht');
  await dagLater(); await eerder(7, 1);
  assert.equal(Number((await een('select agents.post_ruimte() as n')).n), 10);
  await eerder(20, 2);
  assert.equal((await versturen({ ...opt(), lijst, max: 50 })).goed, 10);
  assert.equal(uitgegaan[0].to, 'redactie@rtvnoord.nl');
  assert.match(uitgegaan[0].headers['List-Unsubscribe'], /subject=stop/);
  assert.equal((await versturen({ ...opt(), lijst, max: 50 })).goed, 0, 'de dag is vol');
  await db.sql(`update agents.post set op = op - interval '25 hours'`);
  assert.equal((await versturen({ ...opt(), lijst })).goed, 10);
  assert.equal(new Set(uitgegaan.map((m) => m.to)).size, 25, 'niemand kreeg er twee');
  await db.sql(`update agents.post set op = op - interval '25 hours'`);
  const andere = lijst.map((b) => ({ ...b, thema: 'iets-anders' })).slice(0, 1);
  assert.equal((await versturen({ ...opt(), lijst: andere })).goed, 0, 'ook een ander onderwerp pas na 90 dagen');
});

test('30 per dag na een rustige opbouw; komt er te veel niet aan, dan terug naar 5', async () => {
  const zet = (n, status, dagen) => db.sql(`insert into agents.post (contact, richting, sleutel, klasse, status, op, tekst) select c.id, 'uit', 'opbouw-${status}-' || g, 'nieuws', '${status}', now() - interval '${dagen} days', 'We horen niet bij de overheid' from generate_series(1, ${n}) g, agents.contacten c where c.sleutel = 'oud.nl'`);
  const ruimte = async () => Number((await een('select agents.post_ruimte() as n')).n);
  const op = await db.sql(`select id, op from agents.post`); await db.sql(`update agents.post set op = op - interval '40 days'`);
  await zet(70, 'verstuurd', 2); assert.equal(await ruimte(), 30);
  await zet(6, 'mislukt', 3); assert.equal(await ruimte(), 5);
  await db.sql(`delete from agents.post where sleutel like 'opbouw-%'`); for (const r of op) await db.sql(`update agents.post set op = $2 where id = $1`, [r.id, r.op]);
});

test('redacties uit open data: alleen met een website en een bekend gebied, en ze krijgen nieuws over dat gebied', async () => {
  const { leesMedia, aanvullen } = await import('../../agents/media.js'), { alleBerichten } = await import('../../agents/post.js');
  const v = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  const antwoord = { results: { bindings: [v({ iLabel: 'Omroep Alkmaar', site: 'http://www.omroepzwolle.example/', gebiedLabel: 'Alkmaar' }), v({ iLabel: 'Stadsnieuws', site: 'https://stadsnieuws.example/x?y=1', plaatsLabel: 'gemeente Tilburg' }), v({ iLabel: 'Vaag', site: 'https://vaag.example/' }), v({ iLabel: 'Radio Ede', site: 'https://www.facebook.com/radioede' }), v({ iLabel: 'Q123', site: 'https://q.example/', gebiedLabel: 'Ede' }), v({ iLabel: 'Kapot', site: 'geen adres', gebiedLabel: 'Ede' })] } };
  assert.deepEqual(leesMedia(antwoord).map((m) => [m.sleutel, m.website, m.gebied]), [['omroepzwolle.example', 'https://www.omroepzwolle.example/', ['Alkmaar']], ['stadsnieuws.example', 'https://stadsnieuws.example/', ['Tilburg']]]);
  const web = async () => ({ ok: true, json: async () => antwoord });
  assert.equal(await aanvullen({ opslag, web }), 2); assert.equal(await aanvullen({ opslag, web }), null, 'één keer per 30 dagen');
  assert.ok(!(await alleBerichten(opslag)).some((b) => b.sleutel === 'omroepzwolle.example'), 'zonder uitnodiging op de website sturen we niets');
  await db.sql(`update agents.contacten set adres = 'redactie@omroepzwolle.example', bewijs = 'Nieuws? Mail redactie@omroepzwolle.example', bewijs_url = 'https://omroepzwolle.example/', gezien = now(), status = 'klaar' where sleutel = 'omroepzwolle.example'`);
  assert.match((await alleBerichten(opslag)).find((b) => b.sleutel === 'omroepzwolle.example').tekst, /Alkmaar/);
  await db.sql(`delete from agents.contacten where sleutel like '%.example'`);
});

test('antwoorden: vast antwoord, nooit na stop, geen eindeloze lus, tekst blijft in het postvak', async () => {
  const [a, b, c, d] = uitgegaan; const n = uitgegaan.length;
  const mails = [mail(a, 'Hoe komen jullie aan deze bedragen?'), mail(b, 'stop'), mail(c, 'Heeft u ook cijfers over gezinnen?'), mail(d, 'Ik ben afwezig tot maandag', { koppen: { 'auto-submitted': 'auto-replied' } }), mail({ to: 'reclame@casino.com', subject: 'x' }, 'Koop nu')];
  assert.equal(await antwoorden({ ...opt(), mails }), 1, 'één vraag wacht op de werksessie');
  assert.equal(uitgegaan.length, n + 1); assert.equal(uitgegaan[n].to, a.to); assert.equal(uitgegaan[n].inReplyTo, mails[0].id);
  await antwoorden({ ...opt(), mails });
  assert.equal(uitgegaan.length, n + 1, 'nog een keer lezen stuurt niets');
  assert.equal((await een(`select status from agents.contacten where adres = '${b.to}'`)).status, 'stop');
  assert.equal(Number((await een(`select count(*) as n from agents.post where richting = 'in'`)).n), 4, 'reclame bewaren we niet');
  assert.equal((await een(`select max(tekst) as t from agents.post where richting = 'in'`)).t, null);
  // Drie automatische antwoorden per 30 dagen is het hoogste
  for (let i = 0; i < 4; i++) await antwoorden({ ...opt(), mails: [mail(a, 'Wat is de bron van de cijfers?')] });
  assert.equal(uitgegaan.filter((m) => m.to === a.to && /^Re:/.test(m.subject)).length, 3);
  // De werksessie beantwoordt de open vraag; daarna is hij klaar
  const o = await overzicht({ opslag, mails });
  const open = o.open.find((x) => /gezinnen/.test(x.tekst));
  assert.ok(open && o.sleutel.length > 300 && !JSON.stringify(o).includes('PRIVATE'));
  assert.equal(await reageer({ ...opt(), binnen: open.id, onderwerp: 'x', tekst: metSlot('Ja, die staan in de tabel.'), automatisch: false }), true);
  assert.equal(await reageer({ ...opt(), binnen: open.id, onderwerp: 'x', tekst: metSlot('Nog een keer'), automatisch: false }), false);
  // Na stop ook geen nieuw nieuws, zelfs niet na een half jaar
  await db.sql(`update agents.post set op = op - interval '200 days'`); await db.sql(`update agents.contacten set gezien = now()`);
  const later = lijst.map((x) => ({ ...x, thema: 'voorjaar' }));
  for (let i = 0; i < 8; i++) { await versturen({ ...opt(), lijst: later }); await db.sql(`update agents.post set op = op - interval '2 days'`); }
  assert.equal(uitgegaan.filter((m) => m.to === b.to).length, 1);
});

test('storing: niets half verstuurd; een verkeerd adres krijgt geen tweede kans', async () => {
  await db.sql(`update agents.post set op = op - interval '200 days'`);
  const nieuw = lijst.map((x) => ({ ...x, thema: 'zomer' }));
  const stuk = { sendMail: async () => { throw Object.assign(new Error('x'), { code: 'ETIMEDOUT' }); } };
  assert.deepEqual(await versturen({ ...opt(), post: stuk, lijst: nieuw }), { goed: 0, tegen: 0, fout: 'tijdelijk' });
  assert.equal(Number((await een(`select count(*) as n from agents.post where status = 'bezig'`)).n), 0);
  const weg = { sendMail: async () => { throw Object.assign(new Error('x'), { responseCode: 550 }); } };
  await versturen({ ...opt(), post: weg, lijst: nieuw, max: 1 });
  assert.equal(Number((await een(`select count(*) as n from agents.contacten where status = 'onbestelbaar'`)).n), 1);
});

test('noodstop: agents mogen hem indrukken, alleen de eigenaar zet hem weer aan', async () => {
  await db.sql(`select agents.taken_toevoegen('[{"sleutel":"proef","soort":"markt.proef","agent":"markt","van":"test","prioriteit":1}]')`);
  await db.sql(`select agents.stop('mail', 'proef')`);
  assert.equal(Number((await een('select agents.post_ruimte() as n')).n), 0);
  assert.equal((await versturen({ ...opt(), lijst: lijst.map((x) => ({ ...x, thema: 'herfst' })) })).goed, 0);
  assert.equal((await db.sql('select * from agents.mails_klaarzetten(10)')).length, 0);
  await assert.rejects(db.sql(`update agents.schakelaars set dicht = false where naam = 'mail'`), /alleen_eigenaar/);
  await assert.rejects(db.sql(`delete from agents.schakelaars`), /alleen_eigenaar/);
  await db.sql(`select agents.stop('alles', 'proef')`);
  assert.equal((await db.sql(`select * from agents.taak_pakken('{}')`)).length, 0, 'ook geen taken');
  // Bezoekers en gewone gebruikers kunnen er niet bij; de eigenaar wel, met de tweede stap
  const gast = await db.gebruiker('gast@x.nl'), baas = await db.gebruiker('baas@x.nl');
  await assert.rejects(db.als(gast, `select public.beheer_noodstop('alles', false)`), /geen_beheerder/);
  await assert.rejects(db.als(null, 'select public.beheer_post()'), /permission denied/);
  await assert.rejects(db.als(gast, 'select * from agents.contacten'), /permission denied/);
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  await assert.rejects(db.als(baas, `select public.beheer_noodstop('alles', false)`), /geen_beheerder/);
  const d = (await db.als({ ...baas, aal: 'aal2' }, `select public.beheer_noodstop('alles', false) as d`))[0].d;
  assert.deepEqual(d.schakelaars.map((s) => [s.naam, s.dicht]), [['alles', false], ['mail', true]]);
  assert.ok(d.post.length > 5);
  assert.equal((await db.sql(`select * from agents.taak_pakken('{}')`)).length, 1, 'het werk gaat weer door');
  await assert.rejects(db.sql(`update agents.schakelaars set dicht = false where naam = 'mail'`), /alleen_eigenaar/, 'de toestemming gold alleen voor die ene keer');
});

test('drie berichten die niet aankomen in één week: de mail stopt vanzelf', async () => {
  const vers = await nieuweDb(), o = maakOpslag((q) => vers.sql(q)); const uit = [];
  await zoeken({ opslag: o, haal, max: 100 });
  const p = { sendMail: async (m) => { uit.push(m); return { messageId: `<b${uit.length}@x>` }; } };
  await versturen({ opslag: o, post: p, van, lijst, wacht: 0 });
  const terug = uit.slice(0, 3).map((m, i) => ({ id: `<t${i}>`, van: 'mailer-daemon@googlemail.com', onderwerp: 'Delivery Status Notification', tekst: '', verwijst: [], koppen: { 'x-failed-recipients': m.to } }));
  await antwoorden({ opslag: o, mails: terug, post: p, van });
  assert.equal((await vers.sql(`select dicht from agents.schakelaars where naam = 'mail'`))[0].dicht, true);
});

test('de controleur stopt de mail pas boven de 30 per dag', async () => {
  const d = (await een(`select pg_get_functiondef('private.controles()'::regprocedure) as d`)).d;
  assert.match(d, /meer dan 30 nieuwe berichten per dag/); assert.match(d, /'24 hours'\) > 30,/); assert.doesNotMatch(d, /'24 hours'\) > 10,/);
});
