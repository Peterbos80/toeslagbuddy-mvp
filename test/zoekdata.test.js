// Zoekcijfers van Google en Bing: ophalen, samenvoegen, wegen en veilig opslaan. Internet is nagebootst.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { controleer, leesBing, leesGoogle, leesSleutel, maakZoekbron, nieuweBronnen, schoneVraag, sleutelFout, voegPeriodesSamen } from '../scripts/zoekdata.js';
import { groepVan, radarTrechter, vindbaarheid, weeg, zoekKansen } from '../agents/taken/vindbaar.js';
import { groei } from '../agents/rapport.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const sa = { client_email: 'lezer@voorbeeld.iam.gserviceaccount.com', private_key: privateKey };
const nu = new Date('2027-01-29T08:00:00Z');
const json = (d, status = 200) => ({ ok: status < 400, status, json: async () => d });

function google({ geenAi = false } = {}) {
  const log = [];
  return { log, haalOp: async (url, o = {}) => {
    const body = o.body?.startsWith?.('{') ? JSON.parse(o.body) : o.body;
    log.push({ url, body });
    if (url.includes('oauth2')) return json({ access_token: 'tijdelijk' });
    if (url.endsWith('/v3/sites')) return json({ siteEntry: [{ siteUrl: 'https://www.toeslagbuddy.nl/', permissionLevel: 'siteFullUser' }, { siteUrl: 'sc-domain:toeslagbuddy.nl', permissionLevel: 'siteFullUser' }, { siteUrl: 'https://iemand-anders.nl/', permissionLevel: 'siteOwner' }] });
    if (url.endsWith('/sitemaps')) return json({ sitemap: [{ path: 'https://www.toeslagbuddy.nl/sitemap.xml', lastDownloaded: '2027-01-28T01:00:00Z', errors: '0', warnings: '1' }] });
    if (url.includes('index:inspect')) return json({ inspectionResult: { indexStatusResult: body.inspectionUrl.endsWith('/nieuw/') ? { verdict: 'NEUTRAL', coverageState: 'Gevonden: momenteel niet geïndexeerd' } : { verdict: 'PASS', coverageState: 'Verzonden en geïndexeerd', lastCrawlTime: '2027-01-20T00:00:00Z' } } });
    if (body.scope === 'generativeAi') return geenAi ? json({}, 400) : json({ rows: [{ keys: ['https://www.toeslagbuddy.nl/toeslagpartner/'], clicks: 2, impressions: 80 }] });
    const nuPeriode = body.endDate === '2027-01-26';
    if (body.dimensions[0] === 'date') return json({ rows: [{ keys: ['2027-01-25'], clicks: 3, impressions: 100, position: 12 }, { keys: ['2027-01-26'], clicks: 5, impressions: 300, position: 8 }] });
    if (body.dimensions.length === 2) return json({ rows: nuPeriode ? [{ keys: ['zorgtoeslag 2027', 'https://www.toeslagbuddy.nl/zorgtoeslag-berekenen/'], clicks: 2, impressions: 400, position: 4.2 }, { keys: ['jan@voorbeeld.nl', 'https://www.toeslagbuddy.nl/'], clicks: 1, impressions: 9, position: 3 }] : [] });
    return json({ rows: [{ keys: ['https://www.toeslagbuddy.nl/zorgtoeslag-berekenen/'], clicks: nuPeriode ? 10 : 40, impressions: 500, position: 6 }] });
  } };
}

test('Google: ondertekend met de eigen sleutel, alleen leesrecht, de domeinproperty gaat voor', async () => {
  const g = google();
  const r = await leesGoogle({ sa, nu, paginas: ['/toeslagpartner/', '/nieuw/'], metIndex: true, haalOp: g.haalOp });
  const jwt = new URLSearchParams(g.log[0].body).get('assertion').split('.');
  assert.ok(createVerify('RSA-SHA256').update(jwt.slice(0, 2).join('.')).verify(publicKey, Buffer.from(jwt[2], 'base64url')));
  assert.equal(JSON.parse(Buffer.from(jwt[1], 'base64url')).scope, 'https://www.googleapis.com/auth/webmasters.readonly');
  assert.equal(r.site, 'domein');
  // De laatste drie dagen zijn nog niet compleet en doen niet mee; de periode ervoor sluit precies aan
  assert.deepEqual([...new Set(g.log.filter((x) => x.body?.startDate).map((x) => `${x.body.startDate}/${x.body.endDate}`))].sort(), ['2026-12-02/2026-12-29', '2026-12-30/2027-01-26']);
  assert.equal(r.vragen.length, 1, 'een zoekvraag met een mailadres wordt niet bewaard');
  assert.deepEqual(r.paginas[0], { zoekvraag: '', pagina: '/zorgtoeslag-berekenen/', klikken: 10, vertoningen: 500, positie: 6, klikken_voor: 40, vertoningen_voor: 500 });
  assert.deepEqual(r.index.map((x) => [x.pagina, x.ok]).sort(), [['/nieuw/', false], ['/toeslagpartner/', true]]);
  assert.deepEqual(r.ai, [{ pagina: '/toeslagpartner/', klikken: 2, vertoningen: 80 }]);
  assert.equal((await leesGoogle({ sa, nu, haalOp: google({ geenAi: true }).haalOp })).ai, null, 'zonder AI-cijfers gaat de rest door');
});

