// Tweede fase van de agentorganisatie op echte Postgres (PGlite): twee startpunten, geschiedenis,
// reservekopie, wissen, gebruik van de rekenhulp, besluiten, tijdslimiet en melding bij uitval.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nieuweDb } from './helpers.js';
import { maakOpslag } from '../../agents/opslag.js';
import { draai, voerUit } from '../../agents/orkestrator.js';

let db, opslag;
const lees = (pad) => { try { return JSON.parse(readFileSync(new URL(`../../${pad}`, import.meta.url), 'utf8')); } catch { return null; } };
const nu = new Date(), dinsdag = new Date('2026-12-29T03:00:00Z');
const TENDERS = JSON.stringify({ content: [
  { aanbestedingNaam: 'Schuldhulpverlening 2027', opdrachtgeverNaam: 'Gemeente Aa', publicatieDatum: '2026-12-10', typePublicatie: { code: 'AAO' }, sluitingsDatum: '2027-02-04', link: { href: 'https://www.tenderned.nl/aankondigingen/overzicht/1' } },
  { aanbestedingNaam: 'Kwijtschelding belastingen', opdrachtgeverNaam: 'Waterschap Noord', publicatieDatum: '2026-12-10', typePublicatie: { code: 'AAO' }, sluitingsDatum: '2027-02-04' },
  { aanbestedingNaam: 'Software kwijtschelding', opdrachtgeverNaam: 'Hoogheemraadschap Zuid', publicatieDatum: '2026-12-11', typePublicatie: { code: 'MAC' } },
  { aanbestedingNaam: 'Beleidsadviseur armoede', opdrachtgeverNaam: 'Gemeente Aa', publicatieDatum: '2026-12-12', typePublicatie: { code: 'AAO' } },
] });
const haal = async (url) => (/tenderned/.test(url) ? { status: 200, tekst: TENDERS, url } : { status: 0, tekst: '', fout: 'nagebootst' });
const ctx = (extra = {}) => ({ opslag, lees, haal, github: async () => ({ workflow_runs: [] }), bestaat: () => true, html: () => null, tradetracker: async () => [], nu: dinsdag, wie: 'test', ...extra });
const een = async (q) => (await db.sql(q))[0];
const veel = (q) => db.pg.exec(`reset role; ${q}`);
const lead = (o) => ({ organisatie: 'Stichting Zon', website: 'https://zon.nl/', segment: 'kinderopvang', bron: 'register', score: 60, ...o });

before(async () => { db = await nieuweDb(); opslag = maakOpslag((q) => db.sql(q)); });

test('de database start alleen licht werk; GitHub doet daarna de rest; de hartslag houdt ze uit elkaar', async () => {
  const licht = await draai(ctx({ plek: 'database' }), { maxTaken: 40 });
  assert.deepEqual(licht.mislukt, []);
  assert.ok(licht.gedaan.length >= 10 && licht.gedaan.every((g) => !/^leads\.|markt\.|techniek\.workflows|cijfers\.meten/.test(g.soort)), licht.gedaan.map((g) => g.soort).join());
  const zwaar = await draai(ctx(), { maxTaken: 40 });
  assert.deepEqual(zwaar.mislukt, []);
  assert.ok(zwaar.gedaan.some((g) => g.soort === 'markt.kansen') && zwaar.gedaan.some((g) => g.soort === 'leads.zoeken'));
  const h = await opslag.geheugen('hartslag');
  assert.ok(h.database && h.github);
  // Van elk soort werk precies één keer, ook met twee startpunten (behalve het uurwerk van Sales)
  const dubbel = licht.gedaan.map((g) => g.soort).filter((s) => zwaar.gedaan.some((z) => z.soort === s) && !['verkoop.voorstellen', 'verkoop.mailen'].includes(s));
  assert.deepEqual(dubbel, []);
});

