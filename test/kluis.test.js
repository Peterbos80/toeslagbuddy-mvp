import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nieuweKluis, openKluis, versleutel, ontsleutel, versleutelJson, ontsleutelJson, wachtwoordFout, bestandFout, bewaarTot, naarKopie, vanKopie, zelfdeKluis } from '../src/calc/kluis.js';

const SNEL = 1000; // minder rondes in de test; de site gebruikt 600.000

test('kluis: openen met het goede wachtwoord, niet met een ander', async () => {
  const { meta } = await nieuweKluis('lange zin voor de test', SNEL);
  assert.ok(await openKluis('lange zin voor de test', meta));
  assert.equal(await openKluis('verkeerd wachtwoord!', meta), null);
});

test('kluis: versleutelen en terug, elke keer een andere IV, knoeien valt op', async () => {
  const { sleutel } = await nieuweKluis('lange zin voor de test', SNEL);
  const bytes = new TextEncoder().encode('definitieve berekening 2025');
  const a = await versleutel(sleutel, bytes);
  const b = await versleutel(sleutel, bytes);
  assert.notDeepEqual(a.iv, b.iv);
  assert.notDeepEqual(a.data, b.data);
  assert.deepEqual(await ontsleutel(sleutel, a.iv, a.data), bytes);
  const kapot = a.data.slice(); kapot[0] ^= 1;
  await assert.rejects(ontsleutel(sleutel, a.iv, kapot));
  const j = await versleutelJson(sleutel, { titel: 'Huurcontract', categorie: 'wonen' });
  assert.deepEqual(await ontsleutelJson(sleutel, j.iv, j.data), { titel: 'Huurcontract', categorie: 'wonen' });
});

test('kluis: kopie maken en terugzetten blijft versleuteld', async () => {
  const { sleutel, meta } = await nieuweKluis('lange zin voor de test', SNEL);
  const info = await versleutelJson(sleutel, { titel: 'Jaaropgave' });
  const inhoud = await versleutel(sleutel, new Uint8Array([1, 2, 3, 250]));
  const tekst = naarKopie(meta, [{ id: 'a1', aangemaakt: '2027-01-02', info, inhoud }]);
  assert.doesNotMatch(tekst, /Jaaropgave/);
  const terug = vanKopie(tekst);
  assert.ok(zelfdeKluis(meta, terug.meta));
  const s2 = await openKluis('lange zin voor de test', terug.meta);
  assert.ok(s2);
  assert.deepEqual(await ontsleutelJson(s2, terug.docs[0].info.iv, terug.docs[0].info.data), { titel: 'Jaaropgave' });
  assert.deepEqual(await ontsleutel(s2, terug.docs[0].inhoud.iv, terug.docs[0].inhoud.data), new Uint8Array([1, 2, 3, 250]));
  assert.throws(() => vanKopie('{"soort":"iets anders"}'), /geen kluiskopie/);
});

test('kluis: controles op wachtwoord, bestand en bewaartermijn', () => {
  assert.match(wachtwoordFout('kort'), /minstens 10/);
  assert.match(wachtwoordFout('lang genoeg hoor', 'anders dan dat'), /niet gelijk/);
  assert.equal(wachtwoordFout('lang genoeg hoor', 'lang genoeg hoor'), null);
  assert.match(bestandFout(null), /Kies/);
  assert.match(bestandFout({ size: 11 * 1024 * 1024, type: 'application/pdf' }), /10 MB/);
  assert.match(bestandFout({ size: 10, type: 'application/x-msdownload' }), /soort bestand/);
  assert.equal(bestandFout({ size: 10, type: 'image/jpeg' }), null);
  assert.equal(bewaarTot('toeslagen', 2025), '2030-12-31');
  assert.equal(bewaarTot('belasting', '2026'), '2031-12-31');
  assert.equal(bewaarTot('zorg', 2025), null);
  assert.equal(bewaarTot('toeslagen', ''), null);
});
