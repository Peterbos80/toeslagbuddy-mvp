// De cliënt vult zelf in: alleen het kantoor kan het lezen, en we raden niets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afdrukVan, leesLink, linkVoor, mist, naarSituatie, nieuwVerzoek, openAntwoord, sluitAntwoord } from '../src/calc/invullen.js';
import { checkClient } from '../src/calc/pro.js';

test('versleuteling: heen en terug, en dicht voor een ander', async () => {
  const v = await nieuwVerzoek(), ander = await nieuwVerzoek(), link = leesLink(new URL(linkVoor(v, 'https://www.toeslagbuddy.nl')).hash);
  assert.deepEqual([link.id, link.code, link.pub, link.demo], [v.id, v.code, v.pub, false]);
  assert.ok(!linkVoor(v, 'https://x').includes(v.geheim), 'de geheime helft staat nooit in de link');
  const r = await sluitAntwoord(link, { situatie: { leeftijd: '34' }, opmerking: 'Zonneveld é€' });
  assert.ok(!JSON.stringify(r).includes('Zonneveld')); assert.deepEqual(await openAntwoord(v, r), { situatie: { leeftijd: '34' }, opmerking: 'Zonneveld é€' });
  await assert.rejects(openAntwoord({ ...v, geheim: ander.geheim }, r)); await assert.rejects(openAntwoord({ ...v, id: ander.id }, r), 'een antwoord hoort bij één link');
  await assert.rejects(openAntwoord(v, { ...r, data: r.data.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) }), 'veranderde tekst gaat niet open');
  assert.notEqual((await sluitAntwoord(link, {})).pub, r.pub, 'elke keer een nieuwe sleutel');
  assert.match(await afdrukVan(v.code), /^[0-9a-f]{64}$/);
});

test('kapotte of afgekapte link: geen gok', () => {
  for (const h of ['', '#', '#abc', '#00000000-0000-4000-8000-000000000000.kort.pub', '#javascript:alert(1)']) assert.equal(leesLink(h), null, h);
});

test('antwoorden in gewone taal worden velden van de controle', () => {
  const s = naarSituatie({ leeftijd: '34', partner: 'nee', heeft_kinderen: 'ja', kinderen: '6 en 9', anderen: '0', wonen: 'huur', kale_huur: '€ 650,20', netto_maand: '1.480', vermogen: '0', toeslagen: 'nee', gemeente: 'Utrecht', langdurig: 'ja' });
  assert.deepEqual([s.personen, s.volwassenen, s.kinderen, s.kale_huur, s.netto_maand, s.voorschot_zorgtoeslag], ['3', '1', '6, 9', '650.2', '1480', '0']);
  const r = checkClient({ clientnr: 'K-1', ...s }); assert.ok(r.signalen.some((x) => x.soort === 'gemist' && x.toeslag === 'Zorgtoeslag'), 'de controle kan er direct mee rekenen');
  const leeg = naarSituatie({ leeftijd: '70', partner: 'ja', wonen: 'koop', toeslagen: 'weetniet' });
  assert.deepEqual(leeg, { leeftijd: '70', partner: 'ja', huurt: 'nee', volwassenen: '2', personen: '2' }, 'niet ingevuld blijft leeg, ook de toeslagen');
});

test('fouten staan bij de vraag', () => {
  assert.deepEqual(mist({}).map(([v]) => v), ['leeftijd', 'partner', 'wonen']);
  assert.deepEqual(mist({ leeftijd: '34', partner: 'nee', wonen: 'huur', kale_huur: 'weet niet', heeft_kinderen: 'ja' }).map(([v]) => v), ['kinderen', 'kale_huur']);
  assert.deepEqual(mist({ leeftijd: '34', partner: 'nee', wonen: 'koop' }), []);
});
