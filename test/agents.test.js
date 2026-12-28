// De rekenkern van de agentorganisatie en de lezers van openbare registers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AGENTS, TAKEN } from '../agents/register.js';
import { prioriteit, nieuwRitme, ritmeVan, aanDeBeurt, wachttijd, geleerd, leadscore, magZelf, MAG, persoonsgegevens, keurLead, keurUitkomst, week } from '../agents/kern.js';
import { uitvoerderVan, bordMarkdown } from '../agents/orkestrator.js';
import { overheid, kinderopvang, csv, netjes } from '../agents/recepten.js';
import { magLezen, productfit, contactpagina, zoeken } from '../agents/taken/leads.js';
import { voorspel } from '../agents/taken/cijfers.js';
import { uitslag } from '../agents/taken/groei.js';
import { voorstel, mail } from '../agents/taken/verkoop.js';
import { vindKansen } from '../agents/taken/inzichten.js';
import { effect } from '../agents/lus.js';
import { bronVan, schoonPad, haakIn } from '../public/js/teller.js';
import { tradetracker, maakVerstuurder } from '../agents/draai.js';

const nu = new Date('2026-12-28T08:00:00Z');

test('register: elke taak hoort bij één agent, heeft een uitvoerder, een ritme en een acceptatiecriterium', () => {
  for (const [soort, t] of Object.entries(TAKEN)) {
    assert.equal(soort.split('.')[0], t.agent, soort);
    assert.ok(AGENTS[t.agent], soort);
    assert.equal(typeof uitvoerderVan(soort), 'function', soort);
    assert.ok(t.elk > 0 && t.max >= t.elk && t.klaar.length > 20, soort);
    assert.ok(magZelf(t.actie), `${soort} mag zonder toestemming`);
  }
  assert.equal(Object.keys(AGENTS).length, 9);
  for (const a of Object.keys(AGENTS)) if (a !== 'orkestrator') assert.ok(Object.values(TAKEN).some((t) => t.agent === a), a);
});

test('bevoegdheden: geld, contracten en berichten alleen via de eigenaar; bulk en bellen nooit', () => {
  for (const a of ['contract', 'betaling', 'pilot', 'dienst', 'campagne', 'bericht-sturen']) assert.equal(MAG[a], 'eigenaar');
  for (const a of ['bulkbericht', 'automatisch-bellen', 'betaald-activeren']) assert.equal(MAG[a], 'nooit');
  assert.equal(magZelf('iets-onbekends'), false);
});

test('prioriteit: waarde, kans, tijd en risico; te laat werk schuift omhoog', () => {
  const t = { waarde: 8, kans: 0.5, minuten: 1, risico: 0 };
  assert.ok(prioriteit(t) > prioriteit({ ...t, waarde: 4 }));
  assert.ok(prioriteit(t) > prioriteit({ ...t, risico: 0.5 }));
  assert.ok(prioriteit(t) > prioriteit({ ...t, minuten: 9 }));
  assert.ok(prioriteit(t, { dagenTeLaat: 7 }) > prioriteit(t));
  assert.equal(aanDeBeurt({}, nu)[0].soort, 'verkoop.aanvragen', 'een aanvraag van een klant gaat altijd voor');
});

test('ritme: niets nieuws is rustiger, nieuws is weer normaal, en nooit te vroeg', () => {
  const t = TAKEN['markt.segmenten'];
  assert.equal(nieuwRitme(t, 7, 0), 10.5);
  assert.equal(nieuwRitme(t, 28, 0), 28);
  assert.equal(nieuwRitme(t, 28, 2), 7);
  const net = { 'markt.segmenten': { laatst: '2026-12-26T08:00:00Z', elk: t.elk, dagen: 7 } };
  assert.ok(!aanDeBeurt(net, nu).some((x) => x.soort === 'markt.segmenten'));
  assert.deepEqual([1, 2, 3, 4].map(wachttijd), [1, 6, null, null]);
});

