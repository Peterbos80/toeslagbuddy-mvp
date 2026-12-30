// Het CRM voor kantoren op echte Postgres: wie komt erin, wat ziet de server, en blijven kantoren gescheiden?
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweDb } from './helpers.js';
import { nieuwKantoor, openKantoor, openRegel, sluitRegel } from '../../src/calc/kantoor.js';

let db, a, b, collega, baas, sleutel;
const R = 100000, WW = 'vier rode fietsen buiten';
const mfa = async (u) => { await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [u.id]); u.aal = 'aal2'; return u; };
const schrijf = (u, regels) => db.rpc(u, 'crm_schrijven', { p_regels: JSON.stringify(regels) });
const lees = async (u, extra = {}) => (await db.rpc(u, 'crm_lezen', extra)).regels;
const regel = (inhoud, id = 1, versie = 1, soort = 'contacts') => sluitRegel(sleutel, a.org, { soort, id, versie }, inhoud);

before(async () => {
  db = await nieuweDb();
  a = await db.eigenaar('a@kantoor.nl'); b = await db.eigenaar('b@ander.nl');
  baas = await mfa(await db.gebruiker('baas@toeslagbuddy.nl')); await db.sql('insert into public.beheerders (user_id) values ($1)', [baas.id]);
});

test('niemand komt erin zonder inlog, tweede stap, kantoor en getekende overeenkomst', async () => {
  assert.match(await db.fout(db.rpc(null, 'crm_openen')), /permission denied/);
  assert.match(await db.fout(db.rpc(a, 'crm_openen')), /tweede_stap_nodig/);
  assert.match(await db.fout(db.rpc({ ...a, aal: 'aal2' }, 'crm_openen')), /tweede_stap_nodig/, 'aal2 zonder bevestigde factor');
  await mfa(a); await mfa(b);
  assert.match(await db.fout(db.rpc(a, 'crm_openen')), /geen_overeenkomst/);
  const n = await nieuwKantoor(a.org, WW, R);
  assert.match(await db.fout(db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true })), /geen_overeenkomst/);
  // Alleen de beheerder legt de overeenkomst vast, een kantoor kan dat niet zelf
  assert.match(await db.fout(db.rpc(a, 'beheer_overeenkomst', { org: a.org, getekend: true })), /geen_beheerder/);
  for (const u of [a, b]) await db.rpc(baas, 'beheer_overeenkomst', { org: u.org, getekend: true });
  assert.ok((await db.rpc(baas, 'beheer_organisaties')).every((o) => o.overeenkomst_op));
  assert.match(await db.fout(db.rpc(await mfa(await db.gebruiker('los@x.nl')), 'crm_openen')), /geen_kantoor/);
  assert.match(await db.fout(db.rpc(baas, 'crm_openen')), /geen_kantoor/, 'ook de beheerder komt er niet in');
  for (const t of ['crm_regels', 'crm_sleutels']) for (const u of [a, null]) assert.match(await db.fout(db.als(u, `select * from public.${t}`)), /permission denied/);
});

test('inrichten, bewaren, openen: de server ziet alleen onleesbare tekst', async () => {
  const n = await nieuwKantoor(a.org, WW, R); sleutel = n.sleutel;
  assert.match(await db.fout(schrijf(a, [await regel({ x: 1 })])), /niet_ingericht/);
  assert.match(await db.fout(db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify({ wachtwoord: { zout: 'x' } }), p_nieuw: true })), /ongeldige_sleutel/);
  await db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true });
  assert.match(await db.fout(db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true })), /al_ingericht/);
  await schrijf(a, [await regel({ first_name: 'Samira', last_name: 'Voorbeeld' }), await regel({ text: 'Huurtoeslag aanvragen' }, 5, 1, 'tasks')]);
  const alles = JSON.stringify([await db.sql('select * from public.crm_regels'), await db.sql('select * from public.crm_sleutels'), await db.sql('select * from public.audit_log')]);
  assert.doesNotMatch(alles, /Samira|Voorbeeld|Huurtoeslag|fietsen/); assert.ok(!alles.includes(n.herstelcode));
  // Een ander apparaat: alleen het wachtwoord is nodig
  const { sloten, kantoor } = await db.rpc(a, 'crm_openen'); const s = await openKantoor(kantoor, sloten, WW);
  const r = await lees(a); assert.equal(r.length, 2);
  assert.equal((await openRegel(s, kantoor, r[0])).first_name, 'Samira');
  await assert.rejects(schrijf(a, [{ soort: 'contacts', id: 2, versie: 1, iv: null, data: null }, { soort: 'geheim', id: 1, versie: 1, iv: 'AAAAAAAAAAAAAAAA', data: 'AAAA' }]));
  assert.equal((await lees(a)).length, 2, 'half opslaan bestaat niet');
});

