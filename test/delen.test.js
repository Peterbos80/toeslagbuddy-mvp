// De link waarmee iemand zijn antwoorden deelt: heen en terug gelijk, en nooit meer dan nodig
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakDeel, leesDeel, staatErin, naarControle, linkVoorHulpverlener, vraagAanClient } from '../src/calc/delen.js';
import { checkClient } from '../src/calc/pro.js';

const A = { partner: false, leeftijd: 34, wonen: 'huur', kaleHuur: 650.5, medebewoners: 1, inkomenMedebewoners: 12000, kinderen: [4, 8], geschat: [1], opvang: true, inkomen: 22000, spaargeld: 'laag', speelt: ['lang', 'schulden', 'zorgkosten'], krijgt: ['zorgtoeslag'], gemeente: 'Súdwest-Fryslân' };

test('heen en terug: dezelfde antwoorden, ook met een bijzondere letter', () => {
  const t = leesDeel(`#${maakDeel(A, '2026-12-31')}`);
  assert.equal(t.datum, '2026-12-31');
  for (const k of ['partner', 'leeftijd', 'wonen', 'kaleHuur', 'medebewoners', 'inkomenMedebewoners', 'kinderen', 'geschat', 'opvang', 'inkomen', 'spaargeld', 'krijgt', 'gemeente']) assert.deepEqual(t.antwoorden[k], A[k], k);
  assert.deepEqual(leesDeel(maakDeel({ aantal: 0, krijgt: [] }, '')).antwoorden.aantal, 0);
  assert.deepEqual(leesDeel(maakDeel({ aantal: 0, krijgt: [] }, '')).antwoorden.krijgt, []);
  assert.ok(linkVoorHulpverlener(A, '2026-12-31').length < 300, 'past in elke mail');
});

test('schulden en gezondheid gaan nooit mee, ook niet in de link zelf', () => {
  const inhoud = Buffer.from(maakDeel(A, '2026-12-31').slice(10), 'base64url').toString();
  assert.doesNotMatch(inhoud, /schuld|zorgkosten|speelt/);
  assert.deepEqual(leesDeel(maakDeel(A)).antwoorden.speelt, ['lang']);
  assert.doesNotMatch(staatErin(A).join(' '), /schuld|zorgkosten|beperking/);
});

test('alles wat in de link staat, krijgt de bezoeker te lezen', () => {
  const t = staatErin(A).join(' | ');
  for (const w of ['34 jaar', 'geen toeslagpartner', '651', 'nog 1 volwassene', '12.000', '2 kinderen (4 jaar)', 'kinderopvang', '22.000', 'spaargeld', 'drie jaar', 'zorgtoeslag', 'Súdwest-Fryslân']) assert.ok(t.replace(/\u00a0/g, ' ').includes(w), w);
});

test('een vreemde of kapotte link doet niets', () => {
  for (const h of ['', '#overzicht=', '#overzicht=!!!!!!!!', '#overzicht=abcdefgh', '#samen', `#overzicht=${'a'.repeat(2000)}`]) assert.equal(leesDeel(h), null, h.slice(0, 30));
  const raar = `#overzicht=${Buffer.from('v=1&l=<b>&i=-5&w=kasteel&k=3.zz.99&t=geld.zorgtoeslag&g=<script>').toString('base64url')}`;
  const { antwoorden: a } = leesDeel(raar);
  assert.deepEqual([a.leeftijd, a.inkomen, a.wonen, a.gemeente, a.krijgt], [null, null, null, null, ['zorgtoeslag']]);
});

test('de controle krijgt dezelfde cijfers, en zegt wat er nog bij moet', () => {
  const { velden, moet, vraag } = naarControle({ partner: false, leeftijd: 42, wonen: 'huur', kaleHuur: 690, inkomen: 18500, spaargeld: 'laag', aantal: 0, krijgt: ['zorgtoeslag'] });
  assert.deepEqual(moet.map(([k]) => k), ['voorschot_zorgtoeslag']);
  assert.ok(vraag.some((x) => /spaargeld/.test(x)));
  const c = checkClient({ ...velden, voorschot_zorgtoeslag: '140' }, { jaar: 2027 });
  assert.equal(Math.round(c.gemistPerJaar / 12), 416);
  // Niets ingevuld: alles wat de controle echt nodig heeft, wordt gevraagd
  assert.deepEqual(naarControle({}).moet.map(([k]) => k), ['leeftijd', 'inkomen']);
});

test('het bericht voor de cliënt vraagt nooit om een naam of BSN en noemt de knop zoals hij heet', () => {
  assert.match(vraagAanClient, /‘Deel met mijn hulpverlener’/);
  assert.match(vraagAanClient, /burgerservicenummer hoef je nergens/);
});
