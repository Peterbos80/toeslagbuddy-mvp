// Commerciële sturing: scenario's, meten boven aannemen, kanalen, betaalladder, prijspagina's,
// de WordPress-plugin en de zip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { scenario, waarden, metingen, verwachtWerkelijk } from '../agents/taken/economie.js';
import { JAARDOEL, MAANDDOEL } from '../agents/kern.js';
import { waardeer, oordeel } from '../agents/taken/kanalen.js';
import { trede, prijspagina } from '../agents/taken/markt.js';
import { bronVan } from '../public/js/teller.js';
import { metHerkomst } from '../public/js/widget-teller.js';
import { maakZip } from '../scripts/zip.js';
import { BUDGET } from '../src/site/organisaties.js';
import { antwoord, budgetVan, evaluaties } from '../agents/taken/verkoop.js';
import { GRATIS_TEKST, PLANNEN, PLANVRAAG, PRIJS } from '../agents/prijzen.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const cfg = lees('data/agents/economie.json');

test('scenario\'s: voorzichtig vraagt meer dan ambitieus, en inhouding en afkeuring tellen mee', () => {
  const [laag, midden, hoog] = waarden(cfg).map(({ w }) => scenario(w, { doel: cfg.doel, vast: cfg.kosten.vast_per_jaar.waarde ?? cfg.kosten.vast_per_jaar }));
  assert.ok(laag.per1000 < midden.per1000 && midden.per1000 < hoog.per1000);
  assert.ok(laag.alleenBezoek > midden.alleenBezoek && midden.alleenBezoek > hoog.alleenBezoek);
  // 1000 × 3% ziet een partnerkaart die 2%... : realistisch met de hand nagerekend
  assert.equal(midden.per1000, 15);
  const prijs = cfg.organisaties.prijs.waarden[1];
  assert.deepEqual(cfg.organisaties.prijs.waarden, [PRIJS.klein * 12, (0.2 * PRIJS.klein + 0.8 * PRIJS.kantoor) * 12, PRIJS.kantoor * 12], 'de prognose rekent met de echte prijs');
  assert.ok(midden.alleenOrganisaties * prijs >= cfg.doel && (midden.alleenOrganisaties - 1) * prijs < cfg.doel);
  assert.ok(midden.mix.organisaties * prijs + (midden.mix.bezoek * 12 * midden.per1000) / 1000 >= cfg.doel - 100);
  assert.equal(midden.alleenBezoek, 200000, '€ 3.000 per maand bij € 15 per 1.000 bezoeken');
});

