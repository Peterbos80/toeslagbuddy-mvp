// Meetplan (docs/TOESLAGBUDDY_MEETPLAN.md): alles uit het plan wordt gemeten, en de naam van een
// meting komt altijd uit een vaste lijst. Nooit iets wat een bezoeker heeft getypt of geplakt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { officieelNaar } from '../public/js/teller.js';

const code = Object.fromEntries(readdirSync('public/js').filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(`public/js/${f}`, 'utf8')]));

// Alles wat in een naam mag worden ingevuld: ids uit eigen lijsten, of een keuze uit vaste woorden
const VAST = [/^(stap|id|d|naam|plek|code|soort|v|doel\(\)|d\.id|props\.calc|c\.toLowerCase\(\))$/, /^sectie\(\) \|\| 'site'$/, /^r\.recht \? 'kans' : r\.reden$/,
  /^location\.pathname\.replace\(/, /^(laatste|brief)\.(soort|afzender)\?\.id \|\| 'onbekend'$/, /^(knop|blok|a|form)\.dataset\.(keuze|formulier|vergelijker|interesse|agenda)( \|\| '[a-z]+')?$/,
  /^[^?]+\? ('[a-z]+'|[^?]+\? '[a-z]+')( : ('[a-z]+'|[^?]+\? '[a-z]+'))+$/];

test('meten: de naam van een meting bevat nooit iets wat een bezoeker invult', () => {
  let n = 0; const fout = [];
  for (const [f, s] of Object.entries(code)) {
    for (const [, sjabloon] of s.matchAll(/(?:count\??\.?\(\{ path: |(?<![\w.])(?:tel|een|meet)\()`((?:[^`\\]|\\.)*)`/g)) {
      for (const [, wat] of sjabloon.matchAll(/\$\{((?:[^{}]|\{[^}]*\})*)\}/g)) { n++; if (!VAST.some((re) => re.test(wat.trim()))) fout.push(`${f}: ${wat}`); }
    }
    for (const [regel] of s.matchAll(/(?<![\w.])(?:tel|een|meet)\([^`'")]*\.value[^)]*\)/g)) fout.push(`${f}: ${regel}`);
  }
  assert.deepEqual(fout, []);
  assert.ok(n >= 20, `${n} namen met een variabel deel nagekeken`);
});

test('meten: elk onderdeel van het meetplan heeft een meting', () => {
  const alles = Object.values(code).join('\n');
  for (const [wat, naam] of Object.entries({
    'Radar begonnen': "een('start-radar')", 'Radar klaar': "een('radar-klaar')", 'naar de officiële aanvraag': 'naar-${o[0]}',
    'BriefBuddy begonnen': "tel('briefbuddy-stap-begonnen')", 'brief uitgelegd': 'tel(`briefbuddy-${laatste.afzender', 'brief gemaakt': "tel('brief-gemaakt'",
    'Mijn Buddy gebruikt': "meet('begonnen')", 'terug in Mijn Buddy': "meet('terug')", 'terug in de Radar': "een('radar-terug')",
    'vergelijker geopend': 'vergelijker-${', 'partnerlink': 'partner-${', 'aanvraag van een organisatie': 'formulier-${form.dataset.formulier',
    'hulpverlener controleert een lijst': "'hulpverleners-lijst')", 'hulpverlener controleert één cliënt': "tel('hulpverleners-een')", 'actielijst gedownload': "tel('hulpverleners-actielijst')", 'hulpverlener bewaart een controle': "tel('hulpverleners-bewaard')", 'hulpverlener doet een tweede ronde': "tel('hulpverleners-ronde')",
  })) assert.ok(alles.includes(naam), `${wat}: ${naam}`);
});

test('meten: een klik naar de officiële instantie telt alleen de naam van die instantie', () => {
  assert.equal(officieelNaar('https://www.toeslagen.nl/aanvragen?bsn=123456782'), 'naar-toeslagen');
  assert.equal(officieelNaar('https://mijn.belastingdienst.nl/x#geheim'), 'naar-belastingdienst');
  for (const href of ['https://nepbelastingdienst.nl/', 'https://www.toeslagbuddy.nl/', 'tel:113', '', undefined]) assert.equal(officieelNaar(href), null, String(href));
});
