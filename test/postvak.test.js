// Het postvak: duidelijke meldingen, en nooit een adres of wachtwoord in het openbare log.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gegevens, proef, uitleg } from '../agents/postvak.js';

const GOED = { MAIL_ADRES: ' Voorbeeld.Pers@gmail.com ', MAIL_WACHTWOORD: 'abcd efgh ijkl mnop' };
test('geheimen: spaties mogen, een gewoon wachtwoord herkennen we', () => {
  assert.deepEqual(gegevens(GOED), { adres: 'voorbeeld.pers@gmail.com', wachtwoord: 'abcdefghijklmnop' });
  for (const [env, zoek] of [[{}, /staan nog niet/], [{ MAIL_ADRES: 'a@gmail.com' }, /MAIL_WACHTWOORD ontbreekt/], [{ MAIL_WACHTWOORD: 'x' }, /MAIL_ADRES ontbreekt/], [{ ...GOED, MAIL_ADRES: 'info@x.nl' }, /geen Gmail/], [{ ...GOED, MAIL_WACHTWOORD: 'Zomer2026!' }, /precies 16 letters/]]) assert.match(gegevens(env).fout, zoek);
  assert.doesNotMatch(gegevens({ ...GOED, MAIL_WACHTWOORD: 'Zomer2026!' }).fout, /Zomer|10/, 'niets over het wachtwoord zelf in het openbare log');
});
test('proef: versturen en lezen los getoetst, zonder iets te versturen', async () => {
  const gedaan = [];
  const r = await proef({ env: GOED, maakVerzender: () => ({ verify: () => gedaan.push('verify'), sendMail: () => { throw new Error('mag niet'); } }), maakLezer: () => ({ connect: async () => {}, mailboxOpen: async (m, o) => gedaan.push(`${m} ${o.readOnly}`), logout: async () => {} }) });
  assert.equal(r.klaar, true);
  assert.deepEqual(gedaan, ['verify', 'INBOX true']);
});
test('een fout van Google komt nooit letterlijk in het log', async () => {
  const fout = Object.assign(new Error('535-5.7.8 Username voorbeeld.pers@gmail.com abcdefghijklmnop not accepted'), { code: 'EAUTH' });
  const r = await proef({ env: GOED, maakVerzender: () => ({ verify: async () => { throw fout; } }), maakLezer: () => ({ connect: async () => { throw fout; } }) });
  assert.equal(r.klaar, false);
  assert.match(r.regels.join('\n'), /nieuw app-wachtwoord/);
  assert.doesNotMatch(r.regels.join('\n'), /voorbeeld|abcdef|535/);
  assert.match(uitleg({ code: 'ETIMEDOUT' }), /later opnieuw/);
});
