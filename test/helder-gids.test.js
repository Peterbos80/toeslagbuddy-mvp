// Helder als gids: elk doel vraagt precies wat nodig is, leest getypte antwoorden
// en komt altijd bij een bruikbaar resultaat uit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DOELEN, SLOTS, nodig, volgende, lijst, leesAntwoord, herkenDoel, resultaat, tussenstand, toon, uitZin, hergebruik } from '../src/calc/helder-gids.js';
import { allesCheck } from '../src/calc/toeslagen.js';
import { soortenVan, leesBrief, uitlegVoor } from '../src/calc/brieflezer.js';

const NU = new Date('2027-01-10T12:00:00');

// Loop alle paden van een doel af (alle knoppen; voor vrije velden een paar waarden)
const VOORBEELD = {
  bedrag: (id) => (SLOTS[id].perJaar ? ['2000 per maand', '31.500 per jaar'] : ['750', 'weet ik niet']),
  leeftijden: () => ['geen', '3 en 14'],
  datum: () => ['1 januari 2027', 'weet ik niet'],
  plaats: () => ['3511 AB'],
};
function alle(doel, a = {}, uit = []) {
  const id = volgende(doel, a);
  if (!id) { uit.push(a); return uit; }
  const s = SLOTS[id];
  const opties = s.soort === 'keuze' ? s.keuzes(a).map((k) => k[1]) : VOORBEELD[s.soort](id);
  for (const o of opties) {
    const r = leesAntwoord(id, o, a, NU);
    assert.ok(r && 'waarde' in r, `${doel}: "${o}" is een antwoord op ${id} (${JSON.stringify(r)})`);
    assert.ok(Object.keys(a).length < 12, 'gesprek eindigt');
    alle(doel, { ...a, [id]: r.waarde }, uit);
  }
  return uit;
}
const linksVan = (r) => [...(r.links || []), ...(r.brief?.soort?.links || []), ...(r.brief?.acties || []), ...(r.rijen || []).map((x) => [x.url, x.naam])].map((l) => l[0]);