test('kansenlijst: doelgroepen en aanbestedingen met onderbouwing, geen vacatures, nieuwe doelgroep wordt een opdracht', async () => {
  const k = await db.sql(`select * from agents.kansen order by score desc`);
  assert.ok(k.length >= 11);
  assert.deepEqual([...new Set(k.map((x) => x.soort))].sort(), ['aanbesteding', 'doelgroep']);
  assert.ok(k.every((x) => x.onderbouwing && x.bron && x.vervolgstap));
  assert.ok(!k.some((x) => /Beleidsadviseur/.test(x.titel)));
  assert.ok(k.some((x) => /Waterschappen.*nieuw ontdekt/.test(x.titel)));
  assert.ok((await db.sql(`select 1 from agents.taken where uitvoerder = 'claude' and sleutel like 'doelgroep:%'`)).length);
  // Een tweede keer is niets nieuw
  assert.equal(await opslag.kansen([{ sleutel: k[0].sleutel, soort: k[0].soort, titel: k[0].titel, onderbouwing: 'zelfde', bron: 'zelfde', vervolgstap: 'zelfde' }]), 0);
});

test('koopintentie: wie aanbesteedt en al in de lijst staat, gaat naar voren', async () => {
  await opslag.leads([lead({ sleutel: 'aa.nl', organisatie: 'Gemeente Aa', segment: 'gemeenten' }), lead({ sleutel: 'bee.nl', organisatie: 'Gemeente Bee', segment: 'gemeenten' })]);
  const u = await (await import('../../agents/taken/kansen.js')).kansen(ctx());
  assert.match(u.samenvatting, /Koopintentie gezien bij 1/);
  assert.deepEqual((await db.sql(`select sleutel, koopintentie from agents.leads where segment = 'gemeenten' and sleutel in ('aa.nl', 'bee.nl') order by sleutel`)).map((l) => l.koopintentie), [60, 0]);
});

test('gebruik: rekenhulp op een andere website wordt een deelnemer, alleen met de domeinnaam', async () => {
  const tel = (d) => db.als(null, 'select public.tel_bezoek($1::jsonb)', [JSON.stringify(d)]);
  for (let i = 0; i < 12; i++) await tel({ p: '/widget/kinderopvang/', b: 'zon.nl' });
  await tel({ p: '/widget/kinderopvang/', b: 'zon.nl', e: 'berekend' });
  await tel({ p: '/widget/snelcheck/' });
  await tel({ p: '/widget/snelcheck/', b: "x'; drop table agents.leads; --" });
  const rijen = await db.sql(`select soort, naam, pagina, aantal from agents.teller where pagina like '/widget/%' order by pagina`);
  assert.deepEqual(rijen.map((r) => [r.soort, r.naam, r.pagina, Number(r.aantal)]), [['gebruik', 'zon.nl', '/widget/kinderopvang/', 12], ['gebruik', 'zon.nl', '/widget/kinderopvang/berekend/', 1]]);
  assert.equal((await db.sql(`select 1 from agents.teller where soort in ('pagina', 'bron') and naam like '%widget%'`)).length, 0, 'telt niet als eigen bezoek');
  // Eén dag is nog geen deelnemer; op drie dagen wel
  await opslag.leads([lead({ sleutel: 'zon.nl' })]);
  const { gebruik } = await import('../../agents/taken/gebruik.js');
  assert.equal((await gebruik(ctx())).leads.length, 0);
  await db.sql(`insert into agents.teller (dag, soort, naam, pagina, aantal) values (current_date - 1, 'gebruik', 'zon.nl', '/widget/kinderopvang/', 3), (current_date - 2, 'gebruik', 'zon.nl', '/widget/kinderopvang/', 3), (current_date - 2, 'gebruik', 'onbekend.nl', '/widget/snelcheck/', 9), (current_date - 3, 'gebruik', 'onbekend.nl', '/widget/snelcheck/', 9), (current_date - 4, 'gebruik', 'onbekend.nl', '/widget/snelcheck/', 9)`);
  const u = await voerUit({ id: 0, soort: 'verkoop.gebruik', agent: 'verkoop', invoer: {} }, ctx());
  assert.equal(u.nieuw, 2);
  const zon = await een(`select status, koopintentie, organisatie, kenmerken from agents.leads where sleutel = 'zon.nl'`);
  assert.deepEqual([zon.status, zon.koopintentie, zon.organisatie, zon.kenmerken.gebruik.geopend], ['pilot', 80, 'Stichting Zon', 18]);
  assert.equal((await een(`select status from agents.leads where sleutel = 'onbekend.nl'`)).status, 'pilot');
  assert.deepEqual((await db.sql(`select van, naar, door from agents.lead_log g join agents.leads l on l.id = g.lead where l.sleutel = 'zon.nl'`)), [{ van: 'nieuw', naar: 'pilot', door: 'agent' }]);
  // Wie nee zei, komt niet terug in de lijst
  await db.sql(`update agents.leads set status = 'afgevallen' where sleutel = 'onbekend.nl'`);
  await gebruik(ctx()).then((x) => opslag.leads(x.leads));
  assert.equal((await een(`select status from agents.leads where sleutel = 'onbekend.nl'`)).status, 'afgevallen');
});

