// Partnerkaart: altijd herkenbaar als partnerlink, veilig opgebouwd en meetbaar per plek.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partnerKaart } from '../public/js/partnerkaart.js';

const p = { url: 'https://partner.example/klik?a=1&b=2', titel: 'Energie', tekst: 'Vergelijk.', knop: 'Vergelijk energie', punten: ['Gratis', '<b>veilig</b>'], voet: 'Let op.' };

test('partnerkaart: label, sponsored-link, punten en plek', () => {
  const h = partnerKaart(p, { sleutel: 'energie', plek: 'uitkomst-huurtoeslag', kop: 'Toeslag geregeld?' });
  assert.match(h, /class="partner-label">Partnerlink/);
  assert.match(h, /wij krijgen een vergoeding als je iets afsluit/);
  assert.match(h, /rel="sponsored nofollow noopener"/);
  assert.match(h, /href="https:\/\/partner\.example\/klik\?a=1&amp;b=2"/);
  assert.match(h, /data-partner="energie" data-plek="uitkomst-huurtoeslag"/);
  assert.match(h, /<h2 class="partner-kop">Toeslag geregeld\?<\/h2>/, "h2: nooit een sprong in de kopvolgorde, waar de kaart ook staat");
  assert.match(h, /<li>&lt;b&gt;veilig&lt;\/b&gt;<\/li>/, 'tekst wordt ge-escaped');
  assert.match(h, /class="partner-voet">Let op\./);
});

test('partnerkaart: zonder url niets', () => {
  assert.equal(partnerKaart({ ...p, url: '' }, { sleutel: 'energie' }), '');
  assert.equal(partnerKaart(undefined, { sleutel: 'energie' }), '');
});