test('elk pad van elk doel eindigt met een resultaat waar je iets mee kunt', () => {
  const urls = new Set();
  let paden = 0;
  for (const d of DOELEN) {
    for (const a of alle(d.id)) {
      paden++;
      const r = resultaat(d.id, a, NU);
      assert.ok(r, d.id);
      assert.doesNotMatch(JSON.stringify(r), /undefined|NaN|\[object/, `${d.id} ${JSON.stringify(a)}`);
      if (r.soort === 'stappen') assert.ok(r.kop && r.stappen.length >= 1 && r.links.length >= 1, JSON.stringify(a));
      if (r.soort === 'brief') assert.ok((r.brief.soort?.doen || r.brief.algemeen).length >= 1);
      for (const u of linksVan(r)) urls.add(u);
      for (const id of nodig(d.id, a)) assert.ok(toon(id, a).length > 0, id);
    }
  }
  assert.ok(paden > 500, `${paden} gesprekken doorlopen`);
  for (const u of [...urls].filter((x) => x.startsWith('/'))) assert.ok(existsSync(`dist${u.replace(/[?#].*/, '')}index.html`), `${u} bestaat`);
});

test('recht: rekent precies als de rekenhulpen en vraagt niets te veel', () => {
  let a = {};
  const gevraagd = [];
  const antwoord = { wonen: 'zonder partner', kinderen: 'nee', inkomen: '2.200 per maand', woning: 'ja ik huur', huur: '€ 800', leeftijd: '35', vermogen: '5000' };
  for (let id = volgende('recht', a); id; id = volgende('recht', a)) {
    gevraagd.push(id);
    a = { ...a, [id]: leesAntwoord(id, antwoord[id], a, NU).waarde };
  }
  assert.deepEqual(gevraagd, ['wonen', 'kinderen', 'inkomen', 'woning', 'huur', 'leeftijd', 'vermogen']);
  const r = resultaat('recht', a);
  const c = allesCheck({ partner: false, inkomen: 26400, vermogen: 0, leeftijd: 40, huurt: true, kaleHuur: 800, kinderen: [], jaar: r.jaar });
  assert.equal(r.rijen.find((x) => x.id === 'huurtoeslag').perMaand, c.huurtoeslag.perMaand);
  assert.equal(r.rijen.find((x) => x.id === 'zorgtoeslag').perMaand, c.zorgtoeslag.perMaand);
  assert.equal(r.totaal, c.zorgtoeslag.perMaand + c.huurtoeslag.perMaand);
  // Koopwoning: geen huur en geen leeftijd vragen
  assert.deepEqual(nodig('recht', { woning: 'koop' }), ['wonen', 'kinderen', 'inkomen', 'woning', 'vermogen']);
  assert.equal(tussenstand('recht', { wonen: 'alleen', inkomen: { bedrag: 2200, per: 'maand' } }), c.zorgtoeslag.perMaand);
  // Te veel vermogen: niets
  assert.equal(resultaat('recht', { ...a, vermogen: 'hoog' }).totaal, 0);
  assert.equal(resultaat('recht', { ...a, vermogen: 'midden' }).totaal, c.zorgtoeslag.perMaand);
});

test('lijst: laat zien wat klaar is en wat nu gevraagd wordt', () => {
  const l = lijst('recht', { wonen: 'alleen', kinderen: [] });
  assert.deepEqual(l.map((x) => [x.id, x.klaar, x.nu]).slice(0, 4), [['wonen', true, false], ['kinderen', true, false], ['inkomen', false, true], ['woning', false, false]]);
  assert.equal(l[1].waarde, 'Geen kinderen');
});

test('getypte antwoorden', () => {
  const w = (id, t, a) => leesAntwoord(id, t, a, NU);
  assert.deepEqual(w('inkomen', '32.000'), { waarde: { bedrag: 32000, per: 'jaar' } });
  assert.deepEqual(w('inkomen', 'ongeveer 1950 bruto'), { waarde: { bedrag: 1950, per: 'maand' } });
  assert.deepEqual(w('inkomenPartner', 'niets'), { waarde: { bedrag: 0, per: 'maand' } });
  assert.deepEqual(w('kinderen', 'eentje van 4 en een van 9'), { waarde: [4, 9] });
  assert.ok(w('kinderen', 'ja').hulp);
  assert.ok(w('inkomen', 'weet ik niet').hulp);
  assert.deepEqual(w('huur', 'geen idee'), { waarde: null });
  assert.ok(w('huur', '12').fout);
  assert.equal(w('vermogen', '45.000', { wonen: 'alleen', woning: 'huur' }).waarde, 'midden');
  assert.equal(w('afzender', 'van het CJIB').waarde, 'cjib');
  assert.equal(w('datum', '3 februari 2027').waarde, '2027-02-03');
  assert.equal(w('datum', '31-02-2027'), null);
  assert.equal(w('fase', 'ik kreeg een aanmaning').waarde, 'aanmaning');
});

test('gewone zinnen starten het juiste gesprek, gewone vragen niet', () => {
  const d = (t) => { const r = herkenDoel(t); return r ? [r.doel, r.antwoorden.schuld || r.antwoorden.verandering || r.antwoorden.afzender || r.antwoorden.product || ''] : null; };
  assert.deepEqual(d('Ik kan mijn huur niet betalen'), ['betalen', 'huur']);
  assert.deepEqual(d('Ik kan mijn zorgverzekering niet betalen'), ['betalen', 'zorg']);
  assert.deepEqual(d('Ik kan mijn warmterekening niet meer betalen'), ['betalen', 'warmte']);
  assert.deepEqual(d('Ik heb schulden'), ['betalen', 'meer']);
  assert.deepEqual(d('Ik heb een brief van Toeslagen gekregen'), ['brief', 'toeslagen']);
  assert.deepEqual(d('Ik ga samenwonen'), ['verandert', 'samen']);
  assert.deepEqual(d('We gaan uit elkaar'), ['verandert', 'apart']);
  assert.deepEqual(d('Ik ben mijn baan kwijt'), ['verandert', 'lager']);
  assert.deepEqual(d('Ik krijg een baby'), ['verandert', 'kind']);
  assert.deepEqual(d('Mijn pensioen gaat omhoog, wat nu?'), ['verandert', 'pensioen']);
  assert.deepEqual(d('Ik ga verhuizen'), ['verandert', 'huur']);
  assert.deepEqual(d('Waar heb ik recht op?'), ['recht', '']);
  assert.deepEqual(d('Ik wil een goedkoper energiecontract'), ['lager', 'energie']);
  for (const q of ['Hoe maak ik bezwaar?', 'Moet ik mijn toeslag terugbetalen?', 'Wat is een toeslagpartner?', 'Wanneer wordt zorgtoeslag uitbetaald?', 'Kan ik een betalingsregeling krijgen?', 'Hoe hoog is het eigen risico?', 'Mijn kind gaat naar school', 'Wat is het weer morgen?']) assert.equal(d(q), null, q);
});

test('wat je al vertelde, vraagt Helder niet nog eens', () => {
  const a = uitZin('Ik ben getrouwd, we verdienen 3000 per maand en betalen 850 huur');
  assert.equal(a.wonen, 'samen');
  assert.deepEqual(a.inkomen, { bedrag: 3000, per: 'maand' });
  assert.equal(a.huur, 850);
  // Samenwonen is nog geen toeslagpartner: dan vraagt Helder het (INH-13)
  assert.equal(uitZin('Ik woon samen, we verdienen 3000 per maand').wonen, undefined);
  assert.deepEqual(nodig('recht', a).filter((id) => a[id] === undefined), ['kinderen', 'leeftijd', 'vermogen']);
  assert.deepEqual(Object.keys(hergebruik({ ...a, schuld: 'huur' })).sort(), ['huur', 'inkomen', 'wonen', 'woning']);
});

test('verandering: voor en na met dezelfde rekenmotor', () => {
  const a = { verandering: 'samen', inkomen: { bedrag: 1800, per: 'maand' }, inkomenPartner: { bedrag: 2500, per: 'maand' }, kinderen: [], woning: 'huur', huur: 700 };
  const r = resultaat('verandert', a);
  assert.ok(r.voor > r.na, 'samen met een tweede inkomen: minder toeslag');
  assert.equal(r.verschil, r.na - r.voor);
  const k = resultaat('verandert', { verandering: 'kind', wonen: 'alleen', inkomen: { bedrag: 1800, per: 'maand' }, kinderen: [], woning: 'koop' });
  assert.ok(k.verschil > 0 && k.rijen.some((x) => x.id === 'kinderbijslag' && x.voor === 0 && x.na > 0));
});

test('brief: zelf kiezen geeft dezelfde uitleg als plakken', () => {
  const tekst = 'Dienst Toeslagen\nDatum: 5 januari 2027\nDefinitieve berekening zorgtoeslag 2025\nGeachte heer, mevrouw, u heeft te veel toeslag gekregen.';
  const geplakt = leesBrief(tekst, NU);
  const gekozen = uitlegVoor('toeslagen', 'toeslagen-definitief', '2027-01-05', NU);
  assert.equal(geplakt.soort.id, gekozen.soort.id);
  assert.deepEqual(geplakt.termijnen, gekozen.termijnen);
  assert.deepEqual(geplakt.acties, gekozen.acties);
  assert.ok(soortenVan('cjib').length >= 2);
});