test('ritme: een aangepast ritme in het register geldt meteen, ook als het oude nog onthouden is', () => {
  const t = TAKEN['leads.zoeken'];
  assert.equal(t.elk, 1);
  // Zo stond het in de database: 7 dagen, onthouden toen de taak nog wekelijks was
  const oud = { 'leads.zoeken': { laatst: new Date(+nu - 2 * 86400000).toISOString(), dagen: 7 } };
  assert.ok(aanDeBeurt(oud, nu).some((x) => x.soort === 'leads.zoeken'));
  assert.equal(ritmeVan(t, { elk: 7, dagen: 10.5 }), 1);
  // Rustiger geworden bij hetzelfde ritme: dat blijft wel onthouden
  assert.equal(ritmeVan(t, { elk: 1, dagen: 5.1 }), 5.1);
  assert.equal(ritmeVan(t, undefined), 1);
});

test('leren: pas vanaf tien contacten een meting, en één toevalstreffer zegt niets', () => {
  assert.deepEqual(geleerd(1, 1), { kans: 0.095, n: 1, soort: 'hypothese' });
  assert.equal(geleerd(5, 20).soort, 'meting');
  assert.ok(leadscore({ productfit: 85, waarde: 300, contactroute: 'https://x.nl/contact' }) >= 60);
  assert.ok(leadscore({ productfit: 30, waarde: 300, contactroute: 'https://x.nl/contact' }) < 60);
});

test('kwaliteit: geen persoonsgegevens, geen lead zonder bron, geen getal zonder herkomst', () => {
  assert.equal(persoonsgegevens('info@school.nl of contact@x.nl'), '');
  assert.equal(persoonsgegevens('jan.jansen@school.nl'), 'persoonlijk e-mailadres');
  assert.equal(persoonsgegevens('bel 06 12 34 56 78'), 'mobiel nummer');
  assert.equal(persoonsgegevens('vraag naar mevrouw De Vries'), 'naam van een persoon');
  const goed = { sleutel: 'x.nl', organisatie: 'Opvang X', website: 'https://x.nl/', segment: 'kinderopvang', bron: 'https://lrk', waarde_per_jaar: 300, waarde_soort: 'aanname' };
  assert.deepEqual(keurLead(goed), []);
  assert.deepEqual(keurLead({ ...goed, bron: '' }), ['geen bron']);
  assert.deepEqual(keurLead({ ...goed, waarde_soort: undefined }), ['waarde zonder label']);
  assert.deepEqual(keurLead({ ...goed, contactroute: 'mailto:els@x.nl' }), ['persoonlijk e-mailadres']);
  assert.deepEqual(keurUitkomst({ samenvatting: 'Klaar.', nieuw: 0, metingen: [{ maat: 'x', waarde: NaN, bron: '' }] }), ['meting x is geen getal', 'meting x zonder bron']);
});

test('registers: overheid (XML) en kinderopvang (CSV), zonder gastouders of beëindigde organisaties', () => {
  const xml = `<x><p:organisatie p:systeemId="1"><p:naam>Gemeente A &amp; B</p:naam><p:internetadres><p:url>www.ab.nl</p:url></p:internetadres><p:aantalInwoners>1200</p:aantalInwoners></p:organisatie>
<p:organisatie p:systeemId="2"><p:naam>Gemeente Oud</p:naam><p:eindDatum>2020-01-01</p:eindDatum><p:internetadres><p:url>https://oud.nl</p:url></p:internetadres></p:organisatie></x>`;
  assert.deepEqual(overheid(xml, { nu }), [{ organisatie: 'Gemeente A & B', website: 'https://www.ab.nl/', omvang: 1200 }]);
  const rij = (type, houder, site, status = 'Ingeschreven') => `${type};Locatie;${status};${site};"${houder}"`;
  const lrk = ['type_oko;actuele_naam_oko;status;contact_website;naam_houder', rij('KDV', 'Zon; Maan B.V.', 'www.zon.nl'), rij('BSO', 'Zon; Maan B.V.', 'www.zon.nl/bso'), rij('KDV', 'Zon; Maan B.V.', 'zon.nl'), rij('KDV', 'Zon; Maan B.V.', 'www.zon.nl', 'Uitgeschreven'), ...Array(4).fill(rij('VGO', 'Jan Jansen', 'jan.nl')), rij('KDV', 'Klein', 'klein.nl')].join('\n');
  assert.deepEqual(kinderopvang(lrk), [{ organisatie: 'Zon; Maan B.V.', website: 'https://www.zon.nl/', omvang: 3 }]);
  assert.deepEqual(csv('a,b\n"x ""y""",2'), [['a', 'b'], ['x "y"', '2']]);
  assert.equal(netjes('geen website'), '');
});

