// Voorlezen alleen met lokale stemmen (R9)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { isEchteStem, klinktEcht, kiesLokaleStem } from '../src/calc/echte-stem.js';

const stem = (name, lang, localService) => ({ name, lang, localService });

test('kiest een lokale Nederlandse stem, nooit een netwerkstem', () => {
  const google = stem('Google Nederlands', 'nl-NL', false);
  const xander = stem('Xander', 'nl-NL', true);
  const ellen = stem('Ellen', 'nl-BE', true);
  const engels = stem('Daniel', 'en-GB', true);
  assert.equal(kiesLokaleStem([google, engels, ellen, xander], 'nl-NL'), xander);
  assert.equal(kiesLokaleStem([google, engels, ellen], 'nl-NL'), ellen); // zelfde taal, andere regio
  assert.equal(kiesLokaleStem([google, engels], 'nl-NL'), null);
  assert.equal(kiesLokaleStem([google, engels, xander], 'en-GB'), engels);
  // underscore-notatie en alleen de taalcode
  assert.equal(kiesLokaleStem([stem('X', 'nl_NL', true)], 'nl-NL')?.name, 'X');
  assert.equal(kiesLokaleStem([xander], 'nl')?.name, 'Xander');
});

test('geen of rare stemmenlijst geeft null', () => {
  assert.equal(kiesLokaleStem([], 'nl-NL'), null);
  assert.equal(kiesLokaleStem(undefined, 'nl-NL'), null);
  assert.equal(kiesLokaleStem([null, {}, stem('Zonder taal', undefined, true), stem('Onbekend', 'nl-NL', undefined)], 'nl-NL'), null);
});

test('buiten de browser: geen stem', async () => {
  const { lokaleStem } = await import('../dist/js/stem.js');
  assert.equal(lokaleStem('nl-NL'), null);
});

// Zonder stem kiezen spreekt een browser met de standaardstem, vaak Engels.
// Daarom mag geen enkel script zelf een stem zoeken: dat gaat altijd via stem.js.
test('voorlezen gaat overal via een stem in de taal van de tekst', () => {
  const map = new URL('../public/js/', import.meta.url);
  for (const f of readdirSync(map).filter((x) => x.endsWith('.js'))) {
    const code = readFileSync(new URL(f, map), 'utf8');
    if (f !== 'stem.js') assert.doesNotMatch(code, /getVoices\(/, `${f} kiest zelf een stem`);
    const spreekt = (code.match(/new SpeechSynthesisUtterance/g) || []).length;
    const metStem = (code.match(/\bu\.voice = stem;/g) || []).length;
    assert.equal(metStem, spreekt, `${f}: elke uitspraak krijgt een gekozen stem`);
  }
});

// Vaste regel (docs/ontwerp.md, regel 13): je hoort alleen een stem die echt klinkt.
test('robotstemmen op het apparaat lezen nooit voor; een verbeterde stem gaat voor', () => {
  const apple = (soort, naam = 'Xander') => ({ name: naam, voiceURI: `com.apple.voice.${soort}.nl-NL.${naam}`, lang: 'nl-NL', localService: true });
  for (const robot of [apple('compact'), apple('super-compact'), { name: 'Microsoft Frank - Dutch (Netherlands)', lang: 'nl-NL', localService: true }, { name: 'eSpeak Dutch', lang: 'nl', localService: true }]) {
    assert.equal(klinktEcht(robot), false, robot.name);
    assert.equal(kiesLokaleStem([robot], 'nl-NL'), null, robot.name);
  }
  const gewoon = { name: 'Nederlands Nederland', voiceURI: 'nl-NL-language', lang: 'nl-NL', localService: true };
  assert.equal(kiesLokaleStem([apple('compact'), gewoon, apple('enhanced')], 'nl-NL').voiceURI, 'com.apple.voice.enhanced.nl-NL.Xander');
  assert.equal(kiesLokaleStem([apple('compact'), gewoon], 'nl-NL'), gewoon);
});

test('alles wat we zelf laten horen, is ingesproken met een goedgekeurde stem', () => {
  const lees = (p) => JSON.parse(readFileSync(new URL(p, new URL('../public/', import.meta.url)), 'utf8'));
  for (const bestand of ['video/uitleg/manifest.json', 'video/uitleg/verticaal.json']) {
    for (const [id, v] of Object.entries(lees(bestand))) assert.ok(isEchteStem(v.stem), `${bestand}: ${id} heeft stem ${v.stem}`);
  }
  const opnames = lees('stem/opnames.json');
  if (Object.keys(opnames.zinnen).length) assert.ok(isEchteStem(opnames.stem), `stem van de ingesproken zinnen: ${opnames.stem}`);
  assert.equal(isEchteStem('piper'), false);
  assert.equal(isEchteStem(null), false);
});

test('bij het maken van een video is er geen terugval op een robotstem', () => {
  const maken = readFileSync(new URL('../.github/workflows/uitlegvideos.yml', import.meta.url), 'utf8');
  assert.doesNotMatch(maken, /piper|chatterbox/i);
});

test('de colofon noemt het spraakmodel dat echt in de video’s zit', () => {
  const m = JSON.parse(readFileSync(new URL('../public/video/uitleg/manifest.json', import.meta.url), 'utf8'));
  const html = readFileSync(new URL('../dist/colofon/index.html', import.meta.url), 'utf8');
  const naam = { voxcpm2: 'VoxCPM2', parkiet: 'Parkiet' };
  for (const [k, titel] of Object.entries(naam)) {
    const gebruikt = Object.values(m).some((v) => String(v.stem || '').startsWith(`${k}-`));
    assert.equal(html.includes(`>${titel}</a>`), gebruikt, titel);
  }
});

test('BriefBuddy voorlezen: elke soort brief heeft vaste zinnen, zonder gegevens uit de brief', async () => {
  const { SOORTEN, soortenVan, voorleesZinnen, leesBrief } = await import('../src/calc/brieflezer.js');
  const { briefZinnen } = await import('../scripts/video/zinnen.js');
  const klaar = new Set(Object.values(briefZinnen()));
  for (const s of [...SOORTEN, ...soortenVan('toeslagen')]) for (const z of voorleesZinnen(s)) {
    assert.ok(klaar.has(z), z);
    assert.ok(z.length < 300, `${z.length} tekens is te lang om goed in te spreken: ${z}`);
  }
  const r = leesBrief('CJIB\nEerste aanmaning\nVerhoging van 50%. Te betalen: € 165,00. CJIB-nummer 1234 5678 9012 3456');
  assert.doesNotMatch(voorleesZinnen(r.soort).join(' '), /165|1234/);
});

test('spreektekst: haakjes worden een gewone zin, afkortingen letter voor letter', { skip: spawnSync('python3', ['--version']).status !== 0 && 'python3 ontbreekt' }, async () => {
  const { videoZinnen, siteZinnen } = await import('../scripts/video/zinnen.js');
  const alle = { ...videoZinnen(), ...siteZinnen() };
  const r = spawnSync('python3', ['-c', "import json,sys\nsys.path.insert(0,'scripts/video')\nfrom stem_vox import spreektekst\njson.dump({k:spreektekst(v) for k,v in json.load(sys.stdin).items()}, sys.stdout)"], { cwd: new URL('..', import.meta.url), input: JSON.stringify(alle), encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
  assert.equal(r.status, 0, r.stderr);
  for (const [naam, tekst] of Object.entries(JSON.parse(r.stdout))) assert.doesNotMatch(tekst, /[()%€\d]|\.\.|\bCAK\b|\bCJIB\b/, `${naam}: ${tekst}`);
});
