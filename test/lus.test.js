// De zelfverbeterende lus: grenzen, eigen doelen, eerlijk vergelijken, leren, tempo, scorekaart en terugdraaien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buitenGrens, doelen, effect, kiesAanpak, gewichtVanMaat, uitgewerkt, stelBij, scorekaart, hoortBij } from '../agents/lus.js';
import { draaiTerug, bestandenVan } from '../agents/terugdraaien.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { aanpakken } = lees('data/agents/aanpakken.json');
const { functies } = lees('data/agents/functies.json');
const e = (maat, aanpak, uitkomst, pagina = `/p${Math.random()}/`) => ({ maat, aanpak, uitkomst, pagina });

test('grenzen: de lus raakt nooit rekenregels, privacy, veiligheid, geld, automatisering of zichzelf aan', () => {
  assert.deepEqual(buitenGrens(['src/site/stappen.js', 'src/site/ontwerp.css', 'src/i18n/nl.js', 'public/js/chat.js', 'data/agents/klaar.json', 'test/e2e/chat.e2e.js']), []);
  const verboden = ['src/calc/params.js', 'src/calc/toeslagen.js', 'src/site/juridisch.js', 'site.config.js', 'build.js', 'supabase/migrations/x.sql', '.github/workflows/agents.yml', 'agents/lus.js', 'agents/taken/product.js', 'data/agents/functies.json', 'public/js/teller.js', 'public/js/kluis-app.js', 'test/veiligheid.test.js', 'test/lus.test.js', 'package.json', 'src/site/../calc/params.js'];
  assert.deepEqual(buitenGrens(verboden), verboden);
});

test('doelen: pas vanaf vijf gemeten pagina’s uit eigen cijfers, en nooit extreem', () => {
  const p = (deel, n = 200) => ({ rekenhulp: true, partnerplek: false, bekeken: n, gestart: n, berekend: n * deel });
  assert.deepEqual(doelen([p(0.6), p(0.6)]).afmaken, { doel: 0.5, soort: 'aanname' });
  assert.deepEqual(doelen([p(0.3), p(0.4), p(0.6), p(0.7), p(0.8)]).afmaken, { doel: 0.6, soort: 'meting' });
  assert.equal(doelen([p(0.01), p(0.01), p(0.01), p(0.01), p(0.01)]).afmaken.doel, 0.25, 'niet lager dan de helft van de aanname');
  assert.equal(doelen([p(0.3, 20), p(0.4, 20), p(0.6, 20), p(0.7, 20), p(0.8, 20)]).afmaken.soort, 'aanname', 'te weinig bezoek telt niet');
});

test('effect: wat de hele site doet, telt niet als verbetering', () => {
  const voor = { k: 40, n: 400 }, na = { k: 80, n: 400 };
  assert.equal(effect(voor, na).uitkomst, 'beter');
  const rest = { voor: { k: 100, n: 1000 }, na: { k: 200, n: 1000 } };
  assert.equal(effect(voor, na, rest).uitkomst, 'geen-verschil');
  assert.equal(effect(voor, voor, rest).uitkomst, 'slechter', 'gelijk gebleven terwijl de rest verdubbelde');
  assert.equal(effect({ k: 1, n: 20 }, { k: 9, n: 20 }).uitkomst, 'te-weinig');
});

test('leren: wat werkt gaat voor, niets twee keer op dezelfde pagina, en soms iets nieuws', () => {
  assert.equal(kiesAanpak('afmaken', '/x/', aanpakken, []).id, 'minder-velden');
  const uitslagen = [e('afmaken', 'tussenstand', 'beter'), e('afmaken', 'tussenstand', 'beter'), e('afmaken', 'minder-velden', 'geen-verschil'), e('afmaken', 'minder-velden', 'slechter'), e('afmaken', 'uitleg-bij-veld', 'geen-verschil'), e('afmaken', 'mild-bij-fouten', 'geen-verschil')];
  assert.equal(kiesAanpak('afmaken', '/x/', aanpakken, uitslagen).id, 'tussenstand');
  assert.notEqual(kiesAanpak('afmaken', '/x/', aanpakken, [...uitslagen, e('afmaken', 'tussenstand', 'geen-verschil', '/x/')]).id, 'tussenstand');
  assert.equal(kiesAanpak('fouten', '/x/', aanpakken, [e('fouten', 'oorzaak', 'beter', '/x/')]), null, 'alles geprobeerd: ophouden');
  const vaak = Array.from({ length: 12 }, () => e('starten', 'formulier-hoger', 'geen-verschil'));
  assert.notEqual(kiesAanpak('starten', '/x/', aanpakken, vaak).id, 'formulier-hoger');
  assert.equal(gewichtVanMaat('starten', vaak.slice(0, 2)), 1);
  assert.ok(gewichtVanMaat('starten', vaak) < 0.7 && gewichtVanMaat('afmaken', [0, 0, 0, 0].map(() => e('afmaken', 'x', 'beter'))) > 1.4);
  const op = aanpakken.gelezen.flatMap((a) => [e('gelezen', a.id, 'geen-verschil'), e('gelezen', a.id, 'slechter')]);
  assert.deepEqual(uitgewerkt(aanpakken, op), ['gelezen']);
  assert.deepEqual(uitgewerkt(aanpakken, [...op, e('gelezen', 'korter', 'beter')]), []);
});

