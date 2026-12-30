// De link voor de cliënt, op echte Postgres: één keer, 14 dagen, alleen voor het eigen kantoor, en wij lezen niets.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';
import { VERSIE, afdruk, tekst } from '../../src/calc/overeenkomst.js';
import { afdrukVan, leesLink, linkVoor, nieuwVerzoek, openAntwoord, sluitAntwoord } from '../../src/calc/invullen.js';

let db, a, b;
const kantoor = async (mail, naam) => {
  const u = await db.eigenaar(mail, naam); await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [u.id]); u.aal = 'aal2';
  await db.rpc(u, 'overeenkomst_aangaan', { p_afdruk: await afdruk(), p_kantoor: naam, p_naam: 'Sam Voorbeeld', p_functie: 'eigenaar' }); return u;
};
before(async () => {
  db = await nieuweDb(); const baas = await db.gebruiker('baas@toeslagbuddy.nl'); baas.aal = 'aal2';
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [baas.id]); await db.sql('insert into public.beheerders (user_id) values ($1)', [baas.id]);
  await db.rpc(baas, 'beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: 'Peter Bos' });
  a = await kantoor('a@kantoor.nl', 'Kantoor A'); b = await kantoor('b@kantoor.nl', 'Kantoor B');
});
const vraag = async (u) => { const v = await nieuwVerzoek(); await db.rpc(u, 'crm_formulier_maken', { p_id: v.id, p_afdruk: await afdrukVan(v.code) }); return { v, link: leesLink('#' + linkVoor(v, 'https://x').split('#')[1]) }; };
const stuur = (l, inhoud) => db.rpc(null, 'formulier_insturen', { p_id: l.id, p_code: l.code, p_inhoud: JSON.stringify(inhoud) });

test('van link tot antwoord: het kantoor leest het, de database niet', async () => {
  const { v, link } = await vraag(a);
  assert.equal((await db.rpc(null, 'formulier_openen', { p_id: link.id, p_code: link.code })).kantoor, 'Kantoor A');
  assert.deepEqual(await db.rpc(a, 'crm_formulieren_binnen'), []);
  assert.equal(await stuur(link, await sluitAntwoord(link, { situatie: { leeftijd: '34' }, opmerking: 'Zonneveld' })), true);
  const rij = JSON.stringify(await db.sql('select * from public.crm_formulieren')); assert.ok(!rij.includes('Zonneveld') && !rij.includes(v.code) && !rij.includes(v.geheim));
  const [r] = await db.rpc(a, 'crm_formulieren_binnen'); assert.equal((await openAntwoord(v, r.inhoud)).opmerking, 'Zonneveld');
  assert.deepEqual(await db.rpc(b, 'crm_formulieren_binnen'), [], 'een ander kantoor ziet niets'); assert.equal(await db.rpc(b, 'crm_formulier_weg', { p_id: v.id }), false);
  assert.match(await db.fout(stuur(link, await sluitAntwoord(link, {}))), /link_ongeldig/, 'één keer'); assert.match(await db.fout(db.rpc(null, 'formulier_openen', { p_id: link.id, p_code: link.code })), /link_ongeldig/);
  assert.equal(await db.rpc(a, 'crm_formulier_weg', { p_id: v.id }), true); assert.equal((await db.sql('select count(*)::int as n from public.crm_formulieren'))[0].n, 0);
});

test('zonder de juiste code, te laat of met rommel: niets', async () => {
  const { v, link } = await vraag(a);
  for (const x of [{ ...link, code: 'x'.repeat(24) }, { ...link, code: null }, { ...link, id: '00000000-0000-4000-8000-000000000000' }]) assert.match(await db.fout(db.rpc(null, 'formulier_openen', { p_id: x.id, p_code: x.code })), /link_ongeldig/);
  const goed = await sluitAntwoord(link, {});
  for (const slecht of [{}, { ...goed, extra: 1 }, { ...goed, data: '<script>' }, { ...goed, data: 'A'.repeat(10001) }, { ...goed, v: 2 }]) assert.match(await db.fout(stuur(link, slecht)), /ongeldig/);
  await db.sql(`update public.crm_formulieren set vervalt = now() - interval '1 minute' where id = $1`, [v.id]);
  assert.match(await db.fout(stuur(link, goed)), /link_ongeldig/); assert.equal((await db.sql('select private.formulieren_opruimen() as n'))[0].n, 1);
});

test('rechten: tabel dicht, maken alleen met account, tweede stap en overeenkomst', async () => {
  for (const u of [null, a]) assert.match(await db.fout(db.als(u, 'select * from public.crm_formulieren')), /permission denied/);
  for (const [f, x] of [['crm_formulier_maken', { p_id: '00000000-0000-4000-8000-000000000001', p_afdruk: 'a'.repeat(64) }], ['crm_formulieren_binnen', {}], ['crm_formulier_weg', { p_id: '00000000-0000-4000-8000-000000000001' }]]) {
    assert.match(await db.fout(db.rpc(null, f, x)), /permission denied/); assert.match(await db.fout(db.rpc({ ...a, aal: 'aal1' }, f, x)), /tweede_stap_nodig/);
  }
  const c = await db.eigenaar('c@kantoor.nl', 'Kantoor C'); await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [c.id]); c.aal = 'aal2';
  assert.match(await db.fout(vraag(c)), /geen_overeenkomst/);
});

test('alles wissen gooit ook de links weg; na de gratis maand komt er niets nieuws bij', async () => {
  const { link } = await vraag(b); await db.rpc(b, 'crm_wissen'); assert.match(await db.fout(db.rpc(null, 'formulier_openen', { p_id: link.id, p_code: link.code })), /link_ongeldig/);
  const { link: l2 } = await vraag(b); await db.sql(`update public.organisaties set proef_eind = now() - interval '1 day' where naam = 'Kantoor B'`);
  assert.match(await db.fout(stuur(l2, await sluitAntwoord(l2, {}))), /link_ongeldig/); assert.ok(await db.fout(vraag(b))); assert.deepEqual(await db.rpc(b, 'crm_formulieren_binnen'), []);
  await db.sql(`update public.organisaties set proef_eind = now() - interval '31 days' where naam = 'Kantoor B'`); assert.equal((await db.sql('select private.formulieren_opruimen() as n'))[0].n, 1);
});