test('een ander kantoor ziet en wijzigt niets', async () => {
  assert.deepEqual(await lees(b), []);
  assert.equal((await db.rpc(b, 'crm_openen')).sloten, null);
  const n = await nieuwKantoor(b.org, WW, R); await db.rpc(b, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true });
  assert.match(await db.fout(schrijf(b, [await regel({ x: 'gehackt' }, 1, 2)])), /net_gewijzigd/);
  await db.rpc(b, 'crm_wissen'); assert.equal((await lees(a)).length, 2);
});

test('een eerdere dag terugzetten: gewijzigd, weggegooid en nieuw, en alleen door de eigenaar', async () => {
  const a = await mfa(await db.eigenaar('terug@kantoor.nl')); await db.rpc(baas, 'beheer_overeenkomst', { org: a.org, getekend: true });
  const n = await nieuwKantoor(a.org, WW, R), sleutel = n.sleutel, regel = (inhoud, id = 1, versie = 1, soort = 'contacts') => sluitRegel(sleutel, a.org, { soort, id, versie }, inhoud);
  await db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true }); await schrijf(a, [await regel({ first_name: 'Samira', last_name: 'Voorbeeld' }), await regel({ text: 'Huurtoeslag aanvragen' }, 5, 1, 'tasks')]);
  const gisteren = () => db.sql(`update private.crm_kopieen set dag = dag - 1`), dagen = () => db.rpc(a, 'crm_kopie_dagen'), voor = (await lees(a)).map((r) => [r.soort, r.id]);
  assert.equal((await dagen()).length, 1); await gisteren(); const [dag] = await dagen();
  // Vandaag: naam gewijzigd (twee keer), taak weggegooid, nieuwe cliënt erbij
  await schrijf(a, [await regel({ first_name: 'Fout' }, 1, 2)]); await schrijf(a, [await regel({ first_name: 'Nog fouter' }, 1, 3)]);
  await schrijf(a, [{ soort: 'tasks', id: 5, versie: 2, iv: null, data: null }, await regel({ first_name: 'Te veel' }, 9)]);
  const vandaag = (await dagen())[0]; assert.notEqual(vandaag, dag);
  const { regels, meer } = await db.rpc(a, 'crm_vroeger', { p_dag: vandaag }); assert.equal(meer, false);
  assert.deepEqual(regels.map((r) => [r.soort, r.id, r.versie, r.nu, r.er, Boolean(r.data)]), [['contacts', 1, 1, 3, true, true], ['contacts', 9, 0, 1, true, false], ['tasks', 5, 1, 2, false, true]]);
  assert.equal((await openRegel(sleutel, a.org, regels[0])).first_name, 'Samira', 'de stand van het begin van de dag, niet een tussenstand');
  const nieuw = []; for (const r of regels) nieuw.push(r.data ? await regel(await openRegel(sleutel, a.org, r), r.id, r.nu + 1, r.soort) : { soort: r.soort, id: r.id, versie: r.nu + 1, iv: null, data: null });
  assert.match(await db.fout(db.rpc(b, 'crm_terugzetten', { p_regels: JSON.stringify(nieuw) })), /net_gewijzigd|geen_/, 'een ander kantoor kan er niet bij');
  assert.deepEqual((await db.rpc(b, 'crm_vroeger', { p_dag: dag })).regels, []);
  await db.rpc(a, 'crm_terugzetten', { p_regels: JSON.stringify(nieuw) });
  const na = await lees(a); assert.deepEqual(na.map((r) => [r.soort, r.id]), voor); assert.equal((await openRegel(sleutel, a.org, na[0])).first_name, 'Samira');
  assert.match(await db.fout(db.rpc(a, 'crm_terugzetten', { p_regels: JSON.stringify(nieuw) })), /net_gewijzigd/, 'twee keer hetzelfde kan niet');
  assert.match(await db.fout(db.als(a, 'select * from private.crm_kopieen')), /permission denied/);
  // Geweigerd bewaren maakt geen kopie; na 14 dagen is de kopie weg
  await db.sql('delete from private.crm_kopieen'); await db.fout(schrijf(a, [await regel({ x: 1 }, 1, 1)])); assert.equal((await db.sql('select 1 from private.crm_kopieen')).length, 0);
  await schrijf(a, [await regel({ first_name: 'Samira', last_name: 'Voorbeeld' }, 1, 5)]); await db.sql(`update private.crm_kopieen set dag = dag - 14`); assert.deepEqual(await dagen(), []);
  await db.sql('select private.crm_kopieen_opruimen()'); assert.equal((await db.sql('select 1 from private.crm_kopieen')).length, 0);
  await db.rpc(a, 'crm_wissen');
});