test('zonder sleutel null, met een kapotte sleutel ook; fouten noemen nooit de sleutel', async () => {
  const leeg = maakZoekbron({ env: {}, haalOp: () => assert.fail('geen verzoek zonder sleutel') });
  assert.equal(await leeg.google({ nu }), null);
  assert.equal(await leeg.bing({ nu }), null);
  assert.equal(leesSleutel('{"client_email":"x"}'), null);
  assert.equal(leesSleutel('geen json'), null);
  await assert.rejects(leesBing({ sleutel: 'GEHEIM123', nu, haalOp: async () => json({}, 401) }), (e) => /HTTP 401/.test(e.message) && !e.message.includes('GEHEIM'));
  await assert.rejects(leesGoogle({ sa, nu, haalOp: async (u) => (u.includes('oauth2') ? json({ access_token: 'x' }) : json({ siteEntry: [] })) }), /nog niet toegevoegd als gebruiker/);
});

test('Bing: datums, twee perioden en de index', async () => {
  const d = (dag) => `/Date(${Date.parse(`${dag}T00:00:00Z`)}-0800)/`;
  const data = {
    GetRankAndTrafficStats: [{ Date: d('2027-01-20'), Clicks: 4, Impressions: 90 }, { Date: d('2026-11-01'), Clicks: 9, Impressions: 9 }],
    GetQueryStats: [{ Date: d('2027-01-20'), Query: 'Huurtoeslag  Partner', Clicks: 1, Impressions: 40, AvgImpressionPosition: 9 }, { Date: d('2026-12-20'), Query: 'huurtoeslag partner', Clicks: 0, Impressions: 10, AvgImpressionPosition: 14 }],
    GetPageStats: [{ Date: d('2027-01-20'), Query: 'https://www.toeslagbuddy.nl/toeslagpartner/', Clicks: 1, Impressions: 40, AvgImpressionPosition: 9 }],
    GetCrawlStats: [{ Date: d('2027-01-19'), InIndex: 60, Code4xx: 1, Code5xx: 0 }, { Date: d('2027-01-20'), InIndex: 71, Code4xx: 0, Code5xx: 0 }],
  };
  const r = await leesBing({ sleutel: 'x', nu, haalOp: async (u) => json({ d: data[u.match(/json\/(\w+)/)[1]] }) });
  assert.equal(r.dagen.length, 1);
  assert.deepEqual(r.vragen, [{ zoekvraag: 'huurtoeslag partner', pagina: '', klikken: 1, vertoningen: 40, positie: 9, klikken_voor: 0, vertoningen_voor: 10 }]);
  assert.deepEqual(r.index, { aantal: 71, fouten: 0, op: '2027-01-20' });
});

test('privacy: zoekvragen met een adres of nummer worden overgeslagen', () => {
  assert.equal(schoneVraag('  Zorgtoeslag   2027 '), 'zorgtoeslag 2027');
  for (const q of ['jan@x.nl toeslag', 'bsn 123456782', '']) assert.equal(schoneVraag(q), null);
  assert.equal(voegPeriodesSamen([{ zoekvraag: '123456782', pagina: '/', klikken: 1, vertoningen: 1, positie: 1 }], []).length, 0);
});

