// Aanmelden zonder de eigenaar: tekenen, collega's, mails en opruimen, op echte Postgres.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';
import { VERSIE, afdruk, getekend, tekst } from '../../src/calc/overeenkomst.js';
import { voerUit } from '../../agents/orkestrator.js';
import { maakOpslag } from '../../agents/opslag.js';
import { mailfouten } from '../../agents/veiligemail.js';

let db, baas, a, hash; const mails = [];
const mfa = async (u) => { await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [u.id]); u.aal = 'aal2'; return u; };
const draai = (r = 'ok') => voerUit({ id: 0, soort: 'verkoop.kantoren', agent: 'verkoop', invoer: {} }, { opslag: maakOpslag((q) => db.sql(q)), nu: new Date(), verstuur: async (m) => { mails.push(m); return r; } });
const aan = (u, x = {}) => db.rpc(u, 'overeenkomst_aangaan', { p_afdruk: hash, p_kantoor: 'Bewind Voorbeeld B.V.', p_naam: 'Sam Voorbeeld', p_functie: 'eigenaar', ...x });
const post = async () => (await db.sql(`select onderwerp, tekst from public.berichten where soort = 'crm-kantoor' order by aangemaakt desc limit 1`))[0];

before(async () => {
  db = await nieuweDb(); hash = await afdruk();
  baas = await mfa(await db.gebruiker('baas@toeslagbuddy.nl')); await db.sql('insert into public.beheerders (user_id) values ($1)', [baas.id]);
});

test('zolang de eigenaar niet tekende, wacht een kantoor en hoort de eigenaar wat hij moet doen', async () => {
  a = await mfa(await db.eigenaar('a@kantoor.nl', 'Kantoor A'));
  assert.equal(await db.rpc(a, 'overeenkomst_klaar'), null); assert.match(await db.fout(aan(a)), /overeenkomst_niet_klaar/);
  assert.match((await post()).onderwerp, /wacht op jouw handtekening/); assert.match((await post()).tekst, /beheer/);
});