test('trechter, omzetsoorten, koers en kwaliteit rekenen met de echte administratie', async () => {
  await opslag.meet([{ dag: '2026-12-20', maat: 'commissie', kanaal: 'daisycon', waarde: 40, bron: 'Daisycon' }, { dag: '2026-12-20', maat: 'commissie_goed', kanaal: 'daisycon', waarde: 15, bron: 'Daisycon' }]);
  for (const soort of ['cijfers.prognose', 'cijfers.trechter', 'cijfers.strategie', 'techniek.kwaliteit']) await voerUit({ id: 0, soort, agent: soort.split('.')[0], invoer: {} }, ctx());
  const o = await opslag.geheugen('omzet'), t = await opslag.geheugen('trechter'), s = await opslag.geheugen('strategie'), k = await opslag.geheugen('kwaliteit');
  assert.deepEqual([o.gerealiseerd.jaar, o.wacht.bedrag, o.verwacht.soort], [15, 25, 'te-weinig']);
  assert.equal(t.fasen.length, 9);
  assert.equal(t.fasen.find((f) => f.id === 'pilot').aantal, 2, 'wie afviel, telt mee voor hoe ver hij kwam');
  assert.ok(s.koers && s.waarom && Math.max(...Object.values(s.gewichten)) === 1.5);
  assert.equal(k.themas.length, 22);
  assert.ok(k.organisatie > k.commercieel && k.commercieel >= 1, `${k.organisatie} / ${k.commercieel}`);
  assert.ok(k.themas.every((x) => x.score >= 1 && x.controles.every((c) => typeof c.bewijs === 'string')), JSON.stringify(k.themas.filter((x) => !x.score)));
  assert.ok(k.themas.find((x) => x.nr === 9).score < 10, 'zonder klanten nooit een 10');
  assert.equal(k.themas.find((x) => x.nr === 14).score, 8, JSON.stringify(k.themas.find((x) => x.nr === 14)));
  // Wat weer in orde is, verdwijnt van het bord; wat nog fout is, blijft staan
  await opslag.taken([{ sleutel: 'kwaliteit:bron-bij-elke-lead', soort: 'techniek.kwaliteit', agent: 'techniek', uitvoerder: 'claude', invoer: { titel: 'Oud' } }, { sleutel: 'kwaliteit:genoeg-onderzocht', soort: 'techniek.kwaliteit', agent: 'techniek', uitvoerder: 'claude', invoer: { titel: 'Nog fout' } }]);
  await voerUit({ id: 0, soort: 'techniek.kwaliteit', agent: 'techniek', invoer: {} }, ctx());
  assert.deepEqual(await db.sql(`select sleutel, status from agents.taken where sleutel in ('kwaliteit:bron-bij-elke-lead', 'kwaliteit:genoeg-onderzocht') order by 1`),
    [{ sleutel: 'kwaliteit:bron-bij-elke-lead', status: 'vervallen' }, { sleutel: 'kwaliteit:genoeg-onderzocht', status: 'open' }]);
  // De koers verlegt de volgorde: gewicht staat in de uitleg bij de taak
  await db.sql(`delete from agents.geheugen where sleutel = 'ritmes'`);
  await draai(ctx({ plek: 'database' }), { maxTaken: 0 });
  const w = await db.sql(`select agent, invoer ->> 'waarom' as w from agents.taken where status = 'open' and uitvoerder = 'automaat'`);
  assert.ok(w.some((x) => /gewicht 1\.5 door strategie/.test(x.w || '')), JSON.stringify(w.slice(0, 5)));
});

