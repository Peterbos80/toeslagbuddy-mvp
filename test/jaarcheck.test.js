// Jaarcheck en het automatisch omschakelen van regels op 1 januari.
import { test } from 'node:test';
import { verschoven } from '../scripts/klok.mjs';
import assert from 'node:assert/strict';
import { check, alsTabel } from '../scripts/jaarcheck.js';
import { actueel } from '../src/familie/regels.js';

const regel = (id, jaar, extra = {}) => ({ id, jaar, titel: id, status: 'bevestigd', geldigVanaf: `${jaar}-01-01`, geldigTot: `${jaar}-12-31`, ...extra });

test('jaarcheck: per onderdeel klaar of niet, met tabel', () => {
  const regels = [regel('wlz-2026', 2026), regel('wlz-2027', 2027), regel('erfbelasting-2026', 2026), regel('zorgkosten-2027', 2027, { status: 'te-controleren' }), regel('wmo-2026', 2026), { id: 'salderen', titel: 'Salderen', geldigTot: '2029-12-31' }];
  const r = check({ jaar: 2027, regels });
  const klaar = Object.fromEntries(r.map((x) => [x.wat, x.klaar]));
  assert.equal(klaar['Zorgtoeslag, huurtoeslag en kinderopvangtoeslag'], true);
  assert.equal(klaar['Kindgebonden budget'], true);
  assert.equal(klaar.Kinderbijslag, true, 'Staatscourant 2026, 45674');
  assert.equal(klaar['Eigen bijdrage verpleeghuis (CAK)'], true);
  assert.equal(klaar['Erfbelasting'], false);
  assert.equal(klaar['Aftrek zorgkosten'], false, 'nog niet bevestigd telt niet');
  assert.equal(klaar['Salderen'], true);
  assert.match(alsTabel(r, 2027), /\| Familie \| Erfbelasting \| 2026 \| \*\*nee\*\* \|/);
  assert.equal(check({ jaar: 2031, regels })[0].klaar, false);
  assert.equal(Object.fromEntries(check({ jaar: 2031, regels }).map((x) => [x.wat, x.klaar])).Kinderbijslag, false, 'nog niet gepubliceerd');
});

test('actueel: op 1 januari vanzelf de nieuwe regel; zonder nieuwe de nieuwste', () => {
  const regels = { 'wlz-2026': regel('wlz-2026', 2026), 'wlz-2027': regel('wlz-2027', 2027), 'erfbelasting-2026': regel('erfbelasting-2026', 2026) };
  assert.equal(actueel(regels, 'wlz', new Date('2026-12-31T12:00:00')).id, 'wlz-2026');
  assert.equal(actueel(regels, 'wlz', new Date('2027-01-01T08:00:00')).id, 'wlz-2027');
  assert.equal(actueel(regels, 'erfbelasting', new Date('2027-03-01')).id, 'erfbelasting-2026');
  assert.equal(actueel(regels, 'bestaat-niet'), null);
});

test('klok vooruit: nu verschuift, een vaste datum blijft gelijk en een foute datum wordt geweigerd', () => {
  const D = verschoven(Date, '2027-01-02T10:00:00Z');
  assert.ok(Math.abs(D.now() - Date.parse('2027-01-02T10:00:00Z')) < 5000);
  assert.equal(new D().getUTCFullYear(), 2027);
  assert.equal(new D('2026-03-01T00:00:00Z').toISOString(), '2026-03-01T00:00:00.000Z');
  assert.throws(() => verschoven(Date, 'morgen'), /geen datum/);
});
