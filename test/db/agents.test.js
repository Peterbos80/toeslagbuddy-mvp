// De hele agentorganisatie van begin tot eind, op echte Postgres (PGlite) met alle migraties.
// Internet is nagebootst: registers, websites en GitHub geven vaste antwoorden.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nieuweDb } from './helpers.js';
import { maakOpslag } from '../../agents/opslag.js';
import { draai, voerUit } from '../../agents/orkestrator.js';
import { TAKEN } from '../../agents/register.js';
import { inzichten } from '../../agents/taken/inzichten.js';
import { effect, functies, leren, verbeteren } from '../../agents/taken/product.js';
import { meten } from '../../agents/taken/cijfers.js';

let db, opslag;
const lees = (pad) => { try { return JSON.parse(readFileSync(new URL(`../../${pad}`, import.meta.url), 'utf8')); } catch { return null; } };
const maandag = new Date('2026-12-28T08:00:00Z');

const LRK = ['type_oko;status;contact_website;naam_houder', ...['Zonnetje', "'t Kwetternest"].flatMap((n, i) => Array(3 + i).fill(`KDV;Ingeschreven;www.opvang${i}.nl;${n}`))].join('\n');
const ROO = `<x>${[['Gemeente Aa', 'www.aa.nl', 26000], ['Gemeente Bee', 'www.bee.nl', 90000]].map(([n, u, i], k) => `<p:organisatie p:systeemId="${k}"><p:naam>${n}</p:naam><p:internetadres><p:url>${u}</p:url></p:internetadres><p:aantalInwoners>${i}</p:aantalInwoners></p:organisatie>`).join('')}${' '.repeat(600)}</x>`;
async function haal(url) {
  if (/export_opendata_lrk/.test(url)) return { status: 200, tekst: LRK + '\n'.repeat(600), url };
  if (/exportOO_gemeenten/.test(url)) return { status: 200, tekst: ROO, url };
  if (/robots\.txt$/.test(url)) return { status: 404, tekst: '', url };
  if (/opvang0\.nl/.test(url)) return { status: 200, tekst: '<title>Zonnetje</title><a href="/contact">Contact</a> mail els.jansen@opvang0.nl', url };
  if (/opvang1\.nl/.test(url)) return { status: 200, tekst: '<a href="/contact">Contact</a> onze rekentool', url };
  if (/rekentoolkinderopvang/.test(url)) return { status: 200, tekst: '<title>Rekentool</title> vanaf € 19,95 per maand', url };
  return { status: 0, tekst: '', fout: 'nagebootst' };
}
const github = async () => ({ workflow_runs: [{ status: 'completed', conclusion: 'failure', path: '.github/workflows/deals.yml', name: 'Deals', html_url: 'https://github.com/x/y/actions/runs/1' }, { status: 'completed', conclusion: 'success', path: '.github/workflows/pages.yml', name: 'Pages' }] });
const ctx = (extra = {}) => ({ opslag, lees, haal, github, bestaat: () => true, html: (p) => (p === '/weg/' ? null : '<form data-calc="zorg"></form><a rel="sponsored">'), tradetracker: async () => [], nu: maandag, wie: 'test', ...extra });

before(async () => { db = await nieuweDb(); opslag = maakOpslag((q) => db.sql(q)); });