test('besluit van de eigenaar wordt werk: ja levert de opdracht van ja op, precies één keer', async () => {
  await opslag.besluiten([{ sleutel: 'proefvraag', vraag: 'Zullen we dit doen?', toelichting: '', soort: 'contract', invoer: { bij_ja: [{ titel: 'Doe het', reden: 'ja' }], bij_nee: [{ titel: 'Zoek iets anders' }] } }]);
  await db.sql(`update agents.besluiten set antwoord = 'ja', beantwoord = now() where sleutel = 'proefvraag'`);
  await draai(ctx(), { maxTaken: 0 });
  await draai(ctx(), { maxTaken: 0 });
  assert.deepEqual((await db.sql(`select invoer ->> 'titel' as t from agents.taken where soort = 'orkestrator.besluit'`)).map((x) => x.t), ['Doe het']);
  assert.ok((await een(`select verwerkt from agents.besluiten where sleutel = 'proefvraag'`)).verwerkt);
});

test('een taak die blijft hangen stopt na de limiet en slaat niets op; een afgebroken run laat niets liggen', async () => {
  await veel(`update agents.taken set status = 'vervallen' where status = 'open'; delete from agents.geheugen where sleutel = 'ritmes'`);
  const traag = ctx({ limiet: 30, plek: 'github', haal: () => new Promise((r) => setTimeout(() => r({ status: 200, tekst: TENDERS }), 300)) });
  await assert.rejects(voerUit({ id: 0, soort: 'markt.kansen', agent: 'markt', invoer: {} }, traag), /duurde langer dan/);
  await db.sql(`insert into agents.taken (sleutel, soort, agent, status, pogingen, gestart) values ('hangt1', 'markt.proef', 'markt', 'bezig', 1, now()), ('hangt3', 'markt.proef', 'markt', 'bezig', 3, now())`);
  await draai(ctx(), { maxTaken: 0 });
  assert.deepEqual((await db.sql(`select sleutel, status from agents.taken where sleutel like 'hangt%' order by sleutel`)).map((x) => x.status), ['open', 'mislukt']);
  await db.sql(`delete from agents.taken where sleutel like 'hangt%'`);
});

test('een blijvend slot houdt niemand lang tegen, en twee opdrachten voor één pagina lopen niet door elkaar', async () => {
  assert.equal(await opslag.slot('edge', 5), true);
  assert.equal(await opslag.slot('github', 40), false);
  await db.sql(`update agents.geheugen set waarde = waarde || jsonb_build_object('tot', now() - interval '1 second') where sleutel = 'slot'`);
  assert.equal(await opslag.slot('github', 40), true);
  await opslag.vrij();
  await opslag.taken([{ sleutel: 'p1', soort: 'product.verbeteren', agent: 'product', uitvoerder: 'claude', prioriteit: 5, invoer: { titel: 'A', pagina: '/x/' } }, { sleutel: 'p2', soort: 'groei.paginas', agent: 'groei', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: 'B', pagina: '/x/' } }]);
  assert.deepEqual((await opslag.ontwar()).map((x) => x.sleutel), ['p1']);
  assert.ok(!(await opslag.takenOver('claude')).some((t) => t.sleutel === 'p1'));
});

test('geheugen: elke versie met herkomst, ongewijzigd telt niet, hoogstens dertig', async () => {
  opslag.namens('markt.segmenten');
  for (let i = 0; i < 35; i++) await opslag.onthoud('proef', { i });
  await opslag.onthoud('proef', { i: 34 });
  const v = await db.sql(`select waarde, door from agents.geheugen_versies where sleutel = 'proef' order by id desc`);
  assert.deepEqual([v.length, v[0].waarde.i, v[0].door], [30, 34, 'markt.segmenten']);
});