test('kansen: vier soorten, gewogen op zeven punten; genoeg gegevens vereist', () => {
  const r = (o) => ({ bron: 'google', zoekvraag: '', pagina: '/zorgtoeslag-berekenen/', klikken: 0, vertoningen: 0, positie: null, klikken_voor: 0, vertoningen_voor: 5, ...o });
  const k = zoekKansen([
    r({ zoekvraag: 'zorgtoeslag 2027', klikken: 2, vertoningen: 400, positie: 3 }), r({ zoekvraag: 'zorgtoeslag grens', klikken: 1, vertoningen: 120, positie: 12 }),
    r({ zoekvraag: 'energietoeslag 2027', vertoningen: 45, positie: 30, vertoningen_voor: 0 }), r({ klikken: 10, vertoningen: 500, klikken_voor: 40 }),
    r({ zoekvraag: 'te weinig', vertoningen: 9, positie: 3 }), r({ zoekvraag: 'gaat goed', klikken: 80, vertoningen: 400, positie: 1 }), r({ klikken: 2, klikken_voor: 6 }),
  ]);
  assert.deepEqual(k.map((x) => x.soort).sort(), ['bijna', 'klikt-weinig', 'nieuw', 'verliest']);
  for (const x of k) {
    assert.equal(Object.keys(x.criteria).length, 7);
    assert.ok(x.score > 0 && x.score <= 100);
    assert.doesNotMatch(x.openbaar, /\d/, 'het openbare bord krijgt geen cijfers');
  }
  assert.ok(weeg({ zoekvraag: 'zorgtoeslag', pagina: '/x/', vertoningen: 1000, positie: 9, soort: 'bijna' }).score > weeg({ zoekvraag: 'voetbal', pagina: '', vertoningen: 10, positie: 40, soort: 'nieuw' }).score);
});

test('live site: elke fout komt boven, en wat alleen de eigenaar kan wordt geen opdracht voor Claude', async () => {
  const S = 'https://www.toeslagbuddy.nl', urls = Array.from({ length: 55 }, (_, i) => `${S}/p${i}/`), r = (status, tekst = '', naar = '') => ({ status, text: async () => tekst, headers: { get: () => naar } });
  let geheugen = {};
  const opslag = { geheugen: async (k, a) => geheugen[k] ?? a, onthoud: async (k, v) => { geheugen[k] = v; } };
  const web = (fout = {}) => async (u) => {
    if (u === 'http://www.toeslagbuddy.nl/') return fout.http ? r(200) : r(301, '', `${S}/`);
    if (u === 'https://toeslagbuddy.nl/') return r(301, '', `${S}/`);
    if (u.endsWith('robots.txt')) return r(200, `User-agent: *\nAllow: /\nSitemap: ${S}/sitemap.xml`);
    if (u.endsWith('sitemap.xml')) return r(200, [...urls, ...(fout.extra || [])].map((x) => `<loc>${x}</loc>`).join(''));
    if (u.endsWith('inhoud.json')) return r(200, JSON.stringify({ datums: { '/p1/': '2027-01-28', '/p2/': '2026-01-01' } }));
    if (u.includes('bestaat-niet')) return r(404);
    if (u === fout.stuk) return r(500);
    return r(200, `<link rel="canonical" href="${u}">`);
  };
  const goed = await vindbaarheid({ opslag, web: web(), nu });
  assert.match(goed.samenvatting, /^7 van 7/);
  assert.deepEqual(geheugen.vindbaar.bijgewerkt, ['/p1/']);
  assert.deepEqual(geheugen.vindbaar.gepubliceerd, [], 'de eerste keer is niets nieuw');
  const mis = await vindbaarheid({ opslag, web: web({ http: true, stuk: `${S}/p3/`, extra: [`${S}/nieuw/`] }), nu });
  assert.deepEqual(mis.vervolg.map((v) => v.sleutel), ['vindbaar:paginas']);
  assert.match(mis.vervolg[0].invoer.reden, /\/p3\/ \(500\)/);
  assert.match(geheugen.vindbaar.zelf[0].waar, /settings\/pages/);
  assert.deepEqual(geheugen.vindbaar.gepubliceerd, [{ pagina: '/nieuw/', dag: '2027-01-29' }]);
  await assert.rejects(vindbaarheid({ opslag, web: async () => { throw new Error('weg'); }, nu }), /niet bereikbaar/);
});

