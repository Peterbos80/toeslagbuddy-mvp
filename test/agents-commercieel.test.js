// Commerciële sturing: scenario's, meten boven aannemen, kanalen, betaalladder, prijspagina's,
// de WordPress-plugin en de zip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { scenario, waarden, metingen } from '../agents/taken/economie.js';
import { waardeer, oordeel } from '../agents/taken/kanalen.js';
import { trede, prijspagina } from '../agents/taken/markt.js';
import { bronVan } from '../public/js/teller.js';
import { metHerkomst } from '../public/js/widget-teller.js';
import { maakZip } from '../scripts/zip.js';
import { BUDGET } from '../src/site/organisaties.js';
import { budgetVan } from '../agents/taken/verkoop.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const cfg = lees('data/agents/economie.json');

test('scenario\'s: voorzichtig vraagt meer dan ambitieus, en inhouding en afkeuring tellen mee', () => {
  const [laag, midden, hoog] = waarden(cfg).map(({ w }) => scenario(w, { doel: cfg.doel, vast: cfg.kosten.vast_per_jaar.waarde ?? cfg.kosten.vast_per_jaar }));
  assert.ok(laag.per1000 < midden.per1000 && midden.per1000 < hoog.per1000);
  assert.ok(laag.alleenBezoek > midden.alleenBezoek && midden.alleenBezoek > hoog.alleenBezoek);
  // 1000 × 3% ziet een partnerkaart die 2%... : realistisch met de hand nagerekend
  assert.equal(midden.per1000, 15);
  assert.ok(midden.alleenOrganisaties * 300 >= 20000 && (midden.alleenOrganisaties - 1) * 300 < 20000);
  assert.ok(midden.mix.organisaties * 300 + (midden.mix.bezoek * 12 * midden.per1000) / 1000 >= 19900);
});

test('een aanname wordt pas vervangen als er genoeg geteld is', () => {
  assert.deepEqual(metingen({}), {});
  const m = metingen({ beoordeeld: 12, goedgekeurd: 0.5 });
  assert.equal(m.goedgekeurd.waarde, 0.5);
  assert.equal(metingen({ beoordeeld: 3, goedgekeurd: 0.5 }).goedgekeurd, undefined);
});

test('elke aanname in economie.json heeft een bron en een soort', () => {
  for (const groep of ['bezoek', 'organisaties']) for (const [naam, v] of Object.entries(cfg[groep])) assert.ok(v.bron && ['aanname', 'meting', 'bron', 'hypothese'].includes(v.soort), `${groep}.${naam}`);
});

test('kanalen: uitgesloten blijft uitgesloten, een oordeel komt niet te vroeg, elke bron hoort bij één kanaal', () => {
  assert.equal(oordeel({ stand: 'nee', dagen: 100, bezoek: 500, totaal: 500 }), 'uitgesloten');
  assert.equal(oordeel({ stand: 'aan', dagen: 20, bezoek: 0, totaal: 5000 }), 'te vroeg');
  assert.equal(oordeel({ stand: 'aan', dagen: 60, bezoek: 0, totaal: 100 }), 'te vroeg');
  assert.equal(oordeel({ stand: 'aan', dagen: 60, bezoek: 0, totaal: 1000 }), 'levert niets op');
  assert.equal(oordeel({ stand: 'aan', dagen: 60, bezoek: 80, totaal: 1000 }), 'werkt');
  const { kanalen } = lees('data/agents/kanalen.json');
  assert.equal(new Set(kanalen.map((k) => k.id)).size, kanalen.length);
  for (const k of kanalen) { assert.ok(k.recht && k.hoe && ['aan', 'eigenaar', 'nee'].includes(k.stand), k.id); if (k.bronnen) new RegExp(k.bronnen); }
  // Wat geld kost of zonder toestemming is, staat nooit aan
  for (const id of ['advertenties', 'bulkmail']) assert.equal(kanalen.find((k) => k.id === id).stand, 'nee');
  const eerste = (b) => kanalen.find((k) => k.bronnen && new RegExp(k.bronnen).test(b))?.id;
  assert.deepEqual(['google', 'widget', 'wordpress', 'whatsapp', 'instagram', 'gemeente.nl', 'direct'].map(eerste), ['zoeken', 'rekenhulp', 'wordpress', 'doorgeven', 'social', 'andere-sites', undefined]);
  // Zelfde bezoek, maar zonder tijd van de eigenaar: hogere waarde
  const k = { stand: 'aan', bezoek: [100, 300], conversie: 3, schaal: 3, weken: 4 };
  assert.ok(waardeer({ ...k, uren: 0 }, 15).score > waardeer({ ...k, uren: 4 }, 15).score);
  assert.equal(waardeer({ ...k, uren: 0 }, 15).perMaand, 3);
});