test('reservekopie: terugzetten vult aan, afgemeld blijft afgemeld en gewist blijft gewist', async () => {
  await db.sql(`update agents.leads set status = 'interesse' where sleutel = 'bee.nl'`);
  const n = (await een('select agents.kopie_maken() as n')).n, log = (await een('select count(*)::int as n from agents.lead_log')).n;
  assert.ok(n >= 4);
  await opslag.sql(`select agents.wissen('onbekend.nl')`);
  await veel(`update agents.leads set toestemming = 'uitgeschreven', status = 'afgevallen' where sleutel = 'aa.nl'; delete from agents.leads where sleutel in ('zon.nl', 'bee.nl')`);
  await db.sql('select agents.kopie_terugzetten(current_date)');
  const l = Object.fromEntries((await db.sql(`select sleutel, status, toestemming from agents.leads where sleutel in ('zon.nl', 'bee.nl', 'aa.nl', 'onbekend.nl')`)).map((x) => [x.sleutel, x]));
  assert.deepEqual([l['zon.nl'].status, l['bee.nl'].status, l['aa.nl'].toestemming, l['onbekend.nl']], ['pilot', 'interesse', 'uitgeschreven', undefined]);
  assert.ok((await een('select count(*)::int as n from agents.lead_log')).n <= log + 1, 'terugzetten maakt geen nieuwe geschiedenis');
  await opslag.leads([lead({ sleutel: 'onbekend.nl' })]);
  assert.equal((await db.sql(`select 1 from agents.leads where sleutel = 'onbekend.nl'`)).length, 0, 'het register zet hem niet terug');
  await db.sql(`select agents.kopie_terugzetten(current_date, true)`);
  assert.deepEqual(Object.values(await een(`select (select toestemming from agents.leads where sleutel = 'aa.nl') as a, (select count(*)::int from agents.leads where sleutel = 'onbekend.nl') as b`)), ['uitgeschreven', 0]);
  await opslag.leads([lead({ sleutel: 'nieuw-na-kopie.nl' })]);
  assert.equal((await db.sql(`select 1 from agents.leads where sleutel = 'nieuw-na-kopie.nl'`)).length, 1);
});

test('uitval: één melding, één bericht bij herstel; een aanvraag wekt de agents meteen', async () => {
  assert.equal((await een('select private.agents_wacht() as s')).s, 'goed');
  await db.sql(`update agents.geheugen set waarde = waarde || jsonb_build_object('database', now() - interval '5 hours') where sleutel = 'hartslag'`);
  const voor = (await een('select count(*)::int as n from public.berichten')).n;
  assert.deepEqual([(await een('select private.agents_wacht() as s')).s, (await een('select private.agents_wacht() as s')).s], ['storing', 'storing']);
  await opslag.hartslag('database');
  assert.equal((await een('select private.agents_wacht() as s')).s, 'hersteld');
  assert.equal((await een('select count(*)::int as n from public.berichten')).n - voor, 2);
  // Zonder adres of geheim gebeurt er niets en komt een bericht gewoon binnen
  await db.sql(`insert into public.berichten (soort, onderwerp, email, tekst) values ('pilot', 'Aanvraag', 'a@b.nl', 'Organisatie of praktijk: X')`);
  // Met installatie: precies één oproep, met het geheim in de kop en zonder inhoud van het bericht
  await veel(`create schema net; create table net.oproep (url text, body jsonb, headers jsonb); create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 1000) returns bigint language sql as $$ insert into net.oproep values (url, body, headers) returning 1::bigint $$;
    insert into private.instellingen (sleutel, waarde) values ('agents_url', 'https://x.supabase.co/functions/v1/agents'), ('webhook_geheim', 'geheim') on conflict (sleutel) do update set waarde = excluded.waarde`);
  await db.sql(`insert into public.berichten (soort, onderwerp, email, tekst) values ('pilot', 'Aanvraag', 'c@d.nl', 'Organisatie of praktijk: Y'), ('vraag', 'Vraag', 'e@f.nl', 'Hoi')`);
  const o = await db.sql(`select body, headers from net.oproep where url like '%/agents'`);
  assert.deepEqual([o.length, o[0].body, o[0].headers['x-webhook-secret']], [1, { reden: 'aanvraag' }, 'geheim']);
  // En de run die daarop volgt, doet die aanvraag als eerste, los van het ritme
  const r = await draai(ctx({ plek: 'database', nu }), { maxTaken: 1, meteen: ['verkoop.aanvragen'] });
  assert.equal(r.gedaan[0]?.soort, 'verkoop.aanvragen');
  assert.ok((await db.sql(`select 1 from agents.leads where kanaal = 'site' and koopintentie = 90`)).length >= 2);
});

test('leads: een passende omvang gaat voor de grootste keten', async () => {
  await opslag.leads([['keten.nl', 400], ['klein.nl', 6], ['middel.nl', 20]].map(([d, omvang]) => lead({ sleutel: d, organisatie: d, website: `https://${d}/`, omvang })));
  await db.sql(`update agents.leads set onderzocht = now() where sleutel not in ('keten.nl', 'klein.nl', 'middel.nl')`);
  const gezien = [];
  await voerUit({ id: 0, soort: 'leads.verrijken', agent: 'leads', invoer: {} }, ctx({ haal: async (u) => { gezien.push(new URL(u).hostname); return { status: 200, tekst: '<a href="/contact">Contact</a>', url: u }; } }));
  assert.deepEqual([...new Set(gezien)], ['middel.nl', 'klein.nl', 'keten.nl']);
});

