// Voorlezen alleen met lokale stemmen (R9)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { kiesLokaleStem, lokaleStem } from '../public/js/stem.js';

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

test('buiten de browser: geen stem', () => {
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
