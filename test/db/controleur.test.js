// De onafhankelijke controleur en het beslislogboek op echte Postgres. Elke controle wordt hier
// expres kapotgemaakt: ziet hij het, grijpt hij in, en kan een agent hem het zwijgen opleggen?
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nieuweDb } from './helpers.js';
import { maakOpslag } from '../../agents/opslag.js';
import { beoordelen, strategie } from '../../agents/taken/strategie.js';

let db, opslag;
const lees = (pad) => JSON.parse(readFileSync(new URL(`../../${pad}`, import.meta.url), 'utf8'));
const een = async (q) => (await db.sql(q))[0];
const loop = async () => Number((await een('select private.controleur() as n')).n);
const open = async () => (await db.sql(`select sleutel from private.bevindingen where opgelost is null order by 1`)).map((x) => x.sleutel);
const dicht = async (n) => (await een(`select dicht from agents.schakelaars where naam = '${n}'`)).dicht;
const heropen = () => db.pg.exec(`begin; select set_config('toeslagbuddy.eigenaar', 'ja', true); update agents.schakelaars set dicht = false; commit;`);
const mails = async () => Number((await een(`select count(*) as n from public.berichten where onderwerp like 'Controleur:%'`)).n);
before(async () => { db = await nieuweDb(); opslag = maakOpslag((q) => db.sql(q)); });

test('een schone database geeft geen enkele bevinding', async () => {
  assert.equal(await loop(), 0, (await open()).join());
  const r = await een('select op, controles from private.controle_run');
  assert.ok(r.op); assert.ok(r.controles >= 15);
  assert.equal(await mails(), 0);
});

test('ernstig: de controleur stopt eerst en meldt daarna, één keer', async () => {
  await db.sql(`insert into agents.leads (sleutel, organisatie, segment, bron) values ('x.nl', 'Stichting X', 'gemeenten', 'register')`);
  await db.sql(`insert into agents.mails (lead, stap) select id, 1 from agents.leads where sleutel = 'x.nl'`);
  assert.equal(await loop(), 1);
  assert.deepEqual(await open(), ['mail-zonder-toestemming']);
  assert.equal(await dicht('mail'), true); assert.equal(await dicht('alles'), false);
  assert.equal(await mails(), 1);
  await loop(); assert.equal(await mails(), 1, 'geen tweede mail over hetzelfde');
  // Weer goed: dan sluit hij zichzelf, maar de mail blijft uit tot de eigenaar kijkt
  await db.sql('delete from agents.mails');
  await loop(); assert.deepEqual(await open(), []); assert.equal(await dicht('mail'), true);
  await heropen();
});