test('controle: elke vraag van agents/controle.js werkt op de echte database', async () => {
  const { VRAGEN } = await import('../../agents/controle.js');
  for (const [kop, q] of Object.entries(VRAGEN)) if (!/cron\./.test(q)) await db.sql(q).catch((e) => assert.fail(`${kop}: ${e.message}`));
});

test('commercieel: kanalen, kosten en opbrengst en betalingsbereidheid uit echte tellingen', async () => {
  const tel = (o) => db.sql(`select public.tel_bezoek('${JSON.stringify(o)}'::jsonb)`);
  for (let i = 0; i < 4; i++) await tel({ p: '/zorgtoeslag-berekenen/', b: 'google', a: 'm' });
  await tel({ p: '/zorgtoeslag-berekenen/', b: 'whatsapp', a: 'm' });
  // Bezoekcijfers voor de eigenaar (agents/bezoek.js): bezoeken, weergaven en waar ze vandaan komen
  const cijfers = (await db.sql((await import('../../agents/bezoek.js')).VRAAG))[0];
  const inlog = (await db.sql(`select soort, sum(aantal)::int as n from agents.teller where soort in ('bron', 'pagina') group by soort`)).reduce((o, r) => ({ ...o, [r.soort]: r.n }), {});
  assert.deepEqual([cijfers.bezoeken.vandaag, cijfers.weergaven.vandaag, cijfers.bezoeken.gisteren], [inlog.bron, inlog.pagina, 0]);
  assert.ok(cijfers.bronnen.some(([n]) => n === 'google') && cijfers.paginas.some(([n]) => n === '/zorgtoeslag-berekenen/'));
  await tel({ p: '/zorgtoeslag-berekenen/', b: 'google', e: 'start-zorgtoeslag' });
  await tel({ p: '/zorgtoeslag-berekenen/', b: 'google', e: 'partner-energie' });
  await tel({ p: '/zorgtoeslag-berekenen/', e: 'partner-energie' });
  await tel({ p: '/zorgtoeslag-berekenen/', b: 'google', e: 'gelezen' });
  assert.deepEqual(await db.sql(`select naam, pagina, aantal from agents.teller where soort = 'kanaal' order by pagina`), [{ naam: 'google', pagina: '/partner/', aantal: 1 }, { naam: 'google', pagina: '/rekenhulp/', aantal: 1 }]);
  const nieuw = ctx({ nu });
  for (const soort of ['cijfers.economie', 'groei.kanalen', 'markt.segmenten', 'cijfers.betalen']) await voerUit({ id: 0, soort, agent: soort.split('.')[0], invoer: {} }, nieuw);
  const e = await opslag.geheugen('economie'), k = await opslag.geheugen('kanalen'), b = await opslag.geheugen('betalen');
  assert.deepEqual(e.scenarios.map((s) => s.naam), ['conservatief', 'realistisch', 'ambitieus']);
  assert.ok(e.aannames > 5 && e.werk.klaar > 0 && e.werk.succes > 0.5, JSON.stringify(e.werk));
  assert.equal(e.nu, null, 'zonder zeven dagen tellingen geen schatting');
  // Verwacht naast werkelijk: bezoek uit de teller, omzet alleen uit goedgekeurde commissie
  const dezeMaand = e.maanden.find((m) => m.loopt), teller = (await db.sql(`select sum(aantal)::int as n from agents.teller where soort = 'bron' and to_char(dag, 'YYYY-MM') = '${dezeMaand.maand}'`))[0].n;
  assert.equal(dezeMaand.bezoek, teller);
  assert.equal(e.maanden.at(-1).verwacht, 3000);
  // Het verslag per mail rekent met dezelfde administratie en gaat één keer per dag weg
  const { stuurVerslag } = await import('../../agents/verslag.js'), post = [];
  const mailen = () => stuurVerslag({ opslag, lees: nieuw.lees, verstuur: async (m) => { post.push(m); return 'ok'; }, nu });
  assert.deepEqual([await mailen(), await mailen(), post.length, post[0]?.adres], ['verstuurd', 'vandaag al gestuurd', 1, 'info@toeslagbuddy.nl']);
  assert.match(post[0].tekst, /VERWACHT EN WERKELIJK/);
  assert.equal(post[0].van, 'ToeslagBuddy website');
  assert.equal(await stuurVerslag({ opslag, lees: nieuw.lees, verstuur: async (m) => { post.push(m); return 'ok'; }, nu, opnieuw: true }), 'verstuurd');
  assert.equal(e.werkelijk.klanten, 0);
  const z = k.find((x) => x.id === 'zoeken');
  assert.deepEqual([z.bezoek, z.gebruikt, z.partner, z.oordeel], [4, 1, 1, 'te vroeg']);
  assert.equal(k.find((x) => x.id === 'doorgeven').bezoek, 1);
  assert.equal(k.find((x) => x.id === 'bulkmail').oordeel, 'uitgesloten');
  assert.equal((await een(`select count(*)::int as n from agents.besluiten where sleutel = 'kanaal:wordpress'`)).n, 1);
  // Kliks zijn interesse, geen omzet; en zonder betalende klant staat nergens dat iemand betaalt
  assert.equal(b[0].trede, 'betalingsbereid', 'één maand goedgekeurde commissie is nog geen terugkerende omzet');
  assert.ok(!b.some((x) => ['betalingsbereid', 'omzet'].includes(x.trede) && x.id !== 'bezoekers'), JSON.stringify(b));
});