test('eerste run: alle agents werken samen, van doelgroep tot voorstel en weekrapport', async () => {
  await db.sql(`insert into public.berichten (soort, onderwerp, email, naam, tekst) values ('pilot', 'Pilot hulpverleners', 'karin@bureau.nl', 'Karin', E'Organisatie of praktijk: Bureau Helder\\nCliënten: 40')`);
  const stand = await draai(ctx(), { maxTaken: 50 });
  assert.deepEqual(stand.mislukt, []);
  const soorten = new Set(stand.gedaan.map((g) => g.soort));
  for (const s of Object.keys(TAKEN)) assert.ok(soorten.has(s), `${s} is uitgevoerd`);
  assert.equal(stand.gedaan[0].soort, 'verkoop.aanvragen', 'klanten eerst');

  const leads = Object.fromEntries((await db.sql('select * from agents.leads')).map((l) => [l.sleutel, l]));
  // Lead Generation → onderzoek → Sales: gekwalificeerd met contactpagina en voorstel
  assert.equal(leads['opvang0.nl'].status, 'gekwalificeerd');
  assert.equal(leads['opvang0.nl'].contactroute, 'https://www.opvang0.nl/contact');
  // Rechtsvorm onbekend: dan mag er alleen een brief
  assert.match(leads['opvang0.nl'].voorstel, /NIET BELLEN[\s\S]*Voor Zonnetje heb ik/);
  assert.equal(leads['opvang1.nl'].status, 'nieuw', 'heeft al een rekentool');
  assert.equal(leads['opvang1.nl'].organisatie, "'t Kwetternest");
  // Aanvraag via de site: interesse, met antwoord, zonder naam of e-mailadres in de leadlijst
  const aanvraag = Object.values(leads).find((l) => l.kanaal === 'site');
  assert.deepEqual([aanvraag.organisatie, aanvraag.status, aanvraag.toestemming], ['Bureau Helder', 'interesse', 'zelf_contact']);
  assert.doesNotMatch(JSON.stringify(Object.values(leads)), /karin|els\.jansen/i);
  // Techniek geeft Claude een opdracht; het bord heeft geen namen van organisaties
  assert.ok(stand.bord.some((t) => t.sleutel === 'workflow:deals.yml'));
  assert.doesNotMatch(JSON.stringify(stand.bord), /Zonnetje|Bureau Helder/);
  // Weekrapport: zestien onderdelen, gemaild via de bestaande berichtenroute, eerlijk over wat ontbreekt
  assert.match(stand.rapport.tekst, /WAT JIJ DEZE WEEK KUNT DOEN[\s\S]*1 aanvraag/);
  for (let i = 1; i <= 16; i++) assert.match(stand.rapport.tekst, new RegExp(`\\n${i}\\. `), `onderdeel ${i}`);
  // Gerealiseerd en verwacht staan apart, en zonder gegevens staat dat er
  assert.match(stand.rapport.tekst, /9\. Gerealiseerde omzet: .*Doel: € 3\.000 per maand\n(?:Verwacht en werkelijk[^\n]*\n(?:- [^\n]*\n)+)?10\. Verwachte omzet: te weinig gegevens voor een verwachting/);
  if (process.env.TOON) console.log(stand.rapport.tekst);
  assert.match(stand.rapport.tekst, /teller telde de laatste drie dagen niets/);
  assert.equal((await db.sql(`select count(*)::int as n from public.berichten where soort = 'weekrapport'`))[0].n, 1);
  assert.ok(stand.rapport.tekst.length <= 4950);
});

test('tweede run meteen erna: geen dubbel werk, geen tweede rapport, geen dubbele leads', async () => {
  const voor = (await db.sql('select count(*)::int as n from agents.leads'))[0].n;
  const stand = await draai(ctx());
  const vervolg = ['leads.zoeken', 'leads.verrijken', 'verkoop.voorstellen', 'verkoop.mailen'];
  assert.deepEqual(stand.gedaan.map((g) => g.soort).filter((x) => !vervolg.includes(x)), []);
  assert.equal(stand.rapport, null);
  assert.equal((await db.sql('select count(*)::int as n from agents.leads'))[0].n, voor);
});

test('slot: twee runs tegelijk kan niet; na een run is het slot weer vrij', async () => {
  assert.equal(await opslag.slot('a'), true);
  assert.equal((await draai(ctx())).bezet, true);
  await opslag.vrij();
  assert.equal(await opslag.slot('b'), true);
  await opslag.vrij();
});