test('collega’s: tegelijk wijzigen, weggooien, en alleen de eigenaar beheert', async () => {
  collega = await mfa(await db.gebruiker('collega@kantoor.nl'));
  await db.rpc(collega, 'uitnodiging_accepteren', { token: await db.rpc(a, 'uitnodiging_maken', { email: collega.email }) });
  const { nu } = await db.rpc(collega, 'crm_lezen');
  await schrijf(a, [await regel({ first_name: 'Samira', last_name: 'Jansen' }, 1, 2)]);
  assert.match(await db.fout(schrijf(collega, [await regel({ first_name: 'Sam' }, 1, 2)])), /net_gewijzigd/, 'de collega overschrijft niets ongemerkt');
  const nieuw = await lees(collega, { p_sinds: nu }); assert.deepEqual(nieuw.map((r) => [r.soort, r.id, r.versie]), [['contacts', 1, 2]]);
  assert.equal((await openRegel(sleutel, a.org, nieuw[0])).last_name, 'Jansen');
  await schrijf(collega, [{ soort: 'tasks', id: 5, versie: 2, iv: null, data: null }]);
  assert.equal((await lees(a)).length, 1); assert.equal((await lees(a, { p_sinds: nu })).find((r) => r.soort === 'tasks').data, null, 'de collega hoort dat hij weg is');
  for (const [f, x] of [['crm_kopie_dagen', {}], ['crm_vroeger', { p_dag: '2027-01-01' }], ['crm_terugzetten', { p_regels: '[]' }], ['crm_wissen', {}], ['crm_logboek', {}], ['crm_sloten_zetten', { p_sloten: '{}', p_nieuw: false }]]) assert.match(await db.fout(db.rpc(collega, f, x)), /geen_eigenaar/);
  const log = await db.rpc(a, 'crm_logboek');
  assert.ok(log.some((x) => x.actie === 'crm_gewijzigd' && x.wie === collega.email && x.details.weggegooid === 1)); assert.ok(log.some((x) => x.actie === 'crm_geopend'));
  await db.rpc(a, 'lid_verwijderen', { lid: collega.id });
  assert.match(await db.fout(db.rpc(collega, 'crm_openen')), /geen_kantoor/, 'wie weg is, komt er niet meer in');
});

test('veel regels komen in stukken; opruimen, stoppen en wissen', async () => {
  for (let i = 0; i < 3; i++) await schrijf(a, await Promise.all(Array.from({ length: 200 }, (_, k) => regel({ n: k }, 1000 + i * 200 + k, 1, 'contact_notes'))));
  const een = await db.rpc(a, 'crm_lezen'); assert.equal(een.regels.length, 500); assert.equal(een.meer, true);
  const l = een.regels.at(-1), twee = await db.rpc(a, 'crm_lezen', { p_soort: l.soort, p_na: l.id }); assert.equal(twee.regels.length, 101); assert.equal(twee.meer, false);
  assert.match(await db.fout(schrijf(a, Array.from({ length: 201 }, () => ({})))), /te_veel_regels/);
  await db.sql(`update public.crm_regels set gewijzigd = now() - interval '91 days' where data is null`);
  assert.equal((await db.sql('select private.crm_opruimen() as n'))[0].n, 1);
  await db.rpc(baas, 'beheer_overeenkomst', { org: a.org, getekend: false });
  assert.match(await db.fout(lees(a)), /geen_overeenkomst/);
  await db.rpc(baas, 'beheer_overeenkomst', { org: a.org, getekend: true });
  await db.rpc(a, 'crm_wissen'); assert.deepEqual([(await db.sql('select 1 from public.crm_regels')).length, (await db.sql('select 1 from public.crm_sleutels')).length, (await db.sql('select 1 from private.crm_kopieen')).length], [0, 0, 0]);
});

test('kantoor weg: dan zijn ook alle regels weg', async () => {
  const n = await nieuwKantoor(a.org, WW, R); await db.rpc(a, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true });
  await schrijf(a, [{ soort: 'tags', id: 1, versie: 1, iv: 'AAAAAAAAAAAAAAAA', data: 'AAAA' }]);
  await db.rpc(a, 'organisatie_verwijderen'); assert.equal((await db.sql('select 1 from public.crm_regels')).length, 0);
});