test('vindbaarheid: zoekcijfers en tellingen worden één groeidashboard; het openbare bord krijgt geen cijfers', async () => {
  const dag = (n) => new Date(nu - n * 86400000).toISOString().slice(0, 10);
  const rij = (o) => ({ zoekvraag: '', pagina: '/zorgtoeslag-berekenen/', klikken: 0, vertoningen: 0, positie: null, klikken_voor: 0, vertoningen_voor: 0, ...o });
  const bron = { dagen: [{ dag: dag(4), klikken: 7, vertoningen: 431, positie: 8 }], vragen: [rij({ zoekvraag: "zorgtoeslag '27", klikken: 1, vertoningen: 431, positie: 11 })], paginas: [rij({ klikken: 7, vertoningen: 431, positie: 11, klikken_voor: 61 })] };
  const zoekbron = { google: async (o) => { assert.ok(o.metIndex); return { ...bron, ai: [{ pagina: '/toeslagpartner/', klikken: 1, vertoningen: 9 }], index: [{ pagina: '/', ok: true, status: 'ok' }, { pagina: '/toeslagpartner/', ok: false, status: 'Gevonden, niet geïndexeerd', gezien: null }], sitemaps: [] }; }, bing: async () => { throw new Error('Bing: HTTP 500'); } };
  const c = ctx({ nu, zoekbron });
  const z = await voerUit({ id: 0, soort: 'cijfers.zoekdata', agent: 'cijfers', invoer: {} }, c);
  assert.match(z.let_op, /Bing: HTTP 500/, 'een fout bij de één houdt de ander niet tegen');
  await voerUit({ id: 0, soort: 'cijfers.zoekdata', agent: 'cijfers', invoer: {} }, { ...c, zoekbron: { ...zoekbron, google: async (o) => { assert.equal(o.metIndex, false, 'indexstatus één keer per week'); return { ...bron, index: null, sitemaps: [] }; } } });
  assert.equal((await een(`select count(*)::int as n from agents.zoekvragen`)).n, 2, 'opnieuw lezen geeft geen dubbele rijen');
  await db.sql(`select public.tel_bezoek('{"p":"/toeslagpartner/","b":"chatgpt","a":"m"}'::jsonb)`);
  for (const e of ['radar-klaar', 'radar-kans']) await db.sql(`select public.tel_bezoek('{"p":"/toeslagenradar/","b":"bing","e":"${e}"}'::jsonb)`);
  await db.sql(`select public.tel_bezoek('{"p":"/toeslagen-aow/","e":"funnel-naar-radar"}'::jsonb)`);
  await db.sql(`insert into agents.teller (dag, soort, naam, pagina, aantal) values (current_date, 'gebeurtenis', 'start-radar', '/toeslagenradar/', 4), (current_date, 'gebeurtenis', 'radar-stap-1', '/toeslagenradar/', 3)`);
  await voerUit({ id: 0, soort: 'cijfers.bereik', agent: 'cijfers', invoer: {} }, c);
  const b = await opslag.geheugen('bereik');
  assert.deepEqual([b.radar.begonnen, b.radar.stappen[0].door, b.radar.grootste], [4, 3, null]);
  assert.deepEqual([b.radar.kanalen, b.radar.vanaf], [[{ naam: 'Zoekmachines', klaar: 1, kans: 1 }], [{ pagina: '/toeslagen-aow/', n: 1 }]]);
  assert.deepEqual([b.bereik.vertoningen.nu, b.vindbaar.klikken.nu, b.vindbaar.klikken.voor, b.vindbaar.ai.nu, b.vindbaar.index.goed, b.vergelijken], [431, 7, 61, 1, 1, false]);
  assert.ok(b.groepen.some((g) => g.id === 'zoeken' && g.partner >= 1) && b.zelf.some((x) => /Bing/.test(x.wat)) && !b.zelf.some((x) => /Google/.test(x.wat)));
  const k = await voerUit({ id: 0, soort: 'groei.zoekkansen', agent: 'groei', invoer: {} }, c);
  assert.match(k.samenvatting, /uit zoekcijfers/);
  assert.ok((await opslag.geheugen('zoekkansen')).every((x) => Object.keys(x.criteria).length === 7));
  const bord = JSON.stringify((await opslag.takenOver('claude')).filter((t) => t.soort === 'groei.zoekkansen'));
  assert.doesNotMatch(bord, /431|\b61\b/);
  // Van bezoekers en anoniem afgeschermd
  await assert.rejects(db.als(null, 'select * from agents.zoekvragen'), /permission denied/i);
  const { maakRapport } = await import('../../agents/rapport.js');
  const r = await maakRapport(c, { week: '2099-W01', mail: false });
  assert.match(r.tekst, /GROEI: GEVONDEN WORDEN[\s\S]*getoond in Google en Bing 431/);
  assert.ok(r.tekst.length < 8900);
});

