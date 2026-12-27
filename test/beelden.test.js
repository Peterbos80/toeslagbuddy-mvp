// Beeld als groeimotor (docs/beeldstrategie.md): elk beeld heeft een doel, klopt en is eerlijk gelabeld.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { BEELDEN, MATEN, beeldBlok, beeldHtml, beeldSchema, beeldVoorPagina, bestandVan } from '../src/site/beelden.js';
import { FOTOS, fotoKop, fotoOg, fotoRij, fotoSchema } from '../src/site/fotos.js';
import { uitsnede, VORMEN, VORMEN_BREED } from '../scripts/foto-ophalen.js';
import { verouderd } from '../scripts/beelden.js';
import { beeldScore, zwakBeeld } from '../agents/taken/vindbaar.js';

const lees = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const er = (p) => existsSync(new URL(`../${p}`, import.meta.url));
const OPDRACHTEN = JSON.parse(lees('data/foto-opdrachten.json')).opdrachten;
const pagina = (s) => lees(`dist${s}index.html`);

test('elk plaatje met bedragen bestaat in alle vormen, is licht genoeg en heeft een knop naar een pagina die er is', () => {
  for (const b of BEELDEN) {
    for (const f of Object.keys(MATEN)) for (const e of ['webp', 'jpg']) {
      const p = `public${bestandVan(b, f, e)}`;
      assert.ok(er(p), p);
      assert.ok(statSync(new URL(`../${p}`, import.meta.url)).size < (e === 'webp' ? 110_000 : 260_000), `${p} is te zwaar`);
    }
    assert.ok(er(`dist${b.knop[1].split('#')[0]}index.html`), b.knop[1]);
    assert.ok(b.alt.length > 40 && b.alt.length < 420, `${b.id}: alt ${b.alt.length}`);
    assert.doesNotMatch(bestandVan(b), /20\d\d/, 'geen jaar in de naam: een overgenomen plaatje moet blijven werken');
    assert.doesNotMatch(beeldHtml(b, 'breed'), /undefined|NaN/);
  }
});

test('een veranderd bedrag maakt een plaatje verouderd', () => {
  const stand = JSON.parse(lees('data/beelden.json'));
  assert.deepEqual(verouderd({ ...stand, 'per-gezin': 'oud' }).map((b) => b.id).includes('per-gezin'), true);
});

test('pagina met plaatje: afbeelding in de tekst, deelafbeelding, gegevens voor Google en in de sitemap', () => {
  const kaart = lees('dist/sitemap.xml');
  for (const s of ['/toeslagen-per-inkomen/', '/uitbetaaldatum-toeslagen/']) {
    const h = pagina(s), b = beeldVoorPagina(s);
    assert.match(h, new RegExp(`<img src="${bestandVan(b)}"`), s);
    assert.match(h, new RegExp(`property="og:image" content="[^"]*${bestandVan(b, 'breed', 'jpg')}"`), s);
    assert.match(h, /"primaryImageOfPage"/, s);
    assert.match(h, /name="robots" content="max-image-preview:large"/, s);
    assert.ok(kaart.includes(`<image:loc>https://www.toeslagbuddy.nl${bestandVan(b)}</image:loc>`), s);
  }
  assert.match(pagina('/beheer/'), /name="robots" content="noindex"/);
  assert.match(beeldBlok('een-op-acht'), /&lt;a href=&quot;https:\/\/www\.toeslagbuddy\.nl\/toeslagen-mislopen\//);
  assert.equal(beeldSchema(BEELDEN[0], 'https://x.nl', '/a/').primaryImageOfPage.width, MATEN.breed[0]);
});

test('elke foto-opdracht heeft doelgroep, situatie, vraag, functie, pagina en vervolgstap', () => {
  const series = new Set(OPDRACHTEN.map((o) => o.serie));
  for (const s of ['gezin', 'eenouder', 'starters', 'huurders', 'werkenden']) assert.ok(series.has(s), s);
  const gebruikt = new Set();
  for (const o of OPDRACHTEN) {
    for (const v of ['doelgroep', 'levensfase', 'situatie', 'vraag', 'functie', 'alt', 'bestand', 'prompt']) assert.ok(o[v]?.length > 3, `${o.id}: ${v}`);
    for (const p of o.paginas) {
      assert.ok(!gebruikt.has(p), `${p} heeft twee foto's`); gebruikt.add(p);
      const h = pagina(p), [adres, anker] = o.knop[1].split('#');
      assert.ok(!adres || er(`dist${adres}index.html`), `${o.id}: ${o.knop[1]}`);
      if (!adres) assert.ok(h.includes(`id="${anker}"`), `${o.id}: #${anker} staat niet op ${p}`);
    }
    // Geen angst of schaamte als lokmiddel, geen belofte van recht
    assert.doesNotMatch(`${o.vraag} ${o.knop[0]}`, /schuld|arm\b|wanhoop|gegarandeerd|altijd recht/i, o.id);
    if (o.start) assert.ok(er(`dist${o.start[1]}index.html`), o.start[1]);
  }
});

const zichtbaar = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '');