test('fouten: opnieuw proberen met wachttijd, na drie keer een opdracht; de rest gaat door', async () => {
  await db.sql(`delete from agents.geheugen where sleutel = 'ritmes'`);
  const kapot = ctx({ tradetracker: async () => { throw new Error('storing'); } });
  let stand = await draai(kapot, { maxTaken: 40 });
  assert.deepEqual(stand.mislukt.map((m) => m.soort), ['cijfers.meten']);
  assert.ok(stand.gedaan.length > 10, 'andere agents gaan door');
  for (let i = 0; i < 2; i++) {
    await db.sql(`update agents.taken set niet_voor = now() where soort = 'cijfers.meten' and status = 'open'`);
    stand = await draai(kapot, { maxTaken: 40 });
  }
  assert.equal((await db.sql(`select status from agents.taken where soort = 'cijfers.meten' order by id desc limit 1`))[0].status, 'mislukt');
  const u = await voerUit({ soort: 'techniek.agents', agent: 'techniek', invoer: {} }, ctx());
  assert.equal(u.vervolg, 1);
  assert.ok((await opslag.takenOver('claude')).some((t) => t.sleutel === 'herstel:cijfers.meten'));
  assert.equal(await opslag.afvinken(['herstel:cijfers.meten']), 1);
});

test('bevoegdheid en taakverdeling worden afgedwongen', async () => {
  await assert.rejects(voerUit({ soort: 'leads.zoeken', agent: 'verkoop' }, ctx()), /hoort bij leads/);
  await assert.rejects(voerUit({ soort: 'verkoop.bulkmail', agent: 'verkoop' }, ctx()), /onbekende taak/);
});

test('gratis limiet: bij 80% stopt het verzamelen vanzelf', async () => {
  await opslag.onthoud('pauze', { verzamelen: true, mb: 410 });
  await opslag.taken([{ sleutel: 'leads.zoeken:gemeenten', soort: 'leads.zoeken', agent: 'leads', invoer: { register: 'gemeenten' }, prioriteit: 99 }]);
  const stand = await draai(ctx({ nu: new Date('2026-12-28T09:00:00Z') }));
  assert.ok(!stand.gedaan.some((g) => g.soort.startsWith('leads.')));
  await opslag.onthoud('pauze', { verzamelen: false });
});

test('leads: aanvullen wist niets, een status gaat nooit terug, uitgeschreven blijft uitgeschreven', async () => {
  const l = { sleutel: 'test.nl', organisatie: 'Test', segment: 'gemeenten', bron: 'https://x.nl', website: 'https://test.nl/' };
  await opslag.leads([{ ...l, contactroute: 'https://test.nl/contact', score: 70, status: 'gekwalificeerd' }]);
  await db.sql(`update agents.leads set status = 'demo', toestemming = 'uitgeschreven' where sleutel = 'test.nl'`);
  assert.deepEqual(await opslag.leads([{ ...l, status: 'nieuw', toestemming: 'zelf_contact' }]), { nieuw: 0, bijgewerkt: 1 });
  const r = (await db.sql(`select status, toestemming, score, contactroute from agents.leads where sleutel = 'test.nl'`))[0];
  assert.deepEqual(r, { status: 'demo', toestemming: 'uitgeschreven', score: 70, contactroute: 'https://test.nl/contact' });
});