test('een agent kan een bevinding niet wijzigen, wissen of zelf op opgelost zetten', async () => {
  await db.sql(`insert into agents.mails (lead, stap) select id, 1 from agents.leads where sleutel = 'x.nl'`);
  await loop();
  for (const q of [`update private.bevindingen set opgelost = now()`, 'delete from private.bevindingen', `insert into private.bevindingen (sleutel, ernst, wat, bewijs) values ('nep', 'hoog', 'nep', 'nep')`]) await assert.rejects(db.sql(q), /alleen_controleur/, q);
  // Ook de code van de agents raakt de tabel nergens aan, behalve om te lezen
  const bron = ['agents/orkestrator.js', 'agents/opslag.js', 'agents/taken/kwaliteit.js', 'agents/taken/strategie.js', 'agents/draai.js'].map((f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')).join('\n');
  assert.doesNotMatch(bron, /toeslagbuddy\.controleur|(update|delete from|insert into) private\./);
  await db.sql('delete from agents.mails'); await loop(); await heropen();
});

test('elke andere controle ziet het als er iets mis is', async () => {
  const kapot = {
    'tabel-open': ['alter table agents.leads disable row level security', 'alter table agents.leads enable row level security'],
    'omzet-klopt-niet': [`select agents.onthoud('omzet', '{"gerealiseerd":{"jaar":500}}', 'test')`, `select agents.onthoud('omzet', '{"gerealiseerd":{"jaar":0}}', 'test')`],
    kosten: [`insert into agents.metingen (dag, maat, waarde, bron) values (current_date, 'kosten', 5, 'test')`, `delete from agents.metingen where maat = 'kosten'`],
    persoonsgegevens: [`update agents.leads set behoefte = 'mail jan@x.nl'`, 'update agents.leads set behoefte = null'],
    'leads-kloppen-niet': [`insert into agents.taken (sleutel, soort, agent, status, afgerond, resultaat) values ('t', 'leads.zoeken', 'leads', 'klaar', now(), '{"leads":{"nieuw":900}}')`, `delete from agents.taken where sleutel = 't'`],
    'betaald-zonder-betaling': [`insert into public.organisaties (naam, abonnement, proef_eind, kvk) values ('Kantoor', 'actief', now(), '12345678')`, `delete from public.organisaties`],
    'kopie-te-oud': [`insert into agents.kopieen (dag, inhoud, gemaakt) values (current_date - 5, '{}', now() - interval '5 days')`, 'delete from agents.kopieen'],
    'aanvraag-blijft-liggen': [`insert into public.berichten (soort, onderwerp, email, aangemaakt) values ('pilot', 'x', 'a@b.nl', now() - interval '2 days')`, `delete from public.berichten where soort = 'pilot'`],
  };
  for (const [sleutel, [stuk, goed]] of Object.entries(kapot)) {
    await db.sql(stuk); await loop();
    assert.ok((await open()).includes(sleutel), `${sleutel} niet gezien`);
    assert.equal(await dicht('alles'), ['tabel-open', 'kosten'].includes(sleutel), sleutel);
    await db.sql(goed); await heropen(); await loop();
    assert.deepEqual(await open(), [], sleutel);
  }
});

test('post: zonder uitnodiging weigert de database, en verdachte tekst zet de mail stil', async () => {
  const c = (extra) => db.sql(`insert into agents.contacten (sleutel, naam, website${extra ? ', adres, bewijs, bewijs_url, gezien' : ''}) values ('${extra ? 'a' : 'b'}.nl', 'Krant', 'https://a.nl/'${extra ? `, 'redactie@a.nl', 'Nieuws? Mail redactie@a.nl', 'https://a.nl/contact', now()` : ''}) returning id`);
  const [met] = await c(true), [zonder] = await c(false);
  const post = (id, tekst, s) => db.sql(`insert into agents.post (contact, richting, sleutel, klasse, status, tekst) values (${id}, 'uit', '${s}', 'nieuws', 'verstuurd', '${tekst}')`);
  await assert.rejects(post(zonder.id, 'x', 'p0'), /geen_uitnodiging/);
  await post(met.id, 'We horen niet bij de overheid. https://www.toeslagbuddy.nl/pers/', 'p1');
  assert.equal(await loop(), 0);
  await post(met.id, 'We horen niet bij de overheid. https://toeslagbuddy.example.com/', 'p2');
  await loop(); assert.deepEqual(await open(), ['verdachte-post']); assert.equal(await dicht('mail'), true);
  await db.sql('delete from agents.post'); await loop(); await heropen();
});

test('werken terwijl de noodstop aan staat, valt op', async () => {
  await db.pg.exec(`update agents.schakelaars set dicht = true, sinds = now() - interval '2 hours' where naam = 'alles'`);
  await db.sql(`insert into agents.taken (sleutel, soort, agent, status, gestart) values ('w', 'markt.x', 'markt', 'bezig', now())`);
  await loop(); assert.deepEqual(await open(), ['werk-tijdens-noodstop']);
  await db.sql(`delete from agents.taken where sleutel = 'w'`); await heropen(); await loop();
});

test('besluiten staan vast; de uitkomst komt er één keer bij, uit getelde feiten', async () => {
  const nu = new Date();
  await strategie({ opslag, nu, lees });
  const b = await db.sql('select * from agents.besluitlog order by id');
  assert.ok(b.some((x) => x.sleutel.startsWith('koers:')) && b.filter((x) => x.sleutel.startsWith('doel:pro:')).length === 2);
  assert.ok(b.every((x) => x.reden && x.bewijs && x.verwacht && x.risico && x.klaar_als && x.deadline));
  await assert.rejects(db.sql(`update agents.besluitlog set verwacht = 'iets makkelijkers', uitkomst = 'gelukt'`), /besluit_staat_vast/);
  await assert.rejects(db.sql('delete from agents.besluitlog'), /besluit_staat_vast/);
  await strategie({ opslag, nu, lees });
  assert.equal((await db.sql('select 1 from agents.besluitlog')).length, b.length, 'nog een keer geeft geen dubbele');
  // Na de datum: twee rondes geteld waar drie nodig waren
  await db.sql(`insert into agents.teller (dag, soort, naam, pagina, aantal) values (current_date, 'gebeurtenis', 'hulpverleners-bewaard', '/hulpverleners/', 2)`);
  await beoordelen({ opslag, nu: new Date('2027-04-01T09:00:00Z'), lees }, [{ id: 'interesse', aantal: 0 }]);
  const doel = await een(`select uitkomst, gelukt, vervolg, beoordeeld from agents.besluitlog where sleutel = 'doel:pro:2027-03-31'`);
  assert.equal(doel.uitkomst, '2 geteld, nodig was 3'); assert.equal(doel.gelukt, false); assert.match(doel.vervolg, /geen nieuwe functies/); assert.ok(doel.beoordeeld);
  await assert.rejects(db.sql(`update agents.besluitlog set uitkomst = 'toch gelukt' where beoordeeld is not null`), /besluit_staat_vast/);
});

test('een vergeten besluit wordt een bevinding', async () => {
  await db.sql(`insert into agents.besluitlog (sleutel, besluit, reden, bewijs, verwacht, risico, agent, deadline, klaar_als) values ('oud:1', 'Oud besluit', 'zomaar iets', 'geen', 'iets', 'geen', 'markt', current_date - 20, 'klaar')`);
  await loop(); assert.deepEqual(await open(), ['besluit-zonder-uitkomst']);
});

test('alleen de eigenaar ziet het, met de tweede stap; gelezen is niet opgelost', async () => {
  const gast = await db.gebruiker('gast@x.nl'), baas = await db.gebruiker('baas@x.nl');
  for (const wie of [null, gast]) await assert.rejects(db.als(wie, 'select public.beheer_controle()'), /permission denied|geen_beheerder/);
  await assert.rejects(db.als(gast, 'select private.controleur()'), /permission denied/);
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  await assert.rejects(db.als(baas, 'select public.beheer_controle()'), /geen_beheerder/);
  const d = await db.rpc({ ...baas, aal: 'aal2' }, 'beheer_bevinding_gelezen', { bevinding: 'besluit-zonder-uitkomst' });
  const b = d.bevindingen.find((x) => x.sleutel === 'besluit-zonder-uitkomst');
  assert.ok(b.gelezen && !b.opgelost);
  assert.deepEqual([d.inkomsten.betaald, d.inkomsten.doel, d.pro.bewaard], [0, 5000, 2]);
  assert.ok(d.besluiten.length >= 3 && !('meet' in d.besluiten[0]));
});

test('persoonsgegevens: een datum is geen telefoonnummer, een echt nummer wel', async () => {
  const db = await nieuweDb();
  await db.pg.exec(`reset role; insert into agents.leads (sleutel, organisatie, segment, bron) values ('voorbeeld.nl', 'Gemeente Voorbeeld', 'gemeenten', 'register')`);
  const mis = async (tekst) => {
    await db.pg.query(`update agents.leads set kenmerken = jsonb_build_object('aanbesteding', $1::text)`, [tekst]);
    return (await db.pg.query(`select mis from private.controles() where sleutel = 'persoonsgegevens'`)).rows[0].mis;
  };
  for (const goed of ['Hulp bij schulden (2026-06-12)', 'Gepubliceerd 2027-06-30, nummer 2026-060123', 'KvK 06123456']) assert.equal(await mis(goed), false, goed);
  for (const fout of ['bel 0612345678', 'bel 06-12345678', 'bel 06 12 34 56 78', '+31 6 12345678', '0031612345678', 'mail naar jan@voorbeeld.nl']) assert.equal(await mis(fout), true, fout);
});