test('verwacht en werkelijk: één doel, een oplopend pad en niet gemeten is geen nul', () => {
  assert.deepEqual([cfg.doel, cfg.prognose.per_maand], [JAARDOEL, MAANDDOEL]);
  const pad = Object.entries(cfg.prognose.pad);
  assert.equal(pad.at(-1)[1], MAANDDOEL);
  assert.ok(pad.every(([m, v], i) => /^20\d\d-(0[1-9]|1[0-2])$/.test(m) && (!i || (m > pad[i - 1][0] && v > pad[i - 1][1]))));
  const r = verwachtWerkelijk(cfg.prognose, [
    { maand: '2026-12', bezoek: 300, goed: 0, wacht: 0, bronnen: 0 }, { maand: '2027-01', bezoek: 900, goed: 12.5, wacht: 27.5, bronnen: 31 },
    { maand: '2027-02', bezoek: 800, goed: 5, wacht: 0, bronnen: 28 }, { maand: '2027-03', bezoek: 500, goed: 25, wacht: 0, bronnen: 15 },
  ], { per1000: 15, nu: new Date('2027-03-15T12:00:00Z') });
  const van = (m) => r.find((x) => x.maand === m);
  assert.deepEqual([van('2026-12').stand, van('2026-12').omzet, van('2026-12').verwacht], ['aanloop', null, null]);
  assert.deepEqual([van('2027-01').stand, van('2027-01').verschil, van('2027-01').wacht, van('2027-01').bezoekVerwacht], ['op-koers', 2.5, 27.5, 667]);
  assert.deepEqual([van('2027-02').stand, van('2027-02').verschil], ['achter', -15]);
  // Halverwege maart telt de helft van € 40: € 25 is dan op koers
  assert.deepEqual([van('2027-03').stand, van('2027-03').loopt, van('2027-03').verschil], ['op-koers', true, 5.65]);
  assert.deepEqual([van('2027-12').stand, van('2027-12').omzet, van('2027-12').bezoekVerwacht], ['komt', null, 200000]);
  // Na het pad blijft het maanddoel staan; een maand zonder ingelezen netwerk is niet gemeten
  const later = verwachtWerkelijk(cfg.prognose, [], { per1000: 15, nu: new Date('2028-02-10T12:00:00Z') }).at(-1);
  assert.deepEqual([later.maand, later.verwacht, later.stand, later.omzet], ['2028-02', 3000, 'niet-gemeten', null]);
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
  assert.deepEqual(PLANNEN.map((b) => budgetVan(`Organisatie: X\n${PLANVRAAG}: ${b}`)), ['gratis', 'tot-15', '15-35', 'weet-niet']);
  assert.equal(budgetVan(`${PLANVRAAG}: bel Jan op 06-12345678`), null);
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

test('evaluatie van hulpverleners: alleen vaste antwoorden tellen, en het formulier op de site heeft precies die antwoorden', async () => {
  const { pilotPagina } = await import('../src/site/hulpverleners.js');
  const html = pilotPagina.body();
  const teksten = ['Bij niemand', 'Bij 1', 'Bij 2 tot 5', 'Bij meer dan 5'].map((x) => `Organisatie: Kantoor\nBij hoeveel cliënten vond je iets dat je nog niet wist?: ${x}\nKlopten de meldingen met Mijn toeslagen?: Ja, bijna allemaal\nGebruik je het volgend kwartaal weer?: Ja\nWat mag een versie voor je hele organisatie per maand kosten? Die is er nog niet: Tot € 15`);
  const e = evaluaties([...teksten, 'Bij hoeveel cliënten vond je iets dat je nog niet wist?: mevrouw Jansen, 06-12345678']);
  assert.deepEqual(e, { aantal: 5, budget: { 'tot-15': 4 }, gevonden: { niemand: 1, 1: 1, '2-5': 1, '5-plus': 1 }, klopte: { ja: 4 }, opnieuw: { ja: 4 } });
  for (const t of ['Bij hoeveel cliënten vond je iets dat je nog niet wist?', 'Klopten de meldingen met Mijn toeslagen?', 'Gebruik je het volgend kwartaal weer?', 'Bij meer dan 5', 'Niet vergeleken', 'Misschien', PLANVRAAG, ...PLANNEN]) assert.ok(html.includes(t), t);
});

test('prijsvechter: overal dezelfde prijs, zonder grootspraak of namen van anderen', async () => {
  const { hulpverlenersPagina, pilotPagina } = await import('../src/site/hulpverleners.js');
  const plat = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const pagina = plat(hulpverlenersPagina.body() + JSON.stringify(hulpverlenersPagina.faq)), pilot = plat(pilotPagina.body()), mail = antwoord({ organisatie: 'Kantoor X' });
  for (const t of [pagina, pilot, mail]) {
    assert.ok(t.includes(`€ ${PRIJS.klein}`), 'laagste prijs'); assert.ok(t.toLowerCase().includes(GRATIS_TEKST));
    assert.doesNotMatch(t, /goedkoopste|WARDN|Aigor|OnView|nergens goedkoper|laagste prijs van/i);
  }
  for (const t of [pagina, mail]) { assert.ok(t.includes(`€ ${PRIJS.kantoor}`)); assert.match(t, /stopt het(?: dan)? vanzelf|dan stopt het vanzelf|daarna stopt het vanzelf/); }
  assert.match(pagina, /niet per collega en niet per dossier/);
  assert.match(pagina, /verwerkersovereenkomst/, 'eerst tekenen, dan pas cliënten');
});
