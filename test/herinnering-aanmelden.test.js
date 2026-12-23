// De Edge Function herinnering-aanmelden: alleen de pure controles (geen netwerk).
import { test } from 'node:test';
import assert from 'node:assert/strict';

// .ts-bestanden laden kan in Node 22.18+ (type stripping); anders overslaan
let a = null;
try {
  a = await import('../supabase/functions/herinnering-aanmelden/aanmelden.ts');
} catch {
  a = null;
}
const nu = Date.parse('2027-01-10T10:00:00Z');
const goed = (extra = {}) => ({ email: ' Jan@Example.NL ', onderwerpen: ['zorg', 'toeslagen'], gestart_op: nu - 10000, website: '', ...extra });

test('aanmelden: geldige invoer, opgeschoond en in vaste volgorde', { skip: !a }, () => {
  assert.deepEqual(a.controleer(goed(), nu), { email: 'jan@example.nl', onderwerpen: ['toeslagen', 'zorg'] });
});

test('aanmelden: robotveld, te snel, fout adres, geen of onbekende onderwerpen', { skip: !a }, () => {
  assert.deepEqual(a.controleer(goed({ website: 'http://spam' }), nu), { stil: true });
  assert.deepEqual(a.controleer(goed({ gestart_op: nu - 1000 }), nu), { fout: 'te_snel' });
  assert.deepEqual(a.controleer(goed({ gestart_op: undefined }), nu), { fout: 'te_snel' });
  assert.deepEqual(a.controleer(goed({ gestart_op: nu + 60000 }), nu), { email: 'jan@example.nl', onderwerpen: ['toeslagen', 'zorg'] }, 'klok loopt voor');
  for (const email of ['', 'geen-adres', 'a@b', 'a b@c.nl', 'x@y.nl,z@w.nl', `${'a'.repeat(250)}@b.nl`]) assert.deepEqual(a.controleer(goed({ email }), nu), { fout: 'email' }, email);
  assert.deepEqual(a.controleer(goed({ onderwerpen: [] }), nu), { fout: 'onderwerpen' });
  assert.deepEqual(a.controleer(goed({ onderwerpen: ['reclame'] }), nu), { fout: 'onderwerpen' });
  assert.deepEqual(a.controleer(null, nu), { fout: 'email' });
});

test('aanmelden: verzoek aan Brevo alleen als lijsten en sjabloon bekend zijn', { skip: !a }, () => {
  const lijsten = a.leesLijsten('{"toeslagen":3,"zorg":4,"vastelasten":"x","anders":9}');
  assert.deepEqual(lijsten, { toeslagen: 3, zorg: 4 });
  assert.deepEqual(a.brevoVerzoek('j@e.nl', ['toeslagen', 'zorg'], lijsten, 7, 'https://www.toeslagbuddy.nl/herinneringen/bevestigd/'),
    { email: 'j@e.nl', includeListIds: [3, 4], templateId: 7, redirectionUrl: 'https://www.toeslagbuddy.nl/herinneringen/bevestigd/' });
  assert.equal(a.brevoVerzoek('j@e.nl', ['vastelasten'], lijsten, 7, 'x'), null);
  assert.equal(a.brevoVerzoek('j@e.nl', ['zorg'], lijsten, 0, 'x'), null);
  assert.deepEqual(a.leesLijsten('kapot'), {});
});

test('aanmelden: CORS alleen voor de eigen site; IP uit de eerste kop', { skip: !a }, () => {
  assert.equal(a.corsKoppen('https://www.toeslagbuddy.nl')['Access-Control-Allow-Origin'], 'https://www.toeslagbuddy.nl');
  assert.equal(a.corsKoppen('https://kwaadaardig.example')['Access-Control-Allow-Origin'], undefined);
  assert.equal(a.corsKoppen(null)['Access-Control-Allow-Origin'], undefined);
  assert.equal(a.ipVan('1.2.3.4, 10.0.0.1'), '1.2.3.4');
  assert.equal(a.ipVan(null), '');
});