test('herkomst: AI, zoeken, social en andere websites apart; elke bron uit de teller heeft een plek', () => {
  assert.deepEqual(['chatgpt', 'google', 'instagram', 'mail', 'agenda', 'direct', 'wijkteam.nl', 'zomaar'].map(groepVan), ['ai', 'zoeken', 'social', 'terug', 'terug', 'direct', 'sites', 'overig']);
  const teller = readFileSync(new URL('../public/js/teller.js', import.meta.url), 'utf8');
  for (const [, naam] of teller.split('/** Waar komt')[0].matchAll(/\/, '([a-z]+)'\]/g)) assert.notEqual(groepVan(naam), 'overig', naam);
});

test('weekrapport: negen vragen over groei, en zonder gegevens staat dat er eerlijk', () => {
  assert.equal(groei(null), '- Nog niet gemeten.');
  const leeg = { dagen: 2, vergelijken: false, bereik: { vertoningen: null, bezoek: { nu: 12, voor: null } }, vindbaar: { klikken: null, index: null, ai: { nu: 0, voor: null } }, commercieel: { partner: { nu: 0, voor: null }, conversies: 0, commissie: { nu: 0 } }, groepen: [], groeit: [], daalt: [], vragen: [], zelf: [{}], gepubliceerd: [], bijgewerkt: [] };
  const t = groei(leeg, []);
  assert.equal(t.split('\n').length, 9);
  assert.match(t, /niet gekoppeld/);
  assert.match(t, /te vroeg, 2 dagen geteld/);
  assert.doesNotMatch(t, /undefined|NaN|null/);
});

test('ToeslagenRadar: per vraag zichtbaar waar mensen stoppen, en pas een oordeel bij genoeg mensen', () => {
  const d = (naam, n, extra = {}) => ({ naam, pagina: '/toeslagenradar/', p: 'nu', n, ...extra });
  const daden = [d('start-radar', 100), d('radar-stap-1', 95), d('radar-stap-2', 90), d('radar-stap-3', 88), d('radar-stap-4', 50), d('radar-stap-5', 48), d('radar-stap-6', 45), d('radar-klaar', 45), d('radar-kans', 40), d('radar-verder-huurtoeslag', 9), d('radar-aanvraag-zorgtoeslag', 6), d('radar-terug', 3), d('radar-verder-besparen', 2), d('radar-klaar', 99, { p: 'voor' })];
  const r = radarTrechter([d('/toeslagenradar/', 160), d('/', 500)], daden);
  assert.deepEqual([r.bekeken, r.begonnen, r.klaar, r.kans, r.verder, r.terug, r.besparen], [160, 100, 45, 40, 17, 3, 2]);
  assert.deepEqual(r.grootste, { vraag: 4, weg: 0.432 });
  assert.deepEqual([r.kanalen, r.vanaf], [[], []], 'zonder tellingen geen verzonnen kanaal');
  const k = radarTrechter([], [d('funnel-naar-radar', 6, { pagina: '/toeslagen-aow/' }), d('funnel-naar-radar', 14, { pagina: '/toeslagen-aanvragen/' }), d('funnel-naar-radar', 3), d('radar-hercheck', 2)],
    [{ naam: 'google', pagina: '/radar-klaar/', n: 5 }, { naam: 'bing', pagina: '/radar-klaar/', n: 2 }, { naam: 'google', pagina: '/radar-kans/', n: 4 }, { naam: 'google', pagina: '/rekenhulp/', n: 50 }]);
  assert.deepEqual(k.kanalen, [{ naam: 'Zoekmachines', klaar: 7, kans: 4 }]);
  assert.deepEqual([k.vanaf, k.hercheck], [[{ pagina: '/toeslagen-aanvragen/', n: 14 }, { pagina: '/toeslagen-aow/', n: 6 }], 2]);
  assert.equal(radarTrechter([], [d('start-radar', 12), d('radar-stap-1', 3)]).grootste, null, 'twaalf mensen zegt nog niets');
  const b = { dagen: 60, vergelijken: true, bereik: { vertoningen: null, bezoek: { nu: 600, voor: 300 } }, vindbaar: { klikken: null, index: null, ai: { nu: 0, voor: 0 } }, commercieel: { partner: { nu: 0, voor: 0 }, conversies: 0, commissie: { nu: 0 } }, groepen: [], groeit: [], daalt: [], vragen: [], radar: r };
  assert.match(groei(b, []), /ToeslagenRadar: 100 begonnen, 45 klaar, 40 zagen een nieuwe kans, 17 gingen door .*vraag 4 \(43%\)/);
});