test('alleen de eigenaar van ToeslagBuddy tekent de standaardtekst', async () => {
  for (const [f, x] of [['beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: 'Peter Bos' }], ['beheer_overeenkomst_intrekken', {}], ['beheer_overeenkomst_tekst', {}]]) assert.match(await db.fout(db.rpc(a, f, x)), /geen_beheerder/);
  const s = await db.rpc(baas, 'beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: 'Peter Bos' });
  assert.equal(s.afdruk, hash, 'browser en database rekenen dezelfde afdruk uit');
  for (const u of [a, null]) for (const t of ['overeenkomsten', 'overeenkomst_teksten']) assert.match(await db.fout(db.als(u, `select * from private.${t}`)), /permission denied/);
  assert.match(await db.fout(db.rpc(null, 'overeenkomst_klaar')), /permission denied/);
});

test('een kantoor tekent zelf: precies deze tekst, één keer, en dan gaat het CRM open', async () => {
  assert.match(await db.fout(db.rpc(a, 'crm_openen')), /geen_overeenkomst/);
  assert.match(await db.fout(aan(a, { p_afdruk: 'a'.repeat(64) })), /overeenkomst_gewijzigd/);
  for (const x of [{ p_naam: ' ' }, { p_functie: '' }, { p_kantoor: '' }]) assert.match(await db.fout(aan(a, x)), /check/);
  assert.match(await db.fout(aan({ ...a, aal: 'aal1' })), /tweede_stap_nodig/);
  const o = await aan(a); assert.equal(o.kantoor, 'Bewind Voorbeeld B.V.'); assert.match(getekend(o), /Sam Voorbeeld, eigenaar/); assert.equal(o.tekst, tekst());
  assert.match(await db.fout(aan(a)), /al_getekend/);
  assert.equal((await db.rpc(a, 'crm_openen')).alleen_lezen, false);
  assert.match((await post()).tekst, /Je hoeft niets te doen/);
  assert.match(await db.fout(db.sql(`update private.overeenkomsten set naam = 'Iemand anders'`)), /ligt_vast/); assert.match(await db.fout(db.sql(`update private.overeenkomst_teksten set tekst = tekst || '!'`)), /ligt_vast/);
});

test('collega: krijgt één mail, komt binnen met het eigen adres, een ander niet', async () => {
  await draai(); mails.length = 0;
  const token = await db.rpc(a, 'crm_uitnodigen', { p_email: 'Collega@kantoor.nl' }); assert.match(token, /^[0-9a-f]{64}$/);
  await draai('geweigerd'); await draai(); await draai();
  assert.equal(mails.length, 2, 'geweigerd: nog één keer; daarna nooit meer'); assert.equal(mails[1].adres, 'collega@kantoor.nl'); assert.match(mails[1].tekst, /CRM van Kantoor A/); assert.ok(!mails[1].tekst.includes(token));
  assert.deepEqual(mailfouten(mails[1]), []);
  const vreemd = await db.gebruiker('vreemd@x.nl'), c = await mfa(await db.gebruiker('collega@kantoor.nl'));
  assert.equal(await db.rpc(vreemd, 'crm_uitnodiging'), null); assert.match(await db.fout(db.rpc(vreemd, 'crm_uitnodiging_aannemen')), /uitnodiging_ongeldig/);
  await db.sql('update auth.users set email_confirmed_at = null where id = $1', [c.id]); assert.equal(await db.rpc(c, 'crm_uitnodiging'), null, 'eerst het adres bevestigen');
  await db.sql('update auth.users set email_confirmed_at = now() where id = $1', [c.id]);
  assert.deepEqual(await db.rpc(c, 'crm_uitnodiging'), { kantoor: 'Kantoor A', door: 'a@kantoor.nl' });
  assert.equal((await db.rpc(c, 'crm_uitnodiging_aannemen')).rol, 'lid'); assert.ok((await db.rpc(c, 'crm_openen')).kantoor);
  assert.match(await db.fout(db.rpc(c, 'crm_uitnodiging_aannemen')), /al_lid/); assert.match(await db.fout(db.rpc(c, 'crm_uitnodigen', { p_email: 'x@y.nl' })), /geen_eigenaar/);
  assert.equal((await db.rpc(c, 'mijn_overeenkomst')).naam, 'Sam Voorbeeld'); assert.equal(await db.rpc(vreemd, 'mijn_overeenkomst'), null);
});

test('halverwege gestopt: na twee dagen één herinnering, niet als er getekend is of de noodstop aanstaat', async () => {
  const b = await mfa(await db.eigenaar('b@kantoor.nl', 'Kantoor B')); mails.length = 0;
  await draai(); assert.equal(mails.length, 0);
  await db.sql(`update public.organisaties set aangemaakt = now() - interval '3 days'`);
  await db.rpc(baas, 'beheer_noodstop', { wat: 'mail', stoppen: true }); await draai(); assert.equal(mails.length, 0);
  await db.rpc(baas, 'beheer_noodstop', { wat: 'mail', stoppen: false }); await draai(); await draai();
  assert.deepEqual(mails.map((m) => [m.adres, m.onderwerp]), [['b@kantoor.nl', 'Je kantoor staat klaar, alleen nog tekenen']]); assert.deepEqual(mailfouten(mails[0]), []);
  await db.rpc(baas, 'beheer_overeenkomst_intrekken'); assert.match(await db.fout(aan(b)), /niet_klaar/); assert.ok((await db.rpc(a, 'crm_openen')).kantoor, 'wie al tekende, werkt door');
});

test('30 dagen na het einde zijn de gegevens weg; de handtekening blijft vijf jaar', async () => {
  await db.sql(`insert into public.crm_regels (organisatie_id, soort, id, versie, iv, data) values ($1, 'tags', 1, 1, 'AAAAAAAAAAAAAAAA', 'AAAA')`, [a.org]);
  const over = async () => { await db.sql('select private.crm_opruimen()'); return (await db.sql('select 1 from public.crm_regels')).length; };
  await db.sql(`update public.organisaties set proef_eind = now() - interval '29 days' where id = $1`, [a.org]); assert.equal(await over(), 1);
  await db.sql(`update public.organisaties set proef_eind = now() - interval '31 days' where id = $1`, [a.org]); assert.equal(await over(), 0);
  await db.sql('delete from public.organisaties where id = $1', [a.org]);
  const [o] = await db.sql('select organisatie, einde from private.overeenkomsten'); assert.equal(o.organisatie, null); assert.ok(o.einde);
  await db.sql(`update private.overeenkomsten set einde = now() - interval '6 years'`); assert.equal((await db.sql('select private.overeenkomsten_opruimen() as n'))[0].n, 1);
});