test('foto op de site: met alt-tekst, in alle maten en licht genoeg; AI staat in de voorwaarden, niet bij de foto', () => {
  for (const f of FOTOS) {
    for (const [eind, , , soort] of VORMEN) assert.ok(er(`public/foto/${f.bestand}${eind}.${soort === 'jpeg' ? 'jpg' : 'webp'}`), f.bestand + eind);
    assert.ok(statSync(new URL(`../public/foto/${f.bestand}.webp`, import.meta.url)).size < 130_000, `${f.bestand} is te zwaar`);
    assert.ok(statSync(new URL(`../public/foto/${f.bestand}-klein.webp`, import.meta.url)).size < 45_000, `${f.bestand}-klein is te zwaar`);
    if (f.breed) for (const [eind] of VORMEN_BREED) assert.ok(er(`public/foto/${f.bestand}${eind}.webp`) && pagina('/').includes(`/foto/${f.bestand}${eind}.webp`), f.bestand + eind);
    for (const p of f.paginas) {
      const h = pagina(p);
      assert.ok(h.includes(`/foto/${f.bestand}.webp`) && h.includes(`alt="${f.alt}"`), p);
      assert.doesNotMatch(zichtbaar(h), /(foto|beeld)\S* (zijn )?gemaakt met AI/i, p);
      assert.ok(h.includes(`content="https://www.toeslagbuddy.nl${fotoOg(f)}"`) && h.includes('trainedAlgorithmicMedia'), p);
    }
    assert.match(fotoSchema(f, 'https://x.nl', '/a/').primaryImageOfPage.digitalSourceType, /trainedAlgorithmicMedia/);
  }
  assert.equal(FOTOS.filter((f) => f.breed).length, 1, 'precies één brede foto bovenaan de startpagina');
  assert.doesNotMatch(zichtbaar(pagina('/')), /gemaakt met AI/);
  assert.match(pagina('/disclaimer/'), /id="fotos">De foto’s van mensen[^<]*gemaakt met AI\. Deze mensen bestaan niet/);
  assert.equal(fotoKop('/bestaat-niet/'), '');
  assert.match(pagina('/colofon/'), /id="plaatjes"/);
});

test('bijsnijden houdt de verhouding en blijft binnen de foto', () => {
  assert.deepEqual(uitsnede(1216, 816, 960, 640), { x: 0, y: 3, w: 1216, h: 811 });
  const u = uitsnede(1216, 816, 1080, 1350, [0.9, 0.5]);
  assert.equal(Math.round((u.w / u.h) * 100), 80);
  assert.equal(u.x + u.w, 1216);
});

test('beeldscore: een percentage pas vanaf honderd keer gezien', () => {
  const r = (naam, n, p = 'nu') => ({ naam, n, p, pagina: '/' });
  const s = beeldScore([r('beeld-gezien-foto-a', 200), r('beeld-klik-foto-a', 14), r('beeld-gezien-b', 40), r('beeld-klik-b', 20), r('beeld-klik-b', 9, 'voor'), r('gelezen', 9)]);
  assert.deepEqual(s.map((x) => [x.beeld, x.gezien, x.klik, x.deelKlik]), [['b', 40, 20, null], ['foto-a', 200, 14, 0.07]]);
});

test('een zwakke foto wordt pas gemeld bij genoeg kijkers en een duidelijk betere foto', () => {
  const f = (beeld, gezien, klik) => ({ beeld, gezien, klik, deelKlik: gezien >= 100 ? klik / gezien : null });
  assert.equal(zwakBeeld([f('foto-a', 400, 40), f('foto-b', 200, 1), f('foto-c', 400, 30)]), null, 'te weinig kijkers');
  assert.equal(zwakBeeld([f('foto-a', 400, 40), f('foto-b', 400, 8), f('foto-c', 400, 30)]).beeld, 'foto-b');
});

test('berichten: elke gekoppelde foto bestaat als opdracht, en het maken van de dia’s loopt', async () => {
  const { FOTO_BIJ, fotoVoorPost } = await import('../social/foto-bij.js');
  const ids = JSON.parse(readFileSync(new URL('../data/foto-opdrachten.json', import.meta.url), 'utf8')).opdrachten.map((o) => o.id);
  for (const [bericht, foto] of Object.entries(FOTO_BIJ)) assert.ok(ids.includes(foto), `${bericht}: opdracht ${foto} bestaat niet`);
  assert.equal(fotoVoorPost({ id: 'bestaat-niet', persona: 'niemand' }), null);
  assert.equal(fotoVoorPost({ id: 'zorgtoeslag-max-2027' })?.id, 'gezin-keukentafel');
  assert.equal(fotoVoorPost({ id: 'x', persona: 'alleenstaande-ouder' })?.id, 'eenouder-telefoon');
  // De foto's worden pas gebruikt ná alle definities: eerder liep de publicatie hierop vast
  const code = readFileSync(new URL('../social/render.js', import.meta.url), 'utf8');
  assert.ok(!/^const [A-Z_]+ = /m.test(code.slice(code.indexOf('for (const post of uniek)'))), 'geen vaste lijsten onder de lus die ze gebruikt');
});
