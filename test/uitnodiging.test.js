// Alleen contact waar een organisatie zelf om vraagt (Telecommunicatiewet art. 11.7, tweede lid onder a)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lees, paginas, bekijk } from '../agents/uitnodiging.js';
const U = 'https://www.zon.nl/contact';

test('een gewoon info-adres is geen uitnodiging', () => {
  assert.deepEqual(lees('<p>Vragen? Mail <a href="mailto:info@zon.nl">info@zon.nl</a></p>', U).uit, []);
});
test('een adres dat voor voorstellen is bekendgemaakt telt, met letterlijk bewijs', () => {
  const [x] = lees('<p>Heb je een voorstel voor samenwerking? Mail naar <a href="mailto:samenwerken@zon.nl">ons</a>.</p>', U).uit;
  assert.equal(x.doel, 'samenwerken@zon.nl'); assert.equal(x.soort, 'voorstel'); assert.match(x.bewijs, /voorstel voor samenwerking/);
});
test('persberichten en de sociale kaart hebben een eigen route', () => {
  assert.equal(lees('<p>Stuur je persbericht naar <a href="mailto:redactie@zon.nl">redactie@zon.nl</a></p>', U).uit[0].soort, 'pers');
  const [k] = lees('<h1>Sociale kaart</h1><p>Organisatie aanmelden kan hier.</p><form><textarea></textarea></form>', U).uit;
  assert.deepEqual([k.soort, k.route, k.doel], ['sociale-kaart', 'formulier', U]);
});
test('wie geen acquisitie wil, krijgt nooit een voorstel', async () => {
  const zin = '<p>Acquisitie naar aanleiding van deze pagina wordt niet op prijs gesteld.</p>';
  assert.ok(lees(zin, U).niet);
  const haal = async (u) => (u.endsWith('robots.txt') ? { status: 404, tekst: '' } : { status: 200, url: u, tekst: `${zin}<p>Partner worden? Mail partners@zon.nl</p>` });
  assert.deepEqual((await bekijk('https://www.zon.nl/', haal)).uit, []);
});
test('een adres met de naam van een mens of van een ander bedrijf bewaren we niet', () => {
  assert.deepEqual(lees('<p>Partner worden? Mail jan.jansen@zon.nl of partners@ander.nl</p>', U).uit, []);
});
test('robots.txt en eigen pagina\'s', async () => {
  assert.equal((await bekijk('https://www.zon.nl/', async () => ({ status: 200, tekst: 'User-agent: *\nDisallow: /' }))).stand, 'robots');
  assert.deepEqual(paginas('<a href="/samenwerken">Samenwerken</a><a href="https://ander.nl/partner">Partner</a><a href="/x.pdf">Pers</a>', U), ['https://www.zon.nl/samenwerken']);
});