test('websites: robots.txt telt, contactpagina alleen op het eigen domein, bestaand hulpmiddel verlaagt de fit', () => {
  assert.equal(magLezen('User-agent: *\nDisallow: /'), false);
  assert.equal(magLezen('User-agent: *\nDisallow: /admin'), true);
  assert.equal(magLezen('User-agent: GoogleBot\nDisallow: /\n\nUser-agent: *\nDisallow:'), true);
  assert.equal(contactpagina('<a href="/contact/">Contact</a>', 'https://www.x.nl/'), 'https://www.x.nl/contact/');
  assert.equal(contactpagina('<a href="/bereik-ons">Neem contact op</a>', 'https://www.x.nl/'), 'https://www.x.nl/bereik-ons');
  assert.equal(contactpagina('<a href="mailto:jan@x.nl">Contact</a><a href="https://facebook.com/contact">Contact</a>', 'https://x.nl/'), '');
  assert.ok(productfit('kinderopvang', '<p>Welkom</p>', 5).fit > productfit('kinderopvang', 'Gebruik onze rekentool', 5).fit);
});

test('prognose en experimenten: eerlijk als er te weinig gegevens zijn', () => {
  assert.equal(voorspel({ dagen: 90, commissie: 40, conversies: 2 }).soort, 'te-weinig');
  const p = voorspel({ dagen: 30, commissie: 300, conversies: 16 });
  assert.deepEqual([p.soort, p.laag, p.midden, p.hoog], ['hypothese', 177, 300, 423]);
  assert.deepEqual(uitslag({ teller: 3, noemer: 20, drempel: 0.1, minimaal: 100 }), { klaar: false, nog: 80 });
  assert.equal(uitslag({ teller: 60, noemer: 100, drempel: 0.4, minimaal: 100 }).uitkomst, 'ja');
  assert.equal(uitslag({ teller: 42, noemer: 100, drempel: 0.4, minimaal: 100 }).uitkomst, 'onbeslist');
});

test('voorstel: geen ongevraagde mail, geen prijs of bindend aanbod, wel een manier om nee te zeggen', () => {
  for (const segment of ['kinderopvang', 'corporaties', 'gemeenten', 'sociale-diensten', 'onderwijs']) {
    const t = voorstel({ segment, organisatie: 'Stichting Voorbeeld' });
    assert.match(t, /Mag ik u de link mailen\?/);
    assert.match(t, /geen post meer/);
    assert.doesNotMatch(t, /€|abonnement|contract/);
  }
});

test('mails: afmeldlink, eerlijk dat het automatisch gaat, geen prijs of aanbod; nooit een adres in een fout', async () => {
  for (const segment of ['bewindvoerders', 'kinderopvang', 'organisaties']) for (const stap of [1, 2, 3]) {
    const m = mail({ stap, segment, organisatie: 'Voorbeeld', afmeldcode: 'abc' });
    assert.ok(m.onderwerp.length < 60 && /gaat automatisch/.test(m.tekst) && m.tekst.includes('/afmelden/#abc'), `${segment} ${stap}`);
    assert.doesNotMatch(m.tekst, /€|abonnement|contract|undefined/);
  }
  let verzoek;
  const v = maakVerstuurder('geheim', async (url, o) => { verzoek = { url, body: JSON.parse(o.body) }; return { ok: true }; });
  assert.equal(await v({ adres: 'a@b.nl', onderwerp: 'O', tekst: 'T', afmelden: 'https://x/afmelden/#1' }), 'ok');
  assert.deepEqual([verzoek.url, verzoek.body.to, verzoek.body.headers], ['https://api.brevo.com/v3/smtp/email', [{ email: 'a@b.nl' }], { 'List-Unsubscribe': '<https://x/afmelden/#1>' }]);
  assert.equal(await maakVerstuurder('g', async () => ({ ok: false }))({}), 'geweigerd');
  assert.equal(await maakVerstuurder('g', async () => { throw new Error('tijd'); })({}), 'onzeker');
  assert.equal(maakVerstuurder(''), null);
});