test('betaalladder: interesse is geen betaling en één betaling is nog geen terugkerende omzet', () => {
  assert.equal(trede({}), 'verondersteld');
  assert.equal(trede({ bewijs: 2 }), 'onderbouwd');
  assert.equal(trede({ bewijs: 2, interesse: 5 }), 'interesse');
  assert.equal(trede({ interesse: 5, betaald: 1 }), 'betalingsbereid');
  assert.equal(trede({ betaald: 1, blijft: 1 }), 'omzet');
});

test('prijspagina van een concurrent: alleen op dezelfde website', () => {
  const html = '<a href="https://elders.nl/prijzen">Prijzen</a><a href="/over">Over ons</a><a class="x" href="/tarieven/">Wat kost het?</a>';
  assert.equal(prijspagina(html, 'https://voorbeeld.nl/'), 'https://voorbeeld.nl/tarieven/');
  assert.equal(prijspagina('<a href="/over">Over</a><a href="javascript:prijs()">prijs</a>', 'https://voorbeeld.nl/'), null);
});

test('prijsvraag: elk vast antwoord wordt herkend', () => {
  const v = 'Wat mag een versie met jullie eigen kleuren kosten? Die is er nog niet';
  assert.deepEqual(BUDGET.map((b) => budgetVan(`${v}: ${b}`)), ['gratis', 'tot-15', '15-35', '35-plus', 'weet-niet']);
});

test('herkomst uit de plugin en de rekenhulp is herkenbaar als kanaal', () => {
  assert.equal(bronVan({ verwijzer: '', zoek: '?utm_source=wordpress', host: 'www.toeslagbuddy.nl' }), 'wordpress');
  const link = 'https://www.toeslagbuddy.nl/voor-organisaties/?ref=widget';
  assert.equal(metHerkomst(link, '?via=wordpress&dagopvang=10.75'), link.replace('=widget', '=wordpress'));
  assert.equal(metHerkomst(link, '?via=iets'), link);
});

test('WordPress-plugin: versies gelijk, alles ontsnapt, zip klopt en is elke keer hetzelfde', () => {
  const map = new URL('../wordpress/toeslagbuddy-rekenhulp/', import.meta.url), f = (n) => readFileSync(new URL(n, map));
  const php = String(f('toeslagbuddy-rekenhulp.php')), readme = String(f('readme.txt'));
  assert.equal(php.match(/Version:\s+([\d.]+)/)[1], readme.match(/Stable tag: ([\d.]+)/)[1]);
  assert.match(php, /ABSPATH/); assert.match(php, /esc_url\( \$url \)/); assert.match(php, /esc_attr\( \$titel \)/);
  assert.doesNotMatch(php, /\$_(GET|POST|REQUEST|COOKIE)|eval\(|wp_remote_/);
  const bestanden = readdirSync(map).sort().map((n) => [`toeslagbuddy-rekenhulp/${n}`, f(n)]), zip = maakZip(bestanden);
  assert.deepEqual(zip, maakZip(bestanden));
  const uit = execFileSync('python3', ['-I', '-c', 'import sys,io,zipfile\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\nprint("\\n".join(z.namelist()))'], { input: zip }).toString().trim().split('\n');
  assert.deepEqual(uit, bestanden.map(([n]) => n));
});