test('één maand gratis: begint bij de handtekening, stopt vanzelf, daarna alleen lezen en wissen', async () => {
  const c = await mfa(await db.eigenaar('c@kantoor.nl', 'Kantoor C'));
  const [b] = await db.sql(`select onderwerp, email, tekst from public.berichten where soort = 'crm-kantoor' and email = 'c@kantoor.nl'`);
  assert.match(b.onderwerp, /wacht op jouw handtekening/); assert.match(b.tekst, /Kantoor C/);
  await db.rpc(baas, 'beheer_overeenkomst', { org: c.org, getekend: true });
  const dagen = async () => (await db.sql(`select abonnement, round(extract(epoch from proef_eind - now()) / 86400)::int as d from public.organisaties where id = $1`, [c.org]))[0];
  const eerst = await dagen(); assert.equal(eerst.abonnement, 'pilot'); assert.ok(eerst.d >= 27 && eerst.d <= 31, String(eerst.d));
  await db.sql(`update public.organisaties set proef_eind = proef_eind - interval '10 days' where id = $1`, [c.org]);
  await db.rpc(baas, 'beheer_overeenkomst', { org: c.org, getekend: true }); assert.ok((await dagen()).d < 22, 'nog een keer vastleggen verlengt niets');
  const n = await nieuwKantoor(c.org, WW, R); await db.rpc(c, 'crm_sloten_zetten', { p_sloten: JSON.stringify(n.sloten), p_nieuw: true });
  const r = await sluitRegel(n.sleutel, c.org, { soort: 'contacts', id: 1, versie: 1 }, { x: 1 }); await schrijf(c, [r]);
  assert.equal((await db.rpc(c, 'crm_openen')).alleen_lezen, false);
  await db.sql(`update public.organisaties set proef_eind = now() - interval '1 day' where id = $1`, [c.org]);
  const o = await db.rpc(c, 'crm_openen'); assert.equal(o.alleen_lezen, true); assert.equal((await lees(c)).length, 1);
  assert.match(await db.fout(schrijf(c, [{ ...r, versie: 2 }])), /geen_toegang/);
  await db.sql(`update public.organisaties set proef_eind = now() - interval '31 days' where id = $1`, [c.org]);
  assert.match(await db.fout(lees(c)), /geen_toegang/);
  await db.sql(`update public.organisaties set proef_eind = now() - interval '2 days' where id = $1`, [c.org]);
  await db.rpc(c, 'crm_wissen'); assert.deepEqual(await lees(c), []);
});

test('de AI-organisatie leidt een kantoor door de gratis maand: elke mail één keer, en ‘ik wil doorgaan’ wordt een besluit', async () => {
  const { voerUit } = await import('../../agents/orkestrator.js'), { maakOpslag } = await import('../../agents/opslag.js');
  const opslag = maakOpslag((q) => db.sql(q)), mails = [];
  const d = await mfa(await db.eigenaar('d@kantoor.nl', 'Kantoor D'));
  await db.sql(`update public.organisaties set overeenkomst_op = null where id <> $1`, [d.org]);
  const draai = () => voerUit({ id: 0, soort: 'verkoop.kantoren', agent: 'verkoop', invoer: {} }, { opslag, nu: new Date(), verstuur: async (m) => { mails.push(m); return 'ok'; } });
  const terug = (n) => db.sql(`update public.organisaties set overeenkomst_op = overeenkomst_op - make_interval(days => $2), proef_eind = proef_eind - make_interval(days => $2) where id = $1`, [d.org, n]);
  await draai(); assert.equal(mails.length, 0, 'zonder getekende overeenkomst geen mail');
  await db.rpc(baas, 'beheer_overeenkomst', { org: d.org, getekend: true });
  await draai(); await draai(); assert.deepEqual(mails.map((m) => m.onderwerp), ['Je CRM is open']); assert.equal(mails[0].adres, 'd@kantoor.nl');
  await terug(6); await draai(); await draai(); assert.equal(mails.length, 2); assert.match(mails[1].tekst, /nog geen cliënten/);
  await terug(19); await db.rpc(baas, 'beheer_noodstop', { wat: 'mail', stoppen: true }); await draai(); assert.equal(mails.length, 2, 'noodstop');
  await db.rpc(baas, 'beheer_noodstop', { wat: 'mail', stoppen: false }); await draai(); await draai(); assert.equal(mails.length, 3); assert.match(mails[2].onderwerp, /loopt bijna af/);
  await assert.rejects(db.rpc(d, 'crm_doorgaan', { p_plan: 'gratis' }), /ongeldig/);
  const r = await db.rpc(d, 'crm_doorgaan', { p_plan: 'kantoor' }), nog = await db.rpc(d, 'crm_doorgaan', { p_plan: 'klein' }); assert.deepEqual(nog, r, 'één keer');
  const u = await draai(); assert.match(u.samenvatting, /1 willen door/);
  assert.match((await db.sql(`select vraag from agents.besluiten where sleutel = 'kvk-kantoor'`))[0].vraag, /wil betalen voor het CRM/);
  assert.match((await db.sql(`select tekst from public.berichten where soort = 'crm-doorgaan'`))[0].tekst, /Kantoor D[\s\S]*heel kantoor/);
  const g = await opslag.geheugen('kantoren'); assert.equal(g.wil_door, 1); assert.doesNotMatch(JSON.stringify(g), /Kantoor D|@/);
});