test('teller: herkomst zonder persoonsgegevens, doorklikken en verversen is geen nieuw bezoek', () => {
  const b = (verwijzer, zoek = '', soort) => bronVan({ verwijzer, zoek, soort, host: 'www.toeslagbuddy.nl' });
  assert.equal(b('https://www.google.nl/'), 'google');
  assert.equal(b('https://gemini.google.com/app'), 'gemini');
  assert.equal(b('https://l.facebook.com/l.php?u=geheim'), 'facebook');
  assert.equal(b('https://www.wijkteam-voorbeeld.nl/client/123'), 'wijkteam-voorbeeld.nl', 'alleen het domein, nooit het pad');
  assert.equal(b(''), 'direct');
  assert.equal(b('', '?ref=mail'), 'mail');
  assert.equal(b('https://www.toeslagbuddy.nl/besparen/', '?ref=mail'), null);
  assert.equal(b('https://www.google.nl/', '', 'reload'), null);
  assert.equal(b('', '?ref=jan@voorbeeld.nl'), 'direct');
  assert.deepEqual([schoonPad('/Zorgtoeslag-berekenen/index.html'), schoonPad('/x?y'), schoonPad('/a b')], ['/zorgtoeslag-berekenen/', null, null]);
  // Meeluisteren werkt vóór en na het laden van de statistiekdienst
  const w = {}, eigen = [], dienst = [];
  haakIn(w, (p) => eigen.push(p));
  w.goatcounter.count({ path: 'kansencheck', event: true });
  w.goatcounter.count = (v) => dienst.push(v?.path);
  w.goatcounter.count({ path: 'partner-energie', event: true });
  w.goatcounter.count();
  assert.deepEqual([eigen, dienst], [['kansencheck', 'partner-energie'], ['partner-energie', undefined]]);
});

test('inzichten: pas een opdracht bij genoeg tellingen, één per pagina, en effect alleen als het echt verschilt', () => {
  const r = { pagina: '/x/', bekeken: 1000, nu14: 500, vorig14: 500, gestart: 400, berekend: 300, partner: 30, gelezen: 500, traag: 0, gemeten: 0, fouten: 0, rekenhulp: true, partnerplek: true };
  assert.deepEqual(vindKansen([r]), []);
  assert.deepEqual(vindKansen([{ ...r, bekeken: 60, partner: 0, gestart: 3, berekend: 0 }]), [], 'te weinig tellingen');
  assert.deepEqual(vindKansen([{ ...r, berekend: 40, partner: 1 }]).map((k) => k.maat), ['afmaken'], 'één tegelijk');
  assert.deepEqual(vindKansen([{ ...r, partner: 1 }, { ...r, pagina: '/y/', nu14: 100 }, { ...r, pagina: '/z/', fouten: 90 }]).map((k) => [k.pagina, k.maat]), [['/z/', 'fouten'], ['/x/', 'partner'], ['/y/', 'daling']]);
  assert.equal(effect({ k: 10, n: 400 }, { k: 30, n: 400 }).uitkomst, 'beter');
  assert.equal(effect({ k: 30, n: 400 }, { k: 10, n: 400 }).uitkomst, 'slechter');
  assert.equal(effect({ k: 10, n: 400 }, { k: 12, n: 400 }).uitkomst, 'geen-verschil');
  assert.equal(effect({ k: 1, n: 10 }, { k: 9, n: 10 }).uitkomst, 'te-weinig');
});

