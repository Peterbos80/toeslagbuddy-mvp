// Staat alles in de verwerkersovereenkomst wat artikel 28 AVG eist, en ligt de tekst vast?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DELEN, VERSIE, afdruk, getekend, tekst } from '../src/calc/overeenkomst.js';

// Wijzig je de tekst? Verhoog dan VERSIE en zet hier de nieuwe afdruk bij. De eigenaar tekent daarna opnieuw in /beheer/.
const VAST = { '2027-02': '765268ce9ac6169444c2338df9d845f681bdb327b42d97157e899df7a9f6dee6' };

test('artikel 28 lid 2, 3 en 9: elk verplicht punt staat erin', () => {
  const t = tekst();
  for (const [punt, re] of Object.entries({
    'onderwerp en duur': /Waar gaat het over[\s\S]*tot alle gegevens van het kantoor zijn gewist/, 'aard, doel, soort gegevens en betrokkenen': /Bijlage 1[\s\S]*Van wie:[\s\S]*Welke gegevens:[\s\S]*Waarvoor:/,
    'a: alleen op schriftelijke instructie, ook buiten de EER': /schriftelijk opdraagt[\s\S]*buiten de Europese Economische Ruimte/, 'a: wettelijke plicht eerst melden': /Verplicht de wet ToeslagBuddy tot iets anders/,
    'b: geheimhouding': /moet ze geheimhouden/, 'c: beveiliging': /artikel 32 van de AVG/, 'd: subverwerkers, toestemming en bezwaar': /algemene toestemming[\s\S]*bezwaar maken[\s\S]*dezelfde bescherming[\s\S]*aansprakelijk tegenover het kantoor/,
    'e: rechten van betrokkenen': /inzien, laten verbeteren, laten wissen/, 'f: hulp bij artikel 32 tot en met 36': /DPIA[\s\S]*Autoriteit Persoonsgegevens/, 'artikel 33: datalek': /zonder onredelijke vertraging/,
    'g: wissen of teruggeven': /downloaden[\s\S]*wist het kantoor alles/, 'h: informatie en controle': /artikel 28 van de AVG wordt nageleefd[\s\S]*onafhankelijke deskundige/, 'onrechtmatige instructie melden': /in strijd is met de AVG[\s\S]*meteen/, 'elektronisch': /Tekenen gaat online/,
  })) assert.match(t, re, punt);
  assert.doesNotMatch(t, /\[|\]|undefined|KvK/); assert.ok(t.length > 5000 && t.length < 20000, String(t.length));
  for (const naam of ['Supabase', 'Brevo', 'GitHub']) assert.match(DELEN.at(-1)[1].join(' '), new RegExp(naam));
});

test('de tekst ligt vast per versie', async () => {
  const a = await afdruk(); assert.equal(a, createHash('sha256').update(tekst(), 'utf8').digest('hex'));
  assert.equal(a, VAST[VERSIE], 'tekst gewijzigd: verhoog VERSIE, en laat de eigenaar opnieuw tekenen');
});

test('het getekende document noemt beide partijen, tijd en controlecode', async () => {
  const d = getekend({ tekst: tekst(), afdruk: await afdruk(), kantoor: 'Bewind Voorbeeld', naam: 'S. Voorbeeld', functie: 'eigenaar', getekend: '2027-01-05T09:00:00Z', eigenaar: 'Peter Bos', eigenaar_op: '2027-01-01T09:00:00Z' });
  assert.match(d, /Namens het kantoor: Bewind Voorbeeld\nDoor: S\. Voorbeeld, eigenaar\nOp: 5 januari 2027/); assert.match(d, /SHA-256\): [0-9a-f]{64}/);
});
