// Een bezoeker vraagt zijn eigen hulpverlener om mee te kijken: uit zijn eigen mailprogramma
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mailLink, meekijkBlok, LINK } from '../public/js/meekijken.js';
import { kalender, mailHtml, LIJSTEN } from '../src/calc/herinneringen.js';

test('de mail heeft geen ontvanger, geen ingevulde gegevens en de goede link', () => {
  const u = new URL(mailLink());
  assert.equal(u.pathname, '', 'de bezoeker kiest zelf aan wie');
  assert.ok(u.searchParams.get('body').includes(LINK));
  assert.doesNotMatch(u.searchParams.get('body'), /\d{2,}|€/);
  assert.match(meekijkBlok(), /niets in de mail van wat je hier invulde/);
});

test('vakmail: vier momenten per jaar, alleen voor de lijst van hulpverleners', () => {
  const vak = kalender(2027).filter((m) => m.lijst === 'vak');
  assert.deepEqual(vak.map((m) => m.datum), ['2027-01-12', '2027-06-15', '2027-11-01', '2027-12-01']);
  assert.ok(LIJSTEN.vak);
  assert.match(mailHtml(vak[0]), /hulpverleners\/\?ref=mail#check[\s\S]*unsubscribe/);
});