test('de prijsvraag uit het formulier komt als vast antwoord bij de organisatie, nooit als vrije tekst', async () => {
  const { budgetVan } = await import('../../agents/taken/verkoop.js');
  const vraag = 'Wat mag een versie met jullie eigen kleuren en regelingen per maand kosten? Die is er nog niet; we willen weten of jullie hem zouden gebruiken';
  assert.equal(budgetVan(`Organisatie: X\n${vraag}: € 15 tot € 35`), '15-35');
  assert.equal(budgetVan(`Organisatie: X\n${vraag}: Bel Jan op 06-12345678`), null);
  assert.equal(budgetVan('Organisatie: X'), null);
});

test('beheer: het hele overzicht en wissen, alleen voor de beheerder met MFA', async () => {
  await assert.rejects(db.als(null, 'select public.beheer_lead_wissen(1)'), /permission denied/i);
  await assert.rejects(db.als(null, 'select * from agents.kopieen'), /permission denied/i);
  const gewoon = await db.gebruiker('gewoon@voorbeeld.nl');
  await assert.rejects(db.rpc(gewoon, 'beheer_lead_wissen', { lead: 1 }));
  const baas = await db.gebruiker('baas@voorbeeld.nl');
  await db.sql(`insert into public.beheerders (user_id) values ('${baas.id}')`);
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ('${baas.id}', 'verified')`);
  baas.aal = 'aal2';
  const d = await db.rpc(baas, 'beheer_agents');
  for (const k of ['hartslag', 'kopie', 'trechter', 'omzet', 'strategie', 'kwaliteit', 'experimenten', 'kansen', 'lopend', 'gedaan', 'economie', 'kanalen', 'betalen', 'bereik', 'zoekkansen', 'zoekvragen']) assert.ok(d.stand[k], k);
  assert.ok(d.stand.kansen.length >= 5 && d.stand.lopend.length && d.stand.gedaan.length);
  const zon = d.leads.find((l) => l.organisatie === 'Stichting Zon');
  const na = await db.rpc(baas, 'beheer_lead_wissen', { lead: zon.id });
  assert.ok(!na.leads.some((l) => l.id === zon.id));
  assert.equal((await een(`select count(*)::int as n from agents.kopieen, jsonb_array_elements(inhoud -> 'leads') x where x ->> 'sleutel' = 'zon.nl'`)).n, 0, 'ook uit de reservekopie');
});