test('mailreeks: alleen met toestemming, hoogstens drie, elke stap één keer, en afmelden stopt alles', async () => {
  const uit = [];
  const verstuur = async (m) => { uit.push(m); return 'ok'; };
  const ronde = async (v = verstuur) => { uit.length = 0; await voerUit({ soort: 'verkoop.mailen', agent: 'verkoop', invoer: {} }, ctx({ verstuur: v })); return uit.map((m) => m.adres); };
  const later = (dagen) => db.sql(`update agents.mails set op = op - interval '${dagen} days'`);

  // Alleen de aanvraag via de site krijgt mail; de gevonden kinderopvang (zonder toestemming) nooit
  assert.deepEqual(await ronde(), ['karin@bureau.nl']);
  assert.match(uit[0].tekst, /hulpverleners[\s\S]*automatisch[\s\S]*\/afmelden\/#[0-9a-f-]{36}/);
  assert.deepEqual(await ronde(), [], 'niet meteen nog een keer');
  await later(5);
  assert.deepEqual(await ronde(), ['karin@bureau.nl']);
  assert.match(uit[0].onderwerp, /export/);

  // Geweigerd door Brevo: later opnieuw. Onzeker: liever niet dan dubbel.
  await later(11);
  assert.deepEqual(await ronde(async (m) => { uit.push(m); return 'geweigerd'; }), ['karin@bureau.nl']);
  assert.deepEqual(await ronde(async (m) => { uit.push(m); return 'onzeker'; }), ['karin@bureau.nl']);
  assert.deepEqual(await ronde(), []);
  await later(400);
  assert.deepEqual(await ronde(), [], 'na drie mails is het klaar');

  // Een ja aan de telefoon: de eigenaar noteert het adres, daarna gaat de mail vanzelf
  const baas = await db.gebruiker('mailbaas@x.nl');
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  const sterk = { ...baas, aal: 'aal2' };
  await opslag.leads([{ sleutel: 'ja.nl', organisatie: 'Opvang Ja', segment: 'kinderopvang', bron: 'https://lrk', website: 'https://ja.nl/', status: 'gekwalificeerd' }]);
  const id = (await db.sql(`select id from agents.leads where sleutel = 'ja.nl'`))[0].id;
  assert.deepEqual(await ronde(), []);
  await assert.rejects(db.als(sterk, `select public.beheer_lead_mag_mailen(${id}, 'geen adres')`), /ongeldig/);
  await assert.rejects(db.als(null, `select public.beheer_lead_mag_mailen(${id}, 'a@ja.nl')`), /permission denied/);
  await db.als(sterk, `select public.beheer_lead_mag_mailen(${id}, 'Info@ja.nl')`);
  assert.deepEqual(await ronde(), ['info@ja.nl']);
  assert.match(uit[0].tekst, /voor-organisaties\/kinderopvang\//);

  // Afmelden: bezoeker zonder account; daarna ook niet via een nieuwe aanvraag of een nieuw ja
  const code = uit[0].tekst.match(/#([0-9a-f-]{36})/)[1];
  assert.equal((await db.als(null, `select public.mail_afmelden('${crypto.randomUUID()}') as ok`))[0].ok, false);
  assert.equal((await db.als(null, `select public.mail_afmelden('${code}') as ok`))[0].ok, true);
  await later(400);
  await db.sql(`insert into public.berichten (soort, onderwerp, email, tekst) values ('organisatie', 'Rekenhulp', 'info@ja.nl', 'Organisatie: Opvang Ja')`);
  await voerUit({ soort: 'verkoop.aanvragen', agent: 'verkoop', invoer: {} }, ctx()).then((u) => opslag.leads(u.leads));
  assert.deepEqual(await ronde(), []);
  await assert.rejects(db.als(sterk, `select public.beheer_lead_mag_mailen(${id}, 'info@ja.nl')`), /afgemeld/);
  assert.equal((await voerUit({ soort: 'verkoop.mailen', agent: 'verkoop', invoer: {} }, ctx())).nieuw, 0, 'zonder sleutel gebeurt er niets');
});

// De teller rekent met de Nederlandse dag. Met current_date (UTC) faalde deze test elk eerste uur na middernacht.
const VANDAAG = `(now() at time zone 'Europe/Amsterdam')::date`;
test('teller en verbetercirkel: tellen, kans zien, verbeteren, effect meten en terugdraaien', async () => {
  const tel = (d) => db.als(null, `select public.tel_bezoek('${JSON.stringify(d)}')`);
  await tel({ p: '/zorg/', b: 'google', a: 'm' });
  await tel({ p: '/zorg/' });
  await tel({ p: '/zorg/', e: 'partner-energie-zorg' });
  // Alles wat niet in het vaste patroon past, wordt genegeerd (dus nooit ingevulde tekst)
  for (const d of [{ p: '/zorg/?inkomen=28000' }, { p: '/Zorg <b>' }, { p: '/zorg/', e: 'Mijn inkomen is € 28.000' }, {}, { p: null }]) await tel(d);
  const rijen = await db.sql('select soort, naam, pagina, aantal from agents.teller order by soort, naam');
  assert.deepEqual(rijen.map((r) => [r.soort, r.naam, r.pagina, r.aantal]), [['apparaat', 'mobiel', '', 1], ['bron', 'google', '/zorg/', 1], ['gebeurtenis', 'partner-energie-zorg', '/zorg/', 1], ['pagina', '/zorg/', '', 2]]);
  await assert.rejects(db.als(null, 'select * from agents.teller'), /permission denied/);

  // Vier weken bezoek: velen beginnen, weinig ronden af → precies één opdracht voor die pagina
  await db.sql(`insert into agents.teller (dag, soort, naam, pagina, aantal) select ${VANDAAG} - d, x.soort, x.naam, x.pagina, x.n from generate_series(1, 27) d,
    (values ('pagina', '/huur/', '', 40), ('bron', 'google', '/huur/', 30), ('gebeurtenis', 'start-huur', '/huur/', 20), ('gebeurtenis', 'event-huur', '/huur/', 4), ('gebeurtenis', 'partner-energie', '/huur/', 2), ('pagina', '/weg/', '', 40)) x (soort, naam, pagina, n)`);
  await db.sql(`insert into agents.teller values (${VANDAAG} - 1, 'gebeurtenis', 'niet-gevonden', '/oud-adres/', 9)`);
  // De lus: meten → kiezen → (bouwen) → effect meten → terugdraaien → leren
  const nu = () => ctx({ nu: new Date() });
  let u = await inzichten(nu());
  assert.deepEqual(u.vervolg.map((v) => v.sleutel), [`weg:/oud-adres/:${new Date().toISOString().slice(0, 7)}`]);
  u = await verbeteren(nu());
  const [v] = u.vervolg;
  assert.equal(u.vervolg.length, 1, 'één verbetering per pagina tegelijk');
  assert.equal(v.invoer.pagina, '/huur/');
  assert.equal(v.invoer.maat, 'afmaken');
  assert.match(v.invoer.reden, /20% rondt af, doel 50%\. Aanpak '/);
  await opslag.taken(u.vervolg);
  assert.equal((await verbeteren(nu())).vervolg.length, 0, 'niet dubbel zolang hij openstaat');

  // Bijna drie weken geleden verbeterd, daarna ging het slechter → opdracht om terug te draaien, één keer
  await db.sql(`update agents.taken set status = 'klaar', resultaat = '{"commit":"abc1234"}', afgerond = now() - interval '16 days' where sleutel = '${v.sleutel}'`);
  await db.sql(`update agents.teller set aantal = 1 where naam = 'event-huur' and dag > current_date - 16`);
  u = await effect(nu());
  assert.equal(u.vervolg.length, 1);
  assert.equal(u.vervolg[0].soort, 'product.terugdraaien');
  assert.match(u.vervolg[0].invoer.reden, /ging van 20% naar 5%/);
  assert.equal(u.vervolg[0].invoer.commit, 'abc1234');
  assert.equal((await effect(nu())).vervolg.length, 0);
  // Daarna kiest de lus een andere aanpak voor die pagina, en het beheer ziet het oordeel per functie
  await inzichten(nu());
  const opnieuw = (await verbeteren(nu())).vervolg.find((x) => x.invoer.pagina === '/huur/');
  if (opnieuw) assert.notEqual(opnieuw.invoer.aanpak, v.invoer.aanpak, 'niet twee keer dezelfde aanpak');
  assert.match((await leren(nu())).samenvatting, /Tempo \d per week/);
  assert.match((await functies(nu())).samenvatting, /functies beoordeeld/);

  // Meten zet de tellingen om in bezoeken; het beheerscherm toont ze
  const m = await meten(ctx({ nu: new Date() }));
  assert.ok(m.metingen.some((x) => x.maat === 'bezoeken' && x.waarde === 30));
  const baas = await db.gebruiker('telbaas@x.nl');
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  const alles = (await db.als({ ...baas, aal: 'aal2' }, 'select public.beheer_agents() as d'))[0].d;
  assert.ok(alles.verbeteren.functies.kaart.length > 10);
  assert.deepEqual([alles.verbeteren.effecten.length, alles.verbeteren.effecten[0].uitkomst], [1, 'slechter']);
  assert.ok(alles.verbeteren.lus.perWeek >= 1);
  const b = alles.bezoek;
  assert.deepEqual([Number(b.vandaag), Number(b.gisteren), b.bronnen[0].naam], [1, 30, 'google']);
});

test('SQL-injectie: aanhalingstekens en nullen in gegevens veranderen de query niet', async () => {
  const naam = `x'); drop table agents.leads; --${String.fromCharCode(0)}`;
  await opslag.leads([{ sleutel: 'kwaad.nl', organisatie: naam, segment: 'gemeenten', bron: 'https://x.nl' }]);
  assert.match((await db.sql(`select organisatie from agents.leads where sleutel = 'kwaad.nl'`))[0].organisatie, /drop table/);
});

test('afgeschermd: bezoekers en gewone gebruikers kunnen nergens bij; de beheerder wel, met MFA', async () => {
  const gast = await db.gebruiker('gast@x.nl');
  for (const wie of [null, gast]) {
    await assert.rejects(db.als(wie, 'select * from agents.leads'), /permission denied/);
    await assert.rejects(db.als(wie, `select agents.leads_opslaan('[]')`), /permission denied/);
  }
  await assert.rejects(db.als(null, 'select public.beheer_agents()'), /permission denied/);
  await assert.rejects(db.als(gast, 'select public.beheer_agents()'), /geen_beheerder/);

  const baas = await db.gebruiker('baas@x.nl');
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  await assert.rejects(db.als(baas, 'select public.beheer_agents()'), /geen_beheerder/, 'zonder tweede stap niet');
  const sterk = { ...baas, aal: 'aal2' };
  const d = (await db.als(sterk, 'select public.beheer_agents() as d'))[0].d;
  assert.ok(d.leads.length > 2 && d.rapport.tekst.length > 200 && d.agents.length === 8, JSON.stringify([d.leads.length, d.rapport.tekst.length, d.agents.map((a) => a.agent)]));
  assert.equal(d.leads[0].status, 'interesse', 'lopende kansen bovenaan');
  const id = (await db.sql(`select id from agents.leads where sleutel = 'opvang0.nl'`))[0].id;
  await db.als(sterk, `select public.beheer_lead_zetten(${id}, 'uitgeschreven', 'Heeft al iets')`);
  assert.deepEqual((await db.sql(`select status, toestemming, bezwaar from agents.leads where id = ${id}`))[0], { status: 'afgevallen', toestemming: 'uitgeschreven', bezwaar: 'Heeft al iets' });
  await assert.rejects(db.als(sterk, `select public.beheer_lead_zetten(${id}, 'onzin')`), /ongeldig/);
  await opslag.besluiten([{ sleutel: 'proef', vraag: 'Mag dit door?', soort: 'dienst' }]);
  const b = (await db.sql(`select id from agents.besluiten where sleutel = 'proef'`))[0].id;
  await db.als(sterk, `select public.beheer_agents_besluit(${b}, 'ja')`);
  assert.equal((await db.sql(`select antwoord from agents.besluiten where id = ${b}`))[0].antwoord, 'ja');
});