test('meten: TradeTracker wordt gelezen zoals het antwoordt', async () => {
  const klant = { inloggen: async () => {}, transacties: async () => [{ registrationDate: '2026-12-20T10:00:00', commission: '12,50', transactionStatus: 'pending' }] };
  assert.deepEqual(await tradetracker('a', 'b', { klant, siteID: '1' }), [{ dag: '2026-12-20', commissie: 12.5, status: 'pending' }]);
});

test('opdrachtenbord is openbaar: geen namen van organisaties, geen bedragen', () => {
  const t = bordMarkdown({ gedaan: [1], mislukt: [], bord: [{ sleutel: 'pagina:/x/', soort: 'groei.paginas', invoer: { titel: 'Maak /x/ <script>', reden: 'ontbreekt', link: 'https://kwaad.nl' } }] }, nu);
  assert.match(t, /`pagina:\/x\/` \*\*Maak \/x\/ script\*\*/);
  assert.doesNotMatch(t, /kwaad\.nl|€/);
  assert.equal(week(nu), '2026-W53');
});

test('gegevensbestanden: elk segment heeft behoefte, route en een gelabelde waarde; bronnen zijn https', () => {
  const lees = (n) => JSON.parse(readFileSync(new URL(`../data/agents/${n}.json`, import.meta.url), 'utf8'));
  for (const s of lees('segmenten').segmenten) {
    assert.ok(s.behoefte && s.product && ['telefoon', 'inkomend', 'branche'].includes(s.route), s.id);
    assert.ok(['meting', 'aanname', 'hypothese'].includes(s.waarde.soort), s.id);
    for (const b of s.bewijs) { assert.match(b.url, /^https:\/\//); new RegExp(b.zoek); }
  }
  for (const k of lees('partnerkansen').kansen) assert.ok(/^https:\/\//.test(k.website) && k.model && k.productfit, k.organisatie);
  for (const e of lees('experimenten').experimenten) {
    for (const v of ['hypothese', 'doelgroep', 'verwacht', 'actie', 'meetmethode', 'looptijd', 'bij_ja', 'bij_nee']) assert.ok(e[v], `${e.id}: ${v}`);
    for (const b of [e.teller, e.noemer]) b.naar || b.budget ? assert.ok((b.naar || b.budget).length) : [b.naam, b.pagina || ''].forEach((r) => new RegExp(r));
    // Organisaties zijn er minder dan bezoekers; onder de twintig zegt een percentage niets
    assert.ok(e.minimaal >= (e.noemer.naar ? 20 : e.noemer.budget ? 10 : 100), e.id);
  }
  const t = lees('aanbestedingen');
  new RegExp(t.wel); new RegExp(t.niet);
});

test('leads: een register dat niet te lezen is, houdt de andere doelgroepen niet tegen', async () => {
  const geheugen = { registers: { kinderopvang: '2026-12-24T13:51:00Z' } };
  const opslag = { geheugen: async (k, d) => geheugen[k] ?? d, onthoud: async (k, v) => { geheugen[k] = v; } };
  const ctx = { opslag, nu: new Date('2026-12-26T10:00:00Z'), lees: (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')), haal: async () => ({ status: 500, tekst: '' }) };
  const u = await zoeken(ctx, { register: 'gemeenten' });
  assert.equal(u.nieuw, 0);
  assert.deepEqual(u.vervolg.map((v) => [v.sleutel, v.uitvoerder || 'automaat']), [['leads.zoeken:sociale-diensten', 'automaat'], ['register:gemeenten', 'claude']]);
  // Tot alles een keer is geprobeerd: dan stopt de keten vanzelf
  await zoeken(ctx, { register: 'sociale-diensten' });
  const laatste = await zoeken(ctx, { register: 'onderwijs' });
  assert.deepEqual(laatste.vervolg.map((v) => v.sleutel), ['register:onderwijs']);
});