test('een nieuwe sleutel telt meteen mee; een werkende bron wacht op zijn dag', () => {
  assert.deepEqual(nieuweBronnen({}, { BING_API_KEY: 'x' }), ['bing']);
  assert.deepEqual(nieuweBronnen({ bing: { klikken: 1 } }, { BING_API_KEY: 'x' }), []);
  assert.deepEqual(nieuweBronnen({ bing: { fout: true } }, { BING_API_KEY: 'x' }), ['bing']);
  assert.deepEqual(nieuweBronnen({}, { BING_API_KEY: ' ' }), []);
});

test('controle van de sleutels: alleen werkt of werkt niet, nooit een cijfer of de sleutel', async () => {
  const r = await controleer({ google: async () => null, bing: async () => ({ dagen: [{ klikken: 4321 }], vragen: [] }) }, {});
  assert.deepEqual(r, ['– Google Search Console: nog geen sleutel', '✓ Bing Webmaster Tools: de sleutel werkt']);
  const f = await controleer({ google: async () => { throw new Error('fout bij https://x.y/?apikey=GEHEIM'); }, bing: async () => ({ dagen: [], vragen: [] }) }, {});
  assert.ok(!f.join().includes('GEHEIM') && /nog geen zoekcijfers/.test(f[1]));
});

test('verkeerd geplakte Google-sleutel: redden wat kan, anders zeggen wat er mis is zonder iets te tonen', () => {
  const mail = 'lezer@project.iam.gserviceaccount.com', pem = '-----BEGIN PRIVATE KEY-----\\nQUJD\\n-----END PRIVATE KEY-----\\n';
  const heel = `{ "client_email": "${mail}", "private_key": "${pem}" }`;
  assert.equal(leesSleutel(heel).client_email, mail);
  assert.equal(leesSleutel(heel.slice(1, -1)).private_key, '-----BEGIN PRIVATE KEY-----\nQUJD\n-----END PRIVATE KEY-----\n', 'zonder accolades geplakt');
  assert.equal(sleutelFout(heel), '');
  for (const vorm of [heel, JSON.stringify(JSON.parse(heel)), heel.replace('{ ', '{\n  ')]) assert.equal(leesSleutel(Buffer.from(vorm.padEnd(300)).toString('base64')).client_email, mail, 'als één regel');
  assert.match(sleutelFout('"private_key_id": "6d87",'), /nummer van de sleutel/);
  assert.equal(sleutelFout(''), '');
  for (const [fout, zoek] of [[mail, /e-mailadres in plaats/], [pem, /e-mailadres van het serviceaccount ontbreekt/], [pem.slice(0, 32), /halverwege/], ['a'.repeat(40), /key ID/], ['AIzaGEHEIM', /API-sleutel/], ['toeslagbuddy-1.json', /bestandsnaam/], ['{ "type": "service_account"', /zonder de sleutel/], ['{"installed": {}}', /OAuth/], ['GEHEIM', /kort stukje tekst/], ['https://x.nl/GEHEIM', /een link/], ['plak-in-github.txt', /bestandsnaam/], ['GEHEIM'.repeat(20), /midden van de sleutel/], ['GEHEIM, '.repeat(20), /lange tekst/]]) {
    assert.match(sleutelFout(fout), zoek);
    assert.ok(!sleutelFout(fout).includes('GEHEIM') && !sleutelFout(fout).includes(mail));
  }
});

test('controle: zegt of de site is aangemeld en gelezen, zonder cijfers', async () => {
  const r = await controleer({
    google: async () => ({ bron: 'google', dagen: [], vragen: [], sitemaps: [{ pad: 'https://www.toeslagbuddy.nl/sitemap.xml', gelezen: '2026-12-26', fouten: 0 }], index: [{ pagina: '/', ok: false, status: 'Gecrawld, momenteel niet geïndexeerd' }] }),
    bing: async () => ({ bron: 'bing', dagen: [], vragen: [], sitemaps: [{ pad: 'https://www.toeslagbuddy.nl/sitemap.xml', gelezen: null }] }),
  }, {});
  assert.match(r[0], /sitemap gelezen op 2026-12-26; startpagina nog niet in Google \(Gecrawld/);
  assert.match(r[1], /sitemap aangemeld, nog niet gelezen$/);
  assert.match((await controleer({ google: async () => null, bing: async () => ({ bron: 'bing', dagen: [], vragen: [], sitemaps: [] }) }, {}))[1], /sitemap niet aangemeld/);
});