test('de lus stelt zichzelf bij: rustiger bij schade, sneller bij succes, stil bij een volle wachtrij', () => {
  const l = (b, s, g) => [...Array(b).fill(e('a', 'x', 'beter')), ...Array(s).fill(e('a', 'x', 'slechter')), ...Array(g).fill(e('a', 'x', 'geen-verschil'))];
  assert.equal(stelBij({}, { effecten: [], open: 0 }).perWeek, 2);
  assert.equal(stelBij({}, { effecten: l(1, 2, 1), open: 0 }).perWeek, 1);
  assert.equal(stelBij({}, { effecten: l(3, 0, 2), open: 0 }).perWeek, 3);
  assert.equal(stelBij({}, { effecten: l(3, 0, 2), open: 6 }).perWeek, 0);
  assert.equal(stelBij({ perWeek: 0 }, { effecten: [], open: 1 }).perWeek, 2);
  assert.equal(stelBij({ minBezoek: 100 }, { effecten: Array(6).fill(e('a', 'x', 'te-weinig')), open: 0 }).minBezoek, 150);
  assert.equal(stelBij({ minBezoek: 400 }, { effecten: Array(6).fill(e('a', 'x', 'te-weinig')), open: 0 }).minBezoek, 400);
});

test('scorekaart: elke functie een oordeel, zonder gegevens eerlijk te vroeg', () => {
  const f = [{ id: 'a', naam: 'A', paginas: ['/a/'], gebruik: '^x', drempel: 0.2 }, { id: 'b', naam: 'B', paginas: ['/b/*'], gebruik: '', drempel: 0 }];
  const status = (cijfers, site) => scorekaart(f, cijfers, site).map((x) => x.status);
  assert.deepEqual(status({}, { dagen: 3, bezoek: 50 }), ['te-vroeg', 'te-vroeg']);
  assert.deepEqual(status({ a: { bezoek: 400, gebruik: 20 }, b: { bezoek: 2 } }, { dagen: 80, bezoek: 5000 }), ['verbeteren', 'sluimert']);
  assert.deepEqual(status({ a: { bezoek: 400, gebruik: 120, vorig: 200 }, b: { bezoek: 200, vorig: 400 } }, { dagen: 80, bezoek: 5000 }), ['groeit', 'krimpt']);
  assert.ok(hoortBij(f[1], '/b/c/') && !hoortBij(f[0], '/a/c/'));
});

test('lijsten: elke functie wijst naar bestaande pagina’s, elke aanpak is bruikbaar', () => {
  const dist = new URL('../dist/', import.meta.url);
  for (const f of functies) {
    assert.ok(f.id && f.naam && f.belofte && f.paginas.length && f.drempel >= 0, f.id);
    assert.doesNotThrow(() => new RegExp(f.gebruik));
    if (existsSync(dist)) for (const p of f.paginas) assert.ok(existsSync(new URL(`.${p.replace('*', '')}index.html`, dist)), `${f.id}: ${p}`);
  }
  assert.equal(new Set(functies.map((f) => f.id)).size, functies.length);
  for (const l of Object.values(aanpakken)) for (const a of l) assert.ok(/^[a-z-]{3,30}$/.test(a.id) && a.doe.length > 20, a.id);
});

test('terugdraaien: alleen binnen de grenzen, met groene tests, en anders blijft alles zoals het was', () => {
  const maak = ({ bestanden = 'src/site/pages.js\ndata/agents/klaar.json', botst = false } = {}) => {
    const log = [];
    const doe = (...a) => { log.push(a.join(' ')); if (a[0] === 'show') return bestanden; if (botst && a[0] === 'revert' && a[1] === '--no-commit') throw new Error('conflict'); return ''; };
    return { log, doe };
  };
  const t = { sleutel: 'terug:x', commit: 'abcdef1234' };
  let m = maak(), vink = [];
  assert.deepEqual(draaiTerug(t, { doe: m.doe, test: () => true, vinkAf: (x) => vink.push(x) }), { ok: true });
  assert.equal(vink[0].sleutel, 'terug:x');
  assert.ok(m.log.includes('checkout HEAD -- data/agents/klaar.json') && m.log.some((x) => x.startsWith('commit -q')));
  m = maak();
  assert.equal(draaiTerug(t, { doe: m.doe, test: () => false, vinkAf: () => assert.fail() }).reden, 'tests niet groen');
  assert.ok(m.log.includes('reset --hard HEAD') && !m.log.some((x) => x.startsWith('commit')));
  m = maak({ bestanden: 'src/calc/params.js' });
  assert.match(draaiTerug(t, { doe: m.doe, test: () => assert.fail(), vinkAf: () => assert.fail() }).reden, /buiten de grenzen/);
  assert.ok(!m.log.some((x) => x.startsWith('revert')));
  m = maak({ botst: true });
  assert.equal(draaiTerug(t, { doe: m.doe, test: () => assert.fail(), vinkAf: () => assert.fail() }).reden, 'botst met later werk');
  assert.throws(() => bestandenVan('--output=/etc/x', () => ''), /geen geldige commit/);
});

test('de AI-organisatie kent elke pagina: niets op de site is van niemand', () => {
  const paginas = [...readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8').matchAll(/<loc>https:\/\/www\.toeslagbuddy\.nl([^<]*)/g)].map((m) => m[1]);
  assert.ok(paginas.length > 100);
  assert.deepEqual(paginas.filter((p) => !functies.some((f) => hoortBij(f, p))), [], 'zet deze pagina bij een functie in data/agents/functies.json');
});
